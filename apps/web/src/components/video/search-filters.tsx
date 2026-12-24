'use client';

import { SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { cx } from '@/lib/cx';

export type FilterGroup = {
  name: string;
  label: string;
  options: { value: string; label: string; href: string; active: boolean }[];
};

export function SearchFilters({ groups }: { groups: FilterGroup[] }) {
  const [open, setOpen] = useState(false);
  // Le premier choix de chaque groupe est la valeur par défaut.
  const count = groups.filter((group) => !group.options[0]?.active).length;
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="size-5" strokeWidth={1.7} aria-hidden="true" />
        Filtres{count > 0 && ` (${count})`}
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Filtres de recherche" wide>
        <div className="grid gap-6 sm:grid-cols-3">
          {groups.map(({ name, label, options }) => (
            <section key={name}>
              <h3 className="mb-2 border-b pb-3 text-sm font-medium">{label}</h3>
              <ul>
                {options.map((option) => (
                  <li key={option.value}>
                    <Link
                      href={option.href}
                      onClick={() => setOpen(false)}
                      aria-current={option.active ? 'true' : undefined}
                      className={cx(
                        '-mx-2 block rounded-lg px-2 py-2 text-sm',
                        option.active ? 'bg-pastel-pink font-medium' : 'hover:bg-raised',
                      )}
                    >
                      {option.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Dialog>
    </>
  );
}
