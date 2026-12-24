import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth/auth-form';
import { signUp } from '@/lib/actions/auth';
import { getViewer, safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Créer un compte' };

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const next = safeNext((await searchParams).next);
  if (await getViewer()) redirect(next);

  return (
    <AuthForm
      title="Crée ta chaîne"
      intro="Un compte suffit pour publier, commenter et t'abonner."
      submit="Créer mon compte"
      action={signUp}
      next={next}
      fields={[
        { name: 'display_name', label: 'Nom de la chaîne', autoComplete: 'name' },
        {
          name: 'handle',
          label: 'Identifiant',
          autoComplete: 'username',
          placeholder: 'mon_identifiant',
          hint: "Il forme l'adresse de ta chaîne. Lettres sans accent, chiffres et _.",
        },
        { name: 'email', label: 'Adresse e-mail', type: 'email', autoComplete: 'email' },
        {
          name: 'password',
          label: 'Mot de passe',
          type: 'password',
          autoComplete: 'new-password',
          hint: '8 caractères minimum, avec au moins une lettre et un chiffre.',
        },
      ]}
      footer={
        <p>
          Déjà inscrit ?{' '}
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className="text-link underline underline-offset-3"
          >
            Se connecter
          </Link>
        </p>
      }
    />
  );
}
