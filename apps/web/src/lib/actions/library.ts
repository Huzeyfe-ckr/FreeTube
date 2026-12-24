'use server';

import { playlistSchema } from '@freetube/shared';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getViewer } from '@/lib/session';
import { supabaseServer } from '@/lib/supabase/server';
import type { FormState } from '@/lib/types';

const FAILED: FormState = { message: "L'action n'a pas abouti. Réessaie." };

export async function updatePlaylist(id: string, _: FormState, form: FormData): Promise<FormState> {
  const parsed = playlistSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('playlists')
    .update(parsed.data)
    .eq('id', id)
    .select('id');
  if (error || data.length === 0) return FAILED;
  refresh();
  return { ok: true };
}

export async function deletePlaylist(id: string): Promise<FormState> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from('playlists').delete().eq('id', id).select('id');
  if (error || data.length === 0) return FAILED;
  redirect('/library');
}

export async function removeFromPlaylist(playlistId: string, videoId: string): Promise<FormState> {
  const supabase = await supabaseServer();
  const { error } = await supabase
    .from('playlist_items')
    .delete()
    .eq('playlist_id', playlistId)
    .eq('video_id', videoId);
  if (error) return FAILED;
  refresh();
  return { ok: true };
}

/** Sans identifiant de vidéo, efface tout l'historique. */
export async function clearHistory(videoId?: string): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return FAILED;
  const supabase = await supabaseServer();
  let query = supabase.from('watch_history').delete().eq('user_id', viewer.id);
  if (videoId) query = query.eq('video_id', videoId);
  const { error } = await query;
  if (error) return FAILED;
  refresh();
  return { ok: true };
}
