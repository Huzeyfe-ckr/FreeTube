import { CircleAlert, CircleCheck, CloudUpload, Hourglass, LoaderCircle } from 'lucide-react';
import type { VideoRow } from '@/lib/types';

/** État du traitement, toujours avec une icône et un texte, jamais la couleur seule. */
export function StatusBadge({
  status,
  processing_progress,
}: Pick<VideoRow, 'status' | 'processing_progress'>) {
  const [Icon, label, className] = {
    uploading: [CloudUpload, 'Envoi incomplet', 'text-muted'],
    queued: [Hourglass, 'En attente', 'text-muted'],
    processing: [
      LoaderCircle,
      `Traitement ${processing_progress} %`,
      'text-link [&>svg]:animate-spin',
    ],
    ready: [CircleCheck, 'Prête', 'text-ink'],
    failed: [CircleAlert, 'Échec', 'text-danger'],
  }[status] as [typeof CircleCheck, string, string];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${className}`}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </span>
  );
}

export const ProgressBar = ({ value, label }: { value: number; label: string }) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value)}
    className="h-2 overflow-hidden rounded-full bg-raised"
  >
    <div
      className="h-full rounded-full bg-accent transition-[width] duration-500"
      style={{ width: `${value}%` }}
    />
  </div>
);
