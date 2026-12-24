import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/lib/env';
import { safeNext } from '@/lib/session';
import { supabaseServer } from '@/lib/supabase/server';

/** Arrivée des liens envoyés par e-mail : échange le code contre une session. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // Sous Docker, request.url contient l'adresse interne du conteneur : on part de siteUrl.
    if (!error)
      return NextResponse.redirect(new URL(safeNext(searchParams.get('next')), env.siteUrl));
  }
  return NextResponse.redirect(new URL('/login?error=link', env.siteUrl));
}
