const { test, expect } = require('@playwright/test');

test.describe('nouveau socle web', () => {
  test('accueil rend le registre des 19 jeux', async ({ page }) => {
    await page.goto('/?test=true#/');
    await expect(page.locator('.games-grid')).toBeVisible();
    await expect(page.locator('.game-card')).toHaveCount(19);
    await expect(page.locator('#main-title')).toContainText('Arcade');
  });

  test('la navigation catalogue reste une ancre locale', async ({ page }) => {
    await page.goto('/?test=true#/');
    if (await page.locator('#mobile-menu-btn').isVisible()) await page.locator('#mobile-menu-btn').click();
    await page.locator('[data-nav-catalogue]').click();
    await expect(page.locator('#games-grid-container')).toBeInViewport();
    await expect(page).toHaveURL(/#\/$/);
  });

  test('une route de jeu charge son module à la demande', async ({ page }) => {
    await page.goto('/?test=true#/jeu/paires');
    await expect(page.locator('#game-mount')).toBeVisible();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('body')).toHaveClass(/in-game/);
  });

  test('Paires utilise le contrat natif et son cycle de vie', async ({ page }) => {
    await page.goto('/?test=true#/jeu/paires');
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#pa-grid .pa-card')).toHaveCount(12);
    await expect(page.locator('[data-topbar-id="paires-topbar"]')).toBeVisible();
    const pairIds = await page.locator('#pa-grid .pa-card').evaluateAll((cards) => {
      const groups = new Map();
      for (const card of cards) {
        const value = card.querySelector('.pa-card-back')?.textContent?.trim();
        groups.set(value, [...(groups.get(value) || []), card.dataset.id]);
      }
      return [...groups.values()].find((ids) => ids.length === 2);
    });
    await page.locator(`.pa-card[data-id="${pairIds[0]}"]`).click();
    await page.locator(`.pa-card[data-id="${pairIds[1]}"]`).click();
    await expect(page.locator('.pa-card.matched')).toHaveCount(2, { timeout: 2000 });
  });

  test('une route invalide revient à l’accueil', async ({ page }) => {
    await page.goto('/?test=true#/jeu/inconnu');
    await expect(page.locator('.games-grid')).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });

  test('les transitions détruisent le jeu courant', async ({ page }) => {
    await page.goto('/?test=true#/jeu/snake');
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 15000 });
    await page.goto('/?test=true#/');
    await expect(page.locator('.games-grid')).toBeVisible();
    await expect(page.locator('#game-mount')).toHaveCount(0);
  });

  test('quitter le Pendu pendant le chargement du dictionnaire permet de rejouer', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const dictionary = Promise.withResolvers();
    await page.route('**/*dictionary.json', async (route) => route.fulfill({ json: await dictionary.promise }));
    await page.goto('/?test=true#/jeu/pendu');
    const pending = page.waitForRequest('**/*dictionary.json');
    await page.locator('#modal-btn-start').click();
    await pending;
    await expect(page.locator('#hg-btn-reset')).toBeDisabled();
    await page.locator('.game-back-button').click();
    await expect(page.locator('.games-grid')).toBeVisible();
    dictionary.resolve(['ARCADE']);

    await page.goto('/?test=true#/jeu/pendu');
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.hg-key').first()).toBeEnabled();
    await page.locator('.hg-key[data-letter="A"]').click();
    await expect(page.locator('.hg-letter-slot').filter({ hasText: 'A' })).toHaveCount(2);
    expect(errors).toEqual([]);
    await expect(page.locator('.hg-playfield')).toHaveCSS('grid-template-areas', /drawing/);
  });

  test('le module web ne recrée pas le registre global et démarre Tetris', async ({ page }) => {
    await page.goto('/?test=true#/jeu/tetris');
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#tetris-grid')).toBeVisible();
    await expect(page.locator('#tetris-grid .tetris-cell')).toHaveCount(200);
    expect(await page.evaluate(() => typeof window.arcade)).toBe('undefined');
  });

  test('Échecs charge son moteur local uniquement à l’usage', async ({ page }) => {
    await page.goto('/?test=true#/jeu/echecs');
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#ec-board')).toBeVisible();
    await expect(page.locator('#ec-board .ec-square')).toHaveCount(64);
    expect(await page.locator('script[data-arcade-chess-engine]').count()).toBe(1);
  });

  test('le shell expose les états et contrôles accessibles', async ({ page }) => {
    await page.goto('/?test=true#/jeu/paires');
    await expect(page.locator('#modal-btn-start')).toBeFocused();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.game-topbar')).toHaveAttribute('role', 'region');
    await expect(page.locator('#pa-grid')).toHaveAttribute('aria-label', /Grille/);
    await expect(page.locator('.game-back-button')).toHaveAttribute('aria-label', /accueil/);
    expect(await page.locator('[onclick]').count()).toBe(0);
  });

  test('les 19 entrées du registre peuvent être montées', async ({ page }) => {
    test.slow();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const ids = [
      'pendu',
      'mots-meles',
      'paires',
      'sudoku',
      'match-3',
      'scrabble',
      'capitales',
      'tetris',
      'objets-caches',
      'blind-test',
      'snake',
      'neon-pulse',
      '421',
      'uno',
      'suite-logique',
      'mastermind',
      'solitaire',
      'bataille-navale',
      'echecs',
    ];
    for (const id of ids) {
      await page.goto(`/?test=true#/jeu/${id}`);
      await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 15000 });
      await page.locator('#modal-btn-start').click();
      await expect(page.locator('.game-topbar')).toBeVisible({ timeout: 15000 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        `Débordement horizontal détecté pour ${id}`
      ).toBe(true);
      await page.goto('/?test=true#/');
      await expect(page.locator('.games-grid')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
