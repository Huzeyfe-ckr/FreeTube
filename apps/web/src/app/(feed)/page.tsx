import { Film } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import { EmptyState, Page } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { InfiniteGrid } from '@/components/video/infinite-grid';
import { Thumbnail, TimeAgo } from '@/components/video/video-card';
import { cx } from '@/lib/cx';
import { formatViews } from '@/lib/format';
import { getCategories, getLatest, getTrending } from '@/lib/queries';
import type { VideoCard } from '@/lib/types';
import { watchPath } from '@/lib/urls';

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const params = await searchParams;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === params.c);
  const [videos, trending] = await Promise.all([
    getLatest({ category: category?.slug }),
    category ? [] : getTrending(1),
  ]);
  const featured = trending[0];

  return (
    <Page>
      {featured && <Featured video={featured} />}

      <nav
        aria-label="Catégories"
        className="sticky top-16 z-20 -mx-4 mb-6 bg-canvas/95 px-4 py-3 sm:-mx-6 sm:px-6"
      >
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto">
          {[{ slug: undefined, label: 'Tout' }, ...categories].map(({ slug, label }) => {
            const active = slug === category?.slug;
            return (
              <li key={slug ?? 'all'}>
                <Link
                  href={slug ? `/?c=${slug}` : '/'}
                  scroll={false}
                  aria-current={active ? 'true' : undefined}
                  className={cx(
                    'block rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap',
                    active ? 'bg-ink text-canvas' : 'bg-raised hover:bg-line',
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {videos.length > 0 ? (
        <InfiniteGrid
          key={category?.slug ?? 'all'}
          source={{ kind: 'latest', category: category?.slug }}
          initial={videos}
          excludeId={featured?.id}
        />
      ) : (
        <EmptyState
          icon={Film}
          title={
            category ? `Rien en ${category.label} pour l'instant` : "Aucune vidéo pour l'instant"
          }
          action={
            <Link href="/studio/upload" className={buttonClass({ variant: 'primary' })}>
              Publier une vidéo
            </Link>
          }
        >
          La première vidéo peut être la tienne.
        </EmptyState>
      )}
    </Page>
  );
}

/** La vidéo la plus tendance du moment. */
function Featured({ video }: { video: VideoCard }) {
  return (
    <section className="group relative mb-6 grid items-center gap-5 md:grid-cols-[1.35fr_1fr] md:gap-10">
      <Thumbnail video={video} priority large className="rounded-2xl" />
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="size-2.5 rounded-full bg-accent" /> En tête des tendances
        </p>
        <h1 className="mt-3 text-3xl leading-[1.08] font-bold lg:text-5xl">
          <Link
            href={watchPath(video.id)}
            className="after:absolute after:inset-0 after:rounded-2xl"
          >
            {video.title}
          </Link>
        </h1>
        <p className="mt-5 flex items-center gap-3 text-muted">
          <Avatar name={video.channel_name} path={video.channel_avatar_path} />
          <span>
            <span className="block font-semibold text-ink">{video.channel_name}</span>
            {formatViews(video.view_count)} · <TimeAgo iso={video.published_at} />
          </span>
        </p>
      </div>
    </section>
  );
}
