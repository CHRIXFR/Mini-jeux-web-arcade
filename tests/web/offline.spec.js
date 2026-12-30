const { test, expect } = require('@playwright/test');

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
  await page.locator('.game-card').filter({ hasText: 'Paires' }).click();
  await expect(page.locator('#game-start-modal')).toBeVisible();
  await page.locator('#modal-btn-start').click();
  await expect(page.locator('#pa-grid .pa-card')).toHaveCount(12);
});
