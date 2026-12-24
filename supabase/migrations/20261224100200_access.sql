-- Contrôle d'accès : privilèges explicites, RLS, buckets de stockage, temps réel.
-- Principe : tout est fermé par défaut, puis chaque droit est ouvert un par un.

create schema private;
grant usage on schema private to anon, authenticated, service_role;

-- Une vidéo non répertoriée est lisible si on connaît son identifiant, mais elle ne
-- doit jamais apparaître dans une liste. D'où deux niveaux :
--   * la politique SELECT de `videos` ne montre que le public et ses propres vidéos ;
--   * cette fonction, appelée avec un identifiant précis, accepte aussi le non répertorié.
create function private.can_view_video(p_video_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.videos v
    where v.id = p_video_id
      and (
        v.channel_id = (select auth.uid())
        or (v.status = 'ready' and v.visibility in ('public', 'unlisted'))
      )
  );
$$;

create function private.owns_video(p_video_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.videos v
    where v.id = p_video_id and v.channel_id = (select auth.uid())
  );
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Privilèges
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Appelées par les colonnes générées et les valeurs par défaut.
grant execute on function public.short_id() to authenticated;
grant execute on function public.f_unaccent(text) to anon, authenticated;
grant execute on function public.video_search_vector(text, text[], text) to authenticated;

grant select on public.categories, public.profiles, public.videos, public.comments,
  public.playlists, public.playlist_items to anon, authenticated;
grant select on public.video_reactions, public.comment_likes, public.subscriptions,
  public.watch_history, public.notifications to authenticated;

grant update (handle, display_name, bio, avatar_path, banner_path) on public.profiles to authenticated;

-- Pas d'INSERT direct sur videos : la création passe par create_upload().
-- Statut, compteurs et chemins de fichiers restent hors de portée du client.
grant update (title, description, category_slug, tags, visibility, comments_enabled, thumbnail_path)
  on public.videos to authenticated;
grant delete on public.videos to authenticated;

grant insert (video_id, user_id, value), update (value), delete on public.video_reactions to authenticated;
grant insert (video_id, author_id, parent_id, body), update (body), delete on public.comments to authenticated;
grant insert (comment_id, user_id), delete on public.comment_likes to authenticated;
grant insert (subscriber_id, channel_id), delete on public.subscriptions to authenticated;
grant delete on public.watch_history to authenticated;
grant insert (owner_id, title, description, visibility), update (title, description, visibility), delete
  on public.playlists to authenticated;
grant insert (playlist_id, video_id), delete on public.playlist_items to authenticated;
grant update (read_at), delete on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.video_jobs enable row level security;
alter table public.video_reactions enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.subscriptions enable row level security;
alter table public.video_views enable row level security;
alter table public.watch_history enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.notifications enable row level security;
-- video_jobs et video_views n'ont aucune politique : seul service_role y accède.

create policy "Catégories visibles par tous" on public.categories
  for select to anon, authenticated using (true);

create policy "Chaînes visibles par tous" on public.profiles
  for select to anon, authenticated using (true);
create policy "Modifier sa chaîne" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Voir les vidéos publiques" on public.videos
  for select to anon, authenticated using (status = 'ready' and visibility = 'public');
create policy "Voir ses vidéos" on public.videos
  for select to authenticated using (channel_id = (select auth.uid()));
create policy "Modifier ses vidéos" on public.videos
  for update to authenticated using (channel_id = (select auth.uid())) with check (channel_id = (select auth.uid()));
create policy "Supprimer ses vidéos" on public.videos
  for delete to authenticated using (channel_id = (select auth.uid()));

create policy "Voir ses réactions" on public.video_reactions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Réagir" on public.video_reactions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_view_video(video_id));
create policy "Changer sa réaction" on public.video_reactions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Retirer sa réaction" on public.video_reactions
  for delete to authenticated using (user_id = (select auth.uid()));

-- La lecture d'un fil passe par list_comments(). Cette politique, plus stricte, évite
-- que l'API REST révèle l'identifiant des vidéos non répertoriées via leurs commentaires.
create policy "Voir les commentaires des vidéos publiques" on public.comments
  for select to anon, authenticated using (
    exists (
      select 1 from public.videos v
      where v.id = video_id and v.status = 'ready' and v.visibility = 'public'
    )
  );
create policy "Voir ses commentaires et ceux de ses vidéos" on public.comments
  for select to authenticated using (
    author_id = (select auth.uid()) or private.owns_video(video_id)
  );
create policy "Commenter" on public.comments
  for insert to authenticated
  with check (author_id = (select auth.uid()) and private.can_view_video(video_id));
create policy "Modifier ses commentaires" on public.comments
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "Supprimer ses commentaires ou modérer ses vidéos" on public.comments
  for delete to authenticated using (
    author_id = (select auth.uid()) or private.owns_video(video_id)
  );

create policy "Voir ses likes de commentaires" on public.comment_likes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Aimer un commentaire" on public.comment_likes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Ne plus aimer un commentaire" on public.comment_likes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Voir ses abonnements" on public.subscriptions
  for select to authenticated using (subscriber_id = (select auth.uid()));
create policy "S'abonner" on public.subscriptions
  for insert to authenticated with check (subscriber_id = (select auth.uid()));
create policy "Se désabonner" on public.subscriptions
  for delete to authenticated using (subscriber_id = (select auth.uid()));

create policy "Voir son historique" on public.watch_history
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Effacer son historique" on public.watch_history
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Voir les playlists publiques" on public.playlists
  for select to anon, authenticated using (visibility = 'public');
create policy "Voir ses playlists" on public.playlists
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Créer une playlist" on public.playlists
  for insert to authenticated with check (owner_id = (select auth.uid()) and kind = 'custom');
create policy "Modifier ses playlists" on public.playlists
  for update to authenticated
  using (owner_id = (select auth.uid()) and kind = 'custom') with check (owner_id = (select auth.uid()));
create policy "Supprimer ses playlists" on public.playlists
  for delete to authenticated using (owner_id = (select auth.uid()) and kind = 'custom');

create policy "Voir le contenu des playlists visibles" on public.playlist_items
  for select to anon, authenticated using (
    -- La sous-requête est elle-même filtrée par la RLS de playlists.
    exists (select 1 from public.playlists p where p.id = playlist_id)
  );
create policy "Ajouter à ses playlists" on public.playlist_items
  for insert to authenticated with check (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.owner_id = (select auth.uid()))
    and private.can_view_video(video_id)
  );
create policy "Retirer de ses playlists" on public.playlist_items
  for delete to authenticated using (
    exists (select 1 from public.playlists p where p.id = playlist_id and p.owner_id = (select auth.uid()))
  );

create policy "Voir ses notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Marquer ses notifications" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Supprimer ses notifications" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Stockage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  -- Fichiers originaux, supprimés après transcodage.
  ('sources', 'sources', false, 2147483648, array['video/*']),
  -- Segments HLS : privés, servis par URL signée après vérification des droits.
  ('media', 'media', false, null, null),
  ('thumbnails', 'thumbnails', true, 5242880, array['image/webp', 'image/jpeg', 'video/mp4']),
  ('avatars', 'avatars', true, 3145728, array['image/webp', 'image/jpeg', 'image/png']);

create policy "Envoyer le fichier d'une vidéo créée" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'sources'
    and exists (
      select 1 from public.videos v
      where v.source_path = storage.objects.name
        and v.channel_id = (select auth.uid())
        and v.status = 'uploading'
    )
  );

create policy "Envoyer une miniature personnalisée" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'thumbnails'
    and storage.filename(name) like 'custom-%'
    and private.owns_video((storage.foldername(name))[1])
  );

create policy "Voir ses images de profil" on storage.objects
  for select to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Envoyer ses images de profil" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "Supprimer ses images de profil" on storage.objects
  for delete to authenticated using (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------------
-- Temps réel : statut de traitement et notifications (la RLS s'applique)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.videos, public.notifications;
