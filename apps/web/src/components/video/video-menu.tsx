'use client';

import { Bookmark, Clock, EllipsisVertical, Share2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Menu, MenuItem } from '@/components/ui/menu';
import { env } from '@/lib/env';
import { supabaseBrowser } from '@/lib/supabase/client';
import { watchPath } from '@/lib/urls';
import { useRequireViewer } from '@/lib/use-require-viewer';
import { SaveDialog } from './save-dialog';

async function addToWatchLater(userId: string, videoId: string) {
  const supabase = supabaseBrowser();
  const { data } = await supabase
    .from('playlists')
    .select('id')
    .match({ owner_id: userId, kind: 'watch_later' })
    .single();
  const { error } = data
    ? await supabase.from('playlist_items').insert({ playlist_id: data.id, video_id: videoId })
    : { error: { code: 'missing' } };
  if (!error) toast.success('Ajoutée à « À regarder plus tard »');
  else if (error.code === '23505') toast('Cette vidéo est déjà dans « À regarder plus tard »');
  else toast.error("La vidéo n'a pas pu être ajoutée. Réessaie.");
}

/** Les trois points d'une carte. Visibles au survol, au clavier, et toujours sur écran tactile. */
export function VideoMenu({ videoId, title }: { videoId: string; title: string }) {
  const requireViewer = useRequireViewer();
  const [saving, setSaving] = useState(false);
  return (
    <div className="relative z-10 -mt-1.5 -mr-2 shrink-0">
      <Menu
        trigger={
          <button
            type="button"
            aria-label={`Actions pour « ${title} »`}
            className="grid size-9 place-items-center rounded-full opacity-0 group-hover:opacity-100 hover:bg-ink/10 focus-visible:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
          >
            <EllipsisVertical className="size-5" aria-hidden="true" />
          </button>
        }
      >
        <MenuItem onSelect={() => requireViewer(({ id }) => addToWatchLater(id, videoId))}>
          <Clock className="size-5" strokeWidth={1.7} aria-hidden="true" /> À regarder plus tard
        </MenuItem>
        <MenuItem onSelect={() => requireViewer(() => setSaving(true))}>
          <Bookmark className="size-5" strokeWidth={1.7} aria-hidden="true" /> Enregistrer dans une
          playlist
        </MenuItem>
        <MenuItem
          onSelect={async () => {
            try {
              await navigator.clipboard.writeText(env.siteUrl + watchPath(videoId));
              toast.success('Lien copié');
            } catch {
              toast.error("Le lien n'a pas pu être copié.");
            }
          }}
        >
          <Share2 className="size-5" strokeWidth={1.7} aria-hidden="true" /> Partager
        </MenuItem>
      </Menu>
      <SaveDialog videoId={videoId} open={saving} onOpenChange={setSaving} />
    </div>
  );
}
