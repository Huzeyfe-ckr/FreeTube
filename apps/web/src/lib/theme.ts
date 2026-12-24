export const THEME_COOKIE = 'theme';
export type Theme = 'light' | 'dark' | 'system';

export const parseTheme = (value: string | undefined): Theme =>
  value === 'light' || value === 'dark' ? value : 'system';

/** Exécuté avant le premier affichage : évite l'éclair blanc quand le système est en sombre. */
export const themeScript = `if(!/(?:^|; )${THEME_COOKIE}=(light|dark)/.test(document.cookie)&&matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')`;

export function applyTheme(theme: Theme) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  const dark =
    theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}
