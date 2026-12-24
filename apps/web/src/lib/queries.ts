import 'server-only';
import { cache } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import type { StudioOverview, VideoCard, VideoDetail, Viewer } from '@/lib/types';

/** Une erreur de base remonte jusqu'à error.tsx plutôt que d'afficher une page vide. */
function check<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

const CARD_COLUMNS =
  'id, title, duration_seconds, view_count, like_count, published_at, thumbnail_path, preview_path, category_slug, tags, status, visibility, channel:profiles!channel_id(id, handle, display_name, avatar_path)';

type JoinedVideo = Omit<
  VideoCard,
  'channel_id' | 'channel_handle' | 'channel_name' | 'channel_avatar_path'
> & {
  status: string;
  visibility: string;
  channel: Viewer;
};

function toCard({ channel, ...video }: JoinedVideo): VideoCard {
  return {
    ...video,
    channel_id: channel.id,
    channel_handle: channel.handle,
    channel_name: channel.display_name,
    channel_avatar_path: channel.avatar_path,
  };
}

/** Une vidéo devenue privée ou supprimée revient à null à cause de la RLS : on l'écarte. */
const toCards = (rows: { video: unknown }[]) =>
  rows
    .map((row) => row.video as JoinedVideo | null)
    .filter((video): video is JoinedVideo => video?.status === 'ready')
    .map(toCard);

export const getCategories = cache(async () => {
  const supabase = await supabaseServer();
  return check(await supabase.from('categories').select('*').order('position'));
});

export async function getLatest(options: {
  category?: string;
  channelId?: string;
  limit?: number;
}) {
  const supabase = await supabaseServer();
  const result = await supabase.rpc('feed_latest', {
    p_category: options.category,
    p_channel_id: options.channelId,
    p_limit: options.limit,
  });
  return check(result) as VideoCard[];
}

export async function getTrending(limit = 24, category?: string) {
  const supabase = await supabaseServer();
  return check(
    await supabase.rpc('feed_trending', { p_limit: limit, p_category: category }),
  ) as VideoCard[];
}

export async function getSubscriptionFeed() {
  const supabase = await supabaseServer();
  return check(await supabase.rpc('feed_subscriptions')) as VideoCard[];
}

export async function getSubscribedChannels(userId: string): Promise<Viewer[]> {
  const supabase = await supabaseServer();
  const rows = check(
    await supabase
      .from('subscriptions')
      .select('channel:profiles!channel_id(id, handle, display_name, avatar_path)')
      .eq('subscriber_id', userId)
      .order('created_at', { ascending: false })
      .limit(15),
  );
  return rows.map((row) => row.channel);
}

export const getVideo = cache(async (id: string): Promise<VideoDetail | null> => {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('get_video', { p_video_id: id });
  if (error) throw new Error(error.message);
  return data as unknown as VideoDetail | null;
});

export async function getRelated(id: string) {
  const supabase = await supabaseServer();
  return check(await supabase.rpc('related_videos', { p_video_id: id })) as VideoCard[];
}

export type SearchFilters = { sort: string; duration: string; since: string };

export async function search(query: string, filters: SearchFilters) {
  const supabase = await supabaseServer();
  const [videos, channels] = await Promise.all([
    supabase.rpc('search_videos', {
      p_query: query,
      p_sort: filters.sort,
      p_duration: filters.duration,
      p_since: filters.since,
      p_limit: 50,
    }),
    supabase.rpc('search_channels', { p_query: query }),
  ]);
  return { videos: check(videos) as VideoCard[], channels: check(channels) };
}

export const getChannel = cache(async (handle: string) => {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('handle', handle)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});

export async function isSubscribed(userId: string, channelId: string) {
  const supabase = await supabaseServer();
  const { count } = await supabase
    .from('subscriptions')
    .select('*', { count: 'exact', head: true })
    .eq('subscriber_id', userId)
    .eq('channel_id', channelId);
  return (count ?? 0) > 0;
}

export async function getHistory(userId: string, limit = 60) {
  const supabase = await supabaseServer();
  const rows = check(
    await supabase
      .from('watch_history')
      .select(`progress_seconds, watched_at, video:videos(${CARD_COLUMNS})`)
      .eq('user_id', userId)
      .order('watched_at', { ascending: false })
      .limit(limit),
  );
  return rows.flatMap((row) =>
    toCards([row]).map((video) => ({
      video,
      watchedAt: row.watched_at,
      progress: Math.min(row.progress_seconds / Math.max(video.duration_seconds, 1), 1),
    })),
  );
}

export async function getLiked(userId: string, limit = 60) {
  const supabase = await supabaseServer();
  const rows = check(
    await supabase
      .from('video_reactions')
      .select(`created_at, video:videos(${CARD_COLUMNS})`)
      .eq('user_id', userId)
      .eq('value', 1)
      .order('created_at', { ascending: false })
      .limit(limit),
  );
  return toCards(rows);
}

/** Playlists d'une chaîne, avec leur nombre de vidéos et la miniature de la première. */
export async function getPlaylists(ownerId: string, onlyPublic = false) {
  const supabase = await supabaseServer();
  let query = supabase
    .from('playlists')
    .select('*, items:playlist_items(position, video:videos(id, thumbnail_path))')
    .eq('owner_id', ownerId)
    .order('kind', { ascending: false })
    .order('updated_at', { ascending: false })
    .order('position', { referencedTable: 'playlist_items' });
  if (onlyPublic) query = query.eq('visibility', 'public');
  return check(await query).map(({ items, ...playlist }) => {
    const videos = items.flatMap((item) => item.video ?? []);
    return { ...playlist, count: videos.length, cover: videos[0]?.thumbnail_path ?? null };
  });
}
export type PlaylistSummary = Awaited<ReturnType<typeof getPlaylists>>[number];

export async function getWatchLaterId(ownerId: string) {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('playlists')
    .select('id')
    .match({ owner_id: ownerId, kind: 'watch_later' })
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id;
}

export const getPlaylist = cache(async (id: string) => {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('playlists')
    .select(
      `*, owner:profiles!owner_id(id, handle, display_name, avatar_path), items:playlist_items(position, video:videos(${CARD_COLUMNS}))`,
    )
    .eq('id', id)
    .order('position', { referencedTable: 'playlist_items' })
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { items, ...playlist } = data;
  return { ...playlist, videos: toCards(items) };
});

export async function getStudioOverview(videoId?: string) {
  const supabase = await supabaseServer();
  const result = await supabase.rpc('studio_overview', { p_days: 28, p_video_id: videoId });
  return check(result) as unknown as StudioOverview;
}

export async function getOwnVideos(userId: string) {
  const supabase = await supabaseServer();
  return check(
    await supabase
      .from('videos')
      .select('*')
      .eq('channel_id', userId)
      .order('created_at', { ascending: false }),
  );
}

export async function getOwnVideo(userId: string, id: string) {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .eq('channel_id', userId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
