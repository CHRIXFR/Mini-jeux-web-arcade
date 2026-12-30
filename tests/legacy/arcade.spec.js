const { test, expect } = require('@playwright/test');

test.describe('Mini-jeux-web Arcade - Tests de régression visuelle v2', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // S'assurer que le contenu principal est visible
    await page.waitForSelector('.games-grid', { state: 'visible' });
    // Attendre un court instant pour la stabilisation des polices
    await page.waitForTimeout(500);
  });

  test("Rendu visuel - Thème Sombre (Défaut)", async ({ page }) => {
    // Verification du Header isole
    await expect(page.locator('.header-content')).toHaveScreenshot('header-dark.png');

    // Verification de la zone des jeux isolee
    await expect(page.locator('.games-grid')).toHaveScreenshot('games-grid-dark.png');
  });

  test("Rendu visuel - Bascule de Thème (Clair)", async ({ page }) => {
    // Identifier le bouton de theme (il contient l'emoji soleil/lune)
    const themeBtn = page.locator('#theme-btn');

    // Cliquer pour passer en mode clair
    await themeBtn.click();

    // Attendre la stabilisation du changement de theme
    await page.waitForTimeout(300);

    // Verification du rendu global en mode clair
    await expect(page.locator('.games-grid')).toHaveScreenshot('games-grid-light.png');
    await expect(page.locator('.header-content')).toHaveScreenshot('header-light.png');
  });

  test("Catalogue - les 16 jeux sont disponibles", async ({ page }) => {
    await expect(page.locator('.game-card')).toHaveCount(16);
    await expect(page.locator('.game-card.locked, .game-card.disabled')).toHaveCount(0);
    const wordSearch = page.locator('.game-card').filter({ hasText: 'Mots Mêlés' });
    await expect(wordSearch).toHaveAttribute('aria-label', 'Lancer le jeu Mots Mêlés');
    await expect(wordSearch).toHaveScreenshot('catalogue-game-card.png');
  });

});

test.describe('Phase 32 - Optimisation UI Globale', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.waitForTimeout(400);
  });

  async function openGameWithModal(page, gameName, selectedDiff = null) {
    const card = page.locator('.game-card').filter({ hasText: gameName });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (selectedDiff) {
      await page.locator(`.modal-diff-btn[data-diff="${selectedDiff}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.game-topbar')).toBeVisible({ timeout: 10000 });
  }

  test('Home - hero et grille optimisés', async ({ page }) => {
    // L'avatar de changelog contient une vidéo en lecture automatique : on le
    // masque dans ce snapshot pour conserver une comparaison visuelle stable.
    await expect(page.locator('.hero')).toHaveScreenshot('ui-hero-optimized.png', {
      mask: [page.locator('#avatar-changelog')],
      maskColor: '#06152d',
    });
    await expect(page.locator('.games-grid .game-card').first()).toHaveScreenshot('ui-game-card-optimized.png');
  });

  test('Socle partagé - modales et topbar accessibles', async ({ page }) => {
    const card = page.locator('.game-card').filter({ hasText: 'Paires' });
    await card.click();
    const startModal = page.locator('#game-start-modal');
    await expect(startModal).toHaveAttribute('role', 'dialog');
    await expect(startModal).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('#modal-btn-start')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(startModal).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/in-game/);

    await page.locator('.game-card').filter({ hasText: 'Paires' }).click();
    await page.locator('#modal-btn-start').click();
    const topbar = page.locator('[data-topbar-id="paires-topbar"]');
    await expect(topbar).toHaveAttribute('role', 'region');
    await expect(topbar.locator('[data-role="stat-value"]')).toHaveAttribute('aria-live', 'polite');
  });

  test('Topbar - Capitales optimisée', async ({ page }) => {
    await openGameWithModal(page, 'Capitales');
    await expect(page.locator('[data-topbar-id="capitales-topbar"]')).toHaveScreenshot('ui-topbar-capitales.png');
  });

  test('Topbar - 421 optimisée', async ({ page }) => {
    await openGameWithModal(page, '421', 'solo');
    await expect(page.locator('[data-topbar-id="421-topbar"]')).toHaveScreenshot('ui-topbar-421.png');
  });

  test('Topbar - Suite Logique optimisée', async ({ page }) => {
    await openGameWithModal(page, 'Suite Logique', 'mixte');
    await expect(page.locator('[data-topbar-id="suite-logique-topbar"]')).toHaveScreenshot('ui-topbar-suite-logique.png');
  });

  test('Modal - actions alignées sur desktop/mobile', async ({ page }) => {
    await page.evaluate(() => {
      window.arcade.showGameOverModal({
        title: 'capitales',
        gameStatus: 'Partie Terminée !',
        icon: '🌍',
        stats: [
          { label: 'Score final', value: '4 / 10' },
          { label: 'Mode', value: 'Mixte' }
        ],
        score: 4,
        scoreType: 'points',
        onReplay: () => {},
        onQuit: () => {}
      });
    });
    await expect(page.locator('#game-over-modal .modal-actions')).toHaveScreenshot('ui-modal-actions-aligned.png');
  });
});

test.describe('Phase 40 - Vague A : Paires', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  test('Paires - grille accessible, feedback de paire et nouvelle partie', async ({ page }, testInfo) => {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Paires' });
    await gameCard.click();
    await page.locator('#modal-btn-start').click();

    const grid = page.locator('#pa-grid');
    await expect(grid).toBeVisible();
    await expect(grid).toHaveAttribute('aria-label', 'Grille de cartes à associer');
    await expect(grid.locator('.pa-card')).toHaveCount(12);
    await expect(grid.locator('.pa-card').first()).toHaveJSProperty('tagName', 'BUTTON');
    const flipDuration = await grid.locator('.pa-card').first().evaluate((card) => (
      parseFloat(getComputedStyle(card.querySelector('.pa-card-inner')).transitionDuration)
    ));
    expect(flipDuration).toBeLessThanOrEqual(0.25);
    await expect(page.locator('#pa-status')).toHaveText('Choisissez une première carte.');
    await expect(page.locator('#pa-board-title')).toHaveText('Retournez les paires.');
    // En 4K, le lissage du titre varie de 55 pixels sur les 679 168 de la capture.
    await expect(page.locator('.pa-playfield')).toHaveScreenshot('ui-paires-board.png', {
      maxDiffPixels: testInfo.project.name === 'desktop-chrome-2160p' ? 55 : 0,
    });

    const pairIds = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#pa-grid .pa-card')];
      const byValue = new Map();
      for (const card of cards) {
        const value = card.querySelector('.pa-card-back')?.textContent?.trim();
        if (!byValue.has(value)) byValue.set(value, []);
        byValue.get(value).push(card.dataset.id);
      }
      return [...byValue.values()].find(ids => ids.length === 2);
    });
    expect(pairIds).toHaveLength(2);

    const firstCard = grid.locator(`.pa-card[data-id="${pairIds[0]}"]`);
    const secondCard = grid.locator(`.pa-card[data-id="${pairIds[1]}"]`);
    await firstCard.focus();
    await page.keyboard.press('Enter');
    await expect(firstCard).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#pa-status')).toHaveText('Une carte retournée. Trouvez sa paire.');
    await secondCard.click();
    await expect(page.locator('#pa-status')).toHaveText('Deux cartes retournées. Vérification en cours.');
    await expect(grid.locator('.pa-card.matched')).toHaveCount(2, { timeout: 2000 });
    await expect(page.locator('#pa-status')).toHaveText('Bonne paire ! Continuez comme ça.');

    await page.locator('#pa-btn-new').click();
    await expect(grid.locator('.pa-card.matched')).toHaveCount(0);
    await expect(page.locator('#pa-moves')).toHaveText('0');
    await expect(page.locator('#pa-status')).toHaveText('Choisissez une première carte.');
  });

  test('Paires - difficulté maximale et mobile paysage', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Validation paysage exécutée sur le profil mobile.');
    await page.setViewportSize({ width: 896, height: 414 });
    await page.reload();
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.locator('.game-card').filter({ hasText: 'Paires' }).click();
    await page.locator('.modal-diff-btn[data-diff="hard"]').click();
    await page.locator('#modal-btn-start').click();

    await expect(page.locator('#pa-grid .pa-card')).toHaveCount(36);
    await expect(page.locator('#pa-grid')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe('Phase 40 - Vague A : Le Pendu', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  test('Le Pendu - clavier accessible, progression et nouveau mot', async ({ page }) => {
    await page.locator('.game-card').filter({ hasText: 'Le Pendu' }).click();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="hangman-topbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.hg-key[data-letter="A"]')).toBeEnabled({ timeout: 15000 });

    await page.evaluate(() => {
      window._hangmanGame.word = 'AVENTURE';
      window._hangmanGame.updateWordDisplay();
      window._hangmanGame.updateDrawing();
    });

    await expect(page.locator('#hg-word .hg-letter-slot')).toHaveCount(8);
    await expect(page.locator('#hg-status')).toHaveText('Choisissez une lettre.');
    await expect(page.locator('.hg-playfield')).toHaveScreenshot('ui-hangman-board.png');

    const correctKey = page.locator('.hg-key[data-letter="A"]');
    await correctKey.focus();
    await page.keyboard.press('Enter');
    await expect(correctKey).toBeDisabled();
    await expect(correctKey).toHaveClass(/correct/);
    await expect(correctKey).toHaveAttribute('aria-pressed', 'true');
    await expect(correctKey).toHaveAttribute('aria-label', 'Lettre A, correcte');
    await expect(page.locator('#hg-status')).toHaveText('Bonne lettre : A.');

    const wrongKey = page.locator('.hg-key[data-letter="Z"]');
    await wrongKey.click();
    await expect(wrongKey).toBeDisabled();
    await expect(wrongKey).toHaveClass(/wrong/);
    await expect(page.locator('[data-topbar-id="hangman-topbar"] [data-role="stat-value"]')).toHaveText('1 / 9');
    await expect(page.locator('#hg-progress-label')).toHaveText('1 erreur sur 9');
    await expect(page.locator('.hg-drawing-container')).toHaveAttribute('aria-label', 'Dessin du pendu : 1 erreur sur 9');

    await page.locator('#hg-btn-reset').click();
    await expect(page.locator('#hg-progress-label')).toHaveText('0 erreurs sur 9', { timeout: 15000 });
    await expect(page.locator('[data-topbar-id="hangman-topbar"] [data-role="stat-value"]')).toHaveText('0 / 9');
  });

  test('Le Pendu - clavier compact en mobile paysage', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Validation paysage exécutée sur le profil mobile.');
    await page.setViewportSize({ width: 896, height: 414 });
    await page.reload();
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.locator('.game-card').filter({ hasText: 'Le Pendu' }).click();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.hg-key[data-letter="A"]')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('#hg-keyboard')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe('Phase 40 - Vague A : Mots Mêlés', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  test('Mots Mêlés - sélection souris, clavier et progression', async ({ page }) => {
    await page.locator('.game-card').filter({ hasText: 'Mots Mêlés' }).click();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="mots-meles-topbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.ws-cell')).toHaveCount(100, { timeout: 15000 });

    await page.evaluate(() => {
      const game = window._wordSearchGame;
      game.gridSize = 10;
      game.wordsToFind = ['ABC', 'DEF'];
      game.wordCount = 2;
      game.grid = Array.from({ length: 10 }, (_, r) => Array.from({ length: 10 }, (_, c) => (
        String.fromCharCode(65 + ((r * 10 + c) % 26))
      )));
      game.grid[0][0] = 'A';
      game.grid[0][1] = 'B';
      game.grid[0][2] = 'C';
      game.grid[1][0] = 'D';
      game.grid[1][1] = 'E';
      game.grid[1][2] = 'F';
      game.foundWords.clear();
      game.isSelecting = false;
      game.keyboardSelecting = false;
      game.selectionStart = null;
      game.selectionEnd = null;
      game.renderGrid();
      game.renderWordList();
      game.updateStatus('Glissez sur une ligne pour sélectionner un mot.');
      document.activeElement?.blur();
    });

    const grid = page.locator('#ws-grid');
    await expect(grid.locator('.ws-cell')).toHaveCount(100);
    await expect(grid.locator('.ws-cell').first()).toHaveJSProperty('tagName', 'BUTTON');
    await expect(page.locator('#ws-progress-label')).toHaveText('0 / 2 trouvés');
    await expect(page.locator('.ws-playfield')).toHaveScreenshot('ui-mots-meles-board.png');

    const startCell = grid.locator('.ws-cell[data-r="0"][data-c="0"]');
    const endCell = grid.locator('.ws-cell[data-r="0"][data-c="2"]');
    const startBox = await startCell.boundingBox();
    const endBox = await endCell.boundingBox();
    await page.mouse.move(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(endBox.x + endBox.width / 2, endBox.y + endBox.height / 2);
    await page.mouse.up();

    await expect(page.locator('.ws-word[data-word="ABC"]')).toHaveClass(/found/);
    await expect(page.locator('#ws-status')).toHaveText('Mot trouvé : ABC.');
    await expect(page.locator('#ws-progress-label')).toHaveText('1 / 2 trouvés');

    const keyboardStart = grid.locator('.ws-cell[data-r="1"][data-c="0"]');
    await keyboardStart.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');

    await expect(page.locator('.ws-word[data-word="DEF"]')).toHaveClass(/found/);
    await expect(page.locator('#ws-progress-label')).toHaveText('2 / 2 trouvés');
    await expect(page.locator('#ws-status')).toHaveText('Grille terminée !');
    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 2000 });
  });

  test('Mots Mêlés - grille compacte en mobile paysage', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Validation paysage exécutée sur le profil mobile.');
    await page.setViewportSize({ width: 896, height: 414 });
    await page.reload();
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.locator('.game-card').filter({ hasText: 'Mots Mêlés' }).click();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.ws-cell')).toHaveCount(100, { timeout: 15000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe('Phase 33 - Themes et rendu global', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.waitForTimeout(350);
  });

  test('Mode fixe par defaut + theme sombre', async ({ page }) => {
    const modeInfo = await page.evaluate(() => ({
      mode: localStorage.getItem('arcade_theme_mode') || 'fixed',
      bodyClass: document.body.className
    }));
    expect(modeInfo.mode).toBe('fixed');
    expect(modeInfo.bodyClass).toContain('dark-mode');
  });

  test('Mode aleatoire : changement au retour accueil', async ({ page }) => {
    await page.locator('#theme-mode-btn').click();
    await page.waitForTimeout(200);

    const firstTheme = await page.evaluate(() => {
      const classes = document.body.className.split(' ');
      return classes.find((c) => c.endsWith('-mode'));
    });

    const gameCard = page.locator('.game-card').filter({ hasText: 'Capitales' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.game-topbar')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-view > .btn-secondary').click();
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(200);

    const secondTheme = await page.evaluate(() => {
      const classes = document.body.className.split(' ');
      return classes.find((c) => c.endsWith('-mode'));
    });
    const themeMode = await page.evaluate(() => localStorage.getItem('arcade_theme_mode'));

    expect(themeMode).toBe('random');
    expect(firstTheme).not.toBe(secondTheme);
  });

  test('Mode aleatoire : bouton theme bloque le cycle manuel', async ({ page }) => {
    await page.locator('#theme-mode-btn').click();
    await page.waitForTimeout(200);
    const before = await page.evaluate(() => {
      const classes = document.body.className.split(' ');
      return classes.find((c) => c.endsWith('-mode'));
    });
    await page.locator('#theme-btn').click();
    await page.waitForTimeout(220);
    const after = await page.evaluate(() => {
      const classes = document.body.className.split(' ');
      return classes.find((c) => c.endsWith('-mode'));
    });
    expect(before).toBe(after);
  });

  test('Snapshots hub des 6 nouveaux themes (desktop 1080p)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome-1080p', 'Snapshots thematiques limites a desktop 1080p');

    const themeIds = ['volcanic', 'forest', 'sunset', 'mono', 'retro', 'aurora'];
    for (const themeId of themeIds) {
      await page.evaluate((id) => {
        localStorage.setItem('arcade_theme_mode', 'fixed');
        localStorage.setItem('arcade_theme_fixed', id);
        localStorage.setItem('arcade_theme', id);
        window.arcade.state.themeMode = 'fixed';
        window.arcade.state.theme = id;
        window.arcade.applyTheme();
        window.arcade.renderHome();
      }, themeId);
      await page.waitForTimeout(200);
      await expect(page.locator('.hero')).toHaveScreenshot(`ui-theme-${themeId}-hero.png`);
    }
  });

  test('Snapshot topbar sur theme sunset (3 jeux, desktop 1080p)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome-1080p', 'Snapshot topbar limite a desktop 1080p');

    await page.evaluate(() => {
      localStorage.setItem('arcade_theme_mode', 'fixed');
      localStorage.setItem('arcade_theme_fixed', 'sunset');
      localStorage.setItem('arcade_theme', 'sunset');
      window.arcade.state.themeMode = 'fixed';
      window.arcade.state.theme = 'sunset';
      window.arcade.applyTheme();
      window.arcade.renderHome();
    });
    await page.waitForTimeout(200);

    async function openWithStart(gameName, diff = null) {
      const card = page.locator('.game-card').filter({ hasText: gameName });
      await card.click();
      await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
      if (diff) await page.locator(`.modal-diff-btn[data-diff="${diff}"]`).click();
      await page.locator('#modal-btn-start').click();
      await expect(page.locator('.game-topbar')).toBeVisible({ timeout: 10000 });
    }

    await openWithStart('Capitales');
    await expect(page.locator('[data-topbar-id="capitales-topbar"]')).toHaveScreenshot('ui-topbar-capitales-sunset.png');
    await page.locator('.game-view > .btn-secondary').click();
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });

    await openWithStart('421', 'solo');
    await expect(page.locator('[data-topbar-id="421-topbar"]')).toHaveScreenshot('ui-topbar-421-sunset.png');
    await page.locator('.game-view > .btn-secondary').click();
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });

    await openWithStart('Suite Logique', 'mixte');
    await expect(page.locator('[data-topbar-id="suite-logique-topbar"]')).toHaveScreenshot('ui-topbar-suite-logique-sunset.png');
  });
});

test.describe('Scrabble - Tests fonctionnels', () => {

  test.beforeEach(async ({ page }) => {
    // Mode test : tous les jeux sont débloqués et le bouton Aide joue + valide automatiquement
    await page.goto('/?test=true');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.waitForTimeout(500);
  });

  test("Scrabble - Chargement et déroulement d'une partie (2 tours)", async ({ page }) => {
    // 1. Ouvrir le Scrabble
    const scrabbleCard = page.locator('.game-card').filter({ hasText: 'Scrabble' });
    await scrabbleCard.click();

    // 2. Attendre la modale standardisée de difficulté puis choisir Débutant
    const diffModal = page.locator('#game-start-modal');
    await expect(diffModal).toBeVisible({ timeout: 10000 });
    await page.locator('.modal-diff-btn[data-diff="beginner"]').click();
    // Un tirage sans mot possible provoque un échange au lieu du tour attendu.
    await page.evaluate(() => {
      let seed = 3;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.locator('#modal-btn-start').click();

    // 3. Attendre la fin du chargement du dictionnaire
    const playBtn = page.locator('#scr-btn-play');
    await expect(playBtn).not.toBeDisabled({ timeout: 15000 });

    // 4. Vérifier le compteur initial du sac (102 - 14 lettres distribuées = 88)
    const bagCount = page.locator('#scr-bag-count');
    await expect(bagCount).toHaveText('88');

    // 5. Jouer le tour du joueur via le bouton Aide (place + valide automatiquement en mode test)
    const hintBtn = page.locator('#scr-btn-hint');
    await hintBtn.click();

    // 6. Attendre la validation du coup puis le retour au tour joueur
    const playerScore = page.locator('#scr-score-player');
    await expect.poll(
      () => page.evaluate(() => Number(window._scrabbleGame.playerScore)),
      { timeout: 10000 }
    ).toBeGreaterThan(0);
    await expect.poll(
      () => page.evaluate(() => window._scrabbleGame.currentTurn),
      { timeout: 10000 }
    ).toBe('player');

    // 7. Vérifier que le score joueur a augmenté (> 0)
    const playerScoreVal = parseInt(await playerScore.textContent());
    expect(playerScoreVal).toBeGreaterThan(0);

    // 8. Vérifier que le compteur du sac a diminué (< 88)
    const bagCountVal = parseInt(await bagCount.textContent());
    expect(bagCountVal).toBeLessThan(88);

    // 9. Capture d'écran de l'état du plateau après 1 tour complet
    await expect(page.locator('.scr-game-container')).toHaveScreenshot('scrabble-after-turn1.png', {
      maxDiffPixelRatio: 0.02
    });
  });

});

test.describe('Phase 46 - Vague D : Scrabble', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openScrabble(page, difficulty = 'intermediate') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Scrabble' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (difficulty !== 'intermediate') {
      await page.locator(`.modal-diff-btn[data-diff="${difficulty}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.scr-game-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-topbar-id="scrabble-topbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#scr-btn-play')).not.toBeDisabled({ timeout: 15000 });
  }

  test('Scrabble - grille, chevalet et télémétrie accessibles', async ({ page }) => {
    await openScrabble(page);

    await expect(page.locator('#scr-board')).toHaveAttribute('role', 'grid');
    await expect(page.locator('#scr-board .scr-cell')).toHaveCount(225);
    await expect(page.locator('#scr-board .scr-cell[role="gridcell"]')).toHaveCount(225);
    await expect(page.locator('#scr-rack')).toHaveAttribute('role', 'listbox');
    await expect(page.locator('#scr-rack .scr-tile')).toHaveCount(7);
    await expect(page.locator('#scr-rack .scr-tile').first()).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#scr-status')).toHaveAttribute('role', 'status');
    await expect(page.locator('#scr-mode-value')).toHaveText('Intermédiaire');
    await expect(page.locator('#scr-turn-value')).toHaveText('Vous');
    await expect(page.locator('#scr-rack-value')).toHaveText('7 / 7');
    await expect(page.locator('#scr-bag-value')).toHaveText('88');
    await expect(page.locator('.scr-help')).toContainText('Lettre double');

    await page.evaluate(() => {
      const game = window._scrabbleGame;
      game.isGameOver = false;
      game.currentTurn = 'player';
      game.playerScore = 42;
      game.aiScore = 18;
      game.bag = Array.from({ length: 64 }, () => 'E');
      game.playerRack = ['A', 'E', 'I', 'O', 'R', 'S', '?'];
      game.aiRack = ['N', 'T', 'L', 'M', 'U', 'D', 'C'];
      game.board = Array(15).fill().map(() => Array(15).fill(null));
      game.board[7][7] = { letter: 'A', isJoker: false, temp: false, playedByAi: false };
      game.board[7][8] = { letter: 'I', isJoker: false, temp: false, playedByAi: true };
      game.tempMoves = [{ r: 6, c: 7, letter: 'E', isJoker: false }];
      game.hintMoves = [];
      game.renderBoard();
      game.renderRack();
      game.updateStats();
    });

    await expect(page.locator('#scr-score-player')).toHaveText('42');
    await expect(page.locator('#scr-placement-value')).toHaveText('1');
    await expect(page.locator('#scr-rack-readout')).toHaveText('7 / 7');
    await expect(page.locator('#scr-bag-value')).toHaveText('64');
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await expect(page.locator('.scr-game-container')).toHaveScreenshot('ui-scrabble-playfield.png', {
      maxDiffPixelRatio: 0.02
    });
  });

  test('Scrabble - placement temporaire, annulation et joker', async ({ page }) => {
    await openScrabble(page);
    await page.evaluate(() => {
      const game = window._scrabbleGame;
      game.currentTurn = 'player';
      game.playerRack = ['A', '?', 'E', 'R', 'S', 'T', 'I'];
      game.tempMoves = [];
      game.renderBoard();
      game.renderRack();
    });

    await page.locator('#scr-rack .scr-tile').nth(0).click();
    await page.locator('#scr-board .scr-cell[data-row="7"][data-col="7"]').click();
    await expect(page.locator('#scr-placement-value')).toHaveText('1');
    await expect.poll(() => page.evaluate(() => window._scrabbleGame.tempMoves.length)).toBe(1);

    await page.locator('#scr-btn-cancel').click();
    await expect(page.locator('#scr-placement-value')).toHaveText('0');
    await expect.poll(() => page.evaluate(() => window._scrabbleGame.playerRack.length)).toBe(7);

    await page.locator('#scr-rack .scr-tile[aria-label^="Joker"]').click();
    await page.locator('#scr-board .scr-cell[data-row="7"][data-col="7"]').click();
    await expect(page.locator('#scr-joker-modal')).toBeVisible();
    await page.locator('#scr-joker-input').fill('e');
    await page.locator('#scr-btn-joker').click();
    await expect.poll(() => page.evaluate(() => window._scrabbleGame.tempMoves[0]?.isJoker)).toBe(true);
    await expect(page.locator('#scr-joker-modal')).toBeHidden();
    await page.locator('#scr-btn-cancel').click();
  });

  test('Scrabble - sélection et placement au clavier', async ({ page }) => {
    await openScrabble(page);
    await page.evaluate(() => {
      const game = window._scrabbleGame;
      game.currentTurn = 'player';
      game.playerRack = ['A', 'E', 'I', 'O', 'R', 'S', 'T'];
      game.tempMoves = [];
      game.renderBoard();
      game.renderRack();
    });

    const firstTile = page.locator('#scr-rack .scr-tile').first();
    await firstTile.focus();
    await page.keyboard.press('Enter');
    await expect(firstTile).toHaveAttribute('aria-pressed', 'true');
    const center = page.locator('#scr-board .scr-cell[data-row="7"][data-col="7"]');
    await center.focus();
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window._scrabbleGame.tempMoves.length)).toBe(1);
    await expect(page.locator('#scr-status')).toContainText('préparation');
  });

  test('Scrabble - mobile portrait sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await openScrabble(page);
    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.scr-game-container').scrollWidth,
      boardWidth: document.querySelector('#scr-board').getBoundingClientRect().width,
      rackWidth: document.querySelector('#scr-rack').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.boardWidth).toBeGreaterThan(300);
    expect(metrics.rackWidth).toBeGreaterThan(300);
    await expect(page.locator('#scr-rack .scr-tile')).toHaveCount(7);
  });

  test('Scrabble - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openScrabble(page);
    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.scr-game-container').scrollWidth,
      boardWidth: document.querySelector('#scr-board').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.boardWidth).toBeGreaterThan(250);
    await expect(page.locator('.scr-help')).toBeHidden();
    await expect(page.locator('#scr-rack')).toBeVisible();
  });
});

test.describe('Phase 27 - Topbar standardisée', () => {
  async function launchGame(page, gameName) {
    const gameCard = page.locator('.game-card').filter({ hasText: gameName });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.game-topbar')).toBeVisible({ timeout: 10000 });
  }

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  test('Topbar - Capitales (avec difficulté)', async ({ page }) => {
    await launchGame(page, 'Capitales');
    const topbar = page.locator('[data-topbar-id="capitales-topbar"]');
    await expect(topbar).toContainText('Jeu des Capitales');
    await expect(topbar).toContainText('Score');
    await expect(topbar.locator('[data-role="difficulty-select"]')).toBeVisible();
  });

  test('Topbar - Blind Test (sans difficulté)', async ({ page }) => {
    await launchGame(page, 'Blind Test 8-Bits');
    const topbar = page.locator('[data-topbar-id="blind-test-topbar"]');
    await expect(topbar).toContainText('Blind Test Musical');
    await expect(topbar).toContainText('Score');
    await expect(topbar.locator('[data-role="difficulty-select"]')).toHaveCount(0);
  });

  test('Topbar - Snake (stat niveau)', async ({ page }) => {
    await launchGame(page, 'Snake');
    const topbar = page.locator('[data-topbar-id="snake-topbar"]');
    await expect(topbar).toContainText('Snake');
    await expect(topbar).toContainText('Niveau');
    await expect(topbar.locator('[data-role="difficulty-select"]')).toHaveCount(0);
  });
});

test.describe('Capitales V2 - Carte localisation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  test('La carte apparait apres reponse puis se reinitialise', async ({ page }) => {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Capitales' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="capitales-topbar"]')).toBeVisible({ timeout: 10000 });

    const mapRoot = page.locator('#cap-map-container');
    await expect(mapRoot).not.toHaveClass(/is-visible/);

    const flagAlt = await page.locator('#cap-flag-pic img').getAttribute('alt');
    const countryName = (flagAlt || '').replace('Drapeau de ', '').trim();
    await page.locator('.cap-option-btn', { hasText: countryName }).first().click();

    await expect(mapRoot).toHaveClass(/is-visible/);
    await expect(page.locator('.cap-map-label')).toContainText(countryName);
    await expect(page.locator('.cap-map-dot')).toHaveCount(0);

    await page.locator('#cap-next-btn').click();
    await expect(mapRoot).not.toHaveClass(/is-visible/);
  });
});

test.describe('Phase 36 - Revue sécurité et durcissement', () => {
  test('Changelog - les messages GitHub externes sont affiches comme texte', async ({ page }) => {
    await page.route('https://api.github.com/repos/CHRIXFR/Mini-jeux-web-arcade/commits?sha=main&per_page=30', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            commit: {
              message: 'News: <img src=x onerror="window.__changelogXss = true"> Patch securite',
              author: { date: '2026-04-20T12:00:00Z' }
            }
          }
        ])
      });
    });

    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });

    const list = page.locator('#changelog-list-content');
    await expect(list).toContainText('<img src=x onerror="window.__changelogXss = true"> Patch securite');
    await expect(list.locator('img')).toHaveCount(0);

    const executed = await page.evaluate(() => Boolean(window.__changelogXss));
    expect(executed).toBe(false);
  });

  test('Accueil - un record localStorage corrompu ne bloque pas le rendu', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('arcade_hs_hangman', '{json-invalide');
    });

    await page.goto('/?test=true&tour=off');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.game-card').filter({ hasText: 'Le Pendu' })).toBeVisible();
  });

  test('Modale de lancement - un meilleur score corrompu est ignore', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('arcade_hs_Capitales', '{json-invalide');
    });

    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.locator('.game-card').filter({ hasText: 'Capitales' }).click();

    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#modal-btn-start')).toBeVisible();
  });

  test('Capitales map - le SVG local est nettoye avant insertion DOM', async ({ page }) => {
    await page.route('**/games/data/world-map.min.svg', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>window.__mapXss = true</script><path id="fr" onclick="window.__mapClick = true" href="javascript:alert(1)" d="M0 0h10v10H0z"/></svg>'
      });
    });

    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'security-map-host';
      document.body.appendChild(host);
      const map = window.CapitalesMap.create(host);
      map.show('France - Paris', 'fr');
    });

    const host = page.locator('#security-map-host');
    await expect(host.locator('svg')).toHaveCount(1, { timeout: 15000 });
    await expect(host.locator('script')).toHaveCount(0);

    const unsafeAttributes = await host.locator('svg').evaluate((svg) => {
      return Array.from(svg.querySelectorAll('*')).flatMap((node) =>
        Array.from(node.attributes)
          .filter((attr) => attr.name.toLowerCase().startsWith('on') || attr.value.toLowerCase().includes('javascript:'))
          .map((attr) => `${node.tagName}:${attr.name}`)
      );
    });
    expect(unsafeAttributes).toEqual([]);

    const executed = await page.evaluate(() => Boolean(window.__mapXss || window.__mapClick));
    expect(executed).toBe(false);
  });

  test('Serveur statique Playwright - les pages HTML exposent les headers de securite attendus', async ({ page }) => {
    const response = await page.goto('/?test=true&tour=off');
    expect(response).not.toBeNull();
    const headers = response.headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).toContain('https://api.github.com');
  });
});

test.describe('Phase 28 - Jeu 421', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function open421(page, mode = 'solo') {
    const gameCard = page.locator('.game-card').filter({ hasText: '421' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode === 'duo') {
      await page.locator('.modal-diff-btn[data-diff="duo"]').click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="421-topbar"]')).toBeVisible({ timeout: 10000 });
  }

  async function play421Turn(page) {
    await page.locator('#d421-roll-btn').click();
    await page.locator('#d421-validate-btn').click();
    await page.locator('#d421-next-btn').click();
  }

  test('421 - boucle complète jusqu\'à la modale de fin', async ({ page }) => {
    await open421(page, 'solo');

    const topbar = page.locator('[data-topbar-id="421-topbar"]');
    await expect(topbar).toContainText('421');

    const rollBtn = page.locator('#d421-roll-btn');
    const validateBtn = page.locator('#d421-validate-btn');
    const nextBtn = page.locator('#d421-next-btn');
    const die1 = page.locator('#d421-die-0');

    await rollBtn.click();
    await expect(page.locator('#d421-round-feedback')).toContainText('Combinaison');

    await die1.click();
    await expect(die1).toHaveClass(/is-held/);
    await die1.click();
    await expect(die1).not.toHaveClass(/is-held/);

    await validateBtn.click();
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    for (let i = 2; i <= 10; i++) {
      await rollBtn.click();
      await validateBtn.click();
      await nextBtn.click();
    }

    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Score final');
    await expect(page.locator('#game-over-modal')).toContainText('421 obtenus');
  });

  test('421 duo - alternance et victoire affichée', async ({ page }) => {
    await open421(page, 'duo');

    await expect(page.locator('#d421-scoreboard')).toBeVisible();
    await expect(page.locator('[data-topbar-id="421-topbar"]')).toContainText('Duel local');
    await expect(page.locator('#d421-round-feedback')).toContainText('Au tour de Joueur 1');

    const queue = [];
    for (let i = 0; i < 10; i++) {
      queue.push(4, 2, 1); // J1
      queue.push(3, 3, 2); // J2
    }
    await page.evaluate((vals) => window._d421Game.setTestDiceQueue(vals), queue);

    await play421Turn(page); // J1
    await expect(page.locator('#d421-round-feedback')).toContainText('Au tour de Joueur 2');
    await play421Turn(page); // J2
    await expect(page.locator('#d421-round-feedback')).toContainText('Ronde 2/10');

    for (let i = 0; i < 18; i++) {
      await play421Turn(page);
    }

    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Joueur 1');
    await expect(page.locator('#game-over-modal')).toContainText('Mode');
    await expect(page.locator('#game-over-modal')).not.toContainText('tie-break');
  });

  test('421 duo - tie-break déclenché et résolu', async ({ page }) => {
    await open421(page, 'duo');

    const queue = [];
    for (let i = 0; i < 10; i++) {
      queue.push(6, 5, 4); // J1 (suite)
      queue.push(6, 5, 4); // J2 (suite)
    }
    queue.push(4, 2, 1); // Tie-break J1
    queue.push(2, 2, 1); // Tie-break J2
    await page.evaluate((vals) => window._d421Game.setTestDiceQueue(vals), queue);

    for (let i = 0; i < 20; i++) {
      await play421Turn(page);
    }

    await expect(page.locator('#d421-tiebreak-badge')).toBeVisible();
    await expect(page.locator('#d421-round-feedback')).toContainText('Tie-break');

    await play421Turn(page); // J1 tie-break
    await play421Turn(page); // J2 tie-break

    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('tie-break');
    await expect(page.locator('#game-over-modal')).toContainText('Duel (tie-break');
  });
});

test.describe('Phase 30 - Jeu UNO', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openUno(page, mode = 'solo', rules = null) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'UNO' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode !== 'solo') {
      await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    }
    if (rules) {
      for (const [key, value] of Object.entries(rules)) {
        const checkbox = page.locator(`.modal-setting-checkbox[data-setting-key="${key}"]`);
        await expect(checkbox).toBeVisible();
        if (value) {
          await checkbox.check();
        } else {
          await checkbox.uncheck();
        }
      }
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="uno-topbar"]')).toBeVisible({ timeout: 10000 });
  }

  test('UNO multi local 3 joueurs - passation obligatoire', async ({ page }) => {
    await openUno(page, 'multi3');
    await expect(page.locator('#uno-players-strip')).toBeVisible();

    await page.locator('#uno-btn-draw').click();
    await page.locator('#uno-btn-pass').click();

    const passOverlay = page.locator('#uno-pass-overlay');
    await expect(passOverlay).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#uno-pass-message')).toContainText('Joueur 2');
    await page.locator('#uno-btn-pass-continue').click();
    await expect(passOverlay).toBeHidden();
  });

  test('UNO multi local 2 joueurs - carte +2 applique une pioche et skip', async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.locator('.game-card').filter({ hasText: 'UNO' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('.modal-diff-btn[data-diff="multi2"]').click();
    await page.evaluate(() => {
      window._unoGame.setTestDeck([
        'R:D2', 'B:5',
        'G:1', 'Y:1',
        'G:2', 'Y:2',
        'G:3', 'Y:3',
        'G:4', 'Y:4',
        'G:5', 'Y:5',
        'G:6', 'Y:6',
        'R:9',
        'B:7', 'B:8', 'B:9', 'Y:7'
      ]);
    });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="uno-topbar"]')).toBeVisible({ timeout: 10000 });

    const cardBtn = page.locator('.uno-card-btn[data-card-code="R:D2"]').first();
    await expect(cardBtn).toBeVisible();
    const cardId = await cardBtn.getAttribute('data-card-id');
    await page.evaluate((id) => window._unoGame.playCardById(id), cardId);

    await expect(page.locator('#uno-player-count-1')).toHaveText('9');
    await expect(page.locator('#uno-pass-overlay')).toBeHidden();
    await expect(page.locator('[data-topbar-id="uno-topbar"]')).toContainText('Joueur 1');
  });

  test('UNO solo vs IA - enchainement tour joueur puis IA', async ({ page }) => {
    await openUno(page, 'solo');
    await expect(page.locator('#uno-pass-overlay')).toBeHidden();

    await page.locator('#uno-btn-draw').click();
    await page.locator('#uno-btn-pass').click();

    await expect(page.locator('#uno-hand')).toContainText('Tour de l\'IA');
    await expect(page.locator('#uno-status')).toContainText('IA');
  });

  test('UNO - modale règles activables affichée avec defaults', async ({ page }) => {
    const gameCard = page.locator('.game-card').filter({ hasText: 'UNO' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.modal-settings-section')).toBeVisible();
    await expect(page.locator('.modal-setting-checkbox[data-setting-key="stackDraw"]')).not.toBeChecked();
    await expect(page.locator('.modal-setting-checkbox[data-setting-key="allowPlayAfterDraw"]')).toBeChecked();
    await expect(page.locator('.modal-setting-checkbox[data-setting-key="scoreLosersPoints"]')).not.toBeChecked();
    await expect(page.locator('.modal-setting-checkbox[data-setting-key="jumpIn"]')).not.toBeChecked();
    await expect(page.locator('.modal-setting-checkbox[data-setting-key="sevenZero"]')).not.toBeChecked();
    await expect(page.locator('.modal-setting-checkbox[data-setting-key="wild4Challenge"]')).not.toBeChecked();
  });

  test('UNO - allowPlayAfterDraw=false force le passage après pioche', async ({ page }) => {
    await openUno(page, 'solo', { allowPlayAfterDraw: false });
    await page.locator('#uno-btn-draw').click();
    const before = await page.evaluate(() => window._unoGame.getState().topCard);
    const attempted = await page.evaluate(() => {
      const game = window._unoGame;
      const player = game.players[game.activeIndex];
      const playable = player.hand.find((card) => game.isPlayable(card));
      if (!playable) return false;
      game.playCardById(playable.id);
      return true;
    });
    expect(typeof attempted).toBe('boolean');
    const after = await page.evaluate(() => window._unoGame.getState().topCard);
    expect(after).toBe(before);
    await expect(page.locator('#uno-status')).toContainText('Passe obligatoire');
  });

  test('UNO - stackDraw=true cumule les pénalités +2/+4', async ({ page }) => {
    await openUno(page, 'multi2', { stackDraw: true });
    const result = await page.evaluate(() => {
      const game = window._unoGame;
      game.players[0].hand = [{ id: 'p0d2', color: 'red', value: 'draw2' }, { id: 'p0x', color: 'green', value: '4' }];
      game.players[1].hand = [{ id: 'p1d2', color: 'blue', value: 'draw2' }, { id: 'p1x', color: 'yellow', value: '6' }];
      // Éviter que la pénalité UNO ajoute aléatoirement un nouveau +2/+4
      // au joueur actif et rende la résolution du cumul non déterministe.
      game.players[0].saidUno = true;
      game.players[1].saidUno = true;
      game.discardPile = [{ id: 'top', color: 'red', value: '9' }];
      game.currentColor = 'red';
      game.activeIndex = 0;
      game.pendingDrawStack = 0;
      game.passOverlayVisible = false;
      game.passOverlayNode.hidden = true;
      game.updateUI();

      window._unoGame.playCardById('p0d2');
      game.passOverlayVisible = false;
      game.passOverlayNode.hidden = true;
      window._unoGame.playCardById('p1d2');
      game.passOverlayVisible = false;
      game.passOverlayNode.hidden = true;
      game.resolvePendingDrawForActive(game.players[game.activeIndex]);
      return {
        pendingDrawStack: game.pendingDrawStack,
        player0Hand: game.players[0].hand.length
      };
    });
    expect(result.pendingDrawStack).toBe(0);
    expect(result.player0Hand).toBeGreaterThanOrEqual(5);
  });

  test('UNO - scoreLosersPoints=true affiche les points de manche', async ({ page }) => {
    await openUno(page, 'multi2', { scoreLosersPoints: true });
    await page.evaluate(() => {
      const game = window._unoGame;
      game.players[0].hand = [{ id: 'w1', color: 'red', value: '5' }];
      game.players[1].hand = [
        { id: 'l1', color: 'yellow', value: '9' },
        { id: 'l2', color: 'wild', value: 'wild4' }
      ];
      game.discardPile = [{ id: 'd1', color: 'red', value: '0' }];
      game.currentColor = 'red';
      game.activeIndex = 0;
      game.updateUI();
      game.playCardById('w1');
    });
    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Points manche');
    await expect(page.locator('#game-over-modal')).toContainText('59');
  });

  test('UNO - sevenZero=true applique échange de main sur 7', async ({ page }) => {
    await openUno(page, 'multi3', { sevenZero: true });
    const before = await page.evaluate(() => window._unoGame.players.map((p) => p.hand.length));
    await page.evaluate(() => {
      const game = window._unoGame;
      game.players[0].hand = [{ id: 's7', color: 'red', value: '7' }, ...game.players[0].hand];
      game.discardPile = [{ id: 'd7', color: 'red', value: '1' }];
      game.currentColor = 'red';
      game.activeIndex = 0;
      game.updateUI();
      game.playCardById('s7');
    });
    const after = await page.evaluate(() => window._unoGame.players.map((p) => p.hand.length));
    expect(after[0]).toBe(before[1]);
  });

  test('UNO - jumpIn=true autorise la coupe immédiate auto', async ({ page }) => {
    await openUno(page, 'multi3', { jumpIn: true });
    await page.evaluate(() => {
      const game = window._unoGame;
      game.players[0].hand = [{ id: 'p0', color: 'red', value: '5' }, { id: 'p0x', color: 'yellow', value: '2' }];
      game.players[1].hand = [{ id: 'p1', color: 'red', value: '5' }, ...game.players[1].hand];
      game.discardPile = [{ id: 'd0', color: 'red', value: '1' }];
      game.currentColor = 'red';
      game.activeIndex = 0;
      game.updateUI();
      game.playCardById('p0');
    });
    const state = await page.evaluate(() => window._unoGame.getState());
    expect(state.activePlayer).toBe('Joueur 3');
    const p1Count = await page.evaluate(() => window._unoGame.players[1].hand.length);
    expect(p1Count).toBe(7);
  });

  test('UNO - wild4Challenge=true résout une contestation', async ({ page }) => {
    await openUno(page, 'multi2', { wild4Challenge: true });
    await page.evaluate(() => {
      const game = window._unoGame;
      game.players[0].hand = [
        { id: 'w4a', color: 'wild', value: 'wild4' },
        { id: 'extra-red', color: 'red', value: '3' }
      ];
      game.players[1].hand = [{ id: 'n1', color: 'yellow', value: '9' }];
      game.discardPile = [{ id: 'top-red', color: 'red', value: '1' }];
      game.currentColor = 'red';
      game.activeIndex = 0;
      game.updateUI();
      game.playCardById('w4a', 'blue');
    });
    const counts = await page.evaluate(() => window._unoGame.players.map((p) => p.hand.length));
    expect(counts[0]).toBe(7);
    expect(counts[1]).toBe(1);
  });
});

test.describe('Phase 45 - Vague D : UNO', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openUno(page, mode = 'solo') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'UNO' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode !== 'solo') {
      await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.uno-game-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-topbar-id="uno-topbar"]')).toBeVisible({ timeout: 10000 });
  }

  test('UNO - table, main et télémétrie accessibles', async ({ page }) => {
    await openUno(page);

    await expect(page.locator('.uno-game')).toBeVisible();
    await expect(page.locator('#uno-status')).toHaveAttribute('role', 'status');
    await expect(page.locator('.uno-board')).toHaveAttribute('role', 'group');
    await expect(page.locator('#uno-draw-pile')).toHaveAttribute('aria-label', 'Piocher une carte');
    await expect(page.locator('#uno-mode-value')).toHaveText('Solo vs IA');
    await expect(page.locator('#uno-turn-value')).toHaveText('Votre tour');
    await expect(page.locator('#uno-color-value')).toHaveText(/Rouge|Jaune|Vert|Bleu/);
    await expect(page.locator('#uno-draw-value')).toHaveText(/cartes/);
    await expect(page.locator('#uno-rules-value')).toHaveText('1 active');
    await expect(page.locator('.uno-card-btn')).toHaveCount(7);
    await expect(page.locator('.uno-card-btn').first()).toHaveAttribute('aria-label', /carte|jouable|non jouable/);

    await page.evaluate(() => {
      const game = window._unoGame;
      game.isPlaying = true;
      game.mode = 'solo';
      game.turnCount = 4;
      game.currentColor = 'blue';
      game.discardPile = [{ id: 'top-blue', color: 'blue', value: '7' }];
      game.drawPile = Array.from({ length: 42 }, (_v, index) => ({ id: `draw-${index}`, color: 'red', value: '1' }));
      game.players = [
        {
          name: 'Vous', isAI: false, saidUno: false, unoPending: false,
          hand: [
            { id: 'r5', color: 'red', value: '5' },
            { id: 'bskip', color: 'blue', value: 'skip' },
            { id: 'wild', color: 'wild', value: 'wild' },
            { id: 'g2', color: 'green', value: '2' },
            { id: 'y9', color: 'yellow', value: '9' },
            { id: 'w4', color: 'wild', value: 'wild4' },
            { id: 'b3', color: 'blue', value: '3' }
          ]
        },
        { name: 'IA', isAI: true, saidUno: false, unoPending: false, hand: [] }
      ];
      game.activeIndex = 0;
      game.rules = game.normalizeRules({ sevenZero: true, scoreLosersPoints: true });
      game.renderRulesHelp();
      game.updateUI();
    });

    await expect(page.locator('#uno-mode-value')).toHaveText('Solo vs IA');
    await expect(page.locator('#uno-turn-readout')).toHaveText('4');
    await expect(page.locator('#uno-color-value')).toHaveText('Bleu');
    await expect(page.locator('#uno-draw-value')).toHaveText('42 cartes');
    await expect(page.locator('#uno-rules-value')).toHaveText('3 actives');
    await expect(page.locator('#uno-hand-count')).toHaveText('7 cartes');
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    await expect(page.locator('.uno-game-container')).toHaveScreenshot('ui-uno-playfield.png', {
      maxDiffPixelRatio: 0.02
    });
  });

  test('UNO - cartes jouables, joker et couleur active', async ({ page }) => {
    await openUno(page, 'multi2');
    await page.evaluate(() => {
      const game = window._unoGame;
      game.players[0].hand = [
        { id: 'wild-card', color: 'wild', value: 'wild' },
        { id: 'red-five', color: 'red', value: '5' }
      ];
      game.players[1].hand = [{ id: 'p1-card', color: 'yellow', value: '9' }];
      game.activeIndex = 0;
      game.discardPile = [{ id: 'top-green', color: 'green', value: '2' }];
      game.currentColor = 'green';
      game.passOverlayVisible = false;
      game.passOverlayNode.hidden = true;
      game.updateUI();
    });

    const wildCard = page.locator('.uno-card-btn[data-card-code="W:W"]');
    await expect(wildCard).toHaveAttribute('aria-label', /Joker, jouable/);
    await wildCard.click();
    await expect(page.locator('#uno-color-overlay')).toBeVisible();
    await expect(page.locator('#uno-color-overlay .uno-color-btn')).toHaveCount(4);
    await page.locator('.uno-color-btn[data-color="blue"]').click();

    await expect(page.locator('#uno-color-value')).toHaveText('Bleu');
    await expect(page.locator('#uno-discard-pile')).toHaveAttribute('aria-label', /Joker/);
    await expect(page.locator('#uno-pass-overlay')).toBeVisible();
  });

  test('UNO - pass-and-play garde les mains masquées', async ({ page }) => {
    await openUno(page, 'multi4');
    await expect(page.locator('#uno-players-strip .uno-player-pill')).toHaveCount(4);

    await page.locator('#uno-btn-draw').click();
    await page.locator('#uno-btn-pass').click();
    await expect(page.locator('#uno-pass-overlay')).toBeVisible();
    await expect(page.locator('#uno-pass-overlay .uno-overlay-content')).toHaveAttribute('role', 'dialog');
    await expect(page.locator('#uno-pass-overlay')).toContainText('Joueur 2');
    await expect(page.locator('#uno-hand')).toContainText('Main masquée');

    await page.locator('#uno-btn-pass-continue').click();
    await expect(page.locator('#uno-pass-overlay')).toBeHidden();
    await expect(page.locator('#uno-players-strip .uno-player-pill.active')).toContainText('Joueur 2');
    await expect(page.locator('#uno-turn-value')).toHaveText('Votre tour');
  });

  test('UNO - mobile portrait sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await openUno(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.uno-game-container').scrollWidth,
      handWidth: document.querySelector('#uno-hand').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.handWidth).toBeGreaterThan(250);
    await expect(page.locator('.uno-card-btn')).toHaveCount(7);
    await expect(page.locator('.uno-actions button')).toHaveCount(3);
  });

  test('UNO - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openUno(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.uno-game-container').scrollWidth,
      boardWidth: document.querySelector('.uno-board').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.boardWidth).toBeGreaterThan(250);
    await expect(page.locator('.uno-help')).toBeHidden();
    await expect(page.locator('#uno-hand')).toBeVisible();
  });
});

test.describe('Phase 31 - Jeu Suite Logique', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openSuiteLogique(page, mode = 'mixte', beforeStart = null) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Suite Logique' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (beforeStart) {
      await beforeStart();
    }
    if (mode !== 'mixte') {
      await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="suite-logique-topbar"]')).toBeVisible({ timeout: 10000 });
  }

  test('Suite Logique - modale de démarrage avec 3 modes', async ({ page }) => {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Suite Logique' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="forme"]')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="chiffre"]')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="mixte"]')).toBeVisible();
  });

  test('Suite Logique - mode mixte alterne forme puis chiffre', async ({ page }) => {
    await openSuiteLogique(page, 'mixte');

    await expect(page.locator('#sl-mode-value')).toContainText('Mixte');
    const firstMode = await page.evaluate(() => window._suiteLogiqueGame.state.currentQuestion.mode);
    expect(firstMode).toBe('shape');

    await page.locator('.sl-option-btn').first().click();
    await page.locator('#sl-next-btn').click();

    const secondMode = await page.evaluate(() => window._suiteLogiqueGame.state.currentQuestion.mode);
    expect(secondMode).toBe('number');
  });

  test('Suite Logique - partie complète 10 questions + record local', async ({ page }) => {
    await openSuiteLogique(page, 'chiffre', async () => {
      await page.evaluate(() => {
        const questions = Array.from({ length: 10 }).map((_, idx) => {
          const start = 2 + idx;
          return {
            mode: 'number',
            difficulty: idx < 3 ? 'easy' : (idx < 7 ? 'medium' : 'hard'),
            sequence: [start, start + 2, start + 4, start + 6, start + 8],
            answer: start + 10,
            options: [start + 10, start + 11, start + 9, start + 12],
            explanation: 'Règle: +2',
            hint: 'Écart constant'
          };
        });
        window._suiteLogiqueGame.setTestQuestionQueue(questions);
        window._suiteLogiqueGame.setTestElapsedQueue(Array(10).fill(2));
      });
    });

    for (let i = 0; i < 10; i++) {
      await page.locator('.sl-option-btn').first().click();
      await page.locator('#sl-next-btn').click();
    }

    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Score final');

    const saved = await page.evaluate(() => {
      const raw = localStorage.getItem('arcade_hs_suite-logique');
      return raw ? JSON.parse(raw) : null;
    });
    expect(saved).not.toBeNull();
    expect(saved.score).toBe(150);
  });

  test('Suite Logique - fin anticipée après 3 erreurs', async ({ page }) => {
    await openSuiteLogique(page, 'chiffre', async () => {
      await page.evaluate(() => {
        const questions = Array.from({ length: 5 }).map(() => ({
          mode: 'number',
          sequence: [10, 12, 14, 16, 18],
          answer: 20,
          options: [20, 21, 22, 23],
          explanation: 'Règle: +2',
          hint: 'Écart constant'
        }));
        window._suiteLogiqueGame.setTestQuestionQueue(questions);
        window._suiteLogiqueGame.setTestElapsedQueue([2, 2, 2, 2, 2]);
      });
    });

    for (let i = 0; i < 3; i++) {
      await page.locator('.sl-option-btn').nth(1).click();
      await page.locator('#sl-next-btn').click();
    }

    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Erreurs');
    await expect(page.locator('#game-over-modal')).toContainText('3 / 3');
  });

  test('Suite Logique - indice réduit le gain de points', async ({ page }) => {
    await openSuiteLogique(page, 'chiffre', async () => {
      await page.evaluate(() => {
        window._suiteLogiqueGame.setTestQuestionQueue([{
          mode: 'number',
          sequence: [1, 3, 5, 7, 9],
          answer: 11,
          options: [11, 12, 13, 14],
          explanation: 'Règle: +2',
          hint: 'Écart constant'
        }]);
        window._suiteLogiqueGame.setTestElapsedQueue([2]);
      });
    });
    await page.locator('#sl-hint-btn').click();
    await page.locator('.sl-option-btn').first().click();

    await expect(page.locator('[data-topbar-id="suite-logique-topbar"]')).toContainText('7 pts');
  });
});

test.describe('Phase 40 - Vague A Suite Logique', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openSuiteLogiqueRedesign(page, mode = 'forme', beforeStart = null) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Suite Logique' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (beforeStart) await beforeStart();
    await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.sl-playfield')).toBeVisible({ timeout: 10000 });
  }

  test('Suite Logique - playfield rétro-futuriste et progression', async ({ page }) => {
    await openSuiteLogiqueRedesign(page, 'forme', async () => {
      await page.evaluate(() => {
        const answer = { shape: 'triangle', rotation: 0, color: '#06b6d4', count: 1 };
        window._suiteLogiqueGame.setTestQuestionQueue([{
          mode: 'shape',
          difficulty: 'easy',
          sequence: [
            { shape: 'circle', rotation: 0, color: '#06b6d4', count: 1 },
            { shape: 'square', rotation: 0, color: '#06b6d4', count: 1 },
            { shape: 'diamond', rotation: 0, color: '#06b6d4', count: 1 },
            { shape: 'triangle', rotation: 0, color: '#06b6d4', count: 1 },
            { shape: 'circle', rotation: 0, color: '#06b6d4', count: 1 }
          ],
          answer,
          options: [answer, { shape: 'circle', rotation: 0, color: '#f97316', count: 1 }, { shape: 'square', rotation: 90, color: '#22c55e', count: 2 }, { shape: 'diamond', rotation: 45, color: '#3b82f6', count: 1 }],
          explanation: 'Le motif tourne sur les quatre formes.',
          hint: 'Suivez l’ordre des formes.'
        }]);
      });
    });

    await expect(page.locator('#sl-progress-label')).toHaveText('Question 1/10');
    await expect(page.locator('#sl-progress-bar')).toHaveCSS('width', /.+/);
    await expect(page.locator('#sl-options .sl-option-btn')).toHaveCount(4);
    await expect(page.locator('.sl-playfield')).toHaveScreenshot('ui-suite-logique-playfield.png');
  });

  test('Suite Logique - feedback indice et réponse incorrecte', async ({ page }) => {
    await openSuiteLogiqueRedesign(page, 'chiffre', async () => {
      await page.evaluate(() => {
        window._suiteLogiqueGame.setTestQuestionQueue([{
          mode: 'number',
          sequence: [2, 4, 6, 8, 10],
          answer: 12,
          options: [12, 13, 14, 15],
          explanation: 'Règle: +2.',
          hint: 'L’écart reste constant.'
        }]);
      });
    });

    await page.locator('#sl-hint-btn').click();
    await expect(page.locator('#sl-feedback')).toHaveAttribute('data-state', 'hint');
    await page.locator('.sl-option-btn').nth(1).click();
    await expect(page.locator('#sl-feedback')).toHaveAttribute('data-state', 'error');
    await expect(page.locator('.sl-option-btn.correct')).toHaveCount(1);
  });

  test('Suite Logique - formes générées sans options visuellement ambiguës', async ({ page }) => {
    await openSuiteLogiqueRedesign(page, 'forme');

    const reports = await page.evaluate(() => {
      const game = window._suiteLogiqueGame;
      return ['easy', 'medium', 'hard'].flatMap((difficulty) => (
        Array.from({ length: 20 }, () => {
          const question = game.generateShapeQuestion(difficulty);
          const optionKeys = question.options.map((option) => game.getVisibleShapeKey(option.value));
          const answerKey = game.getVisibleShapeKey(question.answer);
          const sequenceKeys = question.sequence.map((item) => game.getVisibleShapeKey(item));
          return {
            difficulty,
            optionCount: question.options.length,
            uniqueOptionCount: new Set(optionKeys).size,
            answerVisualMatches: optionKeys.filter((key) => key === answerKey).length,
            sequenceDistinctCount: new Set(sequenceKeys).size
          };
        })
      ));
    });

    reports.forEach((report) => {
      expect(report.optionCount).toBe(4);
      expect(report.uniqueOptionCount).toBe(4);
      expect(report.answerVisualMatches).toBe(1);
      expect(report.sequenceDistinctCount).toBeGreaterThanOrEqual(3);
    });
  });

  test('Suite Logique - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openSuiteLogiqueRedesign(page, 'chiffre');

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.body.scrollWidth,
      gameWidth: document.querySelector('.sl-game-container').scrollWidth
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    await expect(page.locator('.sl-option-btn')).toHaveCount(4);
  });
});

test.describe('Phase 40 - Vague B : Sudoku', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openSudoku(page, mode = 'medium') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Sudoku' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode !== 'medium') {
      await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.sdk-playfield')).toBeVisible({ timeout: 10000 });
  }

  async function prepareDeterministicSudoku(page) {
    await page.evaluate(() => {
      const game = window._sudokuGame;
      const solution = [
        [5, 3, 4, 6, 7, 8, 9, 1, 2],
        [6, 7, 2, 1, 9, 5, 3, 4, 8],
        [1, 9, 8, 3, 4, 2, 5, 6, 7],
        [8, 5, 9, 7, 6, 1, 4, 2, 3],
        [4, 2, 6, 8, 5, 3, 7, 9, 1],
        [7, 1, 3, 9, 2, 4, 8, 5, 6],
        [9, 6, 1, 5, 3, 7, 2, 8, 4],
        [2, 8, 7, 4, 1, 9, 6, 3, 5],
        [3, 4, 5, 2, 8, 6, 1, 7, 9]
      ];
      const holes = [[0, 2], [0, 4], [1, 1], [1, 5], [2, 0], [2, 7], [3, 3], [3, 8], [4, 1], [4, 6], [5, 4], [5, 7], [6, 2], [6, 5], [7, 0], [7, 4], [8, 3], [8, 8]];
      game.solution = solution;
      game.grid = solution.map((row) => row.slice());
      game.initial = game.grid.map((row) => row.map(() => true));
      holes.forEach(([r, c]) => {
        game.grid[r][c] = 0;
        game.initial[r][c] = false;
      });
      game.notes = Array(81).fill().map(() => new Set());
      game.selectedCell = null;
      game.isNoteMode = false;
      game.renderGrid();
      game.updateNumberStatus();
      game.updateStatus('Grille prête. Sélectionnez une case puis choisissez un chiffre.', 'neutral');
    });
    // Le clic sur la modale peut laisser le pointeur au-dessus d'une case ;
    // neutraliser le survol avant le snapshot rend le contrôle visuel stable.
    await page.mouse.move(0, 0);
  }

  test('Sudoku - grille lisible, progression et outils accessibles', async ({ page }) => {
    await openSudoku(page, 'medium');
    await prepareDeterministicSudoku(page);

    await expect(page.locator('#sudoku-grid .grid-cell')).toHaveCount(81);
    await expect(page.locator('.num-btn')).toHaveCount(9);
    await expect(page.locator('#sdk-progress-label')).toHaveText('63/81 cases');
    await expect(page.locator('.sdk-playfield')).toHaveScreenshot('ui-sudoku-playfield.png', {
      // Tolérance limitée aux différences de rasterisation du caractère ⌫.
      maxDiffPixelRatio: 0.02
    });
  });

  test('Sudoku - sélection, notes, saisie clavier et indice', async ({ page }) => {
    await openSudoku(page, 'easy');
    await prepareDeterministicSudoku(page);

    const cell = page.locator('.grid-cell[data-row="0"][data-col="2"]');
    await cell.click();
    await expect(page.locator('#sdk-selection-status')).toContainText('Ligne 1, colonne 3');

    await page.locator('#btn-note').click();
    await expect(page.locator('#btn-note')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.num-btn[data-num="4"]').click();
    await expect(cell.locator('.notes-grid')).toBeVisible();
    await expect(page.locator('#sdk-status')).toContainText('Note 4 ajoutée');

    await page.locator('#btn-note').click();
    await cell.press('4');
    await expect(cell).toHaveText('4');
    await expect(page.locator('#sdk-status')).toContainText('Chiffre 4 placé');
    await expect(page.locator('#sdk-progress-label')).toHaveText('64/81 cases');

    const beforeHint = await page.evaluate(() => window._sudokuGame.getCorrectFilledCount());
    await page.locator('#btn-hint').click();
    const afterHint = await page.evaluate(() => window._sudokuGame.getCorrectFilledCount());
    expect(afterHint).toBeGreaterThan(beforeHint);
    await expect(page.locator('#sdk-status')).toContainText('Indice utilisé');
  });

  test('Sudoku - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openSudoku(page, 'hard');

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.body.scrollWidth,
      gameWidth: document.querySelector('.sudoku-container').scrollWidth
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    await expect(page.locator('#sudoku-grid .grid-cell')).toHaveCount(81);
  });
});

test.describe('Phase 40 - Vague B : Capitales', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 0x1a2b3c4d;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openCapitales(page, mode = 'pays') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Capitales' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode !== 'pays') {
      await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.cap-playfield')).toBeVisible({ timeout: 10000 });
  }

  test('Capitales - atlas console, progression et réponses accessibles', async ({ page }) => {
    await openCapitales(page, 'pays');

    await expect(page.locator('#cap-question-index')).toHaveText('01 / 10');
    await expect(page.locator('#cap-progress')).toHaveAttribute('aria-valuenow', '1');
    await expect(page.locator('#cap-flag-pic img')).toBeVisible();
    await expect(page.locator('.cap-option-btn')).toHaveCount(5);
    await expect(page.locator('.cap-option-btn').first()).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#cap-flag-pic img').evaluate((flag) => flag.decode());
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.cap-playfield')).toHaveScreenshot('ui-capitales-playfield.png');
  });

  test('Capitales - réponse, feedback et carte de localisation', async ({ page }) => {
    await openCapitales(page, 'pays');

    const flagAlt = await page.locator('#cap-flag-pic img').getAttribute('alt');
    const countryName = (flagAlt || '').replace('Drapeau de ', '').trim();
    await page.locator('.cap-option-btn', { hasText: countryName }).first().click();

    await expect(page.locator('.cap-option-btn')).toHaveCount(5);
    await expect(page.locator('.cap-option-btn:disabled')).toHaveCount(5);
    await expect(page.locator('.cap-option-btn.correct')).toHaveCount(1);
    await expect(page.locator('#cap-feedback')).toHaveAttribute('data-state', 'success');
    await expect(page.locator('#cap-flag-status')).toHaveText('Réponse enregistrée');
    await expect(page.locator('#cap-map-container')).toHaveClass(/is-visible/);
    await expect(page.locator('.cap-map-label')).toContainText(countryName);

    await page.locator('#cap-next-btn').click();
    await expect(page.locator('#cap-map-container')).not.toHaveClass(/is-visible/);
    await expect(page.locator('.cap-option-btn')).toHaveCount(5);
    await expect(page.locator('#cap-question-index')).toHaveText('02 / 10');
  });

  test('Capitales - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openCapitales(page, 'capitale');

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.body.scrollWidth,
      gameWidth: document.querySelector('.capitales-container').scrollWidth
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    await expect(page.locator('.cap-option-btn')).toHaveCount(5);
  });
});

test.describe('Phase 40 - Vague B : Objets Cachés', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 0x2b3c4d5e;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openObjetsCaches(page) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Objets Cachés' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.oc-playfield')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.oc-item')).toHaveCount(10, { timeout: 10000 });
  }

  async function pauseHiddenObjectsTimer(page) {
    await page.evaluate(() => {
      const game = window._objetsCachesGame;
      game.stop();
      game.isPlaying = true;
      game.timeRemaining = game.maxTime;
      game.updateTimerBar();
    });
  }

  test('Objets Cachés - dossier de session, cibles et scène accessible', async ({ page }) => {
    await openObjetsCaches(page);

    await expect(page.locator('#oc-level-disp')).toHaveText('1');
    await expect(page.locator('#oc-target-count')).toHaveText('0 / 3');
    await expect(page.locator('#oc-targets-list .oc-target-item')).toHaveCount(3);
    await expect(page.locator('#oc-timer-container')).toHaveAttribute('aria-valuenow', '30');
    await expect(page.locator('.oc-item')).toHaveCount(10);

    await pauseHiddenObjectsTimer(page);
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.oc-playfield img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    await expect(page.locator('.oc-playfield')).toHaveScreenshot('ui-objets-caches-playfield.png');
  });

  test('Objets Cachés - cible, fausse piste et contrôles clavier', async ({ page }) => {
    await openObjetsCaches(page);
    await pauseHiddenObjectsTimer(page);

    const target = page.locator('.oc-item[data-target="true"]').first();
    await target.focus();
    await target.press('Enter');
    await expect(page.locator('#oc-target-count')).toHaveText('1 / 3');
    await expect(page.locator('.oc-target-item.found-target')).toHaveCount(1);
    await expect(page.locator('#oc-status')).toContainText('Cible trouvée');
    await expect(page.locator('#oc-status')).toHaveAttribute('data-state', 'success');

    const wrongItem = page.locator('.oc-item[data-target="false"]').first();
    await wrongItem.click();
    await expect(page.locator('#oc-status')).toContainText('Fausse piste');
    await expect(page.locator('#oc-status')).toHaveAttribute('data-state', 'error');
    const timeRemaining = await page.evaluate(() => window._objetsCachesGame.timeRemaining);
    expect(timeRemaining).toBe(27);
  });

  test('Objets Cachés - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openObjetsCaches(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.body.scrollWidth,
      gameWidth: document.querySelector('.oc-game-container').scrollWidth,
      sceneWidth: document.querySelector('.oc-scene').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.sceneWidth).toBeGreaterThan(300);
  });
});

test.describe('Phase 40 - Vague B : Blind Test', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 0x4a5b6c7d;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openBlindTest(page) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Blind Test 8-Bits' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.waitForFunction(() => window._blindTestGame?.state?.tracks?.length >= 5, null, { timeout: 10000 });

    await page.evaluate(() => {
      const audio = window.arcade.audio;
      audio.playMelody = () => {};
      audio.stopMelody = () => {};
      audio.playTone = () => {};
      audio.suspendBgm = () => {};
    });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.bt-playfield')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.bt-option-btn')).toHaveCount(5, { timeout: 10000 });
  }

  test('Blind Test - console audio, progression et choix accessibles', async ({ page }) => {
    await openBlindTest(page);

    await expect(page.locator('#bt-question-index')).toHaveText('01 / 05');
    await expect(page.locator('#bt-progress')).toHaveAttribute('aria-valuenow', '1');
    await expect(page.locator('#bt-audio-waves')).toHaveClass(/playing/);
    await expect(page.locator('.bt-option-btn')).toHaveCount(5);
    await expect(page.locator('.bt-option-btn').first()).toHaveAttribute('aria-label', /^Titre proposé : /);

    await page.evaluate(() => clearTimeout(window._blindTestGame.state.waveTimeout));
    await page.locator('.toast').evaluateAll((elements) => elements.forEach((element) => element.remove()));
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.waitForTimeout(300);
    await expect(page.locator('.bt-playfield')).toHaveScreenshot('ui-blind-test-playfield.png');
  });

  test('Blind Test - réponse, feedback et question suivante', async ({ page }) => {
    await openBlindTest(page);

    const currentTitle = await page.evaluate(() => window._blindTestGame.state.currentQuestion.titre);
    await page.locator('.bt-option-btn').filter({ hasText: currentTitle }).click();

    await expect(page.locator('.bt-option-btn:disabled')).toHaveCount(5);
    await expect(page.locator('.bt-option-btn.correct')).toHaveCount(1);
    await expect(page.locator('#bt-feedback')).toHaveAttribute('data-state', 'success');
    await expect(page.locator('#bt-feedback')).toContainText('Bonne réponse');
    await expect(page.locator('#bt-status-text')).toHaveText('Réponse enregistrée.');

    await page.locator('#bt-next-btn').click();
    await expect(page.locator('#bt-question-index')).toHaveText('02 / 05');
    await expect(page.locator('#bt-progress')).toHaveAttribute('aria-valuenow', '2');
    await expect(page.locator('.bt-option-btn')).toHaveCount(5);
  });

  test('Blind Test - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openBlindTest(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.body.scrollWidth,
      gameWidth: document.querySelector('.bt-playfield').scrollWidth
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    await expect(page.locator('.bt-option-btn')).toHaveCount(5);
  });
});

test.describe('Phase 40 - Vague C : Match-3', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 0x6e7f8091;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openMatch3(page, difficulty = 'medium') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Match-3' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (difficulty !== 'medium') {
      await page.locator(`.modal-diff-btn[data-diff="${difficulty}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.m3-playfield')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.m3-cell')).toHaveCount(64, { timeout: 10000 });
  }

  test('Match-3 - grille tactique, coups et combos accessibles', async ({ page }) => {
    await openMatch3(page);

    await expect(page.locator('#jb-grid')).toHaveAttribute('role', 'grid');
    await expect(page.locator('#jb-grid')).toHaveAttribute('aria-rowcount', '8');
    await expect(page.locator('.m3-cell')).toHaveCount(64);
    await expect(page.locator('.m3-cell').first()).toHaveJSProperty('tagName', 'BUTTON');
    await expect(page.locator('.m3-cell').first()).toHaveAttribute('aria-label', /^Ligne 1, colonne 1 : /);
    await expect(page.locator('#jb-moves')).toHaveText('20');
    await expect(page.locator('#m3-status')).toHaveText('Sélectionnez une gemme, puis une gemme adjacente.');

    await page.evaluate(() => {
      const game = window._match3Game;
      game.grid = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) => ({
        typeId: (row + column) % 6,
        special: null
      })));
      game.grid[0] = [0, 0, 1, 0, 2, 3, 4, 5].map((typeId) => ({ typeId, special: null }));
      game.renderGrid();
      game.updateStats();
      game.setStatus('Sélectionnez une gemme, puis une gemme adjacente.');
    });

    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.mouse.move(0, 0);
    await expect(page.locator('.m3-playfield')).toHaveScreenshot('ui-match-3-playfield.png');
  });

  test('Match-3 - sélection, échange valide et cascade', async ({ page }) => {
    await openMatch3(page);

    await page.evaluate(() => {
      const game = window._match3Game;
      const types = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) => ({
        typeId: (row + column) % 6,
        special: null
      })));
      types[0] = [0, 0, 1, 0, 2, 3, 4, 5].map((typeId) => ({ typeId, special: null }));
      game.grid = types;
      game.moves = 20;
      game.score = 0;
      game.comboStats = { line: 0, cross: 0, color: 0 };
      game.isAnimating = false;
      game.selectedCell = null;
      game.renderGrid();
      game.updateStats();
      game.setStatus('Sélectionnez une gemme, puis une gemme adjacente.');
    });

    const firstCell = page.locator('.m3-cell[data-r="0"][data-c="2"]');
    const secondCell = page.locator('.m3-cell[data-r="0"][data-c="3"]');
    await firstCell.click();
    await expect(firstCell).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#m3-selection-hint')).toContainText('ligne 1, colonne 3');

    await secondCell.click();
    await page.waitForFunction(() => window._match3Game && !window._match3Game.isAnimating, null, { timeout: 10000 });
    await expect(page.locator('#jb-moves')).toHaveText('19');
    await expect(page.locator('#m3-status')).toContainText('Cascade validée');
    const score = await page.locator('[data-topbar-id="match3-topbar"] [data-role="stat-value"]').textContent();
    expect(Number(score)).toBeGreaterThan(0);

    await page.locator('#jb-btn-new').click();
    await expect(page.locator('#jb-moves')).toHaveText('20');
    await expect(page.locator('.m3-cell')).toHaveCount(64);
  });

  test('Match-3 - forme L/T et fusion des bonus', async ({ page }) => {
    await openMatch3(page);

    const shapeReport = await page.evaluate(() => {
      const game = window._match3Game;
      game.grid = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) => ({
        typeId: (row + column) % 6,
        special: null
      })));
      game.grid[0] = [0, 0, 0, 1, 2, 3, 4, 5].map((typeId) => ({ typeId, special: null }));
      game.grid[1][1] = { typeId: 0, special: null };
      game.grid[2][1] = { typeId: 0, special: null };
      return game.findMatches().filter((match) => match.special === 'cross').map((match) => match.creationPos);
    });
    expect(shapeReport).toContainEqual({ r: 0, c: 1 });

    const setBonusPair = async (special) => {
      await page.evaluate((bonus) => {
        const game = window._match3Game;
        game.grid = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) => ({
          typeId: (row + column) % 6,
          special: null
        })));
        game.grid[0][0] = { typeId: 0, special: bonus[0] };
        game.grid[0][1] = { typeId: 1, special: bonus[1] };
        game.moves = 20;
        game.score = 0;
        game.comboStats = { line: 0, cross: 0, color: 0 };
        game.isAnimating = false;
        game.selectedCell = null;
        game.renderGrid();
        game.updateStats();
      }, special);
      await page.locator('.m3-cell[data-r="0"][data-c="0"]').click();
      await page.locator('.m3-cell[data-r="0"][data-c="1"]').click();
      await page.waitForFunction(() => window._match3Game && !window._match3Game.isAnimating, null, { timeout: 10000 });
    };

    await setBonusPair(['horizontal', 'vertical']);
    const firstFusion = await page.evaluate(() => window._match3Game.grid.flat().filter((gem) => gem?.special === 'cross').length);
    expect(firstFusion).toBe(1);
    await expect(page.locator('#jb-moves')).toHaveText('19');
    await expect(page.locator('#count-line')).toHaveText('0');
    await expect(page.locator('#count-cross')).toHaveText('1');
    await expect(page.locator('#count-color')).toHaveText('0');
    await expect(page.locator('#m3-status')).toContainText('deux boosts ligne deviennent une explosion croix');

    await setBonusPair(['cross', 'cross']);
    const secondFusion = await page.evaluate(() => window._match3Game.grid.flat().filter((gem) => gem?.special === 'color').length);
    expect(secondFusion).toBe(1);
    await expect(page.locator('#jb-moves')).toHaveText('19');
    await expect(page.locator('#count-line')).toHaveText('0');
    await expect(page.locator('#count-cross')).toHaveText('0');
    await expect(page.locator('#count-color')).toHaveText('1');
    await expect(page.locator('#m3-status')).toContainText('deux explosions croix deviennent un nettoyage couleur');
  });

  test('Match-3 - remplissage sans alignement généré par les nouvelles gemmes', async ({ page }) => {
    await openMatch3(page);

    const matchesAfterFill = await page.evaluate(() => {
      const game = window._match3Game;
      const originalRandom = Math.random;
      Math.random = () => 0;
      try {
        game.grid = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) => ({
          typeId: (row + column) % 6,
          special: null
        })));
        for (let row = 0; row < 3; row++) {
          for (let column = 0; column < 8; column++) {
            game.grid[row][column] = null;
          }
        }
        game.fillEmpty();
        return game.findMatches();
      } finally {
        Math.random = originalRandom;
      }
    });

    expect(matchesAfterFill).toEqual([]);
  });

  test('Match-3 - cascade résolue après la chute suivant une fusion', async ({ page }) => {
    await openMatch3(page);

    const cascadeReport = await page.evaluate(async () => {
      const game = window._match3Game;
      game.grid = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) => ({
        typeId: (row + column) % 6,
        special: null
      })));
      game.grid[0][0] = { typeId: 0, special: 'horizontal' };
      game.grid[0][1] = { typeId: 1, special: 'vertical' };
      for (let row = 1; row <= 4; row++) {
        game.grid[row][0] = { typeId: 2, special: null };
      }
      game.moves = 20;
      game.score = 0;
      game.comboStats = { line: 0, cross: 0, color: 0 };
      game.isAnimating = false;
      await game.fuseSpecials(0, 0, 0, 1);
      return {
        matches: game.findMatches().length,
        lineCount: game.comboStats.line,
        crossCount: game.comboStats.cross,
        mergedSpecials: game.grid.flat().filter((gem) => gem?.special === 'cross').length
      };
    });

    expect(cascadeReport.matches).toBe(0);
    expect(cascadeReport.lineCount).toBeGreaterThan(0);
    expect(cascadeReport.crossCount).toBe(1);
    expect(cascadeReport.mergedSpecials).toBe(1);
  });

  test('Match-3 - mobile paysage sans débordement horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openMatch3(page, 'hard');

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.m3-playfield').scrollWidth,
      gridWidth: document.querySelector('.m3-grid').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gridWidth).toBeGreaterThan(260);
    await expect(page.locator('.m3-cell')).toHaveCount(64);
  });
});

test.describe('Phase 41 - Vague C : Tetris', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      let seed = 0x1a2b3c4d;
      Math.random = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openTetris(page) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Tetris' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.tetris-game-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#tetris-grid .tetris-cell')).toHaveCount(200, { timeout: 10000 });
  }

  test('Tetris - plateau, preview et télémétrie accessibles', async ({ page }) => {
    await openTetris(page);

    await expect(page.locator('#tetris-grid')).toHaveAttribute('role', 'grid');
    await expect(page.locator('#tetris-grid')).toHaveAttribute('aria-rowcount', '20');
    await expect(page.locator('#tetris-grid')).toHaveAttribute('aria-colcount', '10');
    await expect(page.locator('#tetris-grid .tetris-cell').first()).toHaveAttribute('role', 'gridcell');
    await expect(page.locator('#tetris-next-grid')).toHaveAttribute('role', 'img');
    await expect(page.locator('#tetris-next-grid .tetris-cell')).toHaveCount(16);
    await expect(page.locator('#tetris-lines')).toHaveText('0');
    await expect(page.locator('#tetris-level')).toHaveText('1');
    await expect(page.locator('#tetris-speed')).toHaveText('1×');
    await expect(page.locator('#tetris-status')).toHaveText('Pièce active. Gardez la pile basse.');

    await page.evaluate(() => {
      const game = window.arcade.tetris;
      game.isGameOver = true;
      if (game.animationId) cancelAnimationFrame(game.animationId);
      game.animationId = null;
      game.grid = game.createEmptyMatrix(game.COLS, game.ROWS);
      game.currentPiece = {
        name: 'S',
        matrix: game.tetrominos.S.map((row) => row.slice()),
        color: game.colors.S,
        x: 3,
        y: 1
      };
      game.nextPiece = {
        name: 'T',
        matrix: game.tetrominos.T.map((row) => row.slice()),
        color: game.colors.T,
        x: 3,
        y: 0
      };
      game.drawNextPiece();
      game.draw();
    });
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.waitForTimeout(120);
    await expect(page.locator('.tetris-workspace')).toHaveScreenshot('ui-tetris-playfield.png');
  });

  test('Tetris - contrôles clavier et tactiles', async ({ page }) => {
    await openTetris(page);

    const before = await page.evaluate(() => ({
      x: window.arcade.tetris.currentPiece.x,
      y: window.arcade.tetris.currentPiece.y,
      matrix: JSON.stringify(window.arcade.tetris.currentPiece.matrix)
    }));
    await page.locator('#btn-tetris-right').click();
    const afterButton = await page.evaluate(() => ({
      x: window.arcade.tetris.currentPiece.x,
      y: window.arcade.tetris.currentPiece.y
    }));
    expect(afterButton.x).toBeGreaterThan(before.x);

    await page.locator('#tetris-grid').focus();
    await page.keyboard.press('ArrowLeft');
    const afterKeyboard = await page.evaluate(() => window.arcade.tetris.currentPiece.x);
    expect(afterKeyboard).toBe(before.x);

    await page.locator('#btn-tetris-rotate').click();
    const rotatedMatrix = await page.evaluate(() => JSON.stringify(window.arcade.tetris.currentPiece.matrix));
    expect(rotatedMatrix).not.toBe(before.matrix);

    await page.locator('#btn-tetris-down').click();
    const afterDown = await page.evaluate(() => window.arcade.tetris.currentPiece.y);
    expect(afterDown).toBeGreaterThan(before.y);
  });

  test('Tetris - effacement de ligne et montée de niveau', async ({ page }) => {
    await openTetris(page);

    const report = await page.evaluate(() => {
      const game = window.arcade.tetris;
      game.grid = game.createEmptyMatrix(game.COLS, game.ROWS);
      game.grid[game.ROWS - 1].fill('tetris-I');
      game.score = 0;
      game.lines = 0;
      game.level = 1;
      game.updateStatsUI();
      game.clearLines();
      return {
        lines: game.lines,
        score: game.score,
        bottomRow: game.grid[game.ROWS - 1].every((cell) => cell === 0),
        uiLines: document.getElementById('tetris-lines').textContent,
        uiLevel: document.getElementById('tetris-level').textContent
      };
    });

    expect(report.lines).toBe(1);
    expect(report.score).toBe(40);
    expect(report.bottomRow).toBe(true);
    expect(report.uiLines).toBe('1');
    expect(report.uiLevel).toBe('1');
  });

  test('Tetris - mobile portrait sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await openTetris(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.tetris-game-container').scrollWidth,
      gridWidth: document.querySelector('#tetris-grid').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gridWidth).toBeGreaterThan(190);
    await expect(page.locator('.tetris-controls-mobile')).toBeVisible();
    await expect(page.locator('#tetris-grid .tetris-cell')).toHaveCount(200);
  });

  test('Tetris - mobile paysage sans verrouillage', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openTetris(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.tetris-game-container').scrollWidth,
      gridWidth: document.querySelector('#tetris-grid').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gridWidth).toBeGreaterThan(120);
    await expect(page.locator('#tetris-orientation-lock')).toHaveCount(0);
    await expect(page.locator('#tetris-grid .tetris-cell')).toHaveCount(200);
  });
});

test.describe('Phase 42 - Vague C : Snake', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openSnake(page) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Snake' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.sk-game-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#sk-grid .sk-cell')).toHaveCount(400, { timeout: 10000 });
  }

  test('Snake - plateau, télémétrie et D-Pad accessibles', async ({ page }) => {
    await openSnake(page);

    await expect(page.locator('#sk-grid')).toHaveAttribute('role', 'grid');
    await expect(page.locator('#sk-grid')).toHaveAttribute('aria-rowcount', '20');
    await expect(page.locator('#sk-grid')).toHaveAttribute('aria-colcount', '20');
    await expect(page.locator('#sk-grid .sk-cell').first()).toHaveAttribute('role', 'gridcell');
    await expect(page.locator('#sk-apples-total')).toHaveText('0');
    await expect(page.locator('#sk-apples-level')).toHaveText('0 / 5');
    await expect(page.locator('#sk-length')).toHaveText('3');
    await expect(page.locator('#sk-speed')).toHaveText('1.0×');
    await expect(page.locator('#sk-level')).toHaveText('1');
    await expect(page.locator('#sk-status')).toHaveText('Trajectoire active. Mangez une pomme.');
    await expect(page.locator('.sk-dpad .control-btn')).toHaveCount(4);
    await expect(page.locator('.sk-dpad .control-btn').first()).toHaveAttribute('aria-label', /Diriger/);

    await page.evaluate(() => {
      const game = window._snakeGame;
      game.isPlaying = false;
      clearInterval(game.gameInterval);
      game.gameInterval = null;
      game.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
        { x: 7, y: 10 }
      ];
      game.apple = { x: 15, y: 7 };
      game.walls = [
        { x: 5, y: 5 },
        { x: 6, y: 5 },
        { x: 7, y: 5 },
        { x: 8, y: 5 }
      ];
      game.applesEaten = 7;
      game.applesInLevel = 2;
      game.level = 2;
      game.direction = { x: 1, y: 0 };
      game.nextDirection = { x: 1, y: 0 };
      game.updateStatsUI();
      game.setStatus('Trajectoire active. Gardez le cap.');
      game.draw();
    });
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.sk-workspace')).toHaveScreenshot('ui-snake-playfield.png');
  });

  test('Snake - commandes tactiles et clavier changent la direction', async ({ page }) => {
    await openSnake(page);

    await page.locator('.sk-btn-up').click();
    await expect.poll(() => page.evaluate(() => window._snakeGame.nextDirection)).toEqual({ x: 0, y: -1 });

    await page.evaluate(() => {
      window._snakeGame.direction = { x: 0, y: -1 };
      window._snakeGame.nextDirection = { x: 0, y: -1 };
    });
    await page.locator('#sk-grid').focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => page.evaluate(() => window._snakeGame.nextDirection)).toEqual({ x: -1, y: 0 });
  });

  test('Snake - pomme collectée, longueur et montée de niveau', async ({ page }) => {
    await openSnake(page);

    const firstApple = await page.evaluate(() => {
      const game = window._snakeGame;
      clearInterval(game.gameInterval);
      game.gameInterval = null;
      game.isPlaying = true;
      game.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
      ];
      game.direction = { x: 1, y: 0 };
      game.nextDirection = { x: 1, y: 0 };
      game.apple = { x: 11, y: 10 };
      game.walls = [];
      game.update();
      return {
        apples: game.applesEaten,
        progress: game.applesInLevel,
        length: game.snake.length,
        status: document.querySelector('#sk-status').textContent
      };
    });
    expect(firstApple).toEqual({
      apples: 1,
      progress: 1,
      length: 4,
      status: 'Pomme collectée. 1/5 avant le prochain niveau.'
    });

    const levelUp = await page.evaluate(() => {
      const game = window._snakeGame;
      game.applesEaten = 4;
      game.applesInLevel = 4;
      game.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
      ];
      game.direction = { x: 1, y: 0 };
      game.nextDirection = { x: 1, y: 0 };
      game.apple = { x: 11, y: 10 };
      game.isPlaying = true;
      game.update();
      const result = {
        level: game.level,
        walls: game.walls.length,
        speed: document.querySelector('#sk-speed').textContent,
        length: document.querySelector('#sk-length').textContent,
        status: document.querySelector('#sk-status').textContent
      };
      game.clearTimers();
      game.isPlaying = false;
      return result;
    });
    expect(levelUp).toEqual({
      level: 2,
      walls: 3,
      speed: '1.1×',
      length: '3',
      status: 'Niveau 2. Les murs arrivent, la vitesse augmente.'
    });
  });

  test('Snake - mobile portrait sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await openSnake(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.sk-game-container').scrollWidth,
      gridWidth: document.querySelector('#sk-grid').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gridWidth).toBeGreaterThan(300);
    await expect(page.locator('.sk-controls')).toBeVisible();
    await expect(page.locator('#sk-grid .sk-cell')).toHaveCount(400);
  });

  test('Snake - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openSnake(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.sk-game-container').scrollWidth,
      gridWidth: document.querySelector('#sk-grid').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gridWidth).toBeGreaterThan(180);
    await expect(page.locator('.sk-controls')).toBeVisible();
    await expect(page.locator('#sk-grid .sk-cell')).toHaveCount(400);
  });
});

test.describe('Phase 43 - Vague C : Neon Pulse', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openNeonPulse(page) {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Neon Pulse' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.np-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#np-canvas')).toBeVisible({ timeout: 10000 });
  }

  test('Neon Pulse - terrain, télémétrie et canvas accessibles', async ({ page }) => {
    await openNeonPulse(page);

    await expect(page.locator('#np-canvas')).toHaveAttribute('role', 'img');
    await expect(page.locator('#np-canvas')).toHaveAttribute('aria-label', /Terrain Neon Pulse/);
    await expect(page.locator('#np-score')).toHaveText('0');
    await expect(page.locator('#np-level')).toHaveText('1 / 10');
    await expect(page.locator('#np-lives')).toHaveText('3');
    await expect(page.locator('#np-bricks')).toHaveText('30');
    await expect(page.locator('#np-state-value')).toHaveText('ACTIF');
    await expect(page.locator('#np-status')).toHaveText('Manche active. Gardez la balle en mouvement.');
    await expect(page.locator('#np-powerup')).toHaveText('Aucun bonus actif.');

    await page.evaluate(() => {
      const game = window._neonPulseGame;
      if (game.animationFrame) cancelAnimationFrame(game.animationFrame);
      game.animationFrame = null;
      game.gameState = 'playing';
      game.level = 4;
      game.lives = 2;
      game.score = 180;
      game.initLevel();
      game.paddle.x = 315;
      game.paddle.w = 150;
      game.balls = [{
        x: 390, y: 380, r: 8, speed: 6, dx: 3, dy: -5, laser: false,
        trail: [{ x: 330, y: 425 }, { x: 350, y: 410 }, { x: 370, y: 395 }]
      }];
      game.lasers = [{ x: 354, y: 470, w: 4, h: 15, dy: -600 }];
      game.powerups = [
        { x: 220, y: 340, w: 24, h: 24, type: 'multiball' },
        { x: 520, y: 390, w: 24, h: 24, type: 'laser' }
      ];
      game.particles = [
        { x: 450, y: 180, dx: 1, dy: -1, life: 0.8, color: '#f472b6' },
        { x: 475, y: 195, dx: -1, dy: 1, life: 0.55, color: '#34d399' }
      ];
      game.updateHUD();
      game.setStatus('Signal stable. Exploitez les rebonds.');
      game.draw();
    });
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.waitForTimeout(120);
    await expect(page.locator('.np-workspace')).toHaveScreenshot('ui-neon-pulse-playfield.png');
  });

  test('Neon Pulse - clavier, souris et laser répondent', async ({ page }) => {
    await openNeonPulse(page);
    await page.evaluate(() => {
      const game = window._neonPulseGame;
      if (game.animationFrame) cancelAnimationFrame(game.animationFrame);
      game.animationFrame = null;
      game.gameState = 'playing';
      game.paddle.x = 240;
      game.paddle.laser = false;
    });

    await page.locator('#np-canvas').focus();
    await page.keyboard.down('ArrowLeft');
    await expect.poll(() => page.evaluate(() => window._neonPulseGame.keys.ArrowLeft)).toBe(true);
    await page.keyboard.up('ArrowLeft');
    await expect.poll(() => page.evaluate(() => window._neonPulseGame.keys.ArrowLeft)).toBe(false);

    const canvasBox = await page.locator('#np-canvas').boundingBox();
    await page.mouse.move(canvasBox.x + canvasBox.width * 0.75, canvasBox.y + canvasBox.height * 0.82);
    const paddleAfterMouse = await page.evaluate(() => window._neonPulseGame.paddle.x);
    expect(paddleAfterMouse).toBeGreaterThan(300);

    await page.evaluate(() => {
      const game = window._neonPulseGame;
      game.paddle.laser = true;
      game.lasers = [];
      game.lastShoot = 0;
    });
    await page.mouse.click(canvasBox.x + canvasBox.width * 0.5, canvasBox.y + canvasBox.height * 0.75);
    await expect.poll(() => page.evaluate(() => window._neonPulseGame.lasers.length)).toBe(2);
  });

  test('Neon Pulse - bonus, vies et niveaux restent cohérents', async ({ page }) => {
    await openNeonPulse(page);

    const report = await page.evaluate(() => {
      const game = window._neonPulseGame;
      if (game.animationFrame) cancelAnimationFrame(game.animationFrame);
      game.animationFrame = null;
      game.gameState = 'playing';
      game.balls = [{ x: 400, y: 400, r: 8, speed: 6, dx: 2, dy: -5, laser: false, trail: [] }];
      game.applyPowerup('multiball');
      const multiballCount = game.balls.length;
      game.applyPowerup('largepaddle');
      const largePaddleWidth = game.paddle.w;
      game.applyPowerup('laser');
      const powerupReadout = document.querySelector('#np-powerup').textContent;
      game.lives = 2;
      game.handleLifeLost();
      const livesAfterLoss = game.lives;
      game.level = 4;
      game.initLevel();
      const levelReport = {
        level: game.level,
        breakable: game.bricks.filter((brick) => brick.type !== 9).length,
        walls: game.bricks.filter((brick) => brick.type === 9).length
      };
      clearTimeout(game.paddleTimeout);
      clearTimeout(game.laserTimeout);
      return { multiballCount, largePaddleWidth, powerupReadout, livesAfterLoss, levelReport };
    });

    expect(report.multiballCount).toBe(3);
    expect(report.largePaddleWidth).toBe(150);
    expect(report.powerupReadout).toContain('Laser actif');
    expect(report.livesAfterLoss).toBe(1);
    expect(report.levelReport).toEqual({ level: 4, breakable: 26, walls: 4 });
  });

  test('Neon Pulse - mobile portrait sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await openNeonPulse(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.np-container').scrollWidth,
      canvasWidth: document.querySelector('#np-canvas-container').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.canvasWidth).toBeGreaterThan(300);
    await expect(page.locator('.np-mobile-help')).toBeVisible();
    await expect(page.locator('#np-canvas')).toBeVisible();
  });

  test('Neon Pulse - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await openNeonPulse(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.np-container').scrollWidth,
      canvasWidth: document.querySelector('#np-canvas-container').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.canvasWidth).toBeGreaterThan(300);
    await expect(page.locator('#np-canvas')).toBeVisible();
  });
});

test.describe('Phase 44 - Vague D : 421', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function open421(page, mode = 'solo') {
    const gameCard = page.locator('.game-card').filter({ hasText: '421' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode === 'duo') {
      await page.locator('.modal-diff-btn[data-diff="duo"]').click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.d421-game-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-topbar-id="421-topbar"]')).toBeVisible({ timeout: 10000 });
  }

  test('421 - table de dés et télémétrie accessibles', async ({ page }) => {
    await open421(page);

    await expect(page.locator('.d421-game')).toBeVisible();
    await expect(page.locator('#d421-dice-row')).toHaveAttribute('role', 'group');
    await expect(page.locator('#d421-die-0')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.d421-die-btn')).toHaveCount(3);
    await expect(page.locator('#d421-mode-value')).toHaveText('Solo');
    await expect(page.locator('#d421-progress-value')).toHaveText('Manche 1 / 10');
    await expect(page.locator('#d421-score-value')).toHaveText('0 pts');
    await expect(page.locator('#d421-roll-value')).toHaveText('0 / 3');
    await expect(page.locator('#d421-turn-indicator')).toHaveText('Votre tour');
    await expect(page.locator('#d421-round-feedback')).toHaveAttribute('role', 'status');

    await page.evaluate(() => {
      const game = window._d421Game;
      game.isPlaying = true;
      game.round = 4;
      game.rollsUsed = 1;
      game.dice = [4, 2, 1];
      game.holds = [false, true, false];
      game.currentEvaluation = game.evaluateCombination(game.dice);
      game.totalScore = 12;
      game.updateUI();
      game.feedbackNode.textContent = 'Combinaison: 421 (10 pts) | Bonus sec possible: 20 pts';
    });

    await expect(page.locator('#d421-die-1')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#d421-die-1')).toHaveClass(/is-held/);
    await expect(page.locator('#d421-progress-value')).toHaveText('Manche 4 / 10');
    await expect(page.locator('#d421-score-value')).toHaveText('12 pts');
    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.waitForTimeout(100);
    await expect(page.locator('.d421-game-container')).toHaveScreenshot('ui-421-playfield.png');
  });

  test('421 - lancer, verrouillage et bonus sec', async ({ page }) => {
    await open421(page);
    await page.evaluate((values) => window._d421Game.setTestDiceQueue(values), [4, 2, 1]);

    await page.locator('#d421-roll-btn').click();
    await expect(page.locator('#d421-round-feedback')).toContainText('421');
    await expect(page.locator('#d421-roll-value')).toHaveText('1 / 3');

    const heldDie = page.locator('#d421-die-1');
    await heldDie.click();
    await expect(heldDie).toHaveAttribute('aria-pressed', 'true');
    await expect(heldDie).toHaveClass(/is-held/);
    await heldDie.click();
    await expect(heldDie).toHaveAttribute('aria-pressed', 'false');

    await page.locator('#d421-validate-btn').click();
    await expect(page.locator('#d421-round-feedback')).toContainText('bonus sec x2');
    await expect(page.locator('#d421-score-value')).toHaveText('20 pts');
    await expect(page.locator('#d421-next-btn')).toBeEnabled();
  });

  test('421 - duel local et tie-break restent opérants', async ({ page }) => {
    await open421(page, 'duo');

    await expect(page.locator('#d421-scoreboard')).toBeVisible();
    await expect(page.locator('#d421-mode-value')).toHaveText('Duel local');
    await expect(page.locator('#d421-progress-value')).toHaveText('Ronde 1 / 10');
    await expect(page.locator('#d421-turn-indicator')).toHaveText('Tour de Joueur 1');

    await page.evaluate((values) => window._d421Game.setTestDiceQueue(values), [3, 3, 2, 4, 2, 1]);
    await page.locator('#d421-roll-btn').click();
    await page.locator('#d421-validate-btn').click();
    await page.locator('#d421-next-btn').click();

    await expect(page.locator('#d421-turn-indicator')).toHaveText('Tour de Joueur 2');
    await expect(page.locator('#d421-player-1')).toHaveClass(/active/);
    await expect(page.locator('#d421-score-value')).toHaveText(/J1 2 · J2 0/);
  });

  test('421 - mobile portrait sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await open421(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.d421-game-container').scrollWidth,
      diceWidth: document.querySelector('#d421-dice-row').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.diceWidth).toBeGreaterThan(260);
    await expect(page.locator('.d421-die-btn')).toHaveCount(3);
    await expect(page.locator('.d421-actions button')).toHaveCount(3);
  });

  test('421 - mobile paysage sans débordement', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await open421(page);

    const metrics = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.d421-game-container').scrollWidth,
      diceWidth: document.querySelector('#d421-dice-row').getBoundingClientRect().width
    }));
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.gameWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.diceWidth).toBeGreaterThan(420);
    await expect(page.locator('.d421-help')).toBeHidden();
    await expect(page.locator('#d421-dice-row')).toBeVisible();
  });
});

test.describe('Phase 32 - Jeu Échecs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openEchecs(page, mode = 'ai-medium') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Échecs' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    if (mode !== 'ai-medium') {
      await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    }
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('[data-topbar-id="echecs-topbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.ec-board .ec-square')).toHaveCount(64);
  }

  test('Échecs - modale de démarrage avec local et IA', async ({ page }) => {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Échecs' });
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="local"]')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="ai-easy"]')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="ai-medium"]')).toBeVisible();
    await expect(page.locator('.modal-diff-btn[data-diff="ai-hard"]')).toBeVisible();
  });

  test('Échecs local - coup illégal refusé, alternance et mat détecté', async ({ page }) => {
    await openEchecs(page, 'local');

    const illegal = await page.evaluate(() => window._echecsGame.playMove('E2', 'E5'));
    expect(illegal).toBe(false);
    const turnAfterIllegal = await page.evaluate(() => window._echecsGame.getState().turn);
    expect(turnAfterIllegal).toBe('white');

    await page.evaluate(() => {
      window._echecsGame.playMove('F2', 'F3');
      window._echecsGame.playMove('E7', 'E5');
      window._echecsGame.playMove('G2', 'G4');
      window._echecsGame.playMove('D8', 'H4');
    });

    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Échec et mat');
  });

  test('Échecs IA - coup joueur, réponse IA et changement de niveau', async ({ page }) => {
    await openEchecs(page, 'ai-medium');

    await page.evaluate(() => window._echecsGame.playMove('E2', 'E4'));
    await page.evaluate(() => window._echecsGame.forceAiMove());

    const state = await page.evaluate(() => window._echecsGame.getState());
    expect(state.mode).toBe('ai');
    expect(state.turn).toBe('white');
    expect(state.movesCount).toBe(2);

    await page.selectOption('[data-topbar-id="echecs-topbar"] [data-role="difficulty-select"]', 'hard');
    const level = await page.evaluate(() => window._echecsGame.getState().level);
    expect(level).toBe('hard');
  });

  test('Échecs - abandon affiche la modale de fin', async ({ page }) => {
    await openEchecs(page, 'local');
    await page.locator('#ec-btn-resign').click();
    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Abandon');
  });

  test('Échecs - smoke responsive mobile portrait', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 914 });
    await openEchecs(page, 'ai-easy');
    await expect(page.locator('.ec-board')).toBeVisible();
    await expect(page.locator('.ec-actions')).toBeVisible();
  });
});

test.describe('Phase 47 - Vague D : Échecs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
  });

  async function openEchecs(page, mode = 'local') {
    const gameCard = page.locator('.game-card').filter({ hasText: 'Échecs' });
    await expect(gameCard).toBeVisible();
    await gameCard.click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator(`.modal-diff-btn[data-diff="${mode}"]`).click();
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.ec-game-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('[data-topbar-id="echecs-topbar"]')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#ec-board .ec-square')).toHaveCount(64, { timeout: 10000 });
  }

  test('Échecs - terrain, télémétrie et historique accessibles', async ({ page }) => {
    await openEchecs(page, 'local');

    await expect(page.locator('#ec-board')).toHaveAttribute('role', 'grid');
    await expect(page.locator('#ec-board')).toHaveAttribute('aria-rowcount', '8');
    await expect(page.locator('#ec-board .ec-square[role="gridcell"]')).toHaveCount(64);
    await expect(page.locator('#ec-board .ec-square').first()).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#ec-status')).toHaveAttribute('role', 'status');
    await expect(page.locator('#ec-mode-readout')).toHaveText('Local 2 joueurs');
    await expect(page.locator('#ec-turn-value')).toHaveText('Blancs');
    await expect(page.locator('#ec-moves-value')).toHaveText('0 coups');
    await expect(page.locator('#ec-state-value')).toHaveText('En cours');
    await expect(page.locator('#ec-move-count')).toHaveText('0');
    await expect(page.locator('.ec-actions')).toBeVisible();
  });

  test('Échecs - sélection clavier, destinations légales et annulation', async ({ page }) => {
    await openEchecs(page, 'local');

    const e2 = page.locator('.ec-square[data-square="E2"]');
    const e4 = page.locator('.ec-square[data-square="E4"]');
    await e2.focus();
    await page.keyboard.press('Enter');
    await expect(e2).toHaveAttribute('aria-selected', 'true');
    await expect(e4).toHaveClass(/is-legal-target/);
    await expect(e4).toHaveAttribute('aria-label', /destination légale/);

    await e4.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#ec-moves-value')).toHaveText('1 coup');
    await expect(page.locator('#ec-turn-value')).toHaveText('Noirs');
    await expect(page.locator('.ec-square[data-square="E2"]')).toHaveClass(/is-last-move/);
    await expect(page.locator('.ec-square[data-square="E4"]')).toHaveClass(/is-last-move/);

    await page.locator('#ec-btn-undo').click();
    await expect(page.locator('#ec-move-count')).toHaveText('0');
    await expect(page.locator('#ec-turn-value')).toHaveText('Blancs');
  });

  test('Échecs - état visuel du dernier coup et télémétrie', async ({ page }) => {
    await openEchecs(page, 'local');
    await page.evaluate(() => {
      const game = window._echecsGame;
      game.selectedSquare = 'E2';
      game.legalTargets = ['E3', 'E4'];
      game.lastMove = { from: 'E7', to: 'E5' };
      game.history = ['P E2-E4', 'p E7-E5'];
      game.renderAll();
    });

    await expect(page.locator('#ec-moves-value')).toHaveText('2 coups');
    await expect(page.locator('#ec-move-count')).toHaveText('2');
    await expect(page.locator('.ec-square[data-square="E2"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.ec-square[data-square="E4"]')).toHaveClass(/is-legal-target/);
    await expect(page.locator('.ec-square[data-square="E7"]')).toHaveClass(/is-last-move/);
    await expect(page.locator('.ec-square[data-square="E5"]')).toHaveClass(/is-last-move/);

    await page.locator('.site-header').evaluate((element) => element.style.setProperty('display', 'none', 'important'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await expect(page.locator('.ec-game-container')).toHaveScreenshot('ui-echecs-playfield.png', {
      maxDiffPixelRatio: 0.02
    });
  });

  test('Échecs IA - réflexion, réponse et niveau visible', async ({ page }) => {
    await openEchecs(page, 'ai-medium');

    await page.evaluate(() => window._echecsGame.playMove('E2', 'E4'));
    await expect(page.locator('#ec-state-value')).toHaveText('IA réfléchit');
    await page.evaluate(() => window._echecsGame.forceAiMove());

    const state = await page.evaluate(() => window._echecsGame.getState());
    expect(state.mode).toBe('ai');
    expect(state.turn).toBe('white');
    expect(state.movesCount).toBe(2);
    await expect(page.locator('#ec-mode-readout')).toHaveText('IA · Moyen');
    await expect(page.locator('#ec-state-value')).toHaveText('En cours');

    await page.selectOption('[data-topbar-id="echecs-topbar"] [data-role="difficulty-select"]', 'hard');
    await expect(page.locator('#ec-mode-readout')).toHaveText('IA · Difficile');
  });

  test('Échecs - abandon et responsive portrait/paysage', async ({ page }) => {
    await openEchecs(page, 'local');
    await page.locator('#ec-btn-resign').click();
    await expect(page.locator('#game-over-modal')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#game-over-modal')).toContainText('Abandon');
    await expect(page.locator('#ec-state-value')).toHaveText('Terminée');

    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.setViewportSize({ width: 412, height: 914 });
    await openEchecs(page, 'local');
    const portrait = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      gameWidth: document.querySelector('.ec-game-container').scrollWidth,
      boardWidth: document.querySelector('#ec-board').getBoundingClientRect().width
    }));
    expect(portrait.bodyWidth).toBeLessThanOrEqual(portrait.viewportWidth + 1);
    expect(portrait.gameWidth).toBeLessThanOrEqual(portrait.viewportWidth + 1);
    expect(portrait.boardWidth).toBeGreaterThan(300);
    await expect(page.locator('.ec-actions')).toBeVisible();

    await page.setViewportSize({ width: 844, height: 390 });
    const landscape = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      bodyWidth: document.documentElement.scrollWidth,
      boardWidth: document.querySelector('#ec-board').getBoundingClientRect().width
    }));
    expect(landscape.bodyWidth).toBeLessThanOrEqual(landscape.viewportWidth + 1);
    expect(landscape.boardWidth).toBeGreaterThan(250);
    await expect(page.locator('.ec-side')).toBeVisible();
  });
});
