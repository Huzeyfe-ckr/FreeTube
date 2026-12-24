import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PlaylistGrid } from '@/components/library/playlist-grid';
import { Page, PageTitle } from '@/components/page';
import { gridClass } from '@/components/video/grid';
import { VideoCard } from '@/components/video/video-card';
import { cx } from '@/lib/cx';
import { getHistory, getLiked, getPlaylists } from '@/lib/queries';
import { requireViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Bibliothèque' };

/** Sur trois colonnes, masque la quatrième vidéo pour garder une seule rangée. */
const ROW = 'lg:max-2xl:[&>*:nth-child(4)]:hidden';

export default async function LibraryPage() {
  const viewer = await requireViewer('/library');
  const [history, liked, playlists] = await Promise.all([
    getHistory(viewer.id, 4),
    getLiked(viewer.id, 4),
    getPlaylists(viewer.id),
  ]);

  return (
    <Page>
      <PageTitle>Bibliothèque</PageTitle>
      <div className="space-y-12">
        <Section
          title="Historique"
          href="/history"
          empty={history.length === 0 && 'Les vidéos que tu regardes apparaîtront ici.'}
        >
          <div className={cx(gridClass, ROW)}>
            {history.map(({ video, progress }) => (
              <VideoCard key={video.id} video={video} progress={progress} />
            ))}
          </div>
        </Section>
        <Section title="Playlists">
          <PlaylistGrid playlists={playlists} />
        </Section>
        <Section
          title="Vidéos j'aime"
          href="/liked"
          empty={liked.length === 0 && 'Aime une vidéo pour la retrouver ici.'}
        >
          <div className={cx(gridClass, ROW)}>
            {liked.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </Section>
      </div>
    </Page>
  );
}

type SectionProps = { title: string; href?: string; empty?: string | false; children: ReactNode };

const Section = ({ title, href, empty, children }: SectionProps) => (
  <section>
    <div className="mb-4 flex items-baseline justify-between">
      <h2 className="text-xl font-bold">{title}</h2>
      {href && !empty && (
        <Link href={href} className="text-link hover:underline">
          Tout voir
        </Link>
      )}
    </div>
    {empty ? <p className="text-muted">{empty}</p> : children}
  </section>
);
