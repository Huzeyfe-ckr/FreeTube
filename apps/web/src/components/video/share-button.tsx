'use client';

import { Share2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useWatch } from '@/components/player/watch-context';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { env } from '@/lib/env';
import { formatDuration } from '@/lib/format';
import { watchPath } from '@/lib/urls';

export function ShareButton({ videoId }: { videoId: string }) {
  const watch = useWatch();
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(0);
  const [withTime, setWithTime] = useState(false);
  const url = env.siteUrl + watchPath(videoId, { t: withTime ? time : undefined });

  return (
    <>
      <Button
        className="max-sm:px-3"
        onClick={() => {
          setTime(watch?.videoRef.current?.currentTime ?? 0);
          setOpen(true);
        }}
      >
        <Share2 className="size-5" strokeWidth={1.7} aria-hidden="true" /> Partager
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Partager">
        <div className="flex gap-2">
          <Input
            readOnly
            value={url}
            aria-label="Lien de la vidéo"
            onFocus={(event) => event.target.select()}
          />
          <Button
            variant="primary"
            className="h-11"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                toast.success('Lien copié');
                setOpen(false);
              } catch {
                toast.error('Copie impossible : sélectionne le lien et copie-le.');
              }
            }}
          >
            Copier
          </Button>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={withTime}
            onChange={(event) => setWithTime(event.target.checked)}
            className="size-4 accent-link"
          />
          Démarrer à {formatDuration(time)}
        </label>
      </Dialog>
    </>
  );
}
