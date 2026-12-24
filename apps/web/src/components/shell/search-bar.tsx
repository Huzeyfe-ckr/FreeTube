'use client';

import { ArrowLeft, Search, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/lib/cx';

export function SearchBar() {
  const router = useRouter();
  const query = useSearchParams().get('q') ?? '';
  const input = useRef<HTMLInputElement>(null);
  /** Sur téléphone, le champ est caché derrière une loupe et recouvre l'en-tête. */
  const [open, setOpen] = useState(false);

  // « / » place le curseur dans la recherche.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing = target.closest('input, textarea, select, [contenteditable]');
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const iconButton = 'grid size-10 shrink-0 place-items-center rounded-full hover:bg-raised';
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ouvrir la recherche"
        className={cx(iconButton, 'sm:hidden')}
      >
        <Search className="size-5.5" strokeWidth={1.7} aria-hidden="true" />
      </button>
      <form
        role="search"
        action="/search"
        onSubmit={(event) => {
          event.preventDefault();
          const value = input.current?.value.trim();
          if (value) router.push(`/search?q=${encodeURIComponent(value)}`);
          input.current?.blur();
          setOpen(false);
        }}
        className={cx(
          'flex w-full max-w-[40rem] items-center',
          open
            ? 'max-sm:absolute max-sm:inset-0 max-sm:z-10 max-sm:bg-canvas max-sm:px-2'
            : 'max-sm:hidden',
        )}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer la recherche"
          className={cx(iconButton, 'sm:hidden')}
        >
          <ArrowLeft className="size-5.5" strokeWidth={1.7} aria-hidden="true" />
        </button>
        <div className="group relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 hidden size-4.5 -translate-y-1/2 group-focus-within:block"
            strokeWidth={1.7}
            aria-hidden="true"
          />
          <input
            // La clé remet le champ à jour quand l'adresse change (retour arrière, nouvelle recherche).
            key={query}
            ref={input}
            name="q"
            type="search"
            defaultValue={query}
            maxLength={100}
            autoComplete="off"
            enterKeyHint="search"
            aria-label="Rechercher"
            placeholder="Rechercher"
            className="h-10 w-full rounded-l-full border bg-surface pr-10 pl-4 text-ellipsis placeholder:text-muted focus:border-link focus:pl-11 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => {
              if (input.current) input.current.value = '';
              input.current?.focus();
            }}
            className="absolute top-1/2 right-1 hidden -translate-y-1/2 rounded-full p-1.5 group-focus-within:block hover:bg-raised"
          >
            <X className="size-5" strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
        <button
          type="submit"
          aria-label="Lancer la recherche"
          className="grid h-10 w-16 shrink-0 place-items-center rounded-r-full border border-l-0 bg-raised hover:bg-pastel-lilac max-sm:w-12"
        >
          <Search className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
