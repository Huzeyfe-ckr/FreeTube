import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/avatar';
import { PlaylistGrid } from '@/components/library/playlist-grid';
import { Page } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { gridClass } from '@/components/video/grid';
import { VideoCard } from '@/components/video/video-card';
import { cx } from '@/lib/cx';
import { getHistory, getLiked, getPlaylists } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { channelPath } from '@/lib/urls';

export const metadata: Metadata = { title: 'Toi' };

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
      <header className="mb-10 flex items-center gap-5">
        <Avatar
          name={viewer.display_name}
          path={viewer.avatar_path}
          className="size-18 text-3xl sm:size-30 sm:text-5xl"
        />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold sm:text-4xl">{viewer.display_name}</h1>
          <p className="mt-1 truncate text-sm text-muted">@{viewer.handle}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={channelPath(viewer.handle)} className={buttonClass({ size: 'sm' })}>
              Voir ma chaîne
            </Link>
            <Link href="/studio" className={buttonClass({ size: 'sm' })}>
              Ouvrir le studio
            </Link>
          </div>
        </div>
      </header>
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
        <Section title="Playlists" id="playlists">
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

type SectionProps = {
  title: string;
  id?: string;
  href?: string;
  empty?: string | false;
  children: ReactNode;
};

const Section = ({ title, id, href, empty, children }: SectionProps) => (
  <section id={id} className="scroll-mt-20">
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-xl font-bold">{title}</h2>
      {href && !empty && (
        <Link href={href} className={buttonClass({ variant: 'outline', size: 'sm' })}>
          Tout voir
        </Link>
      )}
    </div>
    {empty ? <p className="text-muted">{empty}</p> : children}
  </section>
);
