import { z } from 'zod';

/** Buckets Supabase Storage. Leur configuration est dans la migration `access`. */
export const BUCKETS = {
  sources: 'sources',
  media: 'media',
  thumbnails: 'thumbnails',
  avatars: 'avatars',
} as const;

/** Une qualité du flux adaptatif, telle que le worker l'enregistre en base. */
export const renditionSchema = z.object({
  name: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  bitrate: z.number().int(),
});
export type Rendition = z.infer<typeof renditionSchema>;

/**
 * Planche de vignettes affichée au survol de la barre de lecture.
 * Les images `storyboard-0.webp`, `storyboard-1.webp`… contiennent chacune
 * `columns × rows` vignettes, espacées de `interval` secondes.
 */
export const storyboardSchema = z.object({
  interval: z.number().positive(),
  columns: z.number().int().positive(),
  rows: z.number().int().positive(),
  tile_width: z.number().int().positive(),
  tile_height: z.number().int().positive(),
  sheets: z.number().int().positive(),
});
export type Storyboard = z.infer<typeof storyboardSchema>;

/** Résultat d'un transcodage, consommé par la fonction SQL `complete_video_job`. */
export const transcodeResultSchema = z.object({
  media_prefix: z.string(),
  duration_seconds: z.number().positive(),
  width: z.number().int(),
  height: z.number().int(),
  renditions: z.array(renditionSchema).min(1),
  storyboard: storyboardSchema,
  preview_path: z.string(),
  /** Chemins sans suffixe : ajouter `-lg.webp` (1280 px) ou `-sm.webp` (480 px). */
  thumbnails: z.array(z.string()).min(1),
});
export type TranscodeResult = z.infer<typeof transcodeResultSchema>;

/** Vignette à afficher pour un instant donné : numéro de planche et position en pixels. */
export function storyboardTile(board: Storyboard, seconds: number) {
  const perSheet = board.columns * board.rows;
  const last = board.sheets * perSheet - 1;
  const index = Math.min(Math.max(Math.floor(seconds / board.interval), 0), last);
  const inSheet = index % perSheet;
  return {
    sheet: Math.floor(index / perSheet),
    x: (inSheet % board.columns) * board.tile_width,
    y: Math.floor(inSheet / board.columns) * board.tile_height,
  };
}
