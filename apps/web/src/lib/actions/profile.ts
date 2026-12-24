'use server';

import { BUCKETS, profileSchema } from '@freetube/shared';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getViewer } from '@/lib/session';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import type { FormState } from '@/lib/types';

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await supabaseServer();
  const { error } = await supabase.from('profiles').update(parsed.data).eq('id', viewer.id);
  if (error?.code === '23505') return { errors: { handle: ['Cet identifiant est déjà pris'] } };
  if (error) return { message: "Les modifications n'ont pas été enregistrées. Réessaie." };
  refresh();
  return { ok: true, message: 'Chaîne mise à jour' };
}

const imageSchema = z.object({
  kind: z.enum(['avatar_path', 'banner_path']),
  path: z
    .string()
    .regex(/^[0-9a-f-]{36}\/[\w-]+\.(?:webp|jpg)$/)
    .nullable(),
});

/** Enregistre une image déjà envoyée dans le stockage, et supprime l'ancienne. */
export async function setProfileImage(kind: string, path: string | null): Promise<FormState> {
  const viewer = await getViewer();
  const parsed = imageSchema.safeParse({ kind, path });
  if (!viewer || !parsed.success || (path && !path.startsWith(`${viewer.id}/`))) {
    return { message: 'Image refusée.' };
  }
  const supabase = await supabaseServer();
  const { data: previous } = await supabase
    .from('profiles')
    .select('avatar_path, banner_path')
    .eq('id', viewer.id)
    .single();
  const update = parsed.data.kind === 'avatar_path' ? { avatar_path: path } : { banner_path: path };
  const { error } = await supabase.from('profiles').update(update).eq('id', viewer.id);
  if (error) return { message: "L'image n'a pas été enregistrée. Réessaie." };

  const old = previous?.[parsed.data.kind];
  if (old) await supabase.storage.from(BUCKETS.avatars).remove([old]);
  refresh();
  return { ok: true };
}

/**
 * Supprime le compte et tout ce qui en dépend. Les lignes partent en cascade ; les fichiers
 * vidéo sont purgés par le worker, prévenu par le trigger `videos_purge`.
 */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (String(form.get('confirmation')).trim().toLowerCase() !== viewer.handle) {
    return { errors: { confirmation: [`Écris « ${viewer.handle} » pour confirmer`] } };
  }

  const admin = supabaseAdmin();
  const avatars = admin.storage.from(BUCKETS.avatars);
  const { data: images } = await avatars.list(viewer.id);
  if (images?.length) await avatars.remove(images.map((image) => `${viewer.id}/${image.name}`));

  const { error } = await admin.auth.admin.deleteUser(viewer.id);
  if (error) return { message: "Le compte n'a pas été supprimé. Réessaie." };
  const supabase = await supabaseServer();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/');
}
