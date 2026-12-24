'use client';

import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { useWatch } from './watch-context';

/** En mode cinéma, le lecteur prend toute la largeur et les suggestions passent dessous. */
export function WatchLayout({
  player,
  main,
  aside,
}: {
  player: ReactNode;
  main: ReactNode;
  aside: ReactNode;
}) {
  const theater = useWatch()?.theater;
  return (
    <div className="mx-auto grid max-w-[110rem] gap-x-6 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_25.125rem]">
      <div className={cx('min-w-0', theater && 'lg:col-span-2')}>{player}</div>
      <div className="min-w-0 px-4 pt-3 sm:px-0 lg:col-start-1">{main}</div>
      <aside
        className={cx(
          'min-w-0 px-4 pt-6 sm:px-0 lg:col-start-2',
          theater ? 'lg:pt-4' : 'lg:row-span-2 lg:row-start-1 lg:pt-0',
        )}
      >
        {aside}
      </aside>
    </div>
  );
}
