import { formatNumber } from '@/lib/format';

export const StatTiles = ({ stats }: { stats: { label: string; value: number }[] }) => (
  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-line lg:grid-cols-4">
    {stats.map(({ label, value }) => (
      <div key={label} className="bg-surface p-5">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="mt-1 font-display text-3xl font-bold">{formatNumber(value)}</dd>
      </div>
    ))}
  </dl>
);
