import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { EmptyState, Page } from '@/components/page';
import { SearchFilters } from '@/components/video/search-filters';
import { VideoRow } from '@/components/video/video-card';
import { formatSubscribers } from '@/lib/format';
import { search, type SearchFilters as Filters } from '@/lib/queries';
import { channelPath } from '@/lib/urls';

const FILTERS: {
  name: keyof Filters;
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
  ) as Filters;
  const { videos, channels } = await search(query, filters);

  const hrefWith = (name: string, value: string) =>
    `/search?${new URLSearchParams({ q: query, ...filters, [name]: value })}`;

  return (
    <Page className="max-w-6xl">
      <div className="mb-4 flex items-center justify-between gap-4 border-b pb-3">
        <h1 className="min-w-0 truncate text-sm text-muted">Résultats pour « {query} »</h1>
        <SearchFilters
          groups={FILTERS.map(({ name, label, options }) => ({
            name,
            label,
            options: options.map(([value, optionLabel]) => ({
              value,
              label: optionLabel,
              href: hrefWith(name, value),
              active: filters[name] === value,
            })),
          }))}
        />
      </div>

      {channels.length > 0 && (
        <ul className="mb-4 space-y-4 border-b pb-4">
          {channels.map((channel) => (
            <li key={channel.id}>
              <Link
                href={channelPath(channel.handle)}
                className="flex items-center gap-4 rounded-xl hover:bg-raised"
              >
                <span className="grid shrink-0 place-items-center sm:w-64 lg:w-90">
                  <Avatar
                    name={channel.display_name}
                    path={channel.avatar_path}
                    className="size-20 text-3xl sm:size-34 sm:text-6xl"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-lg">{channel.display_name}</span>
                  <span className="text-xs text-muted">
                    @{channel.handle} · {formatSubscribers(channel.subscriber_count)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {videos.length > 0 ? (
        <div className="space-y-4">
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
