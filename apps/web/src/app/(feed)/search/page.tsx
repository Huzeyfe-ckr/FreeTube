import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { EmptyState, Page } from '@/components/page';
import { VideoRow } from '@/components/video/video-card';
import { cx } from '@/lib/cx';
import { formatSubscribers } from '@/lib/format';
import { search, type SearchFilters } from '@/lib/queries';
import { channelPath } from '@/lib/urls';

const FILTERS: {
  name: keyof SearchFilters;
  label: string;
  options: [value: string, label: string][];
}[] = [
  {
    name: 'sort',
    label: 'Trier par',
    options: [
      ['relevance', 'Pertinence'],
      ['date', 'Date'],
      ['views', 'Vues'],
    ],
  },
  {
    name: 'duration',
    label: 'Durée',
    options: [
      ['any', 'Toutes'],
      ['short', 'Moins de 4 min'],
      ['medium', '4 à 20 min'],
      ['long', 'Plus de 20 min'],
    ],
  },
  {
    name: 'since',
    label: 'Publication',
    options: [
      ['any', 'Toutes'],
      ['day', "Aujourd'hui"],
      ['week', 'Cette semaine'],
      ['month', 'Ce mois-ci'],
      ['year', 'Cette année'],
    ],
  },
];

const text = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? '';

export async function generateMetadata({ searchParams }: PageProps<'/search'>): Promise<Metadata> {
  return { title: text((await searchParams).q) || 'Recherche', robots: { index: false } };
}

export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const params = await searchParams;
  const query = text(params.q).slice(0, 100);
  if (!query) redirect('/');

  // Une valeur inconnue dans l'adresse retombe sur le premier choix.
  const filters = Object.fromEntries(
    FILTERS.map(({ name, options }) => {
      const value = text(params[name]);
      return [name, options.some(([option]) => option === value) ? value : options[0]![0]];
    }),
  ) as SearchFilters;
  const { videos, channels } = await search(query, filters);

  const hrefWith = (name: string, value: string) =>
    `/search?${new URLSearchParams({ q: query, ...filters, [name]: value })}`;

  return (
    <Page className="max-w-6xl">
      <h1 className="text-2xl font-bold">Résultats pour « {query} »</h1>
      <div className="mt-4 mb-8 flex flex-wrap gap-x-8 gap-y-3 border-b pb-5 text-sm">
        {FILTERS.map(({ name, label, options }) => (
          <div key={name} className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-muted">{label}</span>
            {options.map(([value, optionLabel]) => (
              <Link
                key={value}
                href={hrefWith(name, value)}
                aria-current={filters[name] === value ? 'true' : undefined}
                className={cx(
                  'rounded-md px-2 py-1',
                  filters[name] === value ? 'bg-ink font-medium text-canvas' : 'hover:bg-raised',
                )}
              >
                {optionLabel}
              </Link>
            ))}
          </div>
        ))}
      </div>

      {channels.length > 0 && (
        <ul className="mb-8 flex flex-wrap gap-3">
          {channels.map((channel) => (
            <li key={channel.id}>
              <Link
                href={channelPath(channel.handle)}
                className="flex items-center gap-3 rounded-xl border bg-surface px-4 py-3 hover:bg-raised"
              >
                <Avatar
                  name={channel.display_name}
                  path={channel.avatar_path}
                  className="size-11 text-lg"
                />
                <span>
                  <span className="block font-semibold">{channel.display_name}</span>
                  <span className="text-sm text-muted">
                    @{channel.handle} · {formatSubscribers(channel.subscriber_count)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {videos.length > 0 ? (
        <div className="space-y-6">
          {videos.map((video) => (
            <VideoRow key={video.id} video={video} />
          ))}
        </div>
      ) : (
        channels.length === 0 && (
          <EmptyState icon={SearchX} title="Aucun résultat">
            Essaie avec moins de mots, ou retire un filtre.
          </EmptyState>
        )
      )}
    </Page>
  );
}
