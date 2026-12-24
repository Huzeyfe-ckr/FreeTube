import { z } from 'zod';

/** Configuration visible dans le navigateur, inscrite dans le bundle au moment du build. */
export const env = z
  .object({
    supabaseUrl: z.url(),
    supabaseKey: z.string().min(1),
    siteUrl: z.url(),
    maxUploadMb: z.coerce.number().positive(),
  })
  .parse({
    // Next.js remplace ces expressions à la compilation : elles doivent rester littérales.
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    maxUploadMb: process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? 2048,
  });

/**
 * Nom du cookie de session. Par défaut, Supabase le déduit de l'URL ; or, sous Docker, le
 * serveur et le navigateur n'utilisent pas la même. On le fixe pour qu'ils le partagent.
 */
export const AUTH_COOKIE = 'freetube-auth';
