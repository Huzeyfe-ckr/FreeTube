import { spawn } from 'node:child_process';
import path from 'node:path';
import type { Storyboard } from '@freetube/shared';
import { z } from 'zod';
import { InvalidMediaError, JobAbortedError } from './errors.ts';
import type { Variant } from './ladder.ts';

const SEGMENT_SECONDS = 4;

type RunOptions = { signal: AbortSignal; onStdout?: (chunk: string) => void; cwd?: string };

/** Lance un binaire sans shell : les noms de fichiers ne sont jamais interprétés. */
function run(command: string, args: string[], { signal, onStdout, cwd }: RunOptions) {
  return new Promise<string>((resolve, reject) => {
    if (signal.aborted) return reject(new JobAbortedError('annulé'));
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';

    const abort = () => child.kill('SIGKILL');
    signal.addEventListener('abort', abort, { once: true });

    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      if (onStdout) onStdout(chunk);
      else stdout += chunk;
    });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      stderr = (stderr + chunk).slice(-4000);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      signal.removeEventListener('abort', abort);
      if (signal.aborted) reject(new JobAbortedError('annulé'));
      else if (code === 0) resolve(stdout);
      else reject(new Error(`${command} a échoué (code ${code}) : ${stderr.trim()}`));
    });
  });
}

const probeSchema = z.object({
  format: z.object({ duration: z.coerce.number().optional() }),
  streams: z.array(
    z.object({
      codec_type: z.string().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
      duration: z.coerce.number().optional(),
      avg_frame_rate: z.string().optional(),
      disposition: z.object({ attached_pic: z.number().optional() }).optional(),
      side_data_list: z.array(z.object({ rotation: z.number().optional() })).optional(),
    }),
  ),
});

export type SourceInfo = {
  duration: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
};

export async function probe(
  file: string,
  maxDuration: number,
  signal: AbortSignal,
): Promise<SourceInfo> {
  const args = ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file];
  const output = await run('ffprobe', args, { signal }).catch((error: unknown) => {
    if (error instanceof JobAbortedError) throw error;
    throw new InvalidMediaError("Ce fichier n'est pas une vidéo lisible.", String(error));
  });

  const data = probeSchema.parse(JSON.parse(output));
  // Une pochette d'album dans un MP3 est déclarée comme un flux vidéo : on l'écarte.
  const video = data.streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video?.width || !video.height) {
    throw new InvalidMediaError('Ce fichier ne contient pas de piste vidéo.');
  }

  const duration = data.format.duration ?? video.duration ?? 0;
  if (duration < 0.5) throw new InvalidMediaError('Cette vidéo est trop courte.');
  if (duration > maxDuration) {
    throw new InvalidMediaError(`Cette vidéo dépasse ${Math.round(maxDuration / 60)} minutes.`);
  }

  // Un téléphone filme en paysage et note la rotation : ffmpeg l'applique au décodage.
  const rotation = video.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0;
  const rotated = Math.abs(rotation) % 180 === 90;
  const [num = 30, den = 1] = (video.avg_frame_rate ?? '30/1').split('/').map(Number);
  const fps = num > 0 && den > 0 ? num / den : 30;

  return {
    duration,
    width: rotated ? video.height : video.width,
    height: rotated ? video.width : video.height,
    fps,
    hasAudio: data.streams.some((s) => s.codec_type === 'audio'),
  };
}

/** Arguments ffmpeg pour encoder toutes les qualités en une passe de décodage. */
export function hlsArgs(
  input: string,
  info: SourceInfo,
  variants: Variant[],
  threads: number,
): string[] {
  const fps = Math.min(info.fps, 60);
  const labels = variants.map((_, i) => `[s${i}]`).join('');
  const filters = [
    `[0:v:0]fps=${fps.toFixed(3)},split=${variants.length}${labels}`,
    ...variants.map(
      (v, i) => `[s${i}]scale=${v.width}:${v.height}:flags=bicubic,setsar=1,format=yuv420p[v${i}]`,
    ),
  ];

  const args = ['-hide_banner', '-nostdin', '-y', '-progress', 'pipe:1', '-nostats', '-i', input];
  args.push('-filter_complex', filters.join(';'));

  variants.forEach((v, i) => {
    args.push('-map', `[v${i}]`);
    args.push(`-b:v:${i}`, `${v.videoKbps}k`);
    args.push(`-maxrate:v:${i}`, `${Math.round(v.videoKbps * 1.2)}k`);
    args.push(`-bufsize:v:${i}`, `${v.videoKbps * 2}k`);
  });
  if (info.hasAudio) {
    variants.forEach((v, i) => args.push('-map', '0:a:0', `-b:a:${i}`, `${v.audioKbps}k`));
    args.push('-c:a', 'aac', '-ar', '48000', '-ac', '2');
  }

  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-profile:v',
    'high',
    '-threads',
    String(threads),
  );
  // Images clés alignées sur les segments dans toutes les qualités, sinon le lecteur
  // ne peut pas passer de l'une à l'autre sans saccade.
  args.push('-force_key_frames', `expr:gte(t,n_forced*${SEGMENT_SECONDS})`, '-sc_threshold', '0');
  args.push('-map_metadata', '-1'); // Retire notamment la position GPS des vidéos de téléphone.

  const streamMap = variants
    .map((v, i) => (info.hasAudio ? `v:${i},a:${i},name:${v.name}` : `v:${i},name:${v.name}`))
    .join(' ');
  args.push(
    ...['-f', 'hls', '-hls_time', String(SEGMENT_SECONDS), '-hls_playlist_type', 'vod'],
    ...['-hls_flags', 'independent_segments', '-hls_segment_type', 'mpegts'],
    ...['-hls_segment_filename', '%v/seg-%04d.ts', '-master_pl_name', 'master.m3u8'],
    ...['-var_stream_map', streamMap, '%v/index.m3u8'],
  );
  return args;
}

/** Extrait l'instant courant (en secondes) du flux `-progress` de ffmpeg. */
export function parseProgress(chunk: string): number | null {
  const last = [...chunk.matchAll(/^out_time_us=(\d+)/gm)].at(-1);
  return last ? Number(last[1]) / 1_000_000 : null;
}

export async function transcodeHls(options: {
  input: string;
  outDir: string;
  info: SourceInfo;
  variants: Variant[];
  threads: number;
  signal: AbortSignal;
  onProgress: (ratio: number) => void;
}) {
  const { input, outDir, info, variants, threads, signal, onProgress } = options;
  await run('ffmpeg', hlsArgs(input, info, variants, threads), {
    signal,
    cwd: outDir,
    onStdout: (chunk) => {
      const seconds = parseProgress(chunk);
      if (seconds !== null) onProgress(Math.min(seconds / info.duration, 1));
    },
  });
}

const quiet = ['-hide_banner', '-nostdin', '-y', '-v', 'error'];

/** Trois images fixes, chacune en 1280 px et 480 px de large. */
export async function extractThumbnails(
  input: string,
  outDir: string,
  duration: number,
  signal: AbortSignal,
) {
  const names = ['thumb-1', 'thumb-2', 'thumb-3'];
  const positions = [0.5, 0.2, 0.8];
  await Promise.all(
    names.map((name, i) =>
      run(
        'ffmpeg',
        [
          ...quiet,
          ...['-ss', (duration * positions[i]!).toFixed(2), '-i', input],
          '-filter_complex',
          // Une vidéo verticale est centrée sur un fond flou pour garder des vignettes 16:9.
          '[0:v:0]split[a][b];' +
            '[a]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=24[bg];' +
            '[b]scale=1280:720:force_original_aspect_ratio=decrease[fg];' +
            '[bg][fg]overlay=(W-w)/2:(H-h)/2,split[lg][m];[m]scale=480:-2[sm]',
          ...[
            '-map',
            '[lg]',
            '-frames:v',
            '1',
            '-quality',
            '80',
            path.join(outDir, `${name}-lg.webp`),
          ],
          ...[
            '-map',
            '[sm]',
            '-frames:v',
            '1',
            '-quality',
            '75',
            path.join(outDir, `${name}-sm.webp`),
          ],
        ],
        { signal },
      ),
    ),
  );
  return names;
}

export async function createStoryboard(
  input: string,
  outDir: string,
  board: Storyboard,
  signal: AbortSignal,
) {
  await run(
    'ffmpeg',
    [
      ...quiet,
      ...['-skip_frame', 'noref', '-i', input, '-an'],
      '-vf',
      `fps=1/${board.interval},scale=${board.tile_width}:${board.tile_height},tile=${board.columns}x${board.rows}`,
      ...['-frames:v', String(board.sheets), '-quality', '60', '-start_number', '0'],
      path.join(outDir, 'storyboard-%d.webp'),
    ],
    { signal },
  );
}

/** Extrait muet de 4 secondes, joué au survol d'une vignette. */
export async function createPreview(
  input: string,
  file: string,
  duration: number,
  signal: AbortSignal,
) {
  const start = duration > 12 ? duration * 0.3 : 0;
  await run(
    'ffmpeg',
    [
      ...quiet,
      ...['-ss', start.toFixed(2), '-t', '4', '-i', input, '-an'],
      '-vf',
      'fps=24,scale=480:270:force_original_aspect_ratio=increase,crop=480:270,setsar=1,format=yuv420p',
      ...['-c:v', 'libx264', '-preset', 'fast', '-crf', '30', '-map_metadata', '-1'],
      ...['-movflags', '+faststart', file],
    ],
    { signal },
  );
}
