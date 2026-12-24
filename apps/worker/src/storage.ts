import { createReadStream, createWriteStream } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { BUCKETS, type Database } from '@freetube/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { InvalidMediaError } from './errors.ts';

export type Client = SupabaseClient<Database>;

const CONTENT_TYPES: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
};

const UPLOAD_CONCURRENCY = 6;

async function retry<T>(label: string, signal: AbortSignal, task: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    signal.throwIfAborted();
    try {
      return await task();
    } catch (error) {
      if (attempt >= 4) throw new Error(`${label} : ${String(error)}`, { cause: error });
      await new Promise((resolve) => setTimeout(resolve, 250 * 3 ** attempt));
    }
  }
}

/** Télécharge l'original en flux : un fichier de 2 Go ne passe jamais en mémoire. */
export async function downloadSource(
  db: Client,
  source: string,
  target: string,
  signal: AbortSignal,
) {
  const { data, error } = await db.storage.from(BUCKETS.sources).createSignedUrl(source, 3600);
  if (error) throw new InvalidMediaError('Le fichier original est introuvable.', error.message);

  const response = await fetch(data.signedUrl, { signal });
  if (!response.ok || !response.body) throw new Error(`Téléchargement : HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body as ReadableStream), createWriteStream(target), {
    signal,
  });
}

export async function uploadDirectory(options: {
  db: Client;
  bucket: string;
  directory: string;
  prefix: string;
  signal: AbortSignal;
  onProgress?: (ratio: number) => void;
}) {
  const { db, bucket, directory, prefix, signal, onProgress } = options;
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const files = entries.filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
  const queue = [...files];
  let done = 0;

  async function next(): Promise<void> {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const current = file;
      const key = `${prefix}/${path.relative(directory, current).split(path.sep).join('/')}`;
      await retry(`Envoi de ${key}`, signal, async () => {
        const { size } = await stat(current);
        // Les segments font moins de quelques Mo ; au-delà, on passe par un flux.
        const body = size < 8_000_000 ? await readFile(current) : createReadStream(current);
        const { error } = await db.storage.from(bucket).upload(key, body, {
          contentType: CONTENT_TYPES[path.extname(current)] ?? 'application/octet-stream',
          cacheControl: '31536000',
          upsert: true,
          duplex: 'half',
        });
        if (error) throw error;
      });
      onProgress?.(++done / files.length);
    }
  }
  await Promise.all(Array.from({ length: UPLOAD_CONCURRENCY }, next));
}

/** Supprime tout ce qui se trouve sous un préfixe, sous-dossiers compris. */
export async function removePrefix(
  db: Client,
  bucket: string,
  prefix: string,
  signal: AbortSignal,
) {
  const pageSize = 100;
  for (;;) {
    signal.throwIfAborted();
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: pageSize });
    if (error) throw error;
    if (data.length === 0) return;

    // Storage renvoie les « dossiers » sans identifiant.
    const folders = data.filter((entry) => entry.id === null);
    const files = data
      .filter((entry) => entry.id !== null)
      .map((entry) => `${prefix}/${entry.name}`);
    for (const folder of folders)
      await removePrefix(db, bucket, `${prefix}/${folder.name}`, signal);
    if (files.length > 0) {
      const { error: removeError } = await db.storage.from(bucket).remove(files);
      if (removeError) throw removeError;
    }
    if (data.length < pageSize) return;
  }
}
