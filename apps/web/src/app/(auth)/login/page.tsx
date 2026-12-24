import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth/auth-form';
import { signIn } from '@/lib/actions/auth';
import { getViewer, safeNext } from '@/lib/session';

export const metadata: Metadata = { title: 'Connexion' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getViewer()) redirect(next);

  return (
    <AuthForm
      title="Content de te revoir"
      submit="Se connecter"
      action={signIn}
      next={next}
      notice={
        params.error === 'link'
          ? 'Ce lien a expiré ou a déjà servi. Demandes-en un nouveau.'
          : undefined
      }
      fields={[
        { name: 'email', label: 'Adresse e-mail', type: 'email', autoComplete: 'email' },
        {
          name: 'password',
          label: 'Mot de passe',
          type: 'password',
          autoComplete: 'current-password',
        },
      ]}
      footer={
        <div className="space-y-2">
          <p>
            <Link href="/forgot-password" className="text-link hover:underline">
              Mot de passe oublié ?
            </Link>
          </p>
          <p>
            Pas encore de compte ?{' '}
            <Link
              href={`/signup?next=${encodeURIComponent(next)}`}
              className="text-link underline underline-offset-3"
            >
              Créer une chaîne
            </Link>
          </p>
        </div>
      }
    />
  );
}
