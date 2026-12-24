import { expect, test } from '@playwright/test';
import { deleteAccount, newAccount, signUp } from './helpers';

test('le menu se replie, et garde son état au rechargement', async ({ page }) => {
  await page.goto('/');
  const full = page.getByRole('navigation', { name: 'Navigation principale' });
  const mini = page.getByRole('navigation', { name: 'Navigation réduite' });
  await expect(full).toBeVisible();
  await expect(mini).toBeHidden();

  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(full).toHaveCount(0);
  await expect(mini).toBeVisible();
  await page.reload();
  await expect(mini).toBeVisible();
  await expect(full).toHaveCount(0);
});

test('sur la page de lecture, le menu s’ouvre par-dessus et se ferme en naviguant', async ({
  page,
}) => {
  await page.goto('/@automate');
  await page.getByRole('article').first().getByRole('link').first().click();
  await expect(page.getByRole('heading', { name: /commentaire/ })).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Menu' });
  await drawer.getByRole('link', { name: 'Tendances' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tendances' })).toBeVisible();
  await expect(drawer).toBeHidden();
});

test('une carte s’ajoute à « À regarder plus tard » depuis son menu', async ({ page }) => {
  const account = newAccount('Plus Tard Test');
  await signUp(page, account);
  await page.goto('/@automate');
  const card = page.getByRole('article').first();
  const title = await card.getByRole('heading').innerText();
  for (const message of [/^Ajoutée à/, /est déjà dans/]) {
    await card.hover();
    await card.getByRole('button', { name: /^Actions pour/ }).click();
    await page.getByRole('menuitem', { name: 'À regarder plus tard' }).click();
    await expect(page.getByText(message)).toBeVisible();
  }
  await page
    .getByRole('navigation', { name: 'Navigation principale' })
    .getByRole('link', { name: 'À regarder plus tard' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('À regarder plus tard');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await deleteAccount(page, account);
});

test('sur téléphone, la recherche s’ouvre depuis la loupe', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto('/');
  const field = page.getByRole('searchbox', { name: 'Rechercher' });
  await expect(field).toBeHidden();
  await page.getByRole('button', { name: 'Ouvrir la recherche' }).click();
  await expect(field).toBeFocused();
  await field.fill('onde');
  await field.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=onde/);
  await expect(page.getByRole('heading', { name: 'Résultats pour « onde »' })).toBeVisible();
  await expect(field).toBeHidden();
});
