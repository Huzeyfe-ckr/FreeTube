'use server';

import { parseTags, videoDetailsSchema } from '@freetube/shared';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import type { FormState } from '@/lib/types';

// Ces actions s'appuient sur la RLS : viser la vidéo d'un autre ne modifie aucune ligne.

export async function updateVideo(id: string, _: FormState, form: FormData): Promise<FormState> {
  const parsed = videoDetailsSchema.safeParse({
    title: form.get('title'),
    description: form.get('description'),
    category_slug: form.get('category_slug'),
    tags: parseTags(String(form.get('tags') ?? '')),
    visibility: form.get('visibility'),
    comments_enabled: form.get('comments_enabled') === 'on',
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('videos')
    .update(parsed.data)
    .eq('id', id)
    .select('id');
  if (error || data.length === 0)
    return { message: "Les modifications n'ont pas été enregistrées. Réessaie." };
  refresh();
  return { ok: true, message: 'Modifications enregistrées' };
}

export async function setThumbnail(id: string, path: string): Promise<FormState> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from('videos')
    .update({ thumbnail_path: path })
    .eq('id', id)
    .select('id');
  if (error || data.length === 0) return { message: "La miniature n'a pas été changée. Réessaie." };
  refresh();
  return { ok: true };
}

export async function retryProcessing(id: string): Promise<FormState> {
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('finalize_upload', { p_video_id: id });
  if (error) {
    return {
      message:
        error.message === 'source_file_missing'
          ? "Le fichier original n'est plus disponible. Supprime cette vidéo et renvoie-la."
          : 'Impossible de relancer le traitement. Réessaie.',
    };
  }
  refresh();
  return { ok: true };
}

export async function deleteVideo(id: string): Promise<FormState> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from('videos').delete().eq('id', id).select('id');
  if (error || data.length === 0) return { message: "La vidéo n'a pas été supprimée. Réessaie." };
  redirect('/studio');
}
