const { test, expect } = require('@playwright/test');

test('la mise à jour affiche la v2 même si le navigateur a conservé la v1', async ({ page, context }) => {
  await page.goto('/?test=true');
  await page.evaluate(async () => {
    const previous = await caches.open('arcade-core-v2026-05-01-3');
    for (const url of ['./', './index.html']) {
      await previous.put(
        url,
        new Response('<title>Ancien accueil</title>', { headers: { 'Content-Type': 'text/html' } })
      );
    }
    const otherSite = await caches.open('arcade-core-other');
    await otherSite.put('/other/index.html', new Response('Autre site'));
    const earlierWeb = await caches.open('arcade-web-v2-4');
    await earlierWeb.put('./index.html', new Response('Ancien décor'));
    localStorage.setItem('arcade_theme_fixed', 'dark');
  });
  await page.goto('/');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.reload();
  await expect(page.locator('.game-card')).toHaveCount(19);
  const cacheNames = await page.evaluate(() => caches.keys());
  expect(cacheNames).not.toContain('arcade-core-v2026-05-01-3');
  expect(cacheNames).not.toContain('arcade-web-v2-4');
  expect(cacheNames).toContain('arcade-core-other');
  await context.setOffline(true);
  await page.goto('/?source=pwa');
  await expect(page.locator('.game-card')).toHaveCount(19);
  expect(await page.evaluate(() => localStorage.getItem('arcade_theme_fixed'))).toBe('dark');
});

test('la base web reste jouable hors ligne après préparation du cache', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForSelector('.games-grid');
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.ready;
    return registration.active?.state === 'activated';
  });
  await page.reload();
  await context.setOffline(true);

  await page.goto('/?source=offline-web');
  await expect(page.locator('.games-grid')).toBeVisible();
  await page.locator('#avatar-changelog img').evaluate((image) => image.decode());
  expect(await page.evaluate(async () => (await document.fonts.load('600 18px Outfit')).length)).toBeGreaterThan(0);
  await page.locator('.game-card').filter({ hasText: 'Paires' }).click();
  await expect(page.locator('#game-start-modal')).toBeVisible();
  await page.locator('#modal-btn-start').click();
  await expect(page.locator('#pa-grid .pa-card')).toHaveCount(12);
  await page.evaluate(() => {
    location.hash = '#/jeu/bataille-navale';
  });
  await expect(page.locator('#game-start-modal')).toBeVisible();
  await page.locator('#modal-btn-start').click();
  await page.locator('[data-action="random"]').click();
  await page.locator('[data-action="confirm"]').click();
  await expect(page.locator('[data-action="fire"]')).toHaveCount(100);
  await page.evaluate(() => {
    location.hash = '#/jeu/mastermind';
  });
  await expect(page.locator('#game-start-modal')).toBeVisible();
  await page.locator('#modal-btn-start').click();
  await expect(page.locator('.mmind-palette button')).toHaveCount(6);
  await page.evaluate(() => {
    location.hash = '#/jeu/solitaire';
  });
  await expect(page.locator('#game-start-modal')).toBeVisible();
  await page.locator('#modal-btn-start').click();
  await page.locator('[data-action="stock"]').click();
  await expect(page.locator('.sol-waste [data-action="card"]')).toBeVisible();
});
