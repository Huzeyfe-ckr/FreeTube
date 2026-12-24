import type { Database } from '@freetube/shared';
import { createBrowserClient } from '@supabase/ssr';
import { AUTH_COOKIE, env } from '@/lib/env';

/** Client du navigateur. `createBrowserClient` renvoie toujours la même instance. */
export function supabaseBrowser() {
  return createBrowserClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookieOptions: { name: AUTH_COOKIE },
  });
}
