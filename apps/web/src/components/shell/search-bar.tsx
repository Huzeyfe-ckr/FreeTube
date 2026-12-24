'use client';

import { Search, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export function SearchBar() {
  const router = useRouter();
  const query = useSearchParams().get('q') ?? '';
  const input = useRef<HTMLInputElement>(null);

  // « / » place le curseur dans la recherche, comme sur beaucoup de sites.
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

  return (
    <form
      role="search"
      action="/search"
      onSubmit={(event) => {
        event.preventDefault();
        const value = input.current?.value.trim();
        if (value) router.push(`/search?q=${encodeURIComponent(value)}`);
        input.current?.blur();
      }}
      className="group relative"
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted"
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
        className="h-10 w-full rounded-lg border bg-surface pr-10 pl-10 text-[0.95rem] text-ellipsis placeholder:text-muted focus:border-link focus:outline-none focus-visible:ring-2 focus-visible:ring-link/40 [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border px-1.5 font-sans text-xs text-muted group-focus-within:hidden sm:block">
        /
      </kbd>
      <button
        type="button"
        aria-label="Effacer la recherche"
        onClick={() => {
          if (input.current) input.current.value = '';
          input.current?.focus();
        }}
        className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 rounded-md p-1.5 text-muted group-focus-within:block hover:bg-raised"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </form>
  );
}
