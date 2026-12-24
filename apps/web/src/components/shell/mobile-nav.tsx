'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/lib/cx';
import { HOME, isActive, SUBSCRIPTIONS, TRENDING, YOU, type NavItem } from './nav-items';

export function MobileNav() {
  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-14 grid-cols-5 items-center">
        <Tab {...HOME} />
        <Tab {...TRENDING} />
        <li>
          <Link
            href="/studio/upload"
            aria-label="Publier une vidéo"
            className="mx-auto grid size-10 place-items-center rounded-full bg-accent text-accent-ink"
          >
            <Plus className="size-6" aria-hidden="true" />
          </Link>
        </li>
        <Tab {...SUBSCRIPTIONS} />
        <Tab {...YOU} />
      </ul>
    </nav>
  );
}

function Tab({ href, label, icon: Icon }: NavItem) {
  const active = isActive(usePathname(), href);
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cx('flex flex-col items-center gap-1 text-[0.65rem]', active && 'font-medium')}
      >
        <Icon className="size-6" strokeWidth={active ? 2.3 : 1.6} aria-hidden="true" />
        {label}
      </Link>
    </li>
  );
}
