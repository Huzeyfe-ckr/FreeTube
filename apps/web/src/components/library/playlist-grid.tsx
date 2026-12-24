import { Clock, ListVideo } from 'lucide-react';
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
          <li key={playlist.id} className="relative pt-3">
            {/* Deux cartes dépassent derrière la miniature : c'est une pile, pas une vidéo. */}
            <span className="absolute inset-x-6 top-0 h-6 rounded-xl bg-pastel-lilac" />
            <span className="absolute inset-x-3 top-1.5 h-6 rounded-xl border-t-2 border-canvas bg-pastel-pink" />
            <div className="relative aspect-video overflow-hidden rounded-xl border-t-2 border-canvas bg-raised">
              {playlist.cover ? (
                <img
                  src={thumbnailUrl(playlist.cover)}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <span className="grid size-full place-items-center text-muted">
                  <Icon className="size-10" strokeWidth={1.3} aria-hidden="true" />
                </span>
              )}
              <span className="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-xs font-medium text-white">
                <Icon className="size-3.5" aria-hidden="true" />
                {playlist.count} {playlist.count < 2 ? 'vidéo' : 'vidéos'}
              </span>
            </div>
            <h3 className="mt-3 font-medium">
              <Link
                href={`/playlist/${playlist.id}`}
                className="line-clamp-2 after:absolute after:inset-0"
              >
                {playlist.title}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-muted">
              {playlist.visibility === 'private' ? 'Privée' : 'Publique'} · Playlist
            </p>
          </li>
        );
      })}
    </ul>
  );
}
