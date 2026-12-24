import { ListVideo, Play, Trash2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EditPlaylistButton, RemoveButton } from '@/components/library/playlist-actions';
import { EmptyState, Page } from '@/components/page';
import { buttonClass } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { VideoRow } from '@/components/video/video-card';
import { deletePlaylist } from '@/lib/actions/library';
import { getPlaylist } from '@/lib/queries';
import { getViewer } from '@/lib/session';
import { channelPath, watchPath } from '@/lib/urls';

export async function generateMetadata({ params }: PageProps<'/playlist/[id]'>): Promise<Metadata> {
  const playlist = await getPlaylist((await params).id);
  return {
    title: playlist?.title ?? 'Playlist introuvable',
    robots: playlist?.visibility === 'public' ? undefined : { index: false },
  };
}

export default async function PlaylistPage({ params }: PageProps<'/playlist/[id]'>) {
  const { id } = await params;
  const [playlist, viewer] = await Promise.all([getPlaylist(id), getViewer()]);
  if (!playlist) notFound();
  const { videos, owner } = playlist;
  const isOwner = viewer?.id === owner.id;
  const editable = isOwner && playlist.kind === 'custom';

  return (
    <Page className="max-w-5xl">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">{playlist.title}</h1>
        <p className="mt-1 text-muted">
          <Link
            href={channelPath(owner.handle)}
            className="font-semibold text-ink underline underline-offset-3"
          >
            {owner.display_name}
          </Link>{' '}
          · {videos.length} {videos.length < 2 ? 'vidéo' : 'vidéos'} ·{' '}
          {playlist.visibility === 'public' ? 'Publique' : 'Privée'}
        </p>
        {playlist.description && (
          <p className="mt-3 max-w-prose whitespace-pre-line">{playlist.description}</p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {videos[0] && (
            <Link
              href={watchPath(videos[0].id, { list: id })}
              className={buttonClass({ variant: 'primary' })}
            >
              <Play className="size-4 fill-current" aria-hidden="true" /> Tout lire
            </Link>
          )}
          {editable && (
            <>
              <EditPlaylistButton playlist={playlist} />
              <ConfirmButton
                title="Supprimer cette playlist ?"
                description={`« ${playlist.title} » sera supprimée. Les vidéos, elles, restent en ligne.`}
                confirm="Supprimer"
                action={deletePlaylist.bind(null, id)}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Supprimer
              </ConfirmButton>
            </>
          )}
        </div>
      </header>

      {videos.length === 0 ? (
        <EmptyState icon={ListVideo} title="Cette playlist est vide">
          {isOwner
            ? 'Sous une vidéo, choisis « Enregistrer » pour l’ajouter ici.'
            : 'Son auteur n’y a pas encore ajouté de vidéo.'}
        </EmptyState>
      ) : (
        <ol className="space-y-6">
          {videos.map((video) => (
            <li key={video.id} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <VideoRow video={video} href={watchPath(video.id, { list: id })} />
              </div>
              {isOwner && <RemoveButton videoId={video.id} title={video.title} playlistId={id} />}
            </li>
          ))}
        </ol>
      )}
    </Page>
  );
}
