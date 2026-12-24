import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import {
  BUCKETS,
  transcodeResultSchema,
  type Database,
  type TranscodeResult,
} from '@freetube/shared';
import type { Logger } from 'pino';
import { config } from './config.ts';
import { InvalidMediaError } from './errors.ts';
import {
  createPreview,
  createStoryboard,
  extractThumbnails,
  probe,
  transcodeHls,
} from './ffmpeg.ts';
import { buildLadder, planStoryboard } from './ladder.ts';
import { downloadSource, removePrefix, uploadDirectory, type Client } from './storage.ts';

export type Job = Database['public']['Tables']['video_jobs']['Row'];

export type JobContext = {
  db: Client;
  log: Logger;
  signal: AbortSignal;
  /** Avancement global, de 0 à 100. Envoyé à la base avec le prochain battement. */
  report: (percent: number) => void;
};

export async function transcode(
  job: Job,
  { db, log, signal, report }: JobContext,
): Promise<TranscodeResult> {
  const { data: video, error } = await db
    .from('videos')
    .select('source_path')
    .eq('id', job.video_id)
    .maybeSingle();
  if (error) throw error;
  if (!video?.source_path) throw new InvalidMediaError('Le fichier original est introuvable.');

  const workDir = path.join(config.WORK_DIR, `job-${job.id}`);
  const source = path.join(workDir, 'source');
  const mediaDir = path.join(workDir, 'media');
  const imagesDir = path.join(workDir, 'images');

  try {
    await rm(workDir, { recursive: true, force: true });
    await Promise.all([mediaDir, imagesDir].map((dir) => mkdir(dir, { recursive: true })));

    await downloadSource(db, video.source_path, source, signal);
    report(5);

    const info = await probe(source, config.MAX_DURATION_SECONDS, signal);
    const variants = buildLadder(info.width, info.height, info.fps);
    const board = planStoryboard(info.duration, info.width, info.height);
    log.info({ info, variants: variants.map((v) => v.name) }, 'source analysée');

    await Promise.all(variants.map((v) => mkdir(path.join(mediaDir, v.name), { recursive: true })));
    const thumbnails = await extractThumbnails(source, imagesDir, info.duration, signal);
    await createPreview(source, path.join(imagesDir, 'preview.mp4'), info.duration, signal);
    await createStoryboard(source, mediaDir, board, signal);
    report(12);

    await transcodeHls({
      input: source,
      outDir: mediaDir,
      info,
      variants,
      threads: config.FFMPEG_THREADS,
      signal,
      onProgress: (ratio) => report(12 + ratio * 73),
    });

    // Un préfixe par exécution : un nouvel essai n'écrase pas des segments déjà en cache.
    const mediaPrefix = `${job.video_id}/${job.id}-${job.attempts}`;
    await uploadDirectory({
      db,
      bucket: BUCKETS.media,
      directory: mediaDir,
      prefix: mediaPrefix,
      signal,
      onProgress: (ratio) => report(85 + ratio * 13),
    });
    await uploadDirectory({
      db,
      bucket: BUCKETS.thumbnails,
      directory: imagesDir,
      prefix: mediaPrefix,
      signal,
    });

    return transcodeResultSchema.parse({
      media_prefix: mediaPrefix,
      duration_seconds: info.duration,
      width: info.width,
      height: info.height,
      renditions: variants.map(({ name, width, height, bitrate }) => ({
        name,
        width,
        height,
        bitrate,
      })),
      storyboard: board,
      preview_path: `${mediaPrefix}/preview.mp4`,
      thumbnails: thumbnails.map((name) => `${mediaPrefix}/${name}`),
    });
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

export async function removeSource(db: Client, videoId: string) {
  const { data } = await db.from('videos').select('source_path').eq('id', videoId).maybeSingle();
  if (data?.source_path) await db.storage.from(BUCKETS.sources).remove([data.source_path]);
}

/** Efface tous les fichiers d'une vidéo supprimée. */
export async function purge(job: Job, { db, signal }: JobContext) {
  await removePrefix(db, BUCKETS.media, job.video_id, signal);
  await removePrefix(db, BUCKETS.thumbnails, job.video_id, signal);

  const payload = job.payload as { source_path?: string | null };
  if (payload.source_path) {
    const { error } = await db.storage.from(BUCKETS.sources).remove([payload.source_path]);
    if (error) throw error;
  }
}
