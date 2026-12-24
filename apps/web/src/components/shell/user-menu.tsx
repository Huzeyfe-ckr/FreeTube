'use client';

import { CircleUserRound, Clapperboard, LogOut, Monitor, Moon, Settings, Sun } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Avatar } from '@/components/avatar';
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/menu';
import { signOut } from '@/lib/actions/auth';
import { cx } from '@/lib/cx';
import { applyTheme, type Theme } from '@/lib/theme';
import type { Viewer } from '@/lib/types';
import { channelPath } from '@/lib/urls';

const THEMES = [
  { value: 'light', label: 'Clair', icon: Sun },
  { value: 'dark', label: 'Sombre', icon: Moon },
  { value: 'system', label: 'Système', icon: Monitor },
] as const;

export function UserMenu({ viewer, initialTheme }: { viewer: Viewer | null; initialTheme: Theme }) {
  const [theme, setTheme] = useState(initialTheme);
  const [, startTransition] = useTransition();

  return (
    <Menu
      className="w-64"
      trigger={
        <button
          type="button"
          className="rounded-full p-1"
          aria-label={viewer ? 'Mon compte' : 'Réglages'}
        >
          {viewer ? (
            <Avatar name={viewer.display_name} path={viewer.avatar_path} />
          ) : (
            <CircleUserRound className="size-6 text-muted" aria-hidden="true" />
          )}
        </button>
      }
    >
      {viewer && (
        <>
          <div className="px-3 py-2">
            <p className="truncate font-semibold">{viewer.display_name}</p>
            <p className="truncate text-sm text-muted">@{viewer.handle}</p>
          </div>
          <MenuSeparator />
          <MenuItem asChild>
            <Link href={channelPath(viewer.handle)}>
              <CircleUserRound className="size-4.5" aria-hidden="true" /> Ma chaîne
            </Link>
          </MenuItem>
          <MenuItem asChild>
            <Link href="/studio">
              <Clapperboard className="size-4.5" aria-hidden="true" /> Studio
            </Link>
          </MenuItem>
          <MenuItem asChild>
            <Link href="/settings">
              <Settings className="size-4.5" aria-hidden="true" /> Paramètres
            </Link>
          </MenuItem>
          <MenuSeparator />
        </>
      )}
      <div className="px-3 py-2">
        <p className="mb-2 text-sm text-muted">Thème</p>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-raised p-1">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <MenuItem
              key={value}
              aria-label={`Thème ${label.toLowerCase()}`}
              onSelect={(event) => {
                event.preventDefault();
                applyTheme(value);
                setTheme(value);
              }}
              className={cx(
                '!flex-col !gap-1 !px-1 !py-1.5 text-xs',
                theme === value && 'bg-surface font-semibold data-highlighted:!bg-surface',
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </MenuItem>
          ))}
        </div>
      </div>
      {viewer && (
        <>
          <MenuSeparator />
          <MenuItem onSelect={() => startTransition(() => signOut())}>
            <LogOut className="size-4.5" aria-hidden="true" /> Se déconnecter
          </MenuItem>
        </>
      )}
    </Menu>
  );
}
