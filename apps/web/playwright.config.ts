import { defineConfig, devices } from '@playwright/test';

/** Les tests visent l'application complète, lancée par `pnpm start`. */
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 3,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    locale: 'fr-FR',
    // Un élément absent échoue vite, au lieu d'épuiser le délai de tout le test.
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },
  // Chrome et non Chromium : ce dernier n'inclut pas le décodeur H.264 dont dépend la lecture.
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
});
