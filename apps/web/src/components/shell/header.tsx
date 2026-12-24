import { Upload } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui/button';
import type { Theme } from '@/lib/theme';
import type { Viewer } from '@/lib/types';
import { NotificationBell } from './notification-bell';
import { SearchBar } from './search-bar';
import { UserMenu } from './user-menu';

export function Header({ viewer, theme }: { viewer: Viewer | null; theme: Theme }) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b bg-canvas/95 px-3 backdrop-blur-sm sm:gap-6 sm:px-5">
      <Link href="/" className="rounded-lg" aria-label="FreeTube, accueil">
        <span className="hidden sm:block">
          <Logo />
        </span>
        <span className="sm:hidden">
          <Logo label={false} />
        </span>
      </Link>
      <div className="mx-auto max-w-xl min-w-0 flex-1">
        {/* useSearchParams impose une limite Suspense. */}
        <Suspense>
          <SearchBar />
        </Suspense>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {viewer ? (
          <>
            <Link
              href="/studio/upload"
              className={buttonClass({ variant: 'primary' }, 'max-md:hidden')}
            >
              <Upload className="size-4" aria-hidden="true" />
              Publier
            </Link>
            <NotificationBell userId={viewer.id} />
          </>
        ) : (
          <Link href="/login" className={buttonClass({ variant: 'primary' })}>
            Se connecter
          </Link>
        )}
        <UserMenu viewer={viewer} initialTheme={theme} />
      </div>
    </header>
  );
}
