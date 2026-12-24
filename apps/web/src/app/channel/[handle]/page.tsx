import { Film, ListVideo } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { PlaylistGrid } from '@/components/library/playlist-grid';
import { EmptyState, Page } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { RichText } from '@/components/video/rich-text';
import { InfiniteGrid } from '@/components/video/infinite-grid';
import { SubscribeButton } from '@/components/video/subscribe-button';
import { cx } from '@/lib/cx';
import { formatDate, formatSubscribers } from '@/lib/format';
import { getChannel, getLatest, getPlaylists, isSubscribed } from '@/lib/queries';
import { getViewer } from '@/lib/session';
import { avatarUrl, channelPath } from '@/lib/urls';

export async function generateMetadata({
  params,
}: PageProps<'/channel/[handle]'>): Promise<Metadata> {
  const channel = await getChannel((await params).handle.toLowerCase());
  if (!channel) return { title: 'Chaîne introuvable' };
  return {
    title: channel.display_name,
    description: channel.bio || `Les vidéos de ${channel.display_name}`,
    alternates: { canonical: channelPath(channel.handle) },
    openGraph: { images: channel.avatar_path ? [avatarUrl(channel.avatar_path)] : [] },
  };
}

const TABS = [
  { id: 'videos', label: 'Vidéos' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'about', label: 'À propos' },
];

export default async function ChannelPage({
  params,
  searchParams,
}: PageProps<'/channel/[handle]'>) {
  const [{ handle }, query] = await Promise.all([params, searchParams]);
  const [channel, viewer] = await Promise.all([getChannel(handle.toLowerCase()), getViewer()]);
  if (!channel) notFound();

  const tab = TABS.find(({ id }) => id === query.tab)?.id ?? 'videos';
  const isOwner = viewer?.id === channel.id;
  const [videos, playlists, subscribed] = await Promise.all([
    tab === 'videos' ? getLatest({ channelId: channel.id }) : [],
    tab === 'playlists' ? getPlaylists(channel.id, true) : [],
    viewer && !isOwner ? isSubscribed(viewer.id, channel.id) : false,
  ]);

  return (
    <Page>
      {channel.banner_path && (
        <img
          src={avatarUrl(channel.banner_path)}
          alt=""
          className="mb-6 aspect-[4/1] w-full rounded-2xl bg-raised object-cover"
        />
      )}
      <header className="flex flex-wrap items-center gap-5">
        <Avatar
          name={channel.display_name}
          path={channel.avatar_path}
          className="size-20 text-3xl sm:size-28 sm:text-5xl"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold sm:text-4xl">{channel.display_name}</h1>
          <p className="mt-1 text-muted">
            @{channel.handle} · {formatSubscribers(channel.subscriber_count)}
          </p>
          {channel.bio && <p className="mt-2 line-clamp-2 max-w-prose">{channel.bio}</p>}
        </div>
        {isOwner ? (
          <Link href="/settings" className={buttonClass()}>
            Modifier la chaîne
          </Link>
        ) : (
          <SubscribeButton key={channel.id} channelId={channel.id} initial={subscribed} />
        )}
      </header>

      <nav aria-label="Sections de la chaîne" className="mt-6 mb-8 flex gap-6 border-b">
        {TABS.map(({ id, label }) => (
          <Link
            key={id}
            href={
              id === 'videos'
                ? channelPath(channel.handle)
                : `${channelPath(channel.handle)}?tab=${id}`
            }
            scroll={false}
            aria-current={tab === id ? 'page' : undefined}
            className={cx(
              '-mb-px border-b-3 pt-2 pb-3 font-semibold',
              tab === id ? 'border-accent' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === 'videos' &&
        (videos.length > 0 ? (
          <InfiniteGrid
            key={channel.id}
            source={{ kind: 'latest', channelId: channel.id }}
            initial={videos}
            hideChannel
          />
        ) : (
          <EmptyState icon={Film} title="Aucune vidéo publique">
            {isOwner
              ? 'Tes vidéos publiques apparaîtront ici.'
              : "Cette chaîne n'a encore rien publié."}
          </EmptyState>
        ))}
      {tab === 'playlists' &&
        (playlists.length > 0 ? (
          <PlaylistGrid playlists={playlists} />
        ) : (
          <EmptyState icon={ListVideo} title="Aucune playlist publique">
            {isOwner
              ? 'Rends une playlist publique pour la montrer ici.'
              : "Cette chaîne n'a pas partagé de playlist."}
          </EmptyState>
        ))}
      {tab === 'about' && (
        <div className="max-w-prose space-y-4">
          <p className="break-words whitespace-pre-line">
            {channel.bio ? (
              <RichText text={channel.bio} />
            ) : (
              'Cette chaîne ne s’est pas encore présentée.'
            )}
          </p>
          <p className="text-muted">Chaîne créée le {formatDate(channel.created_at)}</p>
        </div>
      )}
    </Page>
  );
}
