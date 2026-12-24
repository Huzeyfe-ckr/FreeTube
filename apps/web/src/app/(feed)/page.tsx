import { Film } from 'lucide-react';
import Link from 'next/link';
import { EmptyState, Page } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { InfiniteGrid } from '@/components/video/infinite-grid';
import { cx } from '@/lib/cx';
import { getCategories, getLatest } from '@/lib/queries';
import { categoryTint } from '@/lib/tints';

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const params = await searchParams;
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === params.c);
  const videos = await getLatest({ category: category?.slug });

  return (
    <Page className="max-w-[130rem] !pt-0">
      <h1 className="sr-only">{category?.label ?? 'Accueil'}</h1>
      <nav
        aria-label="Catégories"
        className="sticky top-14 z-20 -mx-4 mb-3 bg-canvas/95 px-4 py-3 sm:-mx-6 sm:px-6"
      >
        <ul className="-mx-4 flex [scrollbar-width:none] gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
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
                    active
                      ? 'bg-ink text-canvas'
                      : cx('hover:brightness-95', slug ? categoryTint(slug) : 'bg-raised'),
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
