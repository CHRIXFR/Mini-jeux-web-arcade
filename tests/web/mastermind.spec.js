const { test, expect } = require('@playwright/test');

async function enterColors(page, colors) {
  for (const color of colors) await page.locator(`[data-action="color"][data-color="${color}"]`).click();
}

async function startDuo(page, secret) {
  await page.goto('/?test=true#/jeu/mastermind');
  await page.locator('[data-diff="duo"]').click();
  await page.locator('#modal-btn-start').click();
  await expect(page.locator('[data-action="submit"]')).toBeDisabled();
  await enterColors(page, secret);
  await page.locator('[data-action="submit"]').click();
  await expect(page.locator('.mmind-handoff')).toBeVisible();
  await expect(page.locator('.mmind-token')).toHaveCount(0);
  await page.locator('[data-action="ready"]').click();
}

test('solo permet de modifier et valider une combinaison', async ({ page }) => {
  await page.goto('/?test=true#/jeu/mastermind');
  await page.locator('#modal-btn-start').click();
  await expect(page.locator('[data-action="submit"]')).toBeDisabled();
  await enterColors(page, ['rouge', 'bleu', 'vert', 'jaune']);
  await page.locator('[data-action="slot"][data-index="1"]').click();
  await page.locator('[data-action="color"][data-color="violet"]').click();
  await expect(page.locator('[data-action="slot"][data-index="1"]')).toHaveAttribute(
    'aria-label',
    'Position 2, Violet'
  );
  await page.locator('[data-action="submit"]').click();
  await expect(page.locator('.mmind-history-row')).toHaveCount(1);
  await expect(page.locator('.mmind-history-row')).toHaveAttribute('aria-label', /Rouge, Violet, Vert, Jaune/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('la palette et la validation fonctionnent au clavier', async ({ page }) => {
  await page.goto('/?test=true#/jeu/mastermind');
  await page.locator('#modal-btn-start').click();
  await page.locator('[data-action="color"][data-color="rouge"]').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
  await expect(page.locator('.mmind-slot[aria-label$="Rouge"]')).toHaveCount(4);
  await page.locator('[data-action="submit"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.mmind-history-row')).toHaveCount(1);
});

test('duel local cache le code et compte les doublons avant la victoire', async ({ page }) => {
  await startDuo(page, ['rouge', 'rouge', 'bleu', 'vert']);
  await expect(page.locator('.mmind-secret-row')).toHaveCount(0);
  await enterColors(page, ['rouge', 'bleu', 'rouge', 'jaune']);
  await page.locator('[data-action="submit"]').click();
  await expect(page.locator('.mmind-status')).toContainText('1 bien placé, 2 mal placés');
  await expect(page.locator('.mmind-history-row')).toHaveAttribute('aria-label', /1 bien placé, 2 mal placés/);
  await enterColors(page, ['rouge', 'rouge', 'bleu', 'vert']);
  await page.locator('[data-action="submit"]').click();
  await expect(page.locator('.mmind-status')).toContainText('Code trouvé en 2 essais');
  await expect(page.locator('.mmind-secret-row')).toHaveAttribute('aria-label', /Rouge, Rouge, Bleu, Vert/);
  await page.locator('.mmind-secret [data-action="restart"]').click();
  await expect(page.locator('#game-start-modal')).toBeVisible();
});

test('le code est révélé après dix essais incorrects', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Parcours de défaite vérifié sur ordinateur');
  await startDuo(page, ['rouge', 'rouge', 'rouge', 'rouge']);
  for (let i = 0; i < 10; i++) {
    await enterColors(page, ['bleu', 'bleu', 'bleu', 'bleu']);
    await page.locator('[data-action="submit"]').click();
  }
  await expect(page.locator('.mmind-status')).toContainText('dix essais sont utilisés');
  await expect(page.locator('.mmind-history-row')).toHaveCount(10);
  await expect(page.locator('.mmind-secret-row')).toHaveAttribute('aria-label', /Rouge, Rouge, Rouge, Rouge/);
  await expect(page.locator('[data-action="submit"]')).toHaveCount(0);
});
