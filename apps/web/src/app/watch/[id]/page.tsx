import { parseChapters } from '@freetube/shared';
import { EyeOff, Link2, Lock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { Comments } from '@/components/comments/comments';
import { Player } from '@/components/player/player';
import { WatchProvider } from '@/components/player/watch-context';
import { WatchLayout } from '@/components/player/watch-layout';
import { buttonClass } from '@/components/ui/button';
import { Description } from '@/components/video/description';
import { ReactionButtons } from '@/components/video/reaction-buttons';
import { SaveButton } from '@/components/video/save-button';
import { ShareButton } from '@/components/video/share-button';
import { SubscribeButton } from '@/components/video/subscribe-button';
import { VideoRow } from '@/components/video/video-card';
import { env } from '@/lib/env';
import { formatSubscribers } from '@/lib/format';
import { signMedia } from '@/lib/media';
import { getPlaylist, getRelated, getVideo } from '@/lib/queries';
import { getViewer } from '@/lib/session';
import type { VideoDetail } from '@/lib/types';
import { channelPath, thumbnailUrl, watchPath } from '@/lib/urls';

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata({ params }: PageProps<'/watch/[id]'>): Promise<Metadata> {
  const video = await getVideo((await params).id);
  if (!video) return { title: 'Vidéo introuvable' };
  const image = video.thumbnail_path ? thumbnailUrl(video.thumbnail_path, 'lg') : undefined;
  const description =
    video.description.slice(0, 200) || `Une vidéo de ${video.channel.display_name}`;
  return {
    title: video.title,
    description,
    alternates: { canonical: watchPath(video.id) },
    // Une vidéo non répertoriée ne doit pas se retrouver dans un moteur de recherche.
    robots: video.visibility === 'public' ? undefined : { index: false, follow: false },
    openGraph: {
      type: 'video.other',
      title: video.title,
      description,
      url: watchPath(video.id),
      images: image && [{ url: image, width: 1280, height: 720 }],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function WatchPage({ params, searchParams }: PageProps<'/watch/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [video, viewer] = await Promise.all([getVideo(id), getViewer()]);
  if (!video) notFound();
  if (video.status !== 'ready' || !video.media_prefix || !video.duration_seconds)
    return <NotReady id={id} />;

  const listId = first(query.list);
  const [related, playlist, storyboard] = await Promise.all([
    getRelated(id),
    listId ? getPlaylist(listId) : null,
    loadStoryboard(video),
  ]);

  const position = playlist?.videos.findIndex((item) => item.id === id) ?? -1;
  const inPlaylist = playlist && position >= 0 ? playlist : null;
  const nextInList = inPlaylist?.videos[position + 1];
  const next = inPlaylist
    ? nextInList && {
        href: watchPath(nextInList.id, { list: inPlaylist.id }),
        title: nextInList.title,
      }
    : related[0] && { href: watchPath(related[0].id), title: related[0].title };

  // « ?t= » l'emporte ; sinon on reprend où l'utilisateur s'était arrêté.
  const requested = Number(first(query.t));
  const resume = video.viewer.progress_seconds ?? 0;
  const startAt = Math.min(requested > 0 ? requested : resume, video.duration_seconds - 1);
  const chapters = parseChapters(video.description, video.duration_seconds);
  const { channel } = video;

  return (
    <WatchProvider key={id}>
      <VideoJsonLd video={video} />
      <WatchLayout
        player={
          <Player
            videoId={id}
            title={video.title}
            duration={video.duration_seconds}
            poster={video.thumbnail_path && thumbnailUrl(video.thumbnail_path, 'lg')}
            chapters={chapters}
            storyboard={storyboard}
            startAt={Math.max(startAt, 0)}
            signedIn={Boolean(viewer)}
            next={next || null}
          />
        }
        main={
          <div className="space-y-3">
            <div>
              <h1 className="text-xl leading-7 font-bold">{video.title}</h1>
              {video.visibility !== 'public' && (
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-pastel-butter px-3 py-1 text-sm">
                  {video.visibility === 'private' ? (
                    <Lock className="size-4" />
                  ) : (
                    <Link2 className="size-4" />
                  )}
                  {video.visibility === 'private'
                    ? 'Privée : toi seul peux la voir'
                    : 'Non répertoriée : visible avec le lien'}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <div className="flex min-w-0 items-center gap-3 max-sm:w-full">
                <Link
                  href={channelPath(channel.handle)}
                  className="flex min-w-0 items-center gap-3"
                >
                  <Avatar
                    name={channel.display_name}
                    path={channel.avatar_path}
                    className="size-10 text-lg"
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{channel.display_name}</span>
                    <span className="block text-xs text-muted">
                      {formatSubscribers(channel.subscriber_count)}
                    </span>
                  </span>
                </Link>
                <div className="ml-3 max-sm:ml-auto">
                  {video.viewer.is_owner ? (
                    <Link href={`/studio/videos/${id}`} className={buttonClass()}>
                      Modifier
                    </Link>
                  ) : (
                    <SubscribeButton
                      key={channel.id}
                      channelId={channel.id}
                      initial={video.viewer.subscribed}
                    />
                  )}
                </div>
              </div>
              <div className="flex [scrollbar-width:none] gap-2 max-sm:-mx-4 max-sm:w-screen max-sm:overflow-x-auto max-sm:px-4">
                <ReactionButtons
                  videoId={id}
                  initial={video.viewer.reaction}
                  likes={video.like_count}
                />
                <ShareButton videoId={id} />
                <SaveButton videoId={id} />
              </div>
            </div>
            <Description video={video} chapters={chapters} />
            <div className="pt-3">
              <Comments
                videoId={id}
                ownerId={channel.id}
                count={video.comment_count}
                enabled={video.comments_enabled}
              />
            </div>
          </div>
        }
        aside={
          <div className="space-y-6">
            {inPlaylist && (
              <section className="overflow-hidden rounded-xl border bg-surface">
                <div className="bg-pastel-lilac px-4 py-3">
                  <h2 className="text-lg font-bold">
                    <Link href={`/playlist/${inPlaylist.id}`} className="hover:underline">
                      {inPlaylist.title}
                    </Link>
                  </h2>
                  <p className="text-xs text-muted">
                    {position + 1} / {inPlaylist.videos.length}
                  </p>
                </div>
                <div className="max-h-96 space-y-1 overflow-y-auto p-2">
                  {inPlaylist.videos.map((item) => (
                    <VideoRow
                      key={item.id}
                      video={item}
                      size="compact"
                      active={item.id === id}
                      href={watchPath(item.id, { list: inPlaylist.id })}
                    />
                  ))}
                </div>
              </section>
            )}
            <section>
              <h2 className="sr-only">À suivre</h2>
              <div className="space-y-2">
                {related.map((item) => (
                  <VideoRow key={item.id} video={item} size="compact" />
                ))}
                {related.length === 0 && (
                  <p className="text-muted">Aucune autre vidéo pour l&apos;instant.</p>
                )}
              </div>
            </section>
          </div>
        }
      />
    </WatchProvider>
  );
}

async function loadStoryboard({ storyboard: board, media_prefix: prefix }: VideoDetail) {
  if (!board || !prefix) return null;
  const paths = Array.from({ length: board.sheets }, (_, i) => `${prefix}/storyboard-${i}.webp`);
  const signed = await signMedia(paths);
  const urls = paths.map((path) => signed.get(path)).filter((url) => url !== undefined);
  // Sans ses planches, l'aperçu disparaît mais la vidéo reste lisible.
  return urls.length === paths.length ? { board, urls } : null;
}

function NotReady({ id }: { id: string }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <EyeOff className="mb-4 size-10 text-muted" strokeWidth={1.5} aria-hidden="true" />
      <h1 className="text-xl font-bold">Cette vidéo n&apos;est pas encore prête</h1>
      <p className="mt-2 mb-6 text-muted">
        Tu pourras la regarder dès que son traitement sera terminé.
      </p>
      <Link href={`/studio/videos/${id}`} className={buttonClass({ variant: 'primary' })}>
        Suivre le traitement
      </Link>
    </div>
  );
}

/** Données structurées pour les moteurs de recherche. */
function VideoJsonLd({ video }: { video: VideoDetail }) {
  if (video.visibility !== 'public') return null;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description || video.title,
    thumbnailUrl: video.thumbnail_path && thumbnailUrl(video.thumbnail_path, 'lg'),
    uploadDate: video.published_at,
    duration: `PT${Math.round(video.duration_seconds ?? 0)}S`,
    url: env.siteUrl + watchPath(video.id),
    author: { '@type': 'Person', name: video.channel.display_name },
    interactionStatistic: {
      '@type': 'InteractionCounter',
      interactionType: { '@type': 'WatchAction' },
      userInteractionCount: video.view_count,
    },
  };
  // Échapper « < » empêche un titre contenant </script> de sortir de la balise.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
