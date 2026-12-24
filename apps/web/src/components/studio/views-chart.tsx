'use client';

import { useState } from 'react';
import { formatCompact, formatNumber } from '@/lib/format';

type Point = { day: string; views: number };

const shortDay = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const label = (day: string) => shortDay.format(new Date(`${day}T00:00:00Z`));
const viewsText = (value: number) => `${formatNumber(value)} ${value < 2 ? 'vue' : 'vues'}`;

/** Plus petit nombre rond (1, 2 ou 5 × 10ⁿ), pair pour que la graduation du milieu soit entière. */
function niceMax(value: number) {
  if (value <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 6, 8, 10].find((n) => n * power >= value) ?? 10;
  return step * power;
}

/** Vues par jour. Une seule série : le titre suffit, pas de légende. */
export function ViewsChart({ series }: { series: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...series.map((point) => point.views), 0));
  const total = series.reduce((sum, point) => sum + point.views, 0);
  const point = active === null ? null : series[active];

  return (
    <figure className="rounded-xl border bg-surface p-5">
      <figcaption className="mb-5">
        <h2 className="text-lg font-bold">Vues par jour</h2>
        <p className="text-sm text-muted">
          {viewsText(total)} sur les {series.length} derniers jours
        </p>
      </figcaption>

      <div className="flex gap-3">
        <div
          className="flex h-44 flex-col justify-between text-right text-xs text-muted tabular-nums"
          aria-hidden="true"
        >
          {[max, max / 2, 0].map((tick) => (
            <span key={tick} className="-my-2 leading-4">
              {formatCompact(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-44 flex-1">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {[0, 1, 2].map((line) => (
              <span key={line} className="h-px bg-line" />
            ))}
          </div>
          <div className="absolute inset-0 flex" role="group" aria-label="Vues par jour">
            {series.map(({ day, views }, index) => (
              // La colonne entière réagit au survol, pas seulement la barre.
              <button
                key={day}
                type="button"
                aria-label={`${label(day)} : ${viewsText(views)}`}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                className="flex h-full flex-1 cursor-default items-end justify-center px-px"
              >
                <span
                  className="w-full max-w-6 rounded-t bg-chart transition-[filter]"
                  style={{
                    height: `${(views / max) * 100}%`,
                    minHeight: views > 0 ? 2 : 0,
                    filter: active === index ? 'brightness(1.2)' : undefined,
                  }}
                />
              </button>
            ))}
          </div>
          {point && active !== null && (
            <div
              className="pointer-events-none absolute z-10 rounded-lg border bg-surface px-3 py-1.5 text-sm whitespace-nowrap shadow-lg shadow-black/10"
              style={{
                left: `${((active + 0.5) / series.length) * 100}%`,
                bottom: `calc(${(point.views / max) * 100}% + 8px)`,
                translate: active < 3 ? '-15% 0' : active > series.length - 4 ? '-85% 0' : '-50% 0',
              }}
            >
              <strong className="block">{viewsText(point.views)}</strong>
              <span className="text-muted">{label(point.day)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="mt-2 flex justify-between pl-9 text-xs text-muted" aria-hidden="true">
        {[0, Math.floor(series.length / 2), series.length - 1].map((index) => (
          <span key={index}>{series[index] && label(series[index].day)}</span>
        ))}
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted">Voir les chiffres</summary>
        <table className="mt-3 w-full max-w-xs tabular-nums">
          <thead className="text-left text-muted">
            <tr>
              <th className="py-1 font-medium">Jour</th>
              <th className="py-1 text-right font-medium">Vues</th>
            </tr>
          </thead>
          <tbody>
            {series.toReversed().map(({ day, views }) => (
              <tr key={day} className="border-t">
                <td className="py-1">{label(day)}</td>
                <td className="py-1 text-right">{formatNumber(views)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
