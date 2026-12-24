'use server';

import { displayNameSchema, emailSchema, handleSchema, passwordSchema } from '@freetube/shared';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { env } from '@/lib/env';
import { safeNext } from '@/lib/session';
import { supabaseServer } from '@/lib/supabase/server';
import type { FormState } from '@/lib/types';

const invalid = (error: z.ZodError): FormState => ({ errors: z.flattenError(error).fieldErrors });

const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  email_not_confirmed: 'Confirme ton adresse avec le lien reçu par e-mail.',
  user_already_exists: 'Un compte existe déjà avec cette adresse.',
  weak_password: 'Choisis un mot de passe plus long, avec des lettres et des chiffres.',
  same_password: "Le nouveau mot de passe est identique à l'ancien.",
  over_request_rate_limit: 'Trop de tentatives. Réessaie dans quelques minutes.',
  over_email_send_rate_limit: 'Trop de demandes. Réessaie dans quelques minutes.',
};
const authMessage = (code: string | undefined) =>
  AUTH_ERRORS[code ?? ''] ?? 'Une erreur est survenue. Réessaie dans un instant.';

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1, 'Entre ton mot de passe') })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { message: authMessage(error.code) };
  redirect(safeNext(form.get('next')));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      display_name: displayNameSchema,
      handle: handleSchema,
      email: emailSchema,
      password: passwordSchema,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { email, password, handle, display_name } = parsed.data;

  const supabase = await supabaseServer();
  const { data: taken } = await supabase
    .from('profiles')
    .select('id')
    .eq('handle', handle)
    .maybeSingle();
  if (taken) return { errors: { handle: ['Cet identifiant est déjà pris'] } };

  const next = safeNext(form.get('next'));
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { handle, display_name },
      emailRedirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { message: authMessage(error.code) };
  // Sans session, c'est que la confirmation par e-mail est activée.
  if (!data.session)
    return { ok: true, message: `Ouvre le lien envoyé à ${email} pour activer ton compte.` };
  redirect(next);
}

export async function signOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/');
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ email: emailSchema }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${env.siteUrl}/auth/callback?next=/reset-password`,
  });
  if (error) return { message: authMessage(error.code) };
  // Même réponse que le compte existe ou non, pour ne pas révéler qui est inscrit.
  return {
    ok: true,
    message: 'Si un compte existe avec cette adresse, un lien vient de lui être envoyé.',
  };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ password: passwordSchema }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { message: authMessage(error.code) };
  redirect('/');
}
