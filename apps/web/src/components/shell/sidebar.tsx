'use client';

import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { cx } from '@/lib/cx';
import type { Viewer } from '@/lib/types';
import { channelPath } from '@/lib/urls';
import { isActive, MAIN_NAV, PERSONAL_NAV } from './nav-items';

type SidebarProps = { channels: Viewer[]; signedIn: boolean };

export function Sidebar({ channels, signedIn }: SidebarProps) {
  const pathname = usePathname();
  // La page de lecture garde la place pour la vidéo : icônes seules.
  const compact = pathname.startsWith('/watch/');

  return (
    <nav
      aria-label="Navigation principale"
      className={cx(
        'sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 overflow-y-auto px-3 py-4 md:block',
        compact ? 'w-[4.5rem]' : 'w-[4.5rem] xl:w-60',
      )}
    >
      <ul className="space-y-0.5">
        {MAIN_NAV.map((item) => (
          <NavLink
            key={item.href}
            {...item}
            active={isActive(pathname, item.href)}
            compact={compact}
          />
        ))}
      </ul>
      <hr className="mx-2 my-3" />
      <ul className="space-y-0.5">
        {PERSONAL_NAV.map((item) => (
          <NavLink
            key={item.href}
            {...item}
            active={isActive(pathname, item.href)}
            compact={compact}
          />
        ))}
      </ul>

      {!compact && (
        <div className="hidden xl:block">
          <hr className="mx-2 my-3" />
          <h2 className="px-3 pb-2 text-sm font-semibold text-muted">Chaînes suivies</h2>
          {channels.length > 0 ? (
            <ul className="space-y-0.5">
              {channels.map((channel) => {
                const href = channelPath(channel.handle);
                return (
                  <li key={channel.id}>
                    <Link
                      href={href}
                      aria-current={pathname === href ? 'page' : undefined}
                      className="flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm hover:bg-raised aria-[current]:bg-raised aria-[current]:font-semibold"
                    >
                      <Avatar
                        name={channel.display_name}
                        path={channel.avatar_path}
                        className="size-6 text-xs"
                      />
                      <span className="truncate">{channel.display_name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-3 text-sm text-muted">
              {signedIn
                ? 'Abonne-toi à une chaîne pour la retrouver ici.'
                : 'Connecte-toi pour suivre des chaînes.'}
            </p>
          )}
        </div>
      )}
    </nav>
  );
}

type NavLinkProps = {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  compact: boolean;
};

function NavLink({ href, label, icon: Icon, active, compact }: NavLinkProps) {
  return (
    <li>
      <Link
        href={href}
        title={label}
        aria-current={active ? 'page' : undefined}
        className={cx(
          'relative flex h-11 items-center gap-4 rounded-lg px-3.5 text-[0.95rem] hover:bg-raised',
          active && 'bg-raised font-semibold',
        )}
      >
        {active && <span className="absolute inset-y-2.5 left-0 w-1 rounded-full bg-accent" />}
        <Icon className="size-5 shrink-0" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
        <span className={compact ? 'sr-only' : 'sr-only xl:not-sr-only'}>{label}</span>
      </Link>
    </li>
  );
}
