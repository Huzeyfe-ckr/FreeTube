import type { NextRequest } from 'next/server';
import { listSegments, MANIFEST_PATH, signSegments } from '@/lib/manifest';
import { downloadManifest, signMedia } from '@/lib/media';
import { getVideo } from '@/lib/queries';

const notFound = () => new Response('Introuvable', { status: 404 });

/**
 * Sert les playlists HLS après avoir vérifié que le visiteur a le droit de voir la vidéo.
 * Seules ces playlists (quelques Ko) passent par ici : les segments, eux, sont
 * téléchargés directement depuis Supabase Storage grâce à des adresses signées.
 */
export async function GET(_: NextRequest, { params }: RouteContext<'/api/stream/[id]/[...path]'>) {
  const { id, path } = await params;
  const file = path.join('/');
  if (!MANIFEST_PATH.test(file)) return notFound();

  const video = await getVideo(id);
  if (!video?.media_prefix) return notFound();

  let playlist = await downloadManifest(`${video.media_prefix}/${file}`);
  if (playlist === null) return notFound();

  if (file !== 'master.m3u8') {
    const folder = `${video.media_prefix}/${file.slice(0, file.lastIndexOf('/'))}`;
    const segments = listSegments(playlist);
    const signed = await signMedia(segments.map((name) => `${folder}/${name}`));
    playlist = signSegments(
      playlist,
      new Map(segments.map((name) => [name, signed.get(`${folder}/${name}`) ?? ''])),
    );
  }

  return new Response(playlist, {
    headers: {
      'Content-Type': 'application/vnd.apple.mpegurl',
      // Les droits peuvent changer à tout moment : aucune copie partagée.
      'Cache-Control': 'private, no-store',
    },
  });
}
