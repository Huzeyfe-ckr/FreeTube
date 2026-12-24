import { cx } from '@/lib/cx';
import { avatarUrl } from '@/lib/urls';

/** Teintes sombres, lisibles avec une initiale blanche dans les deux thèmes. */
const TINTS = ['#0b6e72', '#7a4b00', '#7b2d5b', '#2f5d3a', '#3b4a8c', '#8a3324'];

type AvatarProps = { name: string; path: string | null; className?: string };

export function Avatar({ name, path, className }: AvatarProps) {
  const base = cx('size-9 shrink-0 rounded-full', className);
  if (path) {
    return (
      <img
        src={avatarUrl(path)}
        alt=""
        loading="lazy"
        className={cx(base, 'bg-raised object-cover')}
      />
    );
  }
  const sum = [...name].reduce((total, char) => total + (char.codePointAt(0) ?? 0), 0);
  return (
    <span
      aria-hidden="true"
      className={cx(base, 'grid place-items-center font-display font-bold text-white select-none')}
      style={{ background: TINTS[sum % TINTS.length] }}
    >
      {[...name.trim()][0]?.toUpperCase() ?? '?'}
    </span>
  );
}
