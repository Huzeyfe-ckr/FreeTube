import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export const Page = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx('mx-auto px-4 py-6 sm:px-6', className ?? 'max-w-[110rem]')}>{children}</div>
);

export const PageTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <h1 className="text-3xl font-bold">{children}</h1>
    {action}
  </div>
);

type EmptyStateProps = { icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode };

export const EmptyState = ({ icon: Icon, title, children, action }: EmptyStateProps) => (
  <div className="mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center">
    <Icon className="mb-4 size-10 text-muted" strokeWidth={1.5} aria-hidden="true" />
    <h2 className="text-xl font-bold">{title}</h2>
    <p className="mt-2 text-muted">{children}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);
