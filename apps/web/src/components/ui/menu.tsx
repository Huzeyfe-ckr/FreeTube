'use client';

import { DropdownMenu } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cx } from '@/lib/cx';

type MenuProps = {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'end';
  className?: string;
};

export function Menu({ trigger, children, align = 'end', className }: MenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className={cx(
            'z-50 min-w-52 animate-pop overflow-hidden rounded-xl border bg-surface py-2 shadow-xl shadow-black/10',
            className,
          )}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export const menuItemClass =
  'flex w-full items-center gap-4 px-4 py-2 text-left text-sm outline-none select-none ' +
  'data-highlighted:bg-raised data-disabled:opacity-50 cursor-pointer';

export const MenuItem = ({ className, ...props }: ComponentProps<typeof DropdownMenu.Item>) => (
  <DropdownMenu.Item className={cx(menuItemClass, className)} {...props} />
);
export const MenuSeparator = () => <DropdownMenu.Separator className="my-2 h-px bg-line" />;
