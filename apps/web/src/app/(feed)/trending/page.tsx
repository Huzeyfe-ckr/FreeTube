import { Flame } from 'lucide-react';
import type { Metadata } from 'next';
import { EmptyState, Page, PageTitle } from '@/components/page';
import { VideoRow } from '@/components/video/video-card';
import { getTrending } from '@/lib/queries';

export const metadata: Metadata = { title: 'Tendances' };

export default async function TrendingPage() {
  const videos = await getTrending(30);
  return (
    <Page className="max-w-5xl">
      <PageTitle icon={Flame} tint="bg-pastel-peach">
        Tendances
      </PageTitle>
      {videos.length === 0 ? (
        <EmptyState icon={Flame} title="Rien ne se démarque encore">
          Les vidéos les plus vues et les plus aimées de la semaine apparaîtront ici.
        </EmptyState>
      ) : (
        <ol className="space-y-4">
          {videos.map((video) => (
            <li key={video.id}>
              <VideoRow video={video} />
            </li>
          ))}
        </ol>
      )}
    </Page>
  );
}
