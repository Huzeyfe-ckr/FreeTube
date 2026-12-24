'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { listen } from '@/lib/supabase/realtime';
import type { VideoRow } from '@/lib/types';

const isBusy = (status: VideoRow['status']) => status === 'queued' || status === 'processing';

/**
 * Suit une vidéo pendant son traitement. Le temps réel donne l'avancement à la seconde ;
 * une relecture espacée prend le relais si la connexion WebSocket est bloquée.
 */
export function useLiveVideo(initial: VideoRow): VideoRow {
  const queryClient = useQueryClient();
  const { id } = initial;
  const { data } = useQuery({
    queryKey: ['studio-video', id],
    queryFn: async () => {
      const { data, error } = await supabaseBrowser()
        .from('videos')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    initialData: initial,
    refetchInterval: (query) => (isBusy((query.state.data ?? initial).status) ? 8000 : false),
  });

  const live = data.status !== 'ready' && data.status !== 'failed';
  useEffect(() => {
    if (!live) return;
    return listen<VideoRow>({ event: 'UPDATE', table: 'videos', filter: `id=eq.${id}` }, (row) =>
      queryClient.setQueryData<VideoRow>(['studio-video', id], (old) => ({
        ...(old ?? initial),
        ...row,
      })),
    );
    // `initial` ne sert que de valeur de repli.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, live, queryClient]);

  return data;
}
