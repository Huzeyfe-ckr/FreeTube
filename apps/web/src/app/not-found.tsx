import { Unplug } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/page';
import { buttonClass } from '@/components/ui/button';

export default function NotFound() {
  return (
    <EmptyState
      icon={Unplug}
      title="Cette page n'existe pas"
      action={
        <Link href="/" className={buttonClass({ variant: 'primary' })}>
          Retour à l&apos;accueil
        </Link>
      }
    >
      Le lien est incorrect, ou la vidéo a été supprimée ou rendue privée.
    </EmptyState>
  );
}
