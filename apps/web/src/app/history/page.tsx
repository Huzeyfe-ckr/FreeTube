import { History } from 'lucide-react';
import type { Metadata } from 'next';
import { RemoveButton } from '@/components/library/playlist-actions';
import { EmptyState, Page, PageTitle } from '@/components/page';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { VideoRow } from '@/components/video/video-card';
import { clearHistory } from '@/lib/actions/library';
import { getHistory } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Historique' };

export default async function HistoryPage() {
  const viewer = await requireViewer('/history');
  const history = await getHistory(viewer.id);
  return (
    <Page className="max-w-5xl">
      <PageTitle
        action={
          history.length > 0 && (
            <ConfirmButton
              title="Effacer tout l'historique ?"
              description="Tu perdras aussi la position de lecture des vidéos commencées."
              confirm="Tout effacer"
              action={clearHistory.bind(null, undefined)}
            >
              Tout effacer
            </ConfirmButton>
          )
        }
      >
        Historique
      </PageTitle>
      {history.length === 0 ? (
        <EmptyState icon={History} title="Ton historique est vide">
          Les vidéos que tu regardes apparaîtront ici, et tu pourras les reprendre où tu
          t&apos;étais arrêté.
        </EmptyState>
      ) : (
        <ul className="space-y-6">
          {history.map(({ video, progress }) => (
            <li key={video.id} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <VideoRow video={video} progress={progress} />
              </div>
              <RemoveButton videoId={video.id} title={video.title} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
