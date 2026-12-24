'use client';

import {
  CircleUserRound,
  Clapperboard,
  EllipsisVertical,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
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
      className="w-72"
      trigger={
        <button
          type="button"
          className="grid size-10 place-items-center rounded-full"
          aria-label={viewer ? 'Mon compte' : 'Réglages'}
        >
          {viewer ? (
            <Avatar
              name={viewer.display_name}
              path={viewer.avatar_path}
              className="size-8 text-sm"
            />
          ) : (
            <EllipsisVertical className="size-5.5" strokeWidth={1.7} aria-hidden="true" />
          )}
        </button>
      }
    >
      {viewer && (
        <>
          <div className="flex gap-4 px-4 py-2">
            <Avatar
              name={viewer.display_name}
              path={viewer.avatar_path}
              className="size-10 text-lg"
            />
            <div className="min-w-0">
              <p className="truncate">{viewer.display_name}</p>
              <p className="truncate text-muted">@{viewer.handle}</p>
            </div>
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
      <div className="px-4 py-2">
        <p className="mb-2 text-sm text-muted">Thème</p>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-raised p-1">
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
                '!flex-col !gap-1 rounded-lg !px-1 !py-1.5 text-xs',
                theme === value && 'bg-surface font-medium data-highlighted:!bg-surface',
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
