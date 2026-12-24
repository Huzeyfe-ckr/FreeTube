import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth/auth-form';
import { requestPasswordReset } from '@/lib/actions/auth';

export const metadata: Metadata = { title: 'Mot de passe oublié' };

export default function ForgotPasswordPage() {
  return (
    <AuthForm
      title="Mot de passe oublié"
      intro="Entre ton adresse : tu recevras un lien pour en choisir un nouveau."
      submit="Envoyer le lien"
      action={requestPasswordReset}
      fields={[{ name: 'email', label: 'Adresse e-mail', type: 'email', autoComplete: 'email' }]}
    />
  );
}
