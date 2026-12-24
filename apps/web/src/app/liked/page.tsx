import { Play, ThumbsUp } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PlaylistLayout } from '@/components/library/playlist-layout';
import { EmptyState } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { VideoRow } from '@/components/video/video-card';
import { getLiked } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { watchPath } from '@/lib/urls';

export const metadata: Metadata = { title: "Vidéos j'aime" };

export default async function LikedPage() {
  const viewer = await requireViewer('/liked');
  const videos = await getLiked(viewer.id);
  return (
    <PlaylistLayout
      title="Vidéos j'aime"
      cover={videos[0]?.thumbnail_path}
      meta={
        <>
          <p className="font-medium">{viewer.display_name}</p>
          <p className="mt-1 text-xs text-muted">
            Privée · {videos.length} {videos.length < 2 ? 'vidéo' : 'vidéos'}
          </p>
        </>
      }
      actions={
        videos[0] && (
          <Link href={watchPath(videos[0].id)} className={buttonClass({ variant: 'primary' })}>
            <Play className="size-5 fill-current" aria-hidden="true" /> Lire la dernière
          </Link>
        )
      }
    >
      {videos.length === 0 ? (
        <EmptyState icon={ThumbsUp} title="Aucune vidéo aimée">
          Appuie sur le pouce sous une vidéo pour la garder ici.
        </EmptyState>
      ) : (
        <ul className="space-y-1">
          {videos.map((video) => (
            <li key={video.id} className="rounded-xl p-2 hover:bg-raised">
              <VideoRow video={video} size="list" />
            </li>
          ))}
        </ul>
      )}
    </PlaylistLayout>
  );
}
