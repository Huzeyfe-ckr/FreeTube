'use client';

import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useViewer } from '@/components/providers';
import type { Viewer } from '@/lib/types';

/** Exécute l'action si l'utilisateur est connecté ; sinon, propose de se connecter. */
export function useRequireViewer() {
  const viewer = useViewer();
  const router = useRouter();
  const pathname = usePathname();
  return (action: (viewer: Viewer) => void) => {
    if (viewer) return action(viewer);
    toast('Connecte-toi pour continuer', {
      action: {
        label: 'Se connecter',
        onClick: () => router.push(`/login?next=${encodeURIComponent(pathname)}`),
      },
    });
  };
}
