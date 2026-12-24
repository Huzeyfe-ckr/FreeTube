import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth/auth-form';
import { updatePassword } from '@/lib/actions/auth';
import { getViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Nouveau mot de passe' };

export default async function ResetPasswordPage() {
  // Le lien reçu par e-mail ouvre une session : sans elle, il a expiré.
  if (!(await getViewer())) redirect('/login?error=link');
  return (
    <AuthForm
      title="Choisis un nouveau mot de passe"
      submit="Enregistrer"
      action={updatePassword}
      fields={[
        {
          name: 'password',
          label: 'Nouveau mot de passe',
          type: 'password',
          autoComplete: 'new-password',
          hint: '8 caractères minimum, avec au moins une lettre et un chiffre.',
        },
      ]}
    />
  );
}
