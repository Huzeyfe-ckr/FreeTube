'use client';

import { useActionState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import type { FormState } from '@/lib/types';

export type AuthField = {
  name: string;
  label: string;
  type?: string;
  autoComplete: string;
  hint?: string;
  placeholder?: string;
};

type AuthFormProps = {
  title: string;
  intro?: string;
  fields: AuthField[];
  submit: string;
  action: (state: FormState, form: FormData) => Promise<FormState>;
  next?: string;
  notice?: string;
  footer?: ReactNode;
};

type AuthState = FormState & { values?: Record<string, string> };

export function AuthForm({
  title,
  intro,
  fields,
  submit,
  action,
  next,
  notice,
  footer,
}: AuthFormProps) {
  const [state, formAction, pending] = useActionState(
    async (_: AuthState, form: FormData): Promise<AuthState> => {
      const result = await action({}, form);
      // React vide le formulaire après l'envoi : on remet la saisie, sauf le mot de passe.
      const values = Object.fromEntries(
        fields
          .filter((f) => f.type !== 'password')
          .map((f) => [f.name, String(form.get(f.name) ?? '')]),
      );
      return { ...result, values };
    },
    {},
  );
  const message = state.message ?? notice;

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:py-16">
      <h1 className="text-3xl font-bold">{title}</h1>
      {intro && <p className="mt-2 text-muted">{intro}</p>}
      {message && (
        <p
          role={state.ok ? 'status' : 'alert'}
          className={`mt-6 rounded-lg border px-4 py-3 ${state.ok ? 'bg-raised' : 'border-danger/40 text-danger'}`}
        >
          {message}
        </p>
      )}
      {!state.ok && (
        <form action={formAction} className="mt-6 space-y-5" noValidate>
          {next && <input type="hidden" name="next" value={next} />}
          {fields.map(({ name, label, type = 'text', hint, ...input }) => (
            <Field key={name} label={label} hint={hint} errors={state.errors?.[name]}>
              {(props) => (
                <Input
                  {...props}
                  {...input}
                  name={name}
                  type={type}
                  defaultValue={state.values?.[name]}
                />
              )}
            </Field>
          ))}
          <Button type="submit" variant="primary" loading={pending} className="h-11 w-full">
            {submit}
          </Button>
        </form>
      )}
      {footer && <div className="mt-6 text-muted">{footer}</div>}
    </div>
  );
}
