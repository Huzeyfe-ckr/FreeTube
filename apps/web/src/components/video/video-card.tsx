'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { Avatar } from '@/components/avatar';
import { cx } from '@/lib/cx';
import { formatDuration, formatViews, timeAgo } from '@/lib/format';
import type { VideoCard as Video } from '@/lib/types';
import { categoryTint } from '@/lib/tints';
import { channelPath, previewUrl, thumbnailUrl, watchPath } from '@/lib/urls';
import { VideoMenu } from './video-menu';

type ThumbnailProps = {
  video: Pick<Video, 'title' | 'duration_seconds' | 'thumbnail_path' | 'preview_path'>;
  progress?: number;
  priority?: boolean;
  className?: string;
};

/** Miniature. Après un court survol, un extrait muet se lance. */
export function Thumbnail({ video, progress, priority, className }: ThumbnailProps) {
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
          src={thumbnailUrl(video.thumbnail_path)}
          alt=""
          width={480}
          height={270}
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
      <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1 py-0.5 text-xs font-medium text-white tabular-nums">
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
  /** Sur la page de sa propre chaîne, inutile de répéter son nom. */
  hideChannel?: boolean;
};

export function VideoCard({ video, progress, priority, hideChannel }: VideoCardProps) {
  return (
    <article className="group relative isolate">
      {/* Au survol, la carte prend la couleur de sa catégorie. */}
      <span
        aria-hidden="true"
        className={cx(
          'absolute -inset-2 -z-10 rounded-2xl opacity-0 transition-opacity duration-200 group-hover:opacity-100 max-sm:hidden',
          categoryTint(video.category_slug),
        )}
      />
      <Thumbnail
        video={video}
        progress={progress}
        priority={priority}
        className="max-sm:-mx-4 max-sm:rounded-none"
      />
      <div className="mt-3 flex gap-3">
        {!hideChannel && (
          <Link
            href={channelPath(video.channel_handle)}
            tabIndex={-1}
            aria-hidden="true"
            className="relative z-10 h-fit"
          >
            <Avatar name={video.channel_name} path={video.channel_avatar_path} />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 leading-[1.375rem] font-medium">
            {/* Le lien couvre toute la carte ; la chaîne et le menu restent cliquables au-dessus. */}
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
        <VideoMenu videoId={video.id} title={video.title} />
      </div>
    </article>
  );
}

type VideoRowProps = {
  video: Video;
  href?: string;
  progress?: number;
  /** compact : colonne de suggestions. list : playlists. large : recherche. */
  size?: 'compact' | 'list' | 'large';
  active?: boolean;
  /** Remplace le menu « ⋮ », par exemple par un bouton pour retirer la vidéo. */
  action?: ReactNode;
};

const ROW_SIZES = {
  compact: { row: 'gap-2', thumbnail: 'w-42 rounded-lg', title: 'text-sm', meta: 'text-xs' },
  list: { row: 'gap-4', thumbnail: 'w-40 rounded-lg', title: '', meta: 'text-sm' },
  large: {
    row: 'gap-4 max-sm:flex-col max-sm:gap-3',
    thumbnail: 'w-full sm:w-64 lg:w-90',
    title: 'sm:text-lg',
    meta: 'text-xs',
  },
};

/** Présentation en ligne : suggestions, recherche, playlists. */
export function VideoRow({ video, href, progress, size = 'large', active, action }: VideoRowProps) {
  const styles = ROW_SIZES[size];
  const stats = (
    <span className="block">
      {formatViews(video.view_count)} · <TimeAgo iso={video.published_at} />
    </span>
  );
  return (
    <article
      className={cx('group relative flex rounded-xl', styles.row, active && 'bg-pastel-pink')}
      aria-current={active || undefined}
    >
      <Thumbnail
        video={video}
        progress={progress}
        className={cx('shrink-0 self-start', styles.thumbnail)}
      />
      <div className="flex min-w-0 flex-1 gap-1">
        <div className="min-w-0 flex-1">
          <h3 className={cx('line-clamp-2 leading-snug font-medium', styles.title)}>
            <Link
              href={href ?? watchPath(video.id)}
              className="after:absolute after:inset-0 after:rounded-xl"
            >
              {video.title}
            </Link>
          </h3>
          <div className={cx('mt-1 text-muted', styles.meta)}>
            {size === 'large' && stats}
            <Link
              href={channelPath(video.channel_handle)}
              className={cx(
                'relative z-10 flex w-fit max-w-full items-center gap-2 hover:text-ink',
                size === 'large' && 'py-3',
              )}
            >
              {size === 'large' && (
                <Avatar
                  name={video.channel_name}
                  path={video.channel_avatar_path}
                  className="size-6 text-xs"
                />
              )}
              <span className="truncate">{video.channel_name}</span>
            </Link>
            {size !== 'large' && stats}
          </div>
        </div>
        {action ? (
          <div className="relative z-10">{action}</div>
        ) : (
          <VideoMenu videoId={video.id} title={video.title} />
        )}
      </div>
    </article>
  );
}
