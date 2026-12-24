'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Avatar } from '@/components/avatar';
import { cx } from '@/lib/cx';
import { formatDuration, formatViews, timeAgo } from '@/lib/format';
import type { VideoCard as Video } from '@/lib/types';
import { channelPath, previewUrl, thumbnailUrl, watchPath } from '@/lib/urls';

type ThumbnailProps = {
  video: Pick<Video, 'title' | 'duration_seconds' | 'thumbnail_path' | 'preview_path'>;
  progress?: number;
  priority?: boolean;
  large?: boolean;
  className?: string;
};

/** Miniature. Après un court survol, un extrait muet se lance. */
export function Thumbnail({ video, progress, priority, large, className }: ThumbnailProps) {
  const [previewing, setPreviewing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  return (
    <div
      className={cx('relative aspect-video overflow-hidden rounded-xl bg-raised', className)}
      onPointerEnter={(event) => {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (event.pointerType !== 'mouse' || still || !video.preview_path) return;
        timer.current = setTimeout(() => setPreviewing(true), 350);
      }}
      onPointerLeave={() => {
        clearTimeout(timer.current);
        setPreviewing(false);
      }}
    >
      {video.thumbnail_path && (
        <img
          src={thumbnailUrl(video.thumbnail_path, large ? 'lg' : 'sm')}
          alt=""
          width={large ? 1280 : 480}
          height={large ? 720 : 270}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          className="size-full object-cover"
        />
      )}
      {previewing && video.preview_path && (
        <video
          src={previewUrl(video.preview_path)}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          className="absolute inset-0 size-full animate-fade object-cover"
        />
      )}
      <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums">
        {formatDuration(video.duration_seconds)}
      </span>
      {progress !== undefined && progress > 0.02 && (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-black/40">
          <span className="block h-full bg-accent" style={{ width: `${progress * 100}%` }} />
        </span>
      )}
    </div>
  );
}

/** Date relative. Le serveur et le navigateur peuvent différer d'une minute : sans gravité. */
export const TimeAgo = ({ iso }: { iso: string }) => (
  <time dateTime={iso} suppressHydrationWarning>
    {timeAgo(iso)}
  </time>
);

type VideoCardProps = {
  video: Video;
  progress?: number;
  priority?: boolean;
  hideChannel?: boolean;
};

export function VideoCard({ video, progress, priority, hideChannel }: VideoCardProps) {
  return (
    <article className="group relative">
      <Thumbnail video={video} progress={progress} priority={priority} />
      <div className="mt-3 flex gap-3">
        {!hideChannel && (
          <Link
            href={channelPath(video.channel_handle)}
            tabIndex={-1}
            aria-hidden="true"
            className="relative z-10"
          >
            <Avatar name={video.channel_name} path={video.channel_avatar_path} />
          </Link>
        )}
        <div className="min-w-0">
          <h3 className="line-clamp-2 leading-snug font-semibold">
            {/* Le lien couvre toute la carte ; la chaîne reste cliquable au-dessus. */}
            <Link
              href={watchPath(video.id)}
              className="after:absolute after:inset-0 after:rounded-xl"
            >
              {video.title}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-muted">
            {!hideChannel && (
              <Link
                href={channelPath(video.channel_handle)}
                className="relative z-10 block w-fit max-w-full truncate hover:text-ink"
              >
                {video.channel_name}
              </Link>
            )}
            {formatViews(video.view_count)} · <TimeAgo iso={video.published_at} />
          </p>
        </div>
      </div>
    </article>
  );
}

type VideoRowProps = {
  video: Video;
  href?: string;
  progress?: number;
  compact?: boolean;
  active?: boolean;
};

/** Présentation en ligne : suggestions, recherche, playlists. */
export function VideoRow({ video, href, progress, compact, active }: VideoRowProps) {
  return (
    <article
      className={cx(
        'group relative flex gap-3 rounded-xl',
        !compact && 'max-sm:flex-col sm:gap-5',
        active && 'bg-raised',
      )}
      aria-current={active || undefined}
    >
      <Thumbnail
        video={video}
        progress={progress}
        className={cx('shrink-0', compact ? 'w-40 self-start' : 'w-full sm:w-72 lg:w-80')}
      />
      <div className={cx('min-w-0', compact ? 'py-0.5' : 'sm:py-1')}>
        <h3 className={cx('line-clamp-2 leading-snug font-semibold', !compact && 'text-lg')}>
          <Link
            href={href ?? watchPath(video.id)}
            className="after:absolute after:inset-0 after:rounded-xl"
          >
            {video.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">
          <Link
            href={channelPath(video.channel_handle)}
            className="relative z-10 block w-fit max-w-full truncate hover:text-ink"
          >
            {video.channel_name}
          </Link>
          {formatViews(video.view_count)} · <TimeAgo iso={video.published_at} />
        </p>
      </div>
    </article>
  );
}
