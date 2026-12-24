import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE, env } from '@/lib/env';

const PRIVATE_PATHS = ['/studio', '/settings', '/subscriptions', '/history', '/liked', '/library'];

/**
 * Renouvelle la session avant le rendu et redirige les visiteurs non connectés.
 * C'est un confort d'usage, pas la barrière de sécurité : elle est dans les règles RLS.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.SUPABASE_URL || env.supabaseUrl,
    env.supabaseKey,
    {
      cookieOptions: { name: AUTH_COOKIE },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list, headers) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
        },
      },
    },
  );
  const { data } = await supabase.auth.getClaims();

  const { pathname, search } = request.nextUrl;
  const isPrivate = PRIVATE_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  if (isPrivate && !data?.claims) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|api/health|.*\\.(?:svg|png|ico|webp|txt|xml)$).*)'],
};
