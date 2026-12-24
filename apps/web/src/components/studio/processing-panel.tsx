'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { retryProcessing } from '@/lib/actions/videos';
import type { VideoRow } from '@/lib/types';
import { ProgressBar } from './status-badge';
import { useLiveVideo } from './use-live-video';

const STEPS: Partial<Record<VideoRow['status'], string>> = {
  queued: 'En attente d’un worker…',
  processing: 'Création des différentes qualités…',
};

/** Avancement du traitement, en direct. Disparaît quand la vidéo est prête. */
export function ProcessingPanel({ video: initial }: { video: VideoRow }) {
  const video = useLiveVideo(initial);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const wasReady = useRef(initial.status === 'ready');

  useEffect(() => {
    if (video.status === 'ready' && !wasReady.current) {
      wasReady.current = true;
      toast.success('Ta vidéo est prête');
      router.refresh(); // Fait apparaître les miniatures.
    }
  }, [video.status, router]);

  if (video.status === 'ready') return null;
  return (
    <div className="mb-8 rounded-xl border bg-surface p-5" aria-live="polite">
      {video.status === 'failed' ? (
        <>
          <p className="font-semibold text-danger">Le traitement a échoué</p>
          <p className="mt-1 mb-4 text-muted">{video.error_message}</p>
          <Button
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await retryProcessing(video.id);
                if (result.message) toast.error(result.message);
              })
            }
          >
            Relancer
          </Button>
        </>
      ) : video.status === 'uploading' ? (
        <>
          <p className="font-semibold">Le fichier n&apos;a pas été envoyé en entier</p>
          <p className="mt-1 text-muted">
            Supprime cette vidéo et recommence l&apos;envoi. Sans action, elle sera effacée après 48
            heures.
          </p>
        </>
      ) : (
        <>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <p className="font-semibold">{STEPS[video.status]}</p>
            <span className="text-muted tabular-nums">{video.processing_progress} %</span>
          </div>
          <ProgressBar value={video.processing_progress} label="Traitement de la vidéo" />
          <p className="mt-3 text-sm text-muted">
            Tu peux quitter cette page, le traitement continue.
          </p>
        </>
      )}
    </div>
  );
}
