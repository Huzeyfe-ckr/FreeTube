import { Clock, ListVideo, Lock } from 'lucide-react';
import Link from 'next/link';
import { gridClass } from '@/components/video/grid';
import type { PlaylistSummary } from '@/lib/queries';
import { thumbnailUrl } from '@/lib/urls';

export function PlaylistGrid({ playlists }: { playlists: PlaylistSummary[] }) {
  return (
    <ul className={gridClass}>
      {playlists.map((playlist) => {
        const Icon = playlist.kind === 'watch_later' ? Clock : ListVideo;
        return (
          <li key={playlist.id} className="relative">
            <div className="relative aspect-video overflow-hidden rounded-xl bg-raised">
              {playlist.cover && (
                <img
                  src={thumbnailUrl(playlist.cover)}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              )}
              <span className="absolute inset-y-0 right-0 flex w-2/5 flex-col items-center justify-center gap-1 bg-black/75 font-semibold text-white">
                <Icon className="size-6" aria-hidden="true" />
                {playlist.count} {playlist.count < 2 ? 'vidéo' : 'vidéos'}
              </span>
            </div>
            <h3 className="mt-3 flex items-center gap-2 font-semibold">
              <Link
                href={`/playlist/${playlist.id}`}
                className="truncate after:absolute after:inset-0"
              >
                {playlist.title}
              </Link>
              {playlist.visibility === 'private' && (
                <Lock className="size-4 shrink-0 text-muted" aria-label="Privée" />
              )}
            </h3>
          </li>
        );
      })}
    </ul>
  );
}
