import { createHash } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { getVideo } from '@/lib/queries';
import { getViewer } from '@/lib/session';
import { supabaseAdmin } from '@/lib/supabase/server';

const bodySchema = z.object({ videoId: z.string().regex(/^[0-9A-Za-z]{11}$/) });

/**
 * Compte une vue. La clé du spectateur est calculée ici, pas dans le navigateur, et la
 * base n'en accepte qu'une par tranche de 6 heures. Pour un visiteur anonyme, on ne
 * conserve qu'un hachage salé : ni l'adresse IP ni le navigateur ne sont enregistrés.
 */
export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'requête invalide' }, { status: 400 });

  const { videoId } = parsed.data;
  const [viewer, video] = await Promise.all([getViewer(), getVideo(videoId)]);
  if (!video) return Response.json({ error: 'introuvable' }, { status: 404 });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  const agent = request.headers.get('user-agent') ?? '';
  const salt = process.env.VIEWER_HASH_SALT ?? '';
  const key = viewer?.id ?? createHash('sha256').update(`${salt}|${ip}|${agent}`).digest('hex');

  const { data, error } = await supabaseAdmin().rpc('record_view', {
    p_video_id: videoId,
    p_viewer_key: key,
  });
  if (error) return Response.json({ error: 'indisponible' }, { status: 503 });
  return Response.json({ counted: data });
}
