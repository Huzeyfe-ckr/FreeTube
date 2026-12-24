/** Un tube vu de face, dont l'anneau est resté ouvert. */
export function Logo({ label = true }: { label?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" className="fill-[#10191C] dark:fill-raised" />
        <path
          d="M22.4 9.6A9 9 0 1 0 25 16"
          fill="none"
          stroke="#FFC72C"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3" fill="#FFC72C" />
      </svg>
      {label && <span className="font-display text-xl font-bold tracking-tight">FreeTube</span>}
    </span>
  );
}
