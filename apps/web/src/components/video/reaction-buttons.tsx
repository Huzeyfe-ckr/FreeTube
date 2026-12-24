'use client';

import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { cx } from '@/lib/cx';
import { formatCompact } from '@/lib/format';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useRequireViewer } from '@/lib/use-require-viewer';

type Reaction = 1 | -1 | null;
type ReactionButtonsProps = { videoId: string; initial: Reaction; likes: number };

export function ReactionButtons({ videoId, initial, likes }: ReactionButtonsProps) {
  const requireViewer = useRequireViewer();
  const [reaction, setReaction] = useState<Reaction>(initial);
  /** Dernière valeur confirmée par la base, à restaurer en cas d'échec. */
  const saved = useRef<Reaction>(initial);
  const queue = useRef(Promise.resolve());
  const count = likes + Number(reaction === 1) - Number(initial === 1);

  const react = (value: 1 | -1) =>
    requireViewer(() => {
      const next = reaction === value ? null : value;
      setReaction(next);
      // Des clics rapides sont enregistrés dans l'ordre : le dernier l'emporte.
      queue.current = queue.current.then(async () => {
        const { error } = await supabaseBrowser().rpc('react', {
          p_video_id: videoId,
          p_value: next ?? 0,
        });
        if (error) {
          setReaction(saved.current);
          toast.error("Ta réaction n'a pas été enregistrée. Réessaie.");
        } else {
          saved.current = next;
        }
      });
    });

  const buttonClass =
    'flex h-10 items-center gap-2 px-2.5 text-sm sm:px-4 font-semibold hover:bg-line';
  return (
    <div className="flex divide-x overflow-hidden rounded-lg bg-raised">
      <button
        type="button"
        onClick={() => react(1)}
        aria-pressed={reaction === 1}
        aria-label={`J'aime, ${count}`}
        className={buttonClass}
      >
        <ThumbsUp className={cx('size-4.5', reaction === 1 && 'fill-accent')} aria-hidden="true" />
        <span className="tabular-nums">{formatCompact(count)}</span>
      </button>
      <button
        type="button"
        onClick={() => react(-1)}
        aria-pressed={reaction === -1}
        aria-label="Je n'aime pas"
        className={buttonClass}
      >
        <ThumbsDown
          className={cx('size-4.5', reaction === -1 && 'fill-current')}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
