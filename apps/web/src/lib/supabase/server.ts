import 'server-only';
import type { Database } from '@freetube/shared';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { AUTH_COOKIE, env } from '@/lib/env';

/** Adresse de Supabase vue par le serveur : différente de l'adresse publique sous Docker. */
export const internalSupabaseUrl = process.env.SUPABASE_URL || env.supabaseUrl;

/** Client agissant au nom du visiteur : les règles RLS s'appliquent. */
export const supabaseServer = cache(async () => {
  const store = await cookies();
  return createServerClient<Database>(internalSupabaseUrl, env.supabaseKey, {
    cookieOptions: { name: AUTH_COOKIE },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Un Server Component ne peut pas écrire de cookie. Sans gravité :
          // proxy.ts a déjà renouvelé la session au début de la requête.
        }
      },
    },
  });
});

/**
 * Client d'administration : il contourne toutes les règles RLS.
 * À n'utiliser qu'après avoir vérifié les droits du visiteur.
 */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error('SUPABASE_SECRET_KEY est absente');
  return createClient<Database>(internalSupabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
