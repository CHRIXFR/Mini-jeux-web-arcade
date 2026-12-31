const { test, expect } = require('@playwright/test');

test('le décor, la borne, le plateau et les 19 cartes sont visibles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?test=true#/');
  await expect(page.locator('.hero-title')).toContainText('Petits jeux.');
  await expect(page.locator('.hero-sun')).toHaveCSS('background-image', /gradient/);
  await expect(page.locator('.hero-cabinet-screen')).toBeVisible();
  await expect(page.locator('.hero-mountain')).toHaveCount(2);
  await expect(page.locator('#featured-title')).toHaveText('Tetris');
  await expect(page.locator('.featured-board .feature-block')).toHaveCount(3);
  await expect(page.locator('.game-card .game-icon')).toHaveCount(19);
  await expect(page.locator('.game-cta')).toHaveCount(19);
  await expect(page.locator('.game-index').last()).toHaveText('19');
  await expect(page.locator('#home-page')).toBeVisible();
  const layout = await page.evaluate(async () => {
    const fonts = await document.fonts.load('600 18px Outfit');
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const hero = document.querySelector('.hero').getBoundingClientRect();
    return {
      fontLoaded: fonts.length > 0,
      extraWidth: document.documentElement.scrollWidth - innerWidth,
      gap: Math.round(hero.top - header.bottom),
    };
  });
  expect(layout).toEqual({ fontLoaded: true, extraWidth: 0, gap: 0 });
  const avatar = page.locator('#avatar-changelog img');
  await avatar.evaluate((image) => image.decode());
  await expect(avatar).toBeVisible();
  await expect(page.locator('#avatar-changelog video')).toHaveJSProperty('paused', true);
  await page.locator('#avatar-changelog').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.locator('.featured-cta').click();
  await expect(page).toHaveURL(/#\/jeu\/tetris$/);
});

test('les anciens records et le dernier jeu sont relus sans modifier les clés historiques', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('arcade_last_game', 'echecs');
    localStorage.setItem('arcade_hs_paires', JSON.stringify({ type: 'time', score: 33 }));
    localStorage.setItem('arcade_hs_tetris', JSON.stringify({ type: 'points', score: 5420 }));
  });
  await page.goto('/?test=true#/');
  await expect(page.locator('[data-record]')).toHaveText('5420');
  await expect(page.locator('[data-id="paires"] .hs-badge')).toContainText('00:33');
  await page.getByRole('button', { name: 'Reprendre Échecs' }).click();
  await expect(page).toHaveURL(/#\/jeu\/echecs$/);
  await page.locator('#modal-btn-quit').click();
  await expect(page.locator('.games-grid')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('arcade_last_game'))).toBe('echecs');
});

test('le tri au clavier est conservé après rechargement', async ({ page }) => {
  await page.goto('/?test=true#/');
  const first = page.locator('.game-card').first();
  await expect(first).toHaveAttribute('data-id', 'pendu');
  await first.locator('.drag-handle').press('ArrowRight');
  await expect(first).toHaveAttribute('data-id', 'mots-meles');
  await page.reload();
  await expect(first).toHaveAttribute('data-id', 'mots-meles');
  await expect(first.locator('.game-index')).toHaveText('01');
});
