import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export const Page = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx('mx-auto px-4 py-6 sm:px-6', className ?? 'max-w-[130rem]')}>{children}</div>
);

type PageTitleProps = { children: ReactNode; action?: ReactNode; icon?: LucideIcon; tint?: string };

export const PageTitle = ({ children, action, icon: Icon, tint }: PageTitleProps) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-4">
      {Icon && (
        <span className={cx('grid size-14 place-items-center rounded-full', tint ?? 'bg-raised')}>
          <Icon className="size-7" strokeWidth={1.7} aria-hidden="true" />
        </span>
      )}
      <h1 className="text-3xl font-bold">{children}</h1>
    </div>
    {action}
  </div>
);

type EmptyStateProps = { icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode };

export const EmptyState = ({ icon: Icon, title, children, action }: EmptyStateProps) => (
  <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
    <span className="mb-5 grid size-24 place-items-center rounded-full bg-pastel-lilac">
      <Icon className="size-10" strokeWidth={1.4} aria-hidden="true" />
    </span>
    <h2 className="text-xl font-bold">{title}</h2>
    <p className="mt-2 text-muted">{children}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);
