import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

export const inputClass =
  'w-full rounded-lg border bg-surface px-3 py-2 text-[0.95rem] text-ink placeholder:text-muted/80 ' +
  'focus:border-link focus:outline-none focus-visible:ring-2 focus-visible:ring-link/40 ' +
  'aria-invalid:border-danger disabled:opacity-60';

type FieldProps = {
  label: string;
  hint?: ReactNode;
  errors?: string[];
  children: (props: {
    id: string;
    'aria-describedby': string | undefined;
    'aria-invalid': true | undefined;
  }) => ReactNode;
};

/** Étiquette, aide et erreur reliées au champ pour les lecteurs d'écran. */
export function Field({ label, hint, errors, children }: FieldProps) {
  const id = useId();
  const invalid = Boolean(errors?.length);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        'aria-describedby': invalid || hint ? `${id}-note` : undefined,
        'aria-invalid': invalid || undefined,
      })}
      {(invalid || hint) && (
        <p id={`${id}-note`} className={cx('text-sm', invalid ? 'text-danger' : 'text-muted')}>
          {invalid ? errors?.[0] : hint}
        </p>
      )}
    </div>
  );
}

export const Input = ({ className, ...props }: ComponentProps<'input'>) => (
  <input className={cx(inputClass, 'h-11', className)} {...props} />
);
export const Textarea = ({ className, ...props }: ComponentProps<'textarea'>) => (
  <textarea className={cx(inputClass, 'min-h-28 resize-y', className)} {...props} />
);
export const Select = ({ className, ...props }: ComponentProps<'select'>) => (
  <select className={cx(inputClass, 'h-11', className)} {...props} />
);
