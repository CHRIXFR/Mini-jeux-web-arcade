const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SITE = path.join(ROOT, 'archive', 'pre-refonte-2026', 'site');
const WEB = path.join(ROOT, 'web');

test.describe('Android familial et assets offline', () => {
  test('Capitales utilise des drapeaux locaux et aucune URL FlagCDN', async ({ page }) => {
    const capitalesSource = fs.readFileSync(path.join(SITE, 'games', 'capitales.js'), 'utf8');
    expect(capitalesSource).not.toContain('flagcdn.com');

    await page.goto('/?test=true&tour=off');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await page.locator('.game-card').filter({ hasText: 'Capitales' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();

    const flag = page.locator('#cap-flag-pic img, #cap-flag-pic .cap-flag-fallback').first();
    await expect(flag).toBeVisible({ timeout: 10000 });

    const tagName = await flag.evaluate((node) => node.tagName.toLowerCase());
    if (tagName === 'img') {
      const src = await flag.getAttribute('src');
      expect(src).toMatch(/^images\/flags\/4x3\/[a-z]{2}\.svg$/);
    } else {
      await expect(flag).toContainText(/^[a-z]{2}$/i);
    }
  });

  test('Le script de synchronisation copie les drapeaux attendus', () => {
    const output = execFileSync(process.execPath, ['scripts/data/sync-flags.js', '--check'], {
      cwd: ROOT,
      encoding: 'utf8'
    });
    const report = JSON.parse(output);
    const countries = JSON.parse(fs.readFileSync(path.join(WEB, 'games', 'data', 'capitales.json'), 'utf8'));

    expect(report.totalCountries).toBe(countries.length);
    expect(report.copiedCount).toBe(countries.length);
    expect(report.missing).toEqual([]);
    expect(fs.existsSync(path.join(WEB, 'images', 'flags', 'flags-manifest.json'))).toBe(true);
  });

  test('La page install Android propose un APK familial hors Play Store', async ({ page }) => {
    await page.goto('/install.html');

    await expect(page.locator('h1')).toContainText('Installer Arcade Minimaliste');
    await expect(page.locator('#install-apk-link')).toHaveAttribute('href', 'dist/android/arcade-minimaliste.apk');
    await expect(page.locator('body')).toContainText('Autoriser l’installation depuis le navigateur');
    await expect(page.locator('body')).toContainText('Google Play n’est pas requis');
    await expect(page.getByAltText("QR code vers la page d'installation Android")).toHaveAttribute('src', 'images/install-qr.png');
  });

  test('Le service worker rend le hub et Capitales disponibles hors ligne apres preparation', async ({ page, context }) => {
    // Ce scénario installe le cache, puis recharge le site et lance chacun des 16 jeux.
    test.slow();
    await page.goto('/install.html');
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await new Promise((resolve) => {
        if (registration.active && registration.active.state === 'activated') {
          resolve();
          return;
        }
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
      });
    });

    await page.goto('/?source=offline-test');
    await page.waitForSelector('.games-grid', { state: 'visible' });
    await context.setOffline(true);

    await page.goto('/?source=offline-test-reload');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Capitales' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#cap-flag-pic img')).toHaveAttribute('src', /^images\/flags\/4x3\/[a-z]{2}\.svg$/);

    await page.goto('/?source=offline-paires');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Paires' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#pa-grid .pa-card')).toHaveCount(12);

    await page.goto('/?source=offline-pendu');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Le Pendu' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.hg-key[data-letter="A"]')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('#hg-keyboard .hg-key')).toHaveCount(26);

    await page.goto('/?source=offline-mots-meles');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Mots Mêlés' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.ws-cell')).toHaveCount(100, { timeout: 15000 });

    await page.goto('/?source=offline-suite-logique');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Suite Logique' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#sl-progress-bar')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.sl-option-btn')).toHaveCount(4);

    await page.goto('/?source=offline-sudoku');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Sudoku' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('#sudoku-grid .grid-cell')).toHaveCount(81, { timeout: 15000 });
    await expect(page.locator('#sdk-progress-bar')).toBeVisible({ timeout: 15000 });

    await page.goto('/?source=offline-capitales-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Capitales' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.cap-playfield')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.cap-option-btn')).toHaveCount(5);
    await expect(page.locator('#cap-progress')).toBeVisible({ timeout: 15000 });

    await page.goto('/?source=offline-objets-caches-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Objets Cachés' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.oc-playfield')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.oc-item')).toHaveCount(10, { timeout: 15000 });
    await expect(page.locator('#oc-target-count')).toHaveText('0 / 3');

    await page.goto('/?source=offline-blind-test-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Blind Test 8-Bits' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.waitForFunction(() => window._blindTestGame?.state?.tracks?.length >= 5, null, { timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.bt-playfield')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.bt-option-btn')).toHaveCount(5, { timeout: 15000 });
    await expect(page.locator('#bt-progress')).toBeVisible({ timeout: 15000 });

    await page.goto('/?source=offline-match-3-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Match-3' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.m3-playfield')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.m3-cell')).toHaveCount(64, { timeout: 15000 });
    await expect(page.locator('#m3-status')).toBeVisible({ timeout: 15000 });

    await page.goto('/?source=offline-tetris-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Tetris' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.tetris-game-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#tetris-grid .tetris-cell')).toHaveCount(200, { timeout: 15000 });
    await expect(page.locator('#tetris-next-grid')).toBeVisible({ timeout: 15000 });

    await page.goto('/?source=offline-snake-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Snake' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.sk-game-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#sk-grid .sk-cell')).toHaveCount(400, { timeout: 15000 });
    await expect(page.locator('#sk-speed')).toHaveText('1.0×');

    await page.goto('/?source=offline-neon-pulse-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Neon Pulse' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.np-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#np-canvas')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#np-bricks')).toHaveText('30');

    await page.goto('/?source=offline-421-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: '421' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.d421-game-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#d421-die-0')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#d421-mode-value')).toHaveText('Solo');

    await page.goto('/?source=offline-uno-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'UNO' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.uno-game-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#uno-hand')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#uno-mode-value')).toHaveText('Solo vs IA');

    await page.goto('/?source=offline-scrabble-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Scrabble' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.scr-game-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#scr-board .scr-cell')).toHaveCount(225, { timeout: 15000 });
    await expect(page.locator('#scr-rack')).toBeVisible({ timeout: 15000 });

    await page.goto('/?source=offline-echecs-redesign');
    await expect(page.locator('.games-grid')).toBeVisible({ timeout: 10000 });
    await page.locator('.game-card').filter({ hasText: 'Échecs' }).click();
    await expect(page.locator('#game-start-modal')).toBeVisible({ timeout: 10000 });
    await page.locator('#modal-btn-start').click();
    await expect(page.locator('.ec-game-container')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#ec-board .ec-square')).toHaveCount(64, { timeout: 15000 });
    await expect(page.locator('#ec-status')).toBeVisible({ timeout: 15000 });
  });
});
