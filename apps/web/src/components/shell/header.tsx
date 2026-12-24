import { CircleUserRound, Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui/button';
import type { Theme } from '@/lib/theme';
import type { Viewer } from '@/lib/types';
import { GuideButton } from './guide';
import { NotificationBell } from './notification-bell';
import { SearchBar } from './search-bar';
import { UserMenu } from './user-menu';

export function Header({ viewer, theme }: { viewer: Viewer | null; theme: Theme }) {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 bg-canvas/95 px-4 backdrop-blur-sm sm:gap-8">
      <div className="flex shrink-0 items-center gap-3">
        <GuideButton />
        <Link href="/" className="rounded-lg" aria-label="FreeTube, accueil">
          <Logo />
        </Link>
      </div>
      <div className="flex min-w-0 flex-1 justify-end sm:justify-center">
        {/* useSearchParams impose une limite Suspense. */}
        <Suspense>
          <SearchBar />
        </Suspense>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {viewer ? (
          <>
            <Link href="/studio/upload" className={buttonClass({}, 'max-md:hidden')}>
              <Plus className="size-5" strokeWidth={1.7} aria-hidden="true" />
              Créer
            </Link>
            <NotificationBell userId={viewer.id} />
            <UserMenu viewer={viewer} initialTheme={theme} />
          </>
        ) : (
          <>
            <UserMenu viewer={null} initialTheme={theme} />
            <Link href="/login" className={buttonClass({ variant: 'outline' }, '!px-3')}>
              <CircleUserRound className="size-5" strokeWidth={1.7} aria-hidden="true" />
              Se connecter
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
