import { Clapperboard, Upload } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, Page, PageTitle } from '@/components/page';
import { StatTiles } from '@/components/studio/stat-tiles';
import { VideoTable } from '@/components/studio/video-table';
import { ViewsChart } from '@/components/studio/views-chart';
import { buttonClass } from '@/components/ui/button';
import { getOwnVideos, getStudioOverview } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Studio' };

export default async function StudioPage() {
  const viewer = await requireViewer('/studio');
  const [overview, videos] = await Promise.all([getStudioOverview(), getOwnVideos(viewer.id)]);
  const publish = (
    <Link href="/studio/upload" className={buttonClass({ variant: 'primary' })}>
      <Upload className="size-4" aria-hidden="true" /> Publier une vidéo
    </Link>
  );

  return (
    <Page className="max-w-6xl">
      <PageTitle action={videos.length > 0 && publish}>Studio</PageTitle>
      {videos.length === 0 ? (
        <EmptyState icon={Clapperboard} title="Ta première vidéo t'attend" action={publish}>
          Une fois en ligne, ses vues, ses j&apos;aime et ses commentaires s&apos;afficheront ici.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <StatTiles
            stats={[
              { label: 'Vues', value: overview.views },
              { label: 'Abonnés', value: overview.subscribers },
              { label: "J'aime", value: overview.likes },
              { label: 'Commentaires', value: overview.comments },
            ]}
          />
          <ViewsChart series={overview.series} />
          <h2 className="pt-2 text-xl font-bold">Tes vidéos</h2>
          <VideoTable videos={videos} />
        </div>
      )}
    </Page>
  );
}
