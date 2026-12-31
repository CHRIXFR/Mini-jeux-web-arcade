const { test, expect } = require('@playwright/test');

const start = async (page, mode = 'solo') => {
  await page.goto('/?test=true#/jeu/bataille-navale');
  if (mode === 'duo') await page.locator('[data-diff="duo"]').click();
  await page.locator('#modal-btn-start').click();
};

test('placement manuel, contrôles et réponse de l’ordinateur', async ({ page }) => {
  await start(page);
  await page.locator('[data-action="place"][data-cell="9"]').click();
  await expect(page.locator('.bn-status')).toContainText('Placement impossible');
  await page.locator('[data-action="place"][data-cell="0"]').click();
  await expect(page.locator('.bn-ship')).toHaveCount(5);
  await page.locator('[data-action="rotate"]').click();
  await page.locator('[data-action="place"][data-cell="0"]').click();
  await expect(page.locator('.bn-status')).toContainText('Placement impossible');
  await page.locator('[data-action="random"]').click();
  await expect(page.locator('.bn-ship')).toHaveCount(17);
  await page.locator('[data-action="confirm"]').click();
  await expect(page.locator('.bn-board-panel').first().locator('.bn-ship')).toHaveCount(0);
  await page.locator('[data-action="fire"][data-cell="0"]').click();
  await expect(page.locator('.bn-status')).toContainText('Ordinateur tire', { timeout: 5000 });
  await expect(page.locator('.bn-board-panel').first().locator('[data-cell="0"]')).toBeDisabled();
  await expect(page.locator('.bn-board-panel').last().locator('.bn-hit, .bn-miss')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('duel local : les flottes restent cachées au relais et les tirs alternent', async ({ page }) => {
  await start(page, 'duo');
  await page.locator('[data-action="random"]').click();
  await page.locator('[data-action="confirm"]').click();
  await expect(page.locator('.bn-handoff')).toContainText('Joueur 2');
  await expect(page.locator('.bn-grid')).toHaveCount(0);
  await page.locator('[data-action="ready"]').click();
  await page.locator('[data-action="random"]').click();
  await page.locator('[data-action="confirm"]').click();
  await expect(page.locator('.bn-handoff')).toContainText('Joueur 1');
  await page.locator('[data-action="ready"]').click();
  await expect(page.locator('.bn-board-panel').first().locator('.bn-ship')).toHaveCount(0);
  await page.locator('[data-action="fire"][data-cell="0"]').click();
  await expect(page.locator('.bn-status')).toContainText('Joueur 1 tire en A1');
  await page.locator('[data-action="pass"]').click();
  await expect(page.locator('.bn-grid')).toHaveCount(0);
  await expect(page.locator('.bn-handoff')).toContainText('Joueur 2');
  await page.locator('[data-action="ready"]').click();
  await page.locator('[data-action="fire"][data-cell="1"]').click();
  await expect(page.locator('.bn-status')).toContainText('Joueur 2 tire en A2');
  await page.locator('[data-action="pass"]').click();
  await page.locator('[data-action="ready"]').click();
  await expect(page.locator('.bn-board-panel').first().locator('[data-cell="0"]')).toBeDisabled();
  await expect(page.locator('.bn-board-panel').last().locator('[data-cell="1"]')).toHaveClass(/bn-(hit|miss)/);
});

test('une partie complète se termine quand la flotte est coulée', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Parcours complet vérifié sur ordinateur');
  test.setTimeout(90000);
  await start(page, 'duo');
  await page.locator('[data-action="random"]').click();
  const playerOneShips = await page
    .locator('.bn-ship')
    .evaluateAll((cells) => cells.map((cell) => Number(cell.dataset.cell)));
  const safeShots = Array.from({ length: 100 }, (_, i) => i).filter((i) => !playerOneShips.includes(i));
  await page.locator('[data-action="confirm"]').click();
  await page.locator('[data-action="ready"]').click();
  await page.locator('[data-action="random"]').click();
  const playerTwoShips = await page
    .locator('.bn-ship')
    .evaluateAll((cells) => cells.map((cell) => Number(cell.dataset.cell)));
  await page.locator('[data-action="confirm"]').click();
  await page.locator('[data-action="ready"]').click();

  for (let i = 0; i < playerTwoShips.length; i++) {
    await page.locator(`[data-action="fire"][data-cell="${playerTwoShips[i]}"]`).click();
    if (i === playerTwoShips.length - 1) break;
    await page.locator('[data-action="pass"]').click();
    await page.locator('[data-action="ready"]').click();
    await page.locator(`[data-action="fire"][data-cell="${safeShots[i]}"]`).click();
    await page.locator('[data-action="pass"]').click();
    await page.locator('[data-action="ready"]').click();
  }
  await expect(page.locator('.bn-status')).toContainText('Joueur 1 remporte la partie');
  await expect(page.locator('[data-action="fire"]')).toHaveCount(0);
  await page.locator('[data-action="restart"]').click();
  await expect(page.locator('#game-start-modal')).toBeVisible();
});
