'use client';

import { Globe, Link2, Lock } from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatDuration, formatNumber } from '@/lib/format';
import type { VideoRow } from '@/lib/types';
import { thumbnailUrl } from '@/lib/urls';
import { StatusBadge } from './status-badge';
import { useLiveVideo } from './use-live-video';

const VISIBILITY = {
  public: { icon: Globe, label: 'Publique' },
  unlisted: { icon: Link2, label: 'Non répertoriée' },
  private: { icon: Lock, label: 'Privée' },
};

export function VideoTable({ videos }: { videos: VideoRow[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-surface">
      <table className="w-full min-w-[46rem] text-left text-[0.95rem]">
        <thead className="text-sm text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Vidéo</th>
            <th className="px-4 py-3 font-medium">État</th>
            <th className="px-4 py-3 font-medium">Visibilité</th>
            <th className="px-4 py-3 text-right font-medium">Vues</th>
            <th className="px-4 py-3 text-right font-medium">J&apos;aime</th>
            <th className="px-4 py-3 text-right font-medium">Commentaires</th>
          </tr>
        </thead>
        <tbody>
          {videos.map((video) => (
            <VideoTableRow key={video.id} video={video} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VideoTableRow({ video: initial }: { video: VideoRow }) {
  const video = useLiveVideo(initial);
  const { icon: Icon, label } = VISIBILITY[video.visibility];
  return (
    <tr className="relative border-t hover:bg-raised/60">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-raised">
            {video.thumbnail_path && (
              <img
                src={thumbnailUrl(video.thumbnail_path)}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            )}
            {video.duration_seconds && (
              <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 text-xs text-white tabular-nums">
                {formatDuration(video.duration_seconds)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <Link
              href={`/studio/videos/${video.id}`}
              className="line-clamp-2 font-semibold after:absolute after:inset-0"
            >
              {video.title}
            </Link>
            <span className="text-sm text-muted">
              {formatDate(video.published_at ?? video.created_at)}
            </span>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <StatusBadge {...video} />
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Icon className="size-4 text-muted" aria-hidden="true" />
          {label}
        </span>
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{formatNumber(video.view_count)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{formatNumber(video.like_count)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{formatNumber(video.comment_count)}</td>
    </tr>
  );
}
