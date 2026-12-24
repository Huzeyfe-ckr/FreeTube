import { BUCKETS } from '@freetube/shared';
import { env } from '@/lib/env';

const publicFile = (bucket: string, path: string) =>
  `${env.supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;

export const thumbnailUrl = (path: string, size: 'sm' | 'lg' = 'sm') =>
  publicFile(BUCKETS.thumbnails, `${path}-${size}.webp`);
export const previewUrl = (path: string) => publicFile(BUCKETS.thumbnails, path);
export const avatarUrl = (path: string) => publicFile(BUCKETS.avatars, path);

export const watchPath = (id: string, options: { list?: string; t?: number } = {}) => {
  const query = new URLSearchParams();
  if (options.list) query.set('list', options.list);
  if (options.t) query.set('t', String(Math.floor(options.t)));
  return `/watch/${id}${query.size ? `?${query}` : ''}`;
};
export const channelPath = (handle: string) => `/@${handle}`;
