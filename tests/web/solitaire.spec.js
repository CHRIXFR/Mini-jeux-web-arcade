const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/?test=true#/jeu/solitaire');
  await page.locator('#modal-btn-start').click();
});

test('distribution, fondation, déplacement de la défausse et annulation', async ({ page }) => {
  await expect(page.locator('.sol-column')).toHaveCount(7);
  await expect(page.locator('.sol-column .sol-card-face')).toHaveCount(7);
  await expect(page.locator('.sol-card-back')).toHaveCount(21);
  await page.locator('.sol-column').nth(0).locator('[data-action="card"]').click();
  await expect(page.locator('.sol-status')).toContainText('As de pique sélectionné');
  await page.locator('[data-action="foundation"][data-column="0"]').click();
  await expect(page.locator('[data-action="foundation"][data-column="0"]')).toHaveAttribute(
    'aria-label',
    /As de pique/
  );
  await page.locator('[data-action="undo"]').click();
  await expect(page.locator('.sol-column').nth(0).locator('[data-action="card"]')).toHaveAttribute(
    'aria-label',
    'As de pique'
  );
  await page.locator('.sol-column').nth(0).locator('[data-action="card"]').click();
  await expect(page.locator('[data-action="auto"]')).toBeEnabled();
  await page.locator('[data-action="auto"]').click();
  await expect(page.locator('[data-action="foundation"][data-column="0"]')).toHaveAttribute(
    'aria-label',
    /As de pique/
  );
  await page.locator('[data-action="undo"]').click();
  await page.locator('[data-action="stock"]').click();
  await page.locator('.sol-waste [data-action="card"]').click();
  await expect(page.locator('.sol-waste .sol-card')).toHaveClass(/is-selected/);
  await page.locator('.sol-column').nth(4).locator('[data-action="card"]').click();
  await expect(page.locator('.sol-column').nth(4).locator('[data-action="card"]').last()).toHaveAttribute(
    'aria-label',
    'Dame de cœur'
  );
  await page.locator('[data-action="undo"]').click();
  await expect(page.locator('.sol-waste [data-action="card"]')).toHaveAttribute('aria-label', 'Dame de cœur');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('la pioche peut être retournée et son retournement annulé', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Parcours de pioche complet vérifié sur ordinateur');
  for (let i = 0; i < 24; i++) await page.locator('[data-action="stock"]').click();
  await expect(page.locator('[data-action="stock"]')).toHaveAttribute('aria-label', 'Retourner la défausse');
  await page.locator('[data-action="stock"]').click();
  await expect(page.locator('[data-action="stock"]')).toHaveAttribute('aria-label', '24 cartes dans la pioche');
  await page.locator('[data-action="undo"]').click();
  await expect(page.locator('[data-action="stock"]')).toHaveAttribute('aria-label', 'Retourner la défausse');
  await expect(page.locator('.sol-waste [data-action="card"]')).toBeVisible();
});

test('les cartes et les fondations sont utilisables au clavier', async ({ page }) => {
  const ace = page.locator('.sol-column').first().locator('[data-action="card"]');
  await ace.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.sol-card.is-selected')).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab');
  const foundation = page.locator('[data-action="foundation"][data-column="0"]');
  await expect(foundation).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(foundation).toHaveAttribute('aria-label', /As de pique/);
  await expect(foundation).toBeFocused();
});
