/** Chemins acceptés par la route de streaming ; tout le reste est refusé. */
export const MANIFEST_PATH = /^(?:master|\d{2,4}p\/index)\.m3u8$/;

const isSegment = (line: string) => line !== '' && !line.startsWith('#');

/** Noms des segments cités par une playlist HLS, dans l'ordre. */
export const listSegments = (playlist: string) =>
  playlist
    .split('\n')
    .map((line) => line.trim())
    .filter(isSegment);

/** Remplace chaque segment par son adresse signée. */
export function signSegments(playlist: string, signed: Map<string, string>) {
  return playlist
    .split('\n')
    .map((raw) => {
      const line = raw.trim();
      if (!isSegment(line)) return line;
      const url = signed.get(line);
      if (!url) throw new Error(`Segment sans signature : ${line}`);
      return url;
    })
    .join('\n');
}
