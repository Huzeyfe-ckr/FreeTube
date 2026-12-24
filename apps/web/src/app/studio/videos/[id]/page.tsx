import { Play, Trash2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Page, PageTitle } from '@/components/page';
import { ProcessingPanel } from '@/components/studio/processing-panel';
import { StatTiles } from '@/components/studio/stat-tiles';
import { ThumbnailPicker } from '@/components/studio/thumbnail-picker';
import { VideoForm } from '@/components/studio/video-form';
import { ViewsChart } from '@/components/studio/views-chart';
import { buttonClass } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { deleteVideo } from '@/lib/actions/videos';
import { getCategories, getOwnVideo, getStudioOverview } from '@/lib/queries';
import { requireViewer } from '@/lib/session';
import { watchPath } from '@/lib/urls';

export const metadata: Metadata = { title: 'Modifier la vidéo' };

export default async function EditVideoPage({ params }: PageProps<'/studio/videos/[id]'>) {
  const { id } = await params;
  const viewer = await requireViewer(`/studio/videos/${id}`);
  const video = await getOwnVideo(viewer.id, id);
  if (!video) notFound();
  const [categories, overview] = await Promise.all([getCategories(), getStudioOverview(id)]);
  const ready = video.status === 'ready';

  return (
    <Page className="max-w-4xl">
      <PageTitle
        action={
          ready && (
            <Link href={watchPath(id)} className={buttonClass()}>
              <Play className="size-4" aria-hidden="true" /> Regarder
            </Link>
          )
        }
      >
        Modifier la vidéo
      </PageTitle>

      {/* La clé remonte le panneau quand « Relancer » change l'état côté serveur. */}
      <ProcessingPanel key={video.status} video={video} />

      <div className="space-y-8">
        {ready && <ThumbnailPicker key={video.thumbnail_candidates.join()} video={video} />}
        <VideoForm video={video} categories={categories} />
        {ready && (
          <section className="space-y-5 border-t pt-8">
            <h2 className="text-xl font-bold">Statistiques</h2>
            <StatTiles
              stats={[
                { label: 'Vues', value: video.view_count },
                { label: "J'aime", value: video.like_count },
                { label: "Je n'aime pas", value: video.dislike_count },
                { label: 'Commentaires', value: video.comment_count },
              ]}
            />
            <ViewsChart series={overview.series} />
          </section>
        )}
        <section className="border-t pt-8">
          <h2 className="text-xl font-bold">Supprimer la vidéo</h2>
          <p className="mt-1 mb-4 text-muted">
            Ses fichiers, ses commentaires et ses statistiques seront effacés.
          </p>
          <ConfirmButton
            variant="danger"
            title="Supprimer cette vidéo ?"
            description={`« ${video.title} » sera effacée définitivement, avec ses commentaires et ses statistiques.`}
            confirm="Supprimer"
            action={deleteVideo.bind(null, id)}
          >
            <Trash2 className="size-4" aria-hidden="true" /> Supprimer
          </ConfirmButton>
        </section>
      </div>
    </Page>
  );
}
