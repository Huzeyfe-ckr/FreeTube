import { z } from 'zod';

export const visibilitySchema = z.enum(['public', 'unlisted', 'private']);
export type Visibility = z.infer<typeof visibilitySchema>;

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/, '3 à 30 caractères : lettres sans accent, chiffres ou _');

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Indique un nom')
  .max(60, '60 caractères maximum');

export const passwordSchema = z
  .string()
  .min(8, '8 caractères minimum')
  .max(72, '72 caractères maximum')
  .regex(/[a-zA-Z]/, 'Ajoute au moins une lettre')
  .regex(/[0-9]/, 'Ajoute au moins un chiffre');

export const emailSchema = z.email('Adresse e-mail invalide');

/** « rock, live  , Rock » → ['rock', 'live'] */
export function parseTags(input: string): string[] {
  const tags = input
    .split(',')
    .map((tag) => tag.trim().replace(/^#/, '').toLowerCase())
    .filter(Boolean);
  return [...new Set(tags)];
}

export const videoDetailsSchema = z.object({
  title: z.string().trim().min(1, 'Donne un titre').max(100, '100 caractères maximum'),
  description: z.string().trim().max(5000, '5 000 caractères maximum'),
  category_slug: z.string().min(1),
  tags: z.array(z.string().max(30, '30 caractères maximum par tag')).max(15, '15 tags maximum'),
  visibility: visibilitySchema,
  comments_enabled: z.boolean(),
});
export type VideoDetails = z.infer<typeof videoDetailsSchema>;

export const commentBodySchema = z
  .string()
  .trim()
  .min(1, 'Écris un commentaire')
  .max(2000, '2 000 caractères maximum');

export const playlistSchema = z.object({
  title: z.string().trim().min(1, 'Donne un titre').max(100, '100 caractères maximum'),
  description: z.string().trim().max(1000, '1 000 caractères maximum').default(''),
  visibility: z.enum(['public', 'private']),
});

export const profileSchema = z.object({
  display_name: displayNameSchema,
  handle: handleSchema,
  bio: z.string().trim().max(1000, '1 000 caractères maximum'),
});

export const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v', 'mpg', 'mpeg', 'ogv'];
