import os from 'node:os';
import { z } from 'zod';

const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SECRET_KEY: z.string().min(1),
  WORKER_ID: z.string().default(`${os.hostname()}-${process.pid}`),
  WORK_DIR: z.string().default(`${os.tmpdir()}/freetube`),
  POLL_INTERVAL_MS: z.coerce.number().int().min(200).default(2000),
  LEASE_SECONDS: z.coerce.number().int().min(15).default(60),
  /** Durée maximale acceptée, pour borner le coût d'une vidéo. */
  MAX_DURATION_SECONDS: z.coerce
    .number()
    .int()
    .default(2 * 3600),
  /** Threads x264. 0 laisse ffmpeg prendre tous les cœurs. */
  FFMPEG_THREADS: z.coerce.number().int().min(0).default(0),
  /** Conserver le fichier original après transcodage (utile pour réencoder plus tard). */
  KEEP_SOURCE: z.stringbool().default(false),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Configuration invalide :\n' + z.prettifyError(parsed.error));
  process.exit(1);
}
export const config = parsed.data;
