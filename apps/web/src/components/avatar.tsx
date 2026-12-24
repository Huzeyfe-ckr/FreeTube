import { cx } from '@/lib/cx';
import { avatarUrl } from '@/lib/urls';

/** Pastels plus soutenus que les fonds, pour rester visibles à petite taille. */
const TINTS = ['#ffb8ca', '#ffcba4', '#f5dc7d', '#a5e0c0', '#a9d2f7', '#cbb9f8'];

type AvatarProps = {
  name: string;
  path: string | null;
  /** Taille de l'image, et du texte pour l'initiale. */
  className?: string;
};

export function Avatar({ name, path, className = 'size-9' }: AvatarProps) {
  const base = cx('shrink-0 rounded-full', className);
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
      className={cx(base, 'grid place-items-center font-medium text-[#2a2338] select-none')}
      style={{ background: TINTS[sum % TINTS.length] }}
    >
      {[...name.trim()][0]?.toUpperCase() ?? '?'}
    </span>
  );
}
