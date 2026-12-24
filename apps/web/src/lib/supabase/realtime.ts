import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabaseBrowser } from './client';

type Watch = { event: 'INSERT' | 'UPDATE'; table: 'videos' | 'notifications'; filter: string };

/**
 * Écoute les changements d'une table et renvoie la fonction qui arrête l'écoute.
 * La session doit être transmise avant l'abonnement : sinon il part en tant qu'anonyme,
 * et la RLS masque sans bruit les lignes privées.
 */
export function listen<Row>({ event, table, filter }: Watch, onChange: (row: Row) => void) {
  const supabase = supabaseBrowser();
  let channel: RealtimeChannel | undefined;
  let stopped = false;

  void supabase.realtime.setAuth().then(() => {
    if (stopped) return;
    channel = supabase
      .channel(`${table}:${filter}:${crypto.randomUUID()}`)
      .on('postgres_changes', { event, schema: 'public', table, filter }, (payload) =>
        onChange(payload.new as Row),
      )
      .subscribe();
  });

  return () => {
    stopped = true;
    if (channel) void supabase.removeChannel(channel);
  };
}
