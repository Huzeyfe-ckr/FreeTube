import { expect, test } from '@playwright/test';
import { deleteAccount, newAccount, signUp } from './helpers';

test('une page privée renvoie vers la connexion, puis revient à la page demandée', async ({
  page,
}) => {
  const account = newAccount('Retour Test');
  await signUp(page, account);
  await page.getByRole('button', { name: 'Mon compte', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Se connecter' })).toBeVisible();

  await page.goto('/history');
  await expect(page).toHaveURL(/\/login\?next=%2Fhistory/);
  await page.getByLabel('Adresse e-mail').fill(account.email);
  await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText('E-mail ou mot de passe incorrect.')).toBeVisible();
  await expect(page.getByLabel('Adresse e-mail')).toHaveValue(account.email);

  await page.getByLabel('Mot de passe').fill(account.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/history$/);
  await deleteAccount(page, account);
});

test('le mot de passe oublié se réinitialise par e-mail', async ({ page, request }) => {
  test.skip(Boolean(process.env.E2E_BASE_URL), 'dépend de la boîte mail locale');
  const account = newAccount('Oubli Test');
  await signUp(page, account);
  await page.context().clearCookies();

  await page.goto('/forgot-password');
  await page.getByLabel('Adresse e-mail').fill(account.email);
  await page.getByRole('button', { name: 'Envoyer le lien' }).click();
  await expect(page.getByText(/un lien vient de lui être envoyé/)).toBeVisible();

  const mailbox = 'http://127.0.0.1:54324/api/v1';
  let messageId = '';
  await expect
    .poll(async () => {
      const response = await request.get(`${mailbox}/search?query=to:${account.email}`);
      messageId = (await response.json()).messages[0]?.ID ?? '';
      return messageId;
    })
    .not.toBe('');
  const { HTML } = await (await request.get(`${mailbox}/message/${messageId}`)).json();
  const link = /href="([^"]+verify[^"]+)"/.exec(HTML)?.[1]?.replaceAll('&amp;', '&');
  expect(link).toBeTruthy();

  await page.goto(link!);
  await expect(
    page.getByRole('heading', { name: 'Choisis un nouveau mot de passe' }),
  ).toBeVisible();
  await page.getByLabel('Nouveau mot de passe').fill('nouveau-secret-2027');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('button', { name: 'Mon compte', exact: true })).toBeVisible();
  await deleteAccount(page, account);
});

test("l'inscription signale les champs invalides", async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Identifiant').fill('é!');
  await page.getByLabel('Adresse e-mail').fill('pas-une-adresse');
  await page.getByLabel('Mot de passe').fill('court');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByText('Indique un nom')).toBeVisible();
  await expect(page.getByText(/3 à 30 caractères/)).toBeVisible();
  await expect(page.getByText('Adresse e-mail invalide')).toBeVisible();
  await expect(page.getByText('8 caractères minimum', { exact: true })).toBeVisible();
});
