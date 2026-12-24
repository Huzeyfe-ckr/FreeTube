import { expect, test } from '@playwright/test';
import { deleteAccount, newAccount, signUp, uploadClip } from './helpers';

test('publier, regarder, réagir, puis rendre privé et supprimer', async ({ browser }) => {
  const [authorContext, fanContext] = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  const [author, fan] = await Promise.all([authorContext.newPage(), fanContext.newPage()]);
  const alice = newAccount('Alice Test');
  const bob = newAccount('Bob Test');
  await Promise.all([signUp(author, alice), signUp(fan, bob)]);
  const title = `Essai ${alice.handle}`;
  let watchUrl = '';

  // Prouve que le statut arrive par WebSocket, et pas seulement par la relecture de secours.
  let liveUpdates = 0;
  author.on('websocket', (socket) =>
    socket.on('framereceived', ({ payload }) => {
      if (/"table":"videos"/.test(String(payload)) && /"UPDATE"/.test(String(payload)))
        liveUpdates++;
    }),
  );

  await test.step("l'autrice envoie une vidéo et remplit sa fiche pendant l'envoi", async () => {
    await uploadClip(author);
    await author.getByLabel('Titre').fill(title);
    await author
      .getByLabel('Description')
      .fill('0:00 Début\n0:07 Milieu\nVoir https://example.com');
    await author.getByLabel('Tags').fill('Essai, #essai, vidéo');
    await author.getByText('Publique', { exact: true }).click();
    await author.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(author.getByText('Modifications enregistrées')).toBeVisible();
  });

  await test.step('le worker la traite et le statut arrive en direct', async () => {
    await expect(author.getByText('Ta vidéo est prête')).toBeVisible({ timeout: 60_000 });
    expect(liveUpdates).toBeGreaterThan(0);
  });

  await test.step('un autre utilisateur la trouve et la regarde', async () => {
    await fan.getByRole('searchbox', { name: 'Rechercher' }).fill(alice.handle);
    await fan.keyboard.press('Enter');
    await fan.getByRole('link', { name: title }).click();
    await expect(fan.getByRole('heading', { level: 1, name: title })).toBeVisible();
    watchUrl = fan.url();

    const video = fan.locator('video').first();
    const view = fan.waitForResponse((response) => response.url().endsWith('/api/views'));
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 20_000 })
      .toBeGreaterThan(1);
    expect(await video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
    expect(await (await view).json()).toEqual({ counted: true });
  });

  await test.step('les chapitres déplacent la lecture', async () => {
    await fan.getByRole('button', { name: /Milieu/ }).click();
    await expect
      .poll(() =>
        fan
          .locator('video')
          .first()
          .evaluate((v: HTMLVideoElement) => v.currentTime),
      )
      .toBeGreaterThanOrEqual(7);
  });

  await test.step('il aime, commente et s’abonne', async () => {
    await fan.getByRole('button', { name: /^J'aime, 0/ }).click();
    await expect(fan.getByRole('button', { name: /^J'aime, 1/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await fan.getByRole('button', { name: "S'abonner" }).click();
    await expect(fan.getByRole('button', { name: 'Abonné', exact: true })).toBeEnabled();
    await fan.getByLabel('Ajouter un commentaire').fill('Très clair <script>alert(1)</script>');
    await fan.getByRole('button', { name: 'Commenter' }).click();
    await expect(fan.getByText('Très clair <script>alert(1)</script>')).toBeVisible();
    await fan.reload();
    await expect(fan.getByRole('button', { name: /^J'aime, 1/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  await test.step('il enregistre la vidéo dans une nouvelle playlist', async () => {
    await fan.getByRole('button', { name: 'Enregistrer' }).click();
    await fan.getByRole('button', { name: 'Nouvelle playlist' }).click();
    await fan.getByPlaceholder('Nom de la playlist').fill('Mes essais');
    await fan.getByRole('button', { name: 'Créer' }).click();
    await expect(fan.getByRole('checkbox', { name: 'Mes essais' })).toBeChecked();
    await fan.goto('/library');
    await fan.getByRole('link', { name: 'Mes essais' }).click();
    await expect(fan.getByRole('heading', { level: 1, name: 'Mes essais' })).toBeVisible();
    await expect(fan.getByRole('link', { name: title })).toBeVisible();
  });

  await test.step("l'autrice est notifiée et répond", async () => {
    await author.getByRole('button', { name: /Notifications, 2 non lues/ }).click();
    await author.getByRole('link', { name: /a commenté/ }).click();
    await author.getByRole('button', { name: 'Répondre' }).click();
    await author.getByLabel('Répondre à Bob Test').fill('Merci !');
    await author.getByLabel('Répondre à Bob Test').press('ControlOrMeta+Enter');
    await expect(author.getByText('Merci !')).toBeVisible();
    await expect(fan.getByRole('button', { name: /Notifications, 1 non lue/ })).toBeVisible();
  });

  await test.step('une fois privée, elle disparaît pour les autres, flux compris', async () => {
    const id = new URL(watchUrl).pathname.split('/').pop();
    expect((await fan.request.get(`/api/stream/${id}/master.m3u8`)).status()).toBe(200);
    await author.goto(`/studio/videos/${id}`);
    await author.getByText('Privée', { exact: true }).click();
    await author.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(author.getByText('Modifications enregistrées')).toBeVisible();

    expect((await fan.goto(watchUrl))?.status()).toBe(404);
    expect((await fan.request.get(`/api/stream/${id}/master.m3u8`)).status()).toBe(404);
    expect((await author.request.get(`/api/stream/${id}/master.m3u8`)).status()).toBe(200);
  });

  await test.step("l'autrice supprime la vidéo", async () => {
    await author.getByRole('button', { name: 'Supprimer' }).click();
    await author.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
    await expect(author.getByRole('heading', { name: "Ta première vidéo t'attend" })).toBeVisible();
  });

  await Promise.all([deleteAccount(author, alice), deleteAccount(fan, bob)]);
});
