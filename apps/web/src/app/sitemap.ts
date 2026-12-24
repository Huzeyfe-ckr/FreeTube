import type { MetadataRoute } from 'next';
import { env } from '@/lib/env';
import { supabaseServer } from '@/lib/supabase/server';
import { channelPath, watchPath } from '@/lib/urls';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await supabaseServer();
  const { data } = await supabase
    .from('video_cards')
    .select('id, published_at, channel_handle')
    .order('published_at', { ascending: false })
    .limit(200);
  const videos = data ?? [];
  const channels = [...new Set(videos.map((video) => video.channel_handle))];
  return [
    { url: env.siteUrl, changeFrequency: 'hourly' },
    { url: `${env.siteUrl}/trending`, changeFrequency: 'hourly' },
    ...channels.map((handle) => ({ url: env.siteUrl + channelPath(handle!) })),
    ...videos.map((video) => ({
      url: env.siteUrl + watchPath(video.id!),
      lastModified: video.published_at ?? undefined,
    })),
  ];
}
