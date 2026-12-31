const { test, expect } = require('@playwright/test');

const viewports = [
  { width: 1280, height: 720 },
  { width: 412, height: 800 },
  { width: 914, height: 412 },
];

async function startGame(page, id, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(`/?test=true#/jeu/${id}`);
  await page.locator('#modal-btn-start').click();
}

async function expectFullyVisible(page, selector) {
  const box = await page.locator(selector).boundingBox();
  const viewport = page.viewportSize();
  expect(box, `${selector} doit être visible`).not.toBeNull();
  expect(box.x, selector).toBeGreaterThanOrEqual(0);
  expect(box.y, selector).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, selector).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.y + box.height, selector).toBeLessThanOrEqual(viewport.height + 1);
}

for (const viewport of viewports) {
  test(`Scrabble garde grille, chevalet et actions visibles en ${viewport.width} × ${viewport.height}`, async ({
    page,
  }) => {
    await startGame(page, 'scrabble', viewport);
    for (const selector of ['#scr-board', '#scr-rack', '#scr-btn-play', '#scr-btn-hint']) {
      await expectFullyVisible(page, selector);
    }
    const tile = page.locator('#scr-rack .scr-tile:not([aria-label^="Joker"])').first();
    await tile.click();
    await page.locator('.scr-cell[data-row="7"][data-col="7"]').click();
    await expect(page.locator('.scr-cell[data-row="7"][data-col="7"] .scr-tile')).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test(`Sudoku garde la grille et le pavé accessibles en ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await startGame(page, 'sudoku', viewport);
    for (const selector of ['#sudoku-grid', '.number-pad', '#btn-hint']) {
      await expectFullyVisible(page, selector);
    }
    const cell = page.locator('#sudoku-grid .grid-cell:not(.fixed)').first();
    await cell.click();
    await page.locator('.num-btn:not(.completed)').first().click();
    await expect(cell).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

for (const viewport of viewports) {
  test(`UNO garde la pioche, la main et les actions visibles en ${viewport.width} × ${viewport.height}`, async ({
    page,
  }) => {
    await startGame(page, 'uno', viewport);
    for (const selector of ['#uno-draw-pile', '#uno-hand', '#uno-btn-uno']) {
      await expectFullyVisible(page, selector);
    }
    await page.locator('#uno-draw-pile').click();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

for (const [id, board, controls] of [
  ['tetris', '#tetris-grid', '.tetris-controls-mobile'],
  ['snake', '#sk-grid', '.sk-dpad'],
]) {
  for (const viewport of viewports) {
    test(`${id} garde le terrain et les commandes visibles en ${viewport.width} × ${viewport.height}`, async ({
      page,
    }) => {
      await startGame(page, id, viewport);
      await expectFullyVisible(page, board);
      await expectFullyVisible(page, controls);
    });
  }
}

test('Capitales garde le drapeau et les réponses visibles sur un petit écran', async ({ page }) => {
  await startGame(page, 'capitales', { width: 412, height: 800 });
  await expectFullyVisible(page, '#cap-flag-pic');
  await expectFullyVisible(page, '#cap-options');
});
