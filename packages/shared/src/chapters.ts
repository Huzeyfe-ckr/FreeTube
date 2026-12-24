export type Chapter = { start: number; title: string };

const TIMESTAMP = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/;

export function timestampToSeconds(value: string): number | null {
  const match = value.match(new RegExp(`^${TIMESTAMP.source}$`));
  if (!match) return null;
  const [, h = '0', m = '0', s = '0'] = match;
  if (Number(s) > 59) return null;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/**
 * Lit les chapitres dans une description, un par ligne : « 01:30 Le montage ».
 * Comme une description peut citer un horaire par hasard, on n'active les chapitres
 * que s'il y en a au moins deux, que le premier commence à 0 et qu'ils sont croissants.
 */
export function parseChapters(description: string, duration: number): Chapter[] {
  const chapters: Chapter[] = [];
  for (const line of description.split('\n')) {
    const match = line.trim().match(new RegExp(`^\\(?(${TIMESTAMP.source})\\)?[\\s\\-–—:]+(.+)$`));
    if (!match) continue;
    const start = timestampToSeconds(match[1] ?? '');
    const title = match.at(-1)?.trim();
    if (start === null || !title || start >= duration) continue;
    chapters.push({ start, title });
  }
  const increasing = chapters.every((c, i) => i === 0 || c.start > (chapters[i - 1]?.start ?? 0));
  return chapters.length >= 2 && chapters[0]?.start === 0 && increasing ? chapters : [];
}
