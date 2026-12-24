'use client';

import { Pencil, X } from 'lucide-react';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { clearHistory, removeFromPlaylist, updatePlaylist } from '@/lib/actions/library';
import type { FormState, Playlist } from '@/lib/types';

export function EditPlaylistButton({
  playlist,
}: {
  playlist: Pick<Playlist, 'id' | 'title' | 'description' | 'visibility'>;
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Pencil className="size-4" aria-hidden="true" /> Modifier
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Modifier la playlist">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            startTransition(async () => {
              const result = await updatePlaylist(playlist.id, {}, form);
              setState(result);
              if (result.message) toast.error(result.message);
              if (result.ok) setOpen(false);
            });
          }}
          className="space-y-4"
        >
          <Field label="Titre" errors={state.errors?.title}>
            {(props) => (
              <Input {...props} name="title" defaultValue={playlist.title} maxLength={100} />
            )}
          </Field>
          <Field label="Description" errors={state.errors?.description}>
            {(props) => (
              <Textarea
                {...props}
                name="description"
                defaultValue={playlist.description}
                maxLength={1000}
              />
            )}
          </Field>
          <Field label="Visibilité">
            {(props) => (
              <Select {...props} name="visibility" defaultValue={playlist.visibility}>
                <option value="private">Privée</option>
                <option value="public">Publique</option>
              </Select>
            )}
          </Field>
          <Button type="submit" variant="primary" loading={pending}>
            Enregistrer
          </Button>
        </form>
      </Dialog>
    </>
  );
}

type RemoveButtonProps = { videoId: string; title: string; playlistId?: string };

/** Retire une vidéo d'une playlist ou, sans playlist, de l'historique. */
export function RemoveButton({ videoId, title, playlistId }: RemoveButtonProps) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      loading={pending}
      aria-label={`Retirer « ${title} »`}
      title="Retirer"
      onClick={() =>
        startTransition(async () => {
          const result = playlistId
            ? await removeFromPlaylist(playlistId, videoId)
            : await clearHistory(videoId);
          if (result.message) toast.error(result.message);
        })
      }
    >
      {!pending && <X className="size-5" aria-hidden="true" />}
    </Button>
  );
}
