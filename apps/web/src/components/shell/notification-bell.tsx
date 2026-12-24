'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { Popover } from 'radix-ui';
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/avatar';
import { cx } from '@/lib/cx';
import { timeAgo } from '@/lib/format';
import { supabaseBrowser } from '@/lib/supabase/client';
import { listen } from '@/lib/supabase/realtime';
import { channelPath, watchPath } from '@/lib/urls';

async function fetchNotifications() {
  const { data, error } = await supabaseBrowser()
    .from('notifications')
    .select(
      'id, type, read_at, created_at, video_id, actor:profiles!actor_id(handle, display_name, avatar_path), video:videos(title), comment:comments(body)',
    )
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return data;
}
type Notification = Awaited<ReturnType<typeof fetchNotifications>>[number];

function describe({ type, video }: Notification) {
  switch (type) {
    case 'new_video':
      return `a publié « ${video?.title ?? 'une vidéo'} »`;
    case 'comment':
      return `a commenté « ${video?.title ?? 'ta vidéo'} »`;
    case 'reply':
      return 'a répondu à ton commentaire';
    case 'subscriber':
      return "s'est abonné à ta chaîne";
  }
}

export function NotificationBell({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const key = ['notifications', userId];
  const {
    data = [],
    isPending,
    isError,
  } = useQuery({ queryKey: key, queryFn: fetchNotifications });
  const unread = data.filter((n) => !n.read_at).length;

  useEffect(
    () =>
      listen({ event: 'INSERT', table: 'notifications', filter: `user_id=eq.${userId}` }, () =>
        queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
      ),
    [userId, queryClient],
  );

  async function onOpenChange(next: boolean) {
    setOpen(next);
    // On marque comme lu à la fermeture, pour laisser voir ce qui est nouveau.
    if (!next && unread > 0) {
      const read_at = new Date().toISOString();
      await supabaseBrowser()
        .from('notifications')
        .update({ read_at })
        .eq('user_id', userId)
        .is('read_at', null);
      await queryClient.invalidateQueries({ queryKey: key });
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger
        className="relative grid size-10 place-items-center rounded-full hover:bg-raised"
        aria-label={
          unread
            ? `Notifications, ${unread} ${unread < 2 ? 'non lue' : 'non lues'}`
            : 'Notifications'
        }
      >
        <Bell className="size-5.5" strokeWidth={1.7} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.65rem] leading-none font-bold text-accent-ink">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 max-h-[70dvh] w-[min(24rem,calc(100vw-1.5rem))] animate-pop overflow-y-auto rounded-xl border bg-surface pb-2 shadow-xl shadow-black/10"
        >
          <h2 className="mb-2 border-b px-4 py-3 font-medium">Notifications</h2>
          {isPending && <p className="px-4 py-3 text-muted">Chargement…</p>}
          {isError && (
            <p className="px-4 py-3 text-muted">Impossible de charger les notifications.</p>
          )}
          {!isPending && !isError && data.length === 0 && (
            <p className="px-4 py-3 text-muted">
              Rien pour l&apos;instant. Les nouvelles vidéos de tes abonnements et les réponses à
              tes commentaires arriveront ici.
            </p>
          )}
          <ul>
            {data.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.video_id ? watchPath(n.video_id) : channelPath(n.actor.handle)}
                  onClick={() => void onOpenChange(false)}
                  className="flex gap-3 px-4 py-3 text-sm hover:bg-raised"
                >
                  <Avatar
                    name={n.actor.display_name}
                    path={n.actor.avatar_path}
                    className="size-10"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block">
                      <strong className="font-medium">{n.actor.display_name}</strong> {describe(n)}
                    </span>
                    {n.comment && <span className="line-clamp-2 text-muted">{n.comment.body}</span>}
                    <span className="text-muted">{timeAgo(n.created_at)}</span>
                  </span>
                  <span
                    className={cx('mt-1.5 size-2 shrink-0 rounded-full', !n.read_at && 'bg-accent')}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
