'use client';

import { BellRing } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useRequireViewer } from '@/lib/use-require-viewer';

type SubscribeButtonProps = {
  channelId: string;
  initial: boolean;
  onChange?: (subscribed: boolean) => void;
};

export function SubscribeButton({ channelId, initial, onChange }: SubscribeButtonProps) {
  const requireViewer = useRequireViewer();
  const router = useRouter();
  const [subscribed, setSubscribed] = useState(initial);
  const [pending, setPending] = useState(false);

  const toggle = () =>
    requireViewer(async ({ id }) => {
      const next = !subscribed;
      const apply = (value: boolean) => {
        setSubscribed(value);
        onChange?.(value);
      };
      apply(next);
      setPending(true);
      const table = supabaseBrowser().from('subscriptions');
      const { error } = next
        ? await table.insert({ subscriber_id: id, channel_id: channelId })
        : await table.delete().eq('subscriber_id', id).eq('channel_id', channelId);
      setPending(false);
      if (error) {
        apply(!next);
        toast.error("L'abonnement n'a pas pu être modifié. Réessaie.");
      } else {
        router.refresh(); // Met à jour la liste des chaînes suivies.
      }
    });

  return (
    <Button
      variant={subscribed ? 'secondary' : 'primary'}
      aria-pressed={subscribed}
      disabled={pending}
      onClick={toggle}
    >
      {subscribed && <BellRing className="size-5" strokeWidth={1.7} aria-hidden="true" />}
      {subscribed ? 'Abonné' : "S'abonner"}
    </Button>
  );
}
