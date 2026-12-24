import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { supabaseServer } from '@/lib/supabase/server';
import type { Viewer } from '@/lib/types';

/** Utilisateur connecté, ou null. Mémorisé pour la durée de la requête. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, handle, display_name, avatar_path')
    .eq('id', data.claims.sub)
    .maybeSingle();
  return profile;
});

export async function requireViewer(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

/** N'accepte qu'un chemin interne, pour qu'un lien piégé ne redirige pas vers un autre site. */
export function safeNext(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  // « //site » et « /\site » sont interprétés comme des adresses externes.
  return /^\/[/\\]/.test(value) ? '/' : value;
}
