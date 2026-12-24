'use client';

import { ChevronRight, Menu as MenuIcon, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Dialog } from 'radix-ui';
import { createContext, use, useState, type ReactNode } from 'react';
import { Avatar } from '@/components/avatar';
import { Logo } from '@/components/logo';
import { useViewer } from '@/components/providers';
import { buttonClass } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { GUIDE_COOKIE } from '@/lib/guide-cookie';
import type { Viewer } from '@/lib/types';
import { channelPath } from '@/lib/urls';
import {
  EXPLORE_NAV,
  HOME,
  isActive,
  PERSONAL_NAV,
  SUBSCRIPTIONS,
  TRENDING,
  YOU,
  type NavItem,
} from './nav-items';

type GuideContextValue = { collapsed: boolean; channels: Viewer[]; toggle: () => void };
const GuideContext = createContext<GuideContextValue | null>(null);

const isWatchPage = (pathname: string) => pathname.startsWith('/watch/');

type GuideProviderProps = { initialCollapsed: boolean; channels: Viewer[]; children: ReactNode };

/**
 * Le menu latéral, comme sur YouTube : complet sur grand écran, réduit à des icônes sinon,
 * absent de la page de lecture. Le bouton le replie, ou l'ouvre par-dessus la page.
 */
export function GuideProvider({ initialCollapsed, channels, children }: GuideProviderProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawer, setDrawer] = useState(false);

  function toggle() {
    const wide = matchMedia('(min-width: 80rem)').matches;
    if (!wide || isWatchPage(pathname)) return setDrawer(true);
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${GUIDE_COOKIE}=${next ? 'mini' : 'full'}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <GuideContext value={{ collapsed, channels, toggle }}>
      {children}
      <Dialog.Root open={drawer} onOpenChange={setDrawer}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 animate-fade bg-black/50" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-60 animate-slide overflow-y-auto bg-canvas px-3 pb-4 outline-none"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest('a')) setDrawer(false);
            }}
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <div className="sticky top-0 z-10 -mx-3 flex h-14 items-center gap-3 bg-canvas px-4">
              <Dialog.Close className={menuButtonClass} aria-label="Fermer le menu">
                <MenuIcon className="size-5.5" strokeWidth={1.7} aria-hidden="true" />
              </Dialog.Close>
              <Link href="/" aria-label="FreeTube, accueil">
                <Logo />
              </Link>
            </div>
            <nav aria-label="Menu complet">
              <GuideContent channels={channels} />
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </GuideContext>
  );
}

const menuButtonClass = 'grid size-10 shrink-0 place-items-center rounded-full hover:bg-raised';

export function GuideButton() {
  const { toggle } = use(GuideContext)!;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Menu"
      className={cx(menuButtonClass, 'max-md:hidden')}
    >
      <MenuIcon className="size-5.5" strokeWidth={1.7} aria-hidden="true" />
    </button>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, channels } = use(GuideContext)!;
  if (isWatchPage(pathname)) return null;

  const base = 'sticky top-14 h-[calc(100dvh-3.5rem)] shrink-0 overflow-y-auto';
  return (
    <>
      {!collapsed && (
        <nav
          aria-label="Navigation principale"
          className={cx(base, 'hidden w-60 [scrollbar-width:thin] px-3 py-3 xl:block')}
        >
          <GuideContent channels={channels} />
        </nav>
      )}
      <nav
        aria-label="Navigation réduite"
        className={cx(base, 'hidden w-[4.5rem] px-1 py-1 md:block', !collapsed && 'xl:hidden')}
      >
        <ul>
          {[HOME, TRENDING, SUBSCRIPTIONS, YOU].map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex flex-col items-center gap-1.5 rounded-xl py-4 text-[0.625rem] hover:bg-raised',
                    active && 'bg-pastel-pink font-medium',
                  )}
                >
                  <Icon className="size-6" strokeWidth={active ? 2.2 : 1.6} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function GuideContent({ channels }: { channels: Viewer[] }) {
  const pathname = usePathname();
  const viewer = useViewer();
  return (
    <div className="divide-y [&>*]:py-3 [&>*:first-child]:pt-0">
      <GuideList items={[HOME, SUBSCRIPTIONS]} />

      {viewer ? (
        <>
          <div>
            <GuideHeading href="/library">Toi</GuideHeading>
            <GuideList items={PERSONAL_NAV} />
          </div>
          <div>
            <GuideHeading href="/subscriptions">Abonnements</GuideHeading>
            {channels.length === 0 && (
              <p className="px-3 text-sm text-muted">
                Abonne-toi à une chaîne pour la retrouver ici.
              </p>
            )}
            <ul>
              {channels.map((channel) => {
                const href = channelPath(channel.handle);
                return (
                  <li key={channel.id}>
                    <Link
                      href={href}
                      aria-current={pathname === href ? 'page' : undefined}
                      className="flex h-10 items-center gap-6 rounded-lg px-3 text-sm hover:bg-raised aria-[current]:bg-pastel-pink aria-[current]:font-medium"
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
          </div>
        </>
      ) : (
        <div className="px-3 text-sm">
          <p className="mb-3">Connecte-toi pour aimer des vidéos, commenter et t&apos;abonner.</p>
          <Link href="/login" className={buttonClass({ variant: 'outline' })}>
            <CircleUser /> Se connecter
          </Link>
        </div>
      )}

      <div>
        <h2 className="px-3 py-1.5 font-medium">Explorer</h2>
        <GuideList items={EXPLORE_NAV} />
      </div>
      {viewer && <GuideList items={[{ href: '/settings', label: 'Paramètres', icon: Settings }]} />}
      <p className="px-3 text-xs text-muted">
        Projet de démonstration. Vidéos, vues et commentaires fictifs.
      </p>
    </div>
  );
}

const CircleUser = () => <YOU.icon className="size-5" strokeWidth={1.7} aria-hidden="true" />;

const GuideHeading = ({ href, children }: { href: string; children: ReactNode }) => (
  <h2>
    <Link
      href={href}
      className="flex h-10 items-center gap-2 rounded-lg px-3 font-medium hover:bg-raised"
    >
      {children} <ChevronRight className="size-4" aria-hidden="true" />
    </Link>
  </h2>
);

function GuideList({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul>
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'flex h-10 items-center gap-6 rounded-lg px-3 text-sm',
                active ? 'bg-pastel-pink font-medium' : 'hover:bg-raised',
              )}
            >
              <Icon
                className="size-5.5 shrink-0"
                strokeWidth={active ? 2.2 : 1.6}
                aria-hidden="true"
              />
              <span className="truncate">{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
