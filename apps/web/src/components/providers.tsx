'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, use, useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import type { Viewer } from '@/lib/types';

const ViewerContext = createContext<Viewer | null>(null);

/** Utilisateur connecté, ou null. */
export const useViewer = () => use(ViewerContext);

export function Providers({ viewer, children }: { viewer: Viewer | null; children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ViewerContext value={viewer}>{children}</ViewerContext>
      <Toaster
        position="bottom-center"
        toastOptions={{
          classNames: { toast: '!border-line !bg-surface !text-ink !font-sans !rounded-xl' },
        }}
      />
    </QueryClientProvider>
  );
}
