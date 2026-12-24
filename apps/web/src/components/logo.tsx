/** Un tube vu de face, dont l'anneau est resté ouvert. */
export const Logo = () => (
  <span className="flex items-center gap-1.5">
    <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="10" className="fill-accent" />
      <g className="fill-none stroke-accent-ink">
        <path d="M22.4 9.6A9 9 0 1 0 25 16" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="16" cy="16" r="3" className="fill-accent-ink" />
    </svg>
    <span className="text-xl font-bold tracking-tighter">FreeTube</span>
  </span>
);
