'use client';

import { TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { EmptyState } from '@/components/page';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <EmptyState
      icon={TriangleAlert}
      title="La page n'a pas pu se charger"
      action={
        <Button variant="primary" onClick={() => retry()}>
          Réessayer
        </Button>
      }
    >
      Le serveur n&apos;a pas répondu correctement. Tes données ne sont pas en cause.
    </EmptyState>
  );
}
