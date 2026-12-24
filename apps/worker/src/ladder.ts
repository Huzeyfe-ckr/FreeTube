import type { Rendition, Storyboard } from '@freetube/shared';

/** Débits cibles (kbit/s) pour du contenu à 30 images/s, par définition. */
const LADDER = [
  { p: 1080, video: 4500, audio: 160 },
  { p: 720, video: 2500, audio: 128 },
  { p: 480, video: 1200, audio: 128 },
  { p: 360, video: 700, audio: 96 },
  { p: 240, video: 350, audio: 64 },
] as const;

export type Variant = Rendition & { videoKbps: number; audioKbps: number };

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

/**
 * Choisit les qualités à produire. On n'agrandit jamais la source, et la « définition »
 * est mesurée sur le petit côté : une vidéo verticale 1080×1920 est bien du 1080p.
 */
export function buildLadder(width: number, height: number, fps: number): Variant[] {
  const shortSide = Math.min(width, height);
  // Le débit augmente avec la fréquence d'images, mais moins que proportionnellement.
  const fpsFactor = fps > 35 ? 1.4 : 1;

  let steps: { p: number; video: number; audio: number }[] = LADDER.filter((s) => s.p <= shortSide);
  const floor = LADDER.at(-1)!;
  if (steps.length === 0) {
    steps = [{ ...floor, p: shortSide }];
  }

  return steps.map((step) => {
    const scale = step.p / shortSide;
    const videoKbps = Math.round(step.video * fpsFactor);
    return {
      name: `${step.p}p`,
      width: even(width * scale),
      height: even(height * scale),
      bitrate: (videoKbps + step.audio) * 1000,
      videoKbps,
      audioKbps: step.audio,
    };
  });
}

/** Au plus 200 vignettes, espacées d'au moins une seconde. */
export function planStoryboard(duration: number, width: number, height: number): Storyboard {
  const columns = 10;
  const rows = 10;
  const interval = Math.max(1, Math.ceil(duration / 200));
  const count = Math.max(1, Math.ceil(duration / interval));
  const portrait = height > width;
  return {
    interval,
    columns,
    rows,
    tile_width: portrait ? even((160 * width) / height) : 160,
    tile_height: portrait ? 160 : even((160 * height) / width),
    sheets: Math.ceil(count / (columns * rows)),
  };
}
