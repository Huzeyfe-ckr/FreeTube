import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cx } from '@/lib/cx';

const variants = {
  primary: 'bg-accent text-accent-ink hover:bg-accent-hover',
  secondary: 'bg-raised text-ink hover:bg-line',
  outline: 'border bg-surface text-link hover:border-transparent hover:bg-pastel-lilac',
  ghost: 'text-ink hover:bg-raised',
  danger: 'border border-danger/40 text-danger hover:bg-danger/10',
};
const sizes = {
  sm: 'h-8 gap-1.5 px-3 text-sm',
  md: 'h-9 gap-2 px-4 text-sm',
  icon: 'size-10 justify-center',
};

export type ButtonStyle = { variant?: keyof typeof variants; size?: keyof typeof sizes };

/** À appliquer aussi sur un <Link> qui doit ressembler à un bouton. */
export const buttonClass = (
  { variant = 'secondary', size = 'md' }: ButtonStyle = {},
  extra?: string,
) =>
  cx(
    'inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-50',
    variants[variant],
    sizes[size],
    extra,
  );

export function Button({
  variant,
  size,
  loading,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ComponentProps<'button'> & ButtonStyle & { loading?: boolean }) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size }, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
