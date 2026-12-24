-- Triggers : création de profil, compteurs, publication, notifications, garde-fous.
-- Les fonctions de trigger sont SECURITY DEFINER : elles écrivent dans des colonnes
-- et des tables auxquelles les utilisateurs n'ont pas accès directement.

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update of handle, display_name, bio, avatar_path, banner_path
  on public.profiles for each row execute function public.touch_updated_at();
create trigger playlists_touch before update on public.playlists
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Inscription : crée la chaîne et la playlist « À regarder plus tard »
-- ---------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  wanted_name text;
  base text;
  candidate text;
  attempt int := 0;
begin
  wanted_name := left(coalesce(
    nullif(btrim(meta ->> 'display_name'), ''),
    nullif(btrim(meta ->> 'full_name'), ''),
    'Nouvelle chaîne'
  ), 60);

  base := lower(coalesce(nullif(meta ->> 'handle', ''), public.f_unaccent(wanted_name)));
  base := left(regexp_replace(base, '[^a-z0-9_]+', '', 'g'), 24);
  if char_length(base) < 3 then
    base := 'chaine';
  end if;

  candidate := base;
  loop
    begin
      insert into public.profiles (id, handle, display_name)
      values (new.id, candidate, wanted_name);
      exit;
    exception when unique_violation then
      attempt := attempt + 1;
      if attempt > 10 then
        raise;
      end if;
      candidate := base || floor(random() * 90000 + 10000)::int::text;
    end;
  end loop;

  insert into public.playlists (owner_id, title, kind, visibility)
  values (new.id, 'À regarder plus tard', 'watch_later', 'private');

  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Vidéos : garde-fous, publication, purge des fichiers
-- ---------------------------------------------------------------------------
create function public.videos_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- auth.uid() est nul pour service_role (seed, maintenance) : pas de quota.
  if auth.uid() is not null and (
    select count(*) from public.videos
    where channel_id = new.channel_id and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'upload_quota_exceeded' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger videos_quota before insert on public.videos
  for each row execute function public.videos_before_insert();

create function public.videos_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.thumbnail_path is not null and new.thumbnail_path not like new.id || '/%' then
    raise exception 'invalid_thumbnail_path' using errcode = '22023';
  end if;
  if new.published_at is null and new.status = 'ready' and new.visibility = 'public' then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger videos_publish before insert or update on public.videos
  for each row execute function public.videos_before_write();
create trigger videos_touch
  before update of title, description, category_slug, tags, visibility, comments_enabled, thumbnail_path
  on public.videos for each row execute function public.touch_updated_at();

create function public.notify_new_video()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, actor_id, video_id)
  select s.subscriber_id, 'new_video', new.channel_id, new.id
  from public.subscriptions s
  where s.channel_id = new.channel_id;
  return null;
end;
$$;

create trigger videos_notify after update on public.videos
  for each row when (old.published_at is null and new.published_at is not null)
  execute function public.notify_new_video();

-- La suppression d'une ligne ne supprime pas ses fichiers : on confie ça au worker.
create function public.enqueue_video_purge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.video_jobs
  set status = 'failed', last_error = 'video_deleted', finished_at = now(), locked_until = null
  where video_id = old.id and kind = 'transcode' and status in ('pending', 'running');

  insert into public.video_jobs (kind, video_id, payload)
  values ('purge', old.id, jsonb_build_object('source_path', old.source_path));
  return null;
end;
$$;

create trigger videos_purge after delete on public.videos
  for each row execute function public.enqueue_video_purge();

-- ---------------------------------------------------------------------------
-- Compteurs
-- ---------------------------------------------------------------------------
create function public.sync_reaction_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  likes int := 0;
  dislikes int := 0;
begin
  if tg_op in ('INSERT', 'UPDATE') then
    likes := likes + (new.value = 1)::int;
    dislikes := dislikes + (new.value = -1)::int;
  end if;
  if tg_op in ('DELETE', 'UPDATE') then
    likes := likes - (old.value = 1)::int;
    dislikes := dislikes - (old.value = -1)::int;
  end if;
  if likes <> 0 or dislikes <> 0 then
    update public.videos
    set like_count = like_count + likes, dislike_count = dislike_count + dislikes
    where id = coalesce(new.video_id, old.video_id);
  end if;
  return null;
end;
$$;

create trigger reactions_count after insert or update or delete on public.video_reactions
  for each row execute function public.sync_reaction_counts();

create function public.sync_comment_like_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.comments
  set like_count = like_count + case when tg_op = 'INSERT' then 1 else -1 end
  where id = coalesce(new.comment_id, old.comment_id);
  return null;
end;
$$;

create trigger comment_likes_count after insert or delete on public.comment_likes
  for each row execute function public.sync_comment_like_count();

create function public.sync_subscriber_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set subscriber_count = subscriber_count + case when tg_op = 'INSERT' then 1 else -1 end
  where id = coalesce(new.channel_id, old.channel_id);

  if tg_op = 'INSERT' and not exists (
    -- Évite de spammer une chaîne en se désabonnant puis en se réabonnant.
    select 1 from public.notifications
    where user_id = new.channel_id and actor_id = new.subscriber_id and type = 'subscriber'
  ) then
    insert into public.notifications (user_id, type, actor_id)
    values (new.channel_id, 'subscriber', new.subscriber_id);
  end if;
  return null;
end;
$$;

create trigger subscriptions_count after insert or delete on public.subscriptions
  for each row execute function public.sync_subscriber_count();

-- ---------------------------------------------------------------------------
-- Commentaires : règles métier, compteurs, notifications
-- ---------------------------------------------------------------------------
create function public.comments_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent public.comments;
begin
  if not (select comments_enabled from public.videos where id = new.video_id) then
    raise exception 'comments_disabled' using errcode = 'P0001';
  end if;

  if auth.uid() is not null and (
    select count(*) from public.comments
    where author_id = new.author_id and created_at > now() - interval '1 minute'
  ) >= 10 then
    raise exception 'comment_rate_limited' using errcode = 'P0001';
  end if;

  if new.parent_id is not null then
    select * into parent from public.comments where id = new.parent_id;
    if parent.id is null or parent.video_id <> new.video_id then
      raise exception 'invalid_parent_comment' using errcode = '22023';
    end if;
    -- Un seul niveau d'imbrication : répondre à une réponse la rattache au fil.
    new.parent_id := coalesce(parent.parent_id, parent.id);
  end if;
  return new;
end;
$$;

create trigger comments_guard before insert on public.comments
  for each row execute function public.comments_before_insert();

create function public.comments_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.body is distinct from old.body then
    new.edited_at := now();
  end if;
  return new;
end;
$$;

create trigger comments_edited before update of body on public.comments
  for each row execute function public.comments_before_update();

create function public.comments_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  video_owner uuid;
  thread_author uuid;
begin
  update public.videos set comment_count = comment_count + 1
  where id = new.video_id
  returning channel_id into video_owner;

  if new.parent_id is not null then
    update public.comments set reply_count = reply_count + 1
    where id = new.parent_id
    returning author_id into thread_author;

    if thread_author <> new.author_id then
      insert into public.notifications (user_id, type, actor_id, video_id, comment_id)
      values (thread_author, 'reply', new.author_id, new.video_id, new.id);
    end if;
  end if;

  if video_owner <> new.author_id and video_owner is distinct from thread_author then
    insert into public.notifications (user_id, type, actor_id, video_id, comment_id)
    values (video_owner, 'comment', new.author_id, new.video_id, new.id);
  end if;
  return null;
end;
$$;

create trigger comments_created after insert on public.comments
  for each row execute function public.comments_after_insert();

create function public.comments_after_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Supprimer un fil supprime ses réponses en cascade ; chacune passe par ici.
  update public.videos set comment_count = comment_count - 1 where id = old.video_id;
  if old.parent_id is not null then
    update public.comments set reply_count = reply_count - 1 where id = old.parent_id;
  end if;
  return null;
end;
$$;

create trigger comments_deleted after delete on public.comments
  for each row execute function public.comments_after_delete();

-- ---------------------------------------------------------------------------
-- Playlists
-- ---------------------------------------------------------------------------
create function public.touch_playlist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.playlists set updated_at = now() where id = coalesce(new.playlist_id, old.playlist_id);
  return null;
end;
$$;

create trigger playlist_items_touch after insert or delete on public.playlist_items
  for each row execute function public.touch_playlist();
