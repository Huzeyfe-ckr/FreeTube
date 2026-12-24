'use client';

import { BUCKETS, VIDEO_EXTENSIONS } from '@freetube/shared';
import { CloudUpload, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { Upload } from 'tus-js-client';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { env } from '@/lib/env';
import { formatBytes } from '@/lib/format';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { Category, VideoRow } from '@/lib/types';
import { ProcessingPanel } from './processing-panel';
import { ProgressBar } from './status-badge';
import { VideoForm } from './video-form';

type Transfer = { sent: number; total: number; state: 'sending' | 'paused' | 'failed' | 'done' };

const MAX_BYTES = env.maxUploadMb * 1024 * 1024;

async function accessToken() {
  // getSession() renouvelle le jeton s'il a expiré pendant un long envoi.
  const { data } = await supabaseBrowser().auth.getSession();
  if (!data.session) throw new Error('Ta session a expiré. Reconnecte-toi pour continuer.');
  return data.session.access_token;
}

export function UploadFlow({ categories }: { categories: Category[] }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useRef<Upload | null>(null);
  const [video, setVideo] = useState<VideoRow | null>(null);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [starting, setStarting] = useState(false);
  const [dragging, setDragging] = useState(false);

  const inFlight = transfer !== null && transfer.state !== 'done';
  useEffect(() => {
    if (!inFlight) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [inFlight]);
  useEffect(() => () => void upload.current?.abort(), []);

  async function finalize(videoId: string) {
    const supabase = supabaseBrowser();
    const { error } = await supabase.rpc('finalize_upload', { p_video_id: videoId });
    if (error) {
      toast.error("L'envoi est terminé, mais le traitement n'a pas démarré. Réessaie.");
      setTransfer((old) => old && { ...old, state: 'failed' });
      return;
    }
    const { data } = await supabase.from('videos').select('*').eq('id', videoId).single();
    if (data) setVideo(data);
    setTransfer((old) => old && { ...old, state: 'done' });
  }

  async function start(file: File) {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!VIDEO_EXTENSIONS.includes(extension)) {
      return toast.error(
        `Format non pris en charge. Choisis un fichier ${VIDEO_EXTENSIONS.slice(0, 4).join(', ')}…`,
      );
    }
    if (file.size > MAX_BYTES) {
      return toast.error(
        `Ce fichier fait ${formatBytes(file.size)}. La limite est de ${formatBytes(MAX_BYTES)}.`,
      );
    }

    setStarting(true);
    try {
      const supabase = supabaseBrowser();
      const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      const created = await supabase
        .rpc('create_upload', { p_title: title, p_extension: extension })
        .single();
      if (created.error) {
        throw new Error(
          created.error.message === 'upload_quota_exceeded'
            ? 'Tu as atteint la limite de 20 vidéos par jour.'
            : "L'envoi n'a pas pu démarrer. Réessaie.",
        );
      }
      const { video_id, source_path } = created.data;
      const { data: row, error } = await supabase
        .from('videos')
        .select('*')
        .eq('id', video_id)
        .single();
      if (error) throw new Error("L'envoi n'a pas pu démarrer. Réessaie.");

      // Envoi direct du navigateur vers le stockage, par morceaux (protocole TUS) :
      // une coupure réseau reprend au dernier morceau reçu, pas au début.
      const { Upload } = await import('tus-js-client');
      upload.current = new Upload(file, {
        endpoint: `${env.supabaseUrl}/storage/v1/upload/resumable`,
        chunkSize: 6 * 1024 * 1024, // Taille imposée par Supabase.
        retryDelays: [0, 2000, 5000, 10_000, 20_000, 30_000],
        uploadDataDuringCreation: true,
        storeFingerprintForResuming: false,
        headers: { apikey: env.supabaseKey },
        metadata: {
          bucketName: BUCKETS.sources,
          objectName: source_path,
          contentType: file.type.startsWith('video/') ? file.type : 'video/mp4',
        },
        async onBeforeRequest(request) {
          request.setHeader('Authorization', `Bearer ${await accessToken()}`);
        },
        onProgress: (sent, total) => setTransfer({ sent, total, state: 'sending' }),
        onError: () => {
          setTransfer((old) => old && { ...old, state: 'failed' });
          toast.error("L'envoi s'est interrompu. Vérifie ta connexion, puis reprends.");
        },
        onSuccess: () => void finalize(video_id),
      });
      setVideo(row);
      setTransfer({ sent: 0, total: file.size, state: 'sending' });
      upload.current.start();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setStarting(false);
    }
  }

  if (!video || !transfer) {
    return (
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) void start(file);
        }}
        className={cx(
          'flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-20 text-center transition-colors',
          dragging ? 'border-link bg-pastel-pink' : 'bg-surface',
        )}
      >
        <span className="mb-6 grid size-32 place-items-center rounded-full bg-pastel-lilac">
          <CloudUpload className="size-14" strokeWidth={1.4} aria-hidden="true" />
        </span>
        <p className="text-xl font-medium">Dépose ta vidéo ici</p>
        <p className="mt-2 mb-6 text-muted">
          MP4, MOV, WebM ou MKV, {formatBytes(MAX_BYTES)} maximum. Elle reste privée tant que tu ne
          la publies pas.
        </p>
        <Button variant="primary" loading={starting} onClick={() => input.current?.click()}>
          Choisir un fichier
        </Button>
        <input
          ref={input}
          type="file"
          accept={['video/*', ...VIDEO_EXTENSIONS.map((ext) => `.${ext}`)].join(',')}
          hidden
          data-testid="video-file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void start(file);
          }}
        />
      </div>
    );
  }

  const percent = transfer.total ? (transfer.sent / transfer.total) * 100 : 0;
  const complete = transfer.sent >= transfer.total;
  return (
    <>
      {transfer.state === 'done' ? (
        <ProcessingPanel video={video} />
      ) : (
        <div className="mb-8 rounded-xl border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">
                {
                  {
                    sending: 'Envoi en cours',
                    paused: 'Envoi en pause',
                    failed: 'Envoi interrompu',
                  }[transfer.state]
                }
              </p>
              <p className="text-sm text-muted tabular-nums">
                {formatBytes(transfer.sent)} sur {formatBytes(transfer.total)} ·{' '}
                {Math.floor(percent)} %
              </p>
            </div>
            {transfer.state === 'sending' ? (
              <Button
                disabled={complete}
                onClick={async () => {
                  await upload.current?.abort();
                  setTransfer({ ...transfer, state: 'paused' });
                }}
              >
                <Pause className="size-4" aria-hidden="true" /> Pause
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setTransfer({ ...transfer, state: 'sending' });
                  if (complete) void finalize(video.id);
                  else upload.current?.start();
                }}
              >
                <Play className="size-4" aria-hidden="true" /> Reprendre
              </Button>
            )}
          </div>
          <ProgressBar value={percent} label="Envoi du fichier" />
          <p className="mt-3 text-sm text-muted">
            Garde cette page ouverte. En attendant, complète les informations.
          </p>
        </div>
      )}
      <VideoForm video={video} categories={categories} />
    </>
  );
}
