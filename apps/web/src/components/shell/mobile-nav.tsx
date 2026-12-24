'use client';

import { CirclePlus } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cx } from '@/lib/cx';
import { isActive, MAIN_NAV, PERSONAL_NAV } from './nav-items';

export function MobileNav() {
  const pathname = usePathname();
  const [home, trending, subscriptions] = MAIN_NAV;
  const items = [
    home!,
    trending!,
    { href: '/studio/upload', label: 'Publier', icon: CirclePlus },
    subscriptions!,
    PERSONAL_NAV[0]!,
  ];
  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex h-14 flex-col items-center justify-center gap-1 text-[0.66rem] tracking-tight',
                  active ? 'font-semibold text-ink' : 'text-muted',
                )}
              >
                <Icon className="size-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
