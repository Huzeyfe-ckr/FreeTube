-- FreeTube : schéma de base (types, tables, index).
-- Les règles d'accès, les triggers et les fonctions RPC sont dans les migrations suivantes.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.video_status as enum ('uploading', 'queued', 'processing', 'ready', 'failed');
create type public.visibility as enum ('public', 'unlisted', 'private');
create type public.notification_type as enum ('new_video', 'comment', 'reply', 'subscriber');
create type public.job_kind as enum ('transcode', 'purge');
create type public.job_status as enum ('pending', 'running', 'done', 'failed');
create type public.playlist_kind as enum ('custom', 'watch_later');

-- ---------------------------------------------------------------------------
-- Fonctions utilitaires requises par les tables
-- ---------------------------------------------------------------------------

-- Identifiant court et non devinable (11 caractères base62, environ 65 bits) :
-- une vidéo « non répertoriée » n'est protégée que par le secret de son lien.
create function public.short_id()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  result text := '';
  byte int;
begin
  while length(result) < 11 loop
    byte := get_byte(extensions.gen_random_bytes(1), 0);
    -- Rejette 248..255 pour garder une distribution uniforme sur 62 symboles.
    if byte < 248 then
      result := result || substr(alphabet, (byte % 62) + 1, 1);
    end if;
  end loop;
  return result;
end;
$$;

-- unaccent() est seulement STABLE ; en fixant le dictionnaire, elle devient
-- utilisable dans une colonne générée et dans un index.
create function public.f_unaccent(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, value);
$$;

create function public.video_search_vector(title text, tags text[], description text)
returns tsvector
language sql
immutable
parallel safe
set search_path = ''
as $$
  select
    setweight(to_tsvector('pg_catalog.french', public.f_unaccent(coalesce(title, ''))), 'A') ||
    setweight(to_tsvector('pg_catalog.french', public.f_unaccent(coalesce(array_to_string(tags, ' '), ''))), 'B') ||
    setweight(to_tsvector('pg_catalog.french', public.f_unaccent(coalesce(description, ''))), 'C');
$$;

-- ---------------------------------------------------------------------------
-- Profils (un utilisateur = une chaîne)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 1000),
  avatar_path text,
  banner_path text,
  subscriber_count integer not null default 0 check (subscriber_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_name_trgm_idx on public.profiles
  using gin (public.f_unaccent(lower(display_name)) extensions.gin_trgm_ops);

create table public.categories (
  slug text primary key check (slug ~ '^[a-z-]+$'),
  label text not null,
  position smallint not null default 0
);

insert into public.categories (slug, label, position) values
  ('tech', 'Tech', 1),
  ('musique', 'Musique', 2),
  ('science', 'Science', 3),
  ('art', 'Art et design', 4),
  ('jeux', 'Jeux', 5),
  ('cuisine', 'Cuisine', 6),
  ('sport', 'Sport', 7),
  ('voyage', 'Voyage', 8),
  ('education', 'Éducation', 9),
  ('autre', 'Autre', 99);

-- ---------------------------------------------------------------------------
-- Vidéos
-- ---------------------------------------------------------------------------
create table public.videos (
  id text primary key default public.short_id(),
  channel_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 5000),
  category_slug text not null default 'autre' references public.categories (slug) on update cascade,
  tags text[] not null default '{}' check (cardinality(tags) <= 15),
  visibility public.visibility not null default 'private',
  comments_enabled boolean not null default true,

  -- Renseigné par le worker
  status public.video_status not null default 'uploading',
  processing_progress smallint not null default 0 check (processing_progress between 0 and 100),
  error_message text,
  source_path text,
  media_prefix text,
  duration_seconds numeric(10, 3),
  width integer,
  height integer,
  renditions jsonb not null default '[]',
  storyboard jsonb,
  preview_path text,
  thumbnail_path text,
  thumbnail_candidates text[] not null default '{}',

  -- Compteurs dénormalisés, tenus à jour par des triggers
  view_count bigint not null default 0 check (view_count >= 0),
  like_count integer not null default 0 check (like_count >= 0),
  dislike_count integer not null default 0 check (dislike_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),

  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (public.video_search_vector(title, tags, description)) stored
);

create index videos_feed_idx on public.videos (published_at desc, id desc)
  where status = 'ready' and visibility = 'public';
create index videos_category_feed_idx on public.videos (category_slug, published_at desc, id desc)
  where status = 'ready' and visibility = 'public';
create index videos_channel_idx on public.videos (channel_id, created_at desc);
create index videos_search_idx on public.videos using gin (search);
create index videos_title_trgm_idx on public.videos
  using gin (public.f_unaccent(lower(title)) extensions.gin_trgm_ops);
create index videos_tags_idx on public.videos using gin (tags);

-- ---------------------------------------------------------------------------
-- File de jobs du worker (FOR UPDATE SKIP LOCKED + bail)
-- ---------------------------------------------------------------------------
create table public.video_jobs (
  id bigint generated always as identity primary key,
  kind public.job_kind not null,
  -- Pas de clé étrangère : un job « purge » survit à la vidéo qu'il nettoie.
  video_id text not null,
  payload jsonb not null default '{}',
  status public.job_status not null default 'pending',
  attempts smallint not null default 0,
  max_attempts smallint not null default 3,
  run_after timestamptz not null default now(),
  locked_by text,
  locked_until timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index video_jobs_claim_idx on public.video_jobs (run_after, id)
  where status in ('pending', 'running');
create unique index video_jobs_one_active_transcode_idx on public.video_jobs (video_id)
  where kind = 'transcode' and status in ('pending', 'running');

-- ---------------------------------------------------------------------------
-- Interactions
-- ---------------------------------------------------------------------------
create table public.video_reactions (
  video_id text not null references public.videos (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (video_id, user_id)
);
create index video_reactions_user_idx on public.video_reactions (user_id, created_at desc) where value = 1;

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id text not null references public.videos (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  like_count integer not null default 0 check (like_count >= 0),
  reply_count integer not null default 0 check (reply_count >= 0),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index comments_video_idx on public.comments (video_id, created_at desc, id) where parent_id is null;
create index comments_parent_idx on public.comments (parent_id, created_at) where parent_id is not null;
create index comments_author_idx on public.comments (author_id, created_at desc);

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
create index comment_likes_user_idx on public.comment_likes (user_id);

create table public.subscriptions (
  subscriber_id uuid not null references public.profiles (id) on delete cascade,
  channel_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (subscriber_id, channel_id),
  check (subscriber_id <> channel_id)
);
create index subscriptions_channel_idx on public.subscriptions (channel_id);

-- Une ligne = une vue comptée. La contrainte unique déduplique :
-- un même spectateur compte au plus une fois par tranche de 6 heures.
create table public.video_views (
  id bigint generated always as identity primary key,
  video_id text not null references public.videos (id) on delete cascade,
  viewer_key text not null,
  time_bucket bigint not null,
  created_at timestamptz not null default now(),
  unique (video_id, viewer_key, time_bucket)
);
create index video_views_recent_idx on public.video_views (created_at desc, video_id);

create table public.watch_history (
  user_id uuid not null references public.profiles (id) on delete cascade,
  video_id text not null references public.videos (id) on delete cascade,
  progress_seconds numeric(10, 3) not null default 0 check (progress_seconds >= 0),
  watched_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create index watch_history_recent_idx on public.watch_history (user_id, watched_at desc);

create table public.playlists (
  id text primary key default public.short_id(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  kind public.playlist_kind not null default 'custom',
  -- « unlisted » n'a pas de sens ici : une playlist est publique ou privée.
  visibility public.visibility not null default 'private' check (visibility <> 'unlisted'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind = 'custom' or visibility = 'private')
);
create index playlists_owner_idx on public.playlists (owner_id, updated_at desc);
create unique index playlists_one_watch_later_idx on public.playlists (owner_id) where kind = 'watch_later';

create table public.playlist_items (
  playlist_id text not null references public.playlists (id) on delete cascade,
  video_id text not null references public.videos (id) on delete cascade,
  position bigint generated always as identity,
  added_at timestamptz not null default now(),
  primary key (playlist_id, video_id)
);
create index playlist_items_order_idx on public.playlist_items (playlist_id, position);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  video_id text references public.videos (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
