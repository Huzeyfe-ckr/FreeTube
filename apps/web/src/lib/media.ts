import 'server-only';
import { BUCKETS } from '@freetube/shared';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/server';

/** Assez long pour regarder la vidéo la plus longue, pauses comprises. */
const EXPIRES_IN = 6 * 3600;
const BATCH = 500;

/**
 * Signe des fichiers du bucket privé `media`. Les signatures sont créées avec l'adresse
 * interne de Supabase, puis réécrites avec l'adresse publique que verra le navigateur.
 */
export async function signMedia(paths: string[]): Promise<Map<string, string>> {
  const storage = supabaseAdmin().storage.from(BUCKETS.media);
  const batches: string[][] = [];
  for (let i = 0; i < paths.length; i += BATCH) batches.push(paths.slice(i, i + BATCH));

  const signed = new Map<string, string>();
  const results = await Promise.all(
    batches.map((batch) => storage.createSignedUrls(batch, EXPIRES_IN)),
  );
  for (const { data, error } of results) {
    if (error) throw error;
    for (const { path, signedUrl } of data) {
      if (!path || !signedUrl) continue;
      const { pathname, search } = new URL(signedUrl);
      signed.set(path, `${env.supabaseUrl}${pathname}${search}`);
    }
  }
  return signed;
}

export async function downloadManifest(path: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin().storage.from(BUCKETS.media).download(path);
  return error ? null : data.text();
}
