import { expect, test } from '@playwright/test';
import { deleteAccount, newAccount, signUp, uploadClip } from './helpers';

test('un envoi se met en pause et reprend, et un fichier illisible est signalé', async ({
  page,
}) => {
  const account = newAccount('Reprise Test');
  await signUp(page, account);
  await page.goto('/studio/upload');

  // Connexion ralentie à 4 Mo/s, pour avoir le temps d'interrompre l'envoi de 24 Mo.
  const network = await page.context().newCDPSession(page);
  await network.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: 4 * 1024 * 1024,
  });
  await page.getByTestId('video-file').setInputFiles({
    name: 'fichier_casse.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.alloc(24 * 1024 * 1024, 'x'),
  });

  await expect(page.getByLabel('Titre')).toHaveValue('fichier casse');
  const progress = page.getByRole('progressbar', { name: 'Envoi du fichier' });
  const percent = async () => Number(await progress.getAttribute('aria-valuenow'));
  await expect.poll(percent).toBeGreaterThan(30);
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText('Envoi en pause')).toBeVisible();
  const paused = await percent();
  await page.waitForTimeout(1000);
  expect(await percent()).toBe(paused);

  // La reprise doit repartir d'un morceau déjà reçu, jamais du début.
  const offsets: number[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PATCH') offsets.push(Number(request.headers()['upload-offset']));
  });
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect(page.getByText('Le traitement a échoué')).toBeVisible({ timeout: 40_000 });
  expect(offsets[0]).toBeGreaterThan(0);

  await page.getByRole('link', { name: 'Studio' }).click();
  await expect(page.getByRole('cell', { name: 'Échec' })).toBeVisible();
  await deleteAccount(page, account);
});

test('la miniature, la photo, la bannière et les playlists se personnalisent', async ({ page }) => {
  const account = newAccount('Images Test');
  await signUp(page, account);
  const image = { name: 'image.png', mimeType: 'image/png', buffer: await page.screenshot() };
  const loaded = (selector: string) =>
    expect
      .poll(() =>
        page
          .locator(selector)
          .first()
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0);

  await uploadClip(page);
  await expect(page.getByText('Ta vidéo est prête')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('link', { name: 'Studio' }).click();
  await page.getByRole('link', { name: 'clip' }).click();
  await page.locator('fieldset input[type=file]').setInputFiles(image);
  await expect(page.locator('img[src*="custom-"]')).toBeVisible();
  await loaded('img[src*="custom-"]');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Miniature 1' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await loaded('img[src*="custom-"]');

  await page.goto('/settings');
  await page.locator('input[type=file][aria-label="Photo"]').setInputFiles(image);
  await loaded('main img[src*="avatar-"]');
  await page.locator('input[type=file][aria-label="Bannière"]').setInputFiles(image);
  await loaded('main img[src*="banner-"]');
  await page.getByLabel('Nom de la chaîne').fill('Nouveau nom');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Chaîne mise à jour')).toBeVisible();
  await page.goto(`/@${account.handle}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Nouveau nom' })).toBeVisible();
  await loaded('main img[src*="banner-"]');

  await page.goto('/@automate');
  await page.getByRole('article').first().getByRole('link').first().click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.getByRole('button', { name: 'Nouvelle playlist' }).click();
  await page.getByPlaceholder('Nom de la playlist').fill('Brouillon');
  await page.getByRole('button', { name: 'Créer' }).click();
  await expect(page.getByRole('checkbox', { name: 'Brouillon' })).toBeChecked();
  await page.goto('/library');
  await page.getByRole('link', { name: 'Brouillon' }).click();
  await page.getByRole('button', { name: 'Modifier' }).click();
  await page.getByRole('dialog').getByLabel('Titre').fill('Favoris');
  await page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Favoris' })).toBeVisible();
  await page.getByRole('button', { name: /^Retirer/ }).click();
  await expect(page.getByRole('heading', { name: 'Cette playlist est vide' })).toBeVisible();
  await page.getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
  await expect(page).toHaveURL(/\/library$/);
  await expect(page.getByRole('link', { name: 'Favoris' })).toHaveCount(0);
  await deleteAccount(page, account);
});
