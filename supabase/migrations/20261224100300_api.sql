-- Fonctions RPC appelées par l'application web.

-- Forme unique d'une vignette de vidéo, partagée par toutes les listes.
create view public.video_cards with (security_invoker = true) as
select
  v.id,
  v.title,
  v.duration_seconds,
  v.view_count,
  v.like_count,
  v.published_at,
  v.thumbnail_path,
  v.preview_path,
  v.category_slug,
  v.tags,
  p.id as channel_id,
  p.handle as channel_handle,
  p.display_name as channel_name,
  p.avatar_path as channel_avatar_path
from public.videos v
join public.profiles p on p.id = v.channel_id
where v.status = 'ready' and v.visibility = 'public';

grant select on public.video_cards to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Listes
-- ---------------------------------------------------------------------------

-- Pagination par curseur (published_at, id) : stable même si de nouvelles vidéos arrivent.
create function public.feed_latest(
  p_category text default null,
  p_channel_id uuid default null,
  p_before timestamptz default null,
  p_before_id text default null,
  p_limit int default 24
)
returns setof public.video_cards
language sql
stable
set search_path = ''
as $$
  select c.* from public.video_cards c
  where (p_category is null or c.category_slug = p_category)
    and (p_channel_id is null or c.channel_id = p_channel_id)
    and (p_before is null or (c.published_at, c.id) < (p_before, coalesce(p_before_id, '')))
  order by c.published_at desc, c.id desc
  limit least(greatest(p_limit, 1), 50);
$$;

create function public.feed_subscriptions(
  p_before timestamptz default null,
  p_before_id text default null,
  p_limit int default 24
)
returns setof public.video_cards
language sql
stable
set search_path = ''
as $$
  select c.* from public.video_cards c
  join public.subscriptions s on s.channel_id = c.channel_id and s.subscriber_id = (select auth.uid())
  where p_before is null or (c.published_at, c.id) < (p_before, coalesce(p_before_id, ''))
  order by c.published_at desc, c.id desc
  limit least(greatest(p_limit, 1), 50);
$$;

-- Tendances : vues des 7 derniers jours (celles du jour comptent triple) et likes,
-- amortis par l'âge de la vidéo. SECURITY DEFINER car video_views est privée.
create function public.feed_trending(p_category text default null, p_limit int default 24)
returns setof public.video_cards
language sql
stable
security definer
set search_path = ''
as $$
  with recent as (
    select video_id,
      count(*) + 2 * count(*) filter (where created_at > now() - interval '1 day') as score
    from public.video_views
    where created_at > now() - interval '7 days'
    group by video_id
  )
  select c.* from public.video_cards c
  left join recent r on r.video_id = c.id
  where p_category is null or c.category_slug = p_category
  order by
    (coalesce(r.score, 0) + 2 * c.like_count + 1)
      / power(extract(epoch from now() - c.published_at) / 86400 + 2, 0.6) desc,
    c.published_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

-- Recherche plein texte (français, sans accents) complétée par une similarité
-- trigramme qui tolère les fautes de frappe dans le titre et le nom de chaîne.
-- Seuil abaissé de 0,6 à 0,45 pour accepter une lettre manquante dans un mot court.
create function public.search_videos(
  p_query text,
  p_sort text default 'relevance',
  p_duration text default 'any',
  p_since text default 'any',
  p_limit int default 20,
  p_offset int default 0
)
returns setof public.video_cards
language sql
stable
set search_path = ''
set pg_trgm.word_similarity_threshold = 0.45
as $$
  with input as (
    select
      websearch_to_tsquery('pg_catalog.french', public.f_unaccent(p_query)) as ts,
      public.f_unaccent(lower(btrim(p_query))) as plain
  )
  select c.*
  from public.video_cards c
  join public.videos v on v.id = c.id
  cross join input i
  where i.plain <> ''
    and (
      v.search @@ i.ts
      or i.plain operator(extensions.<%) public.f_unaccent(lower(v.title))
      or i.plain operator(extensions.<%) public.f_unaccent(lower(c.channel_name))
    )
    and case p_duration
      when 'short' then c.duration_seconds < 240
      when 'medium' then c.duration_seconds between 240 and 1200
      when 'long' then c.duration_seconds > 1200
      else true
    end
    and case p_since
      when 'day' then c.published_at > now() - interval '1 day'
      when 'week' then c.published_at > now() - interval '7 days'
      when 'month' then c.published_at > now() - interval '1 month'
      when 'year' then c.published_at > now() - interval '1 year'
      else true
    end
  order by
    case when p_sort = 'date' then extract(epoch from c.published_at) end desc nulls last,
    case when p_sort = 'views' then c.view_count end desc nulls last,
    ts_rank_cd(v.search, i.ts) * 2
      + extensions.word_similarity(i.plain, public.f_unaccent(lower(v.title)))
      + 0.5 * extensions.word_similarity(i.plain, public.f_unaccent(lower(c.channel_name)))
      + ln(c.view_count + 1) * 0.02 desc,
    c.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

create function public.search_channels(p_query text, p_limit int default 5)
returns setof public.profiles
language sql
stable
set search_path = ''
set pg_trgm.word_similarity_threshold = 0.45
as $$
  select p.* from public.profiles p
  where btrim(p_query) <> '' and (
    public.f_unaccent(lower(btrim(p_query))) operator(extensions.<%) public.f_unaccent(lower(p.display_name))
    or p.handle = lower(ltrim(btrim(p_query), '@'))
  )
  order by
    (p.handle = lower(ltrim(btrim(p_query), '@'))) desc,
    extensions.word_similarity(
      public.f_unaccent(lower(btrim(p_query))), public.f_unaccent(lower(p.display_name))
    ) desc,
    p.subscriber_count desc
  limit least(greatest(p_limit, 1), 20);
$$;

-- À suivre : tags communs, même catégorie, même chaîne, puis popularité.
create function public.related_videos(p_video_id text, p_limit int default 16)
returns setof public.video_cards
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.videos v
  join public.video_cards c on c.id <> v.id
  where v.id = p_video_id and private.can_view_video(p_video_id)
  order by
    3 * (select count(*) from unnest(c.tags) t where t = any (v.tags))
      + 2 * (c.category_slug = v.category_slug)::int
      + 2 * (c.channel_id = v.channel_id)::int
      + ln(c.view_count + 1) * 0.3 desc,
    c.published_at desc
  limit least(greatest(p_limit, 1), 30);
$$;

-- ---------------------------------------------------------------------------
-- Page de lecture
-- ---------------------------------------------------------------------------

-- Tout ce dont la page a besoin en un aller-retour. Renvoie NULL si la vidéo
-- n'existe pas ou n'est pas accessible, sans distinguer les deux cas.
create function public.get_video(p_video_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', v.id,
    'title', v.title,
    'description', v.description,
    'category_slug', v.category_slug,
    'category_label', cat.label,
    'tags', v.tags,
    'visibility', v.visibility,
    'status', v.status,
    'comments_enabled', v.comments_enabled,
    'duration_seconds', v.duration_seconds,
    'width', v.width,
    'height', v.height,
    'media_prefix', v.media_prefix,
    'storyboard', v.storyboard,
    'thumbnail_path', v.thumbnail_path,
    'view_count', v.view_count,
    'like_count', v.like_count,
    'comment_count', v.comment_count,
    'published_at', v.published_at,
    'created_at', v.created_at,
    'channel', jsonb_build_object(
      'id', p.id,
      'handle', p.handle,
      'display_name', p.display_name,
      'avatar_path', p.avatar_path,
      'subscriber_count', p.subscriber_count
    ),
    'viewer', jsonb_build_object(
      'is_owner', coalesce(v.channel_id = (select auth.uid()), false),
      'reaction', (
        select r.value from public.video_reactions r
        where r.video_id = v.id and r.user_id = (select auth.uid())
      ),
      'subscribed', exists (
        select 1 from public.subscriptions s
        where s.channel_id = v.channel_id and s.subscriber_id = (select auth.uid())
      ),
      'progress_seconds', (
        select h.progress_seconds from public.watch_history h
        where h.video_id = v.id and h.user_id = (select auth.uid())
      )
    )
  )
  from public.videos v
  join public.profiles p on p.id = v.channel_id
  join public.categories cat on cat.slug = v.category_slug
  where v.id = p_video_id and private.can_view_video(p_video_id);
$$;

create function public.list_comments(
  p_video_id text,
  p_parent_id uuid default null,
  p_sort text default 'top',
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  id uuid,
  parent_id uuid,
  body text,
  like_count int,
  reply_count int,
  created_at timestamptz,
  edited_at timestamptz,
  author_id uuid,
  author_handle text,
  author_name text,
  author_avatar_path text,
  liked boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id, c.parent_id, c.body, c.like_count, c.reply_count, c.created_at, c.edited_at,
    p.id, p.handle, p.display_name, p.avatar_path,
    exists (
      select 1 from public.comment_likes l
      where l.comment_id = c.id and l.user_id = (select auth.uid())
    )
  from public.comments c
  join public.profiles p on p.id = c.author_id
  where c.video_id = p_video_id
    and c.parent_id is not distinct from p_parent_id
    and private.can_view_video(p_video_id)
  order by
    -- Les réponses se lisent dans l'ordre ; les fils, par popularité ou par date.
    case when p_parent_id is not null then c.created_at end asc,
    case when p_sort = 'top' then c.like_count * 2 + c.reply_count end desc nulls last,
    c.created_at desc,
    c.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

-- Enregistre, change ou retire (0) une réaction en une seule opération atomique.
-- Fonction ordinaire (security invoker) : les droits et la RLS du visiteur s'appliquent.
create function public.react(p_video_id text, p_value int)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_value = 0 then
    delete from public.video_reactions
    where video_id = p_video_id and user_id = (select auth.uid());
  else
    insert into public.video_reactions (video_id, user_id, value)
    values (p_video_id, (select auth.uid()), p_value)
    on conflict (video_id, user_id) do update set value = excluded.value;
  end if;
end;
$$;

create function public.save_progress(p_video_id text, p_seconds numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not private.can_view_video(p_video_id) then
    return;
  end if;
  insert into public.watch_history (user_id, video_id, progress_seconds, watched_at)
  values ((select auth.uid()), p_video_id, greatest(p_seconds, 0), now())
  on conflict (user_id, video_id)
  do update set progress_seconds = excluded.progress_seconds, watched_at = excluded.watched_at;
end;
$$;

-- Réservée au serveur web, qui calcule viewer_key : le navigateur ne peut pas gonfler les vues.
create function public.record_view(p_video_id text, p_viewer_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  counted int;
begin
  insert into public.video_views (video_id, viewer_key, time_bucket)
  select v.id, p_viewer_key, floor(extract(epoch from now()) / 21600)::bigint
  from public.videos v where v.id = p_video_id and v.status = 'ready'
  on conflict do nothing;
  get diagnostics counted = row_count;

  if counted = 1 then
    update public.videos set view_count = view_count + 1 where id = p_video_id;
  end if;
  return counted = 1;
end;
$$;

-- ---------------------------------------------------------------------------
-- Upload et studio
-- ---------------------------------------------------------------------------
create function public.create_upload(p_title text, p_extension text)
returns table (video_id text, source_path text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  new_id text := public.short_id();
  path text;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if p_extension !~ '^[a-z0-9]{2,5}$' then
    raise exception 'invalid_extension' using errcode = '22023';
  end if;
  path := uid || '/' || new_id || '/source.' || p_extension;

  insert into public.videos (id, channel_id, title, source_path)
  values (new_id, uid, coalesce(nullif(left(btrim(p_title), 100), ''), 'Sans titre'), path);

  return query select new_id, path;
end;
$$;

-- Appelée une fois le fichier envoyé, ou pour relancer un traitement échoué.
create function public.finalize_upload(p_video_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  video public.videos;
begin
  select * into video from public.videos
  where id = p_video_id and channel_id = (select auth.uid())
  for update;

  if video.id is null then
    raise exception 'video_not_found' using errcode = 'P0002';
  end if;
  if video.status not in ('uploading', 'failed') then
    return; -- Déjà en file : l'appel est idempotent.
  end if;
  if not exists (
    select 1 from storage.objects o where o.bucket_id = 'sources' and o.name = video.source_path
  ) then
    raise exception 'source_file_missing' using errcode = 'P0002';
  end if;

  update public.videos
  set status = 'queued', processing_progress = 0, error_message = null
  where id = p_video_id;
  insert into public.video_jobs (kind, video_id) values ('transcode', p_video_id);
end;
$$;

create function public.studio_overview(p_days int default 28, p_video_id text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select * from public.videos
    where channel_id = (select auth.uid()) and (p_video_id is null or id = p_video_id)
  ),
  days as (
    select generate_series(
      current_date - (least(greatest(p_days, 1), 365) - 1), current_date, interval '1 day'
    )::date as day
  ),
  daily as (
    select vv.created_at::date as day, count(*) as views
    from public.video_views vv
    where vv.video_id in (select id from mine)
      and vv.created_at >= current_date - (least(greatest(p_days, 1), 365) - 1)
    group by 1
  )
  select jsonb_build_object(
    'views', (select coalesce(sum(view_count), 0) from mine),
    'likes', (select coalesce(sum(like_count), 0) from mine),
    'comments', (select coalesce(sum(comment_count), 0) from mine),
    'videos', (select count(*) from mine),
    'subscribers', (select subscriber_count from public.profiles where id = (select auth.uid())),
    'series', (
      select jsonb_agg(jsonb_build_object('day', d.day, 'views', coalesce(x.views, 0)) order by d.day)
      from days d left join daily x using (day)
    )
  );
$$;

revoke all on function
  public.feed_latest, public.feed_subscriptions, public.feed_trending, public.search_videos,
  public.search_channels, public.related_videos, public.get_video, public.list_comments,
  public.react, public.save_progress, public.record_view, public.create_upload, public.finalize_upload,
  public.studio_overview
from public, anon, authenticated;

grant execute on function
  public.feed_latest, public.feed_trending, public.search_videos, public.search_channels,
  public.related_videos, public.get_video, public.list_comments
to anon, authenticated;
grant execute on function
  public.feed_subscriptions, public.react, public.save_progress, public.create_upload, public.finalize_upload,
  public.studio_overview
to authenticated;
grant execute on all functions in schema public to service_role;
