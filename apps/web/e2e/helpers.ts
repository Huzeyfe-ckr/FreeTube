import path from 'node:path';
import { expect, type Page } from '@playwright/test';

export type Account = { name: string; handle: string; email: string; password: string };

export function newAccount(name: string): Account {
  const id = Math.random().toString(36).slice(2, 10);
  return {
    name,
    handle: `e2e_${id}`,
    email: `e2e-${id}@freetube.test`,
    password: `test-${id}-2026`,
  };
}

export async function signUp(page: Page, account: Account) {
  await page.goto('/signup');
  await page.getByLabel('Nom de la chaîne').fill(account.name);
  await page.getByLabel('Identifiant').fill(account.handle);
  await page.getByLabel('Adresse e-mail').fill(account.email);
  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('button', { name: 'Mon compte', exact: true })).toBeVisible();
}

/** Supprime le compte par l'interface : chaque test laisse la base comme il l'a trouvée. */
export async function deleteAccount(page: Page, account: Account) {
  await page.goto('/settings');
  await page.getByLabel(/pour confirmer/).fill(account.handle);
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Se connecter' })).toBeVisible();
}

export async function uploadClip(page: Page) {
  await page.goto('/studio/upload');
  await page
    .getByTestId('video-file')
    .setInputFiles(path.join(import.meta.dirname, 'fixtures/clip.mp4'));
}
