import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Database } from '@freetube/shared';
import { createClient } from '@supabase/supabase-js';
import { pino } from 'pino';
import { config } from './config.ts';
import { InvalidMediaError, JobAbortedError } from './errors.ts';
import { purge, removeSource, transcode, type Job } from './jobs.ts';
import type { Client } from './storage.ts';

const log = pino({ level: config.LOG_LEVEL, base: { worker: config.WORKER_ID } });
const db: Client = createClient<Database>(config.SUPABASE_URL, config.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const HEALTH_FILE = '/tmp/worker-alive';
const HEARTBEAT_MS = 2000;
const CLEANUP_INTERVAL_MS = 3600_000;

const shutdown = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    log.info({ signal }, 'arrêt demandé');
    shutdown.abort();
  });
}

async function claim(): Promise<Job | null> {
  const { data, error } = await db.rpc('claim_video_job', {
    p_worker: config.WORKER_ID,
    p_lease_seconds: config.LEASE_SECONDS,
  });
  if (error) throw new Error(`claim_video_job : ${error.message}`);
  return data[0] ?? null;
}

async function processJob(job: Job) {
  const jobLog = log.child({
    job: job.id,
    kind: job.kind,
    video: job.video_id,
    attempt: job.attempts,
  });
  const started = Date.now();
  const lost = new AbortController();
  const signal = AbortSignal.any([shutdown.signal, lost.signal]);
  let percent = 0;

  // Le battement prolonge le bail et publie l'avancement. Si la base répond que le job
  // n'est plus à nous (vidéo supprimée, par exemple), on arrête ffmpeg immédiatement.
  const heartbeat = setInterval(async () => {
    const { data, error } = await db.rpc('heartbeat_video_job', {
      p_job_id: job.id,
      p_worker: config.WORKER_ID,
      p_progress: job.kind === 'transcode' ? Math.round(percent) : undefined,
      p_lease_seconds: config.LEASE_SECONDS,
    });
    if (error) jobLog.warn({ error: error.message }, 'battement en échec');
    else if (data === false) lost.abort();
    await markAlive();
  }, HEARTBEAT_MS);

  try {
    jobLog.info('job démarré');
    const context = { db, log: jobLog, signal, report: (value: number) => (percent = value) };
    const result =
      job.kind === 'transcode' ? await transcode(job, context) : await purge(job, context);

    const { data: accepted, error } = await db.rpc('complete_video_job', {
      p_job_id: job.id,
      p_worker: config.WORKER_ID,
      p_result: result ?? undefined,
    });
    if (error) throw new Error(`complete_video_job : ${error.message}`);
    if (!accepted) throw new JobAbortedError('bail perdu avant la fin');

    if (job.kind === 'transcode' && !config.KEEP_SOURCE) await removeSource(db, job.video_id);
    jobLog.info({ seconds: Math.round((Date.now() - started) / 1000) }, 'job terminé');
  } catch (error) {
    if (shutdown.signal.aborted) {
      await db.rpc('release_video_job', { p_job_id: job.id, p_worker: config.WORKER_ID });
      jobLog.info('job rendu à la file');
      return;
    }
    if (error instanceof JobAbortedError || lost.signal.aborted) {
      jobLog.warn('job abandonné : il ne nous appartient plus');
      return;
    }
    const invalid = error instanceof InvalidMediaError;
    const { data: outcome } = await db.rpc('fail_video_job', {
      p_job_id: job.id,
      p_worker: config.WORKER_ID,
      p_error: String(error),
      p_user_message: invalid
        ? error.userMessage
        : 'Le traitement a échoué. Réessaie, ou exporte ta vidéo dans un autre format.',
      p_retry: !invalid,
    });
    jobLog.error({ err: error, outcome }, 'job en échec');
  } finally {
    clearInterval(heartbeat);
  }
}

async function markAlive() {
  await writeFile(HEALTH_FILE, String(Date.now())).catch(() => undefined);
}

let lastCleanup = 0;
async function cleanup() {
  if (Date.now() - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = Date.now();
  const { data, error } = await db.rpc('delete_abandoned_uploads');
  if (error) log.warn({ error: error.message }, 'nettoyage en échec');
  else if (data) log.info({ deleted: data }, 'uploads abandonnés supprimés');
}

log.info({ poll: config.POLL_INTERVAL_MS }, 'worker prêt');
while (!shutdown.signal.aborted) {
  let job: Job | null = null;
  try {
    await markAlive();
    await cleanup();
    job = await claim();
  } catch (error) {
    // Base injoignable : on patiente et on réessaie, sans faire tomber le conteneur.
    log.warn({ err: error }, 'file inaccessible');
  }
  if (job) await processJob(job);
  else
    await sleep(config.POLL_INTERVAL_MS, undefined, { signal: shutdown.signal }).catch(
      () => undefined,
    );
}
log.info('worker arrêté');
