'use client';

import { commentBodySchema } from '@freetube/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

type CommentFormProps = {
  label: string;
  submit: string;
  initial?: string;
  autoFocus?: boolean;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
};

export function CommentForm({
  label,
  submit,
  initial = '',
  autoFocus,
  onSubmit,
  onCancel,
}: CommentFormProps) {
  const [body, setBody] = useState(initial);
  const [focused, setFocused] = useState(Boolean(autoFocus));
  const [pending, setPending] = useState(false);
  const parsed = commentBodySchema.safeParse(body);

  async function send() {
    if (!parsed.success || pending) return;
    setPending(true);
    try {
      await onSubmit(parsed.data);
      setBody('');
      setFocused(false);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
      className="min-w-0 flex-1"
    >
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void send();
        }}
        aria-label={label}
        placeholder={label}
        autoFocus={autoFocus}
        maxLength={2000}
        rows={1}
        className="field-sizing-content w-full resize-none border-b bg-transparent py-1 text-sm placeholder:text-muted focus:border-ink focus:shadow-[0_1px_0_var(--ink)] focus:outline-none"
      />
      {focused && (
        <div className="mt-2 flex items-center justify-end gap-2">
          {body.length > 1800 && (
            <span className="mr-auto text-sm text-muted">{2000 - body.length} restants</span>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              setBody(initial);
              setFocused(false);
              onCancel?.();
            }}
          >
            Annuler
          </Button>
          <Button type="submit" variant="primary" loading={pending} disabled={!parsed.success}>
            {submit}
          </Button>
        </div>
      )}
    </form>
  );
}
