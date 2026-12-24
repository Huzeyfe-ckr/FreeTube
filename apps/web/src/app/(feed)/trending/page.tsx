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
      <PageTitle>Tendances</PageTitle>
      {videos.length === 0 ? (
        <EmptyState icon={Flame} title="Rien ne se démarque encore">
          Les vidéos les plus vues et les plus aimées de la semaine apparaîtront ici.
        </EmptyState>
      ) : (
        <ol className="space-y-6">
          {videos.map((video, index) => (
            <li key={video.id} className="flex gap-4 sm:gap-6">
              <span className="w-6 shrink-0 pt-1 text-right font-display text-2xl font-bold text-muted tabular-nums">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <VideoRow video={video} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Page>
  );
}
