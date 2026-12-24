import { ThumbsUp } from 'lucide-react';
import type { Metadata } from 'next';
import { EmptyState, Page, PageTitle } from '@/components/page';
import { gridClass } from '@/components/video/grid';
import { VideoCard } from '@/components/video/video-card';
import { getLiked } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: "Vidéos j'aime" };

export default async function LikedPage() {
  const viewer = await requireViewer('/liked');
  const videos = await getLiked(viewer.id);
  return (
    <Page>
      <PageTitle>Vidéos j&apos;aime</PageTitle>
      {videos.length === 0 ? (
        <EmptyState icon={ThumbsUp} title="Aucune vidéo aimée">
          Appuie sur le pouce sous une vidéo pour la garder ici.
        </EmptyState>
      ) : (
        <div className={gridClass}>
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </Page>
  );
}
