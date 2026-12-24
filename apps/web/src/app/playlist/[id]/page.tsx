import { ListVideo, Play, Trash2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { EditPlaylistButton, RemoveButton } from '@/components/library/playlist-actions';
import { PlaylistLayout } from '@/components/library/playlist-layout';
import { EmptyState } from '@/components/page';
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
    <PlaylistLayout
      title={playlist.title}
      cover={videos[0]?.thumbnail_path}
      description={playlist.description}
      meta={
        <>
          <Link href={channelPath(owner.handle)} className="flex w-fit items-center gap-2">
            <Avatar name={owner.display_name} path={owner.avatar_path} className="size-6 text-xs" />
            <span className="font-medium">{owner.display_name}</span>
          </Link>
          <p className="mt-2 text-xs text-muted">
            {playlist.visibility === 'public' ? 'Publique' : 'Privée'} · {videos.length}{' '}
            {videos.length < 2 ? 'vidéo' : 'vidéos'}
          </p>
        </>
      }
      actions={
        <>
          {videos[0] && (
            <Link
              href={watchPath(videos[0].id, { list: id })}
              className={buttonClass({ variant: 'primary' })}
            >
              <Play className="size-5 fill-current" aria-hidden="true" /> Tout lire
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
        </>
      }
    >
      {videos.length === 0 ? (
        <EmptyState icon={ListVideo} title="Cette playlist est vide">
          {isOwner
            ? 'Sous une vidéo, choisis « Enregistrer » pour l’ajouter ici.'
            : 'Son auteur n’y a pas encore ajouté de vidéo.'}
        </EmptyState>
      ) : (
        <ol className="space-y-1">
          {videos.map((video, index) => (
            <li key={video.id} className="flex items-center gap-2 rounded-xl p-2 hover:bg-raised">
              <span className="w-6 text-center text-sm text-muted tabular-nums max-sm:hidden">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <VideoRow
                  video={video}
                  size="list"
                  href={watchPath(video.id, { list: id })}
                  action={
                    isOwner && (
                      <RemoveButton videoId={video.id} title={video.title} playlistId={id} />
                    )
                  }
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </PlaylistLayout>
  );
}
