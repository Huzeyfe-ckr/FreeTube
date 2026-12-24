'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Globe, Lock, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useViewer } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useRequireViewer } from '@/lib/use-require-viewer';

async function fetchPlaylists(ownerId: string, videoId: string) {
  const { data, error } = await supabaseBrowser()
    .from('playlists')
    .select('id, title, kind, visibility, items:playlist_items(video_id)')
    .eq('owner_id', ownerId)
    .eq('items.video_id', videoId)
    .order('kind', { ascending: false })
    .order('created_at');
  if (error) throw error;
  return data.map(({ items, ...playlist }) => ({ ...playlist, contains: items.length > 0 }));
}

export function SaveButton({ videoId }: { videoId: string }) {
  const viewer = useViewer();
  const requireViewer = useRequireViewer();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const queryKey = ['save-to', viewer?.id, videoId];
  const { data: playlists, isError } = useQuery({
    queryKey,
    queryFn: () => fetchPlaylists(viewer!.id, videoId),
    enabled: open && Boolean(viewer),
  });
  const reload = () => queryClient.invalidateQueries({ queryKey });

  async function toggle(playlistId: string, add: boolean) {
    const table = supabaseBrowser().from('playlist_items');
    const { error } = add
      ? await table.insert({ playlist_id: playlistId, video_id: videoId })
      : await table.delete().eq('playlist_id', playlistId).eq('video_id', videoId);
    if (error) toast.error("La playlist n'a pas pu être modifiée. Réessaie.");
    await reload();
  }

  async function create(form: FormData) {
    const title = String(form.get('title') ?? '').trim();
    if (!title || !viewer) return;
    const { data, error } = await supabaseBrowser()
      .from('playlists')
      .insert({ owner_id: viewer.id, title, visibility: 'private' })
      .select('id')
      .single();
    if (error) {
      toast.error("La playlist n'a pas pu être créée. Réessaie.");
      return;
    }
    setCreating(false);
    await toggle(data.id, true);
  }

  return (
    <>
      <Button className="max-sm:px-2.5" onClick={() => requireViewer(() => setOpen(true))}>
        <Bookmark className="size-4.5" aria-hidden="true" /> Enregistrer
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Enregistrer dans…">
        {isError && <p className="text-danger">Impossible de charger tes playlists.</p>}
        {!playlists && !isError && <p className="text-muted">Chargement…</p>}
        <ul className="-mx-2">
          {playlists?.map(({ id, title, visibility, contains }) => (
            <li key={id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-raised">
                <input
                  type="checkbox"
                  checked={contains}
                  onChange={(event) => void toggle(id, event.target.checked)}
                  className="size-4.5 accent-link"
                />
                <span className="min-w-0 flex-1 truncate">{title}</span>
                {visibility === 'private' ? (
                  <Lock className="size-4 text-muted" aria-label="Privée" />
                ) : (
                  <Globe className="size-4 text-muted" aria-label="Publique" />
                )}
              </label>
            </li>
          ))}
        </ul>
        {creating ? (
          <form action={create} className="mt-4 flex gap-2">
            <Input
              name="title"
              autoFocus
              required
              maxLength={100}
              placeholder="Nom de la playlist"
              aria-label="Nom de la playlist"
            />
            <Button type="submit" variant="primary" className="h-11">
              Créer
            </Button>
          </form>
        ) : (
          <Button variant="ghost" className="mt-2 -ml-3" onClick={() => setCreating(true)}>
            <Plus className="size-4.5" aria-hidden="true" /> Nouvelle playlist
          </Button>
        )}
      </Dialog>
    </>
  );
}
