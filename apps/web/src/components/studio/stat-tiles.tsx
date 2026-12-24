import { cx } from '@/lib/cx';
import { formatNumber } from '@/lib/format';

/** Chaque mesure garde sa couleur d'une page à l'autre. */
const TINTS = {
  Vues: 'bg-pastel-lilac',
  Abonnés: 'bg-pastel-sky',
  "J'aime": 'bg-pastel-pink',
  "Je n'aime pas": 'bg-pastel-butter',
  Commentaires: 'bg-pastel-mint',
};

type StatTilesProps = { stats: { label: keyof typeof TINTS; value: number }[] };

export const StatTiles = ({ stats }: StatTilesProps) => (
  <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {stats.map(({ label, value }) => (
      <div key={label} className={cx('rounded-xl p-5', TINTS[label])}>
        <dt className="text-sm">{label}</dt>
        <dd className="mt-1 text-3xl font-bold">{formatNumber(value)}</dd>
      </div>
    ))}
  </dl>
);
