import { History } from 'lucide-react';
import type { Metadata } from 'next';
import { RemoveButton } from '@/components/library/playlist-actions';
import { EmptyState, Page, PageTitle } from '@/components/page';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { VideoRow } from '@/components/video/video-card';
import { clearHistory } from '@/lib/actions/library';
import { formatDate } from '@/lib/format';
import { getHistory } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Historique' };

const dayKey = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' });

/** « Aujourd'hui », « Hier », puis la date : comme un journal. */
function dayLabel(iso: string) {
  const day = dayKey.format(new Date(iso));
  if (day === dayKey.format(new Date())) return "Aujourd'hui";
  if (day === dayKey.format(new Date(Date.now() - 86_400_000))) return 'Hier';
  return formatDate(iso);
}

export default async function HistoryPage() {
  const viewer = await requireViewer('/history');
  const history = await getHistory(viewer.id);
  const days = Map.groupBy(history, ({ watchedAt }) => dayLabel(watchedAt));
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
        <div className="space-y-8">
          {[...days].map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-4 text-xl font-bold">{day}</h2>
              <ul className="space-y-4">
                {items.map(({ video, progress }) => (
                  <li key={video.id}>
                    <VideoRow
                      video={video}
                      progress={progress}
                      action={<RemoveButton videoId={video.id} title={video.title} />}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}
