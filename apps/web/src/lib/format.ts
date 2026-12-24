const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('fr-FR');
const relative = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' });
const longDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' });

export const formatCompact = (value: number) => compact.format(value);
export const formatNumber = (value: number) => full.format(value);
export const formatDate = (iso: string) => longDate.format(new Date(iso));

/** En français, 0 et 1 sont au singulier, et « 1 million » appelle « de ». */
export function countLabel(value: number, one: string, many: string) {
  const elided = value >= 1_000_000 ? (/^[aeiouhéè]/i.test(many) ? "d'" : 'de ') : '';
  return `${formatCompact(value)} ${value < 2 ? one : elided + many}`;
}
export const formatViews = (value: number) => countLabel(value, 'vue', 'vues');
export const formatSubscribers = (value: number) => countLabel(value, 'abonné', 'abonnés');

/** 65 → « 1:05 », 3725 → « 1:02:05 » */
export function formatDuration(totalSeconds: number) {
  const total = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
];

export function timeAgo(iso: string, now = Date.now()) {
  const seconds = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  for (const [unit, size] of STEPS) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  }
  return "à l'instant";
}

export function formatBytes(bytes: number) {
  const units = ['o', 'Ko', 'Mo', 'Go'];
  const power = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), 3);
  const value = bytes / 1024 ** power;
  return `${value.toLocaleString('fr-FR', { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[power]}`;
}
