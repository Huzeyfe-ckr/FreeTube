'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { FormState } from '@/lib/types';
import { Button, type ButtonStyle } from './button';
import { Dialog } from './dialog';

type ConfirmButtonProps = ButtonStyle & {
  title: string;
  description: string;
  confirm: string;
  action: () => Promise<FormState>;
  children: ReactNode;
};

/** Demande confirmation avant une action irréversible. */
export function ConfirmButton({
  title,
  description,
  confirm,
  action,
  children,
  ...style
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button {...style} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title={title} description={description}>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Annuler
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await action();
                if (result?.message) toast.error(result.message);
                setOpen(false);
              })
            }
          >
            {confirm}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
