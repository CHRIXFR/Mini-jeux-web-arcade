const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const DEFAULT_BASE_URL = 'http://127.0.0.1:8081/';
const BASE_URL = process.env.AUDIT_BASE_URL || DEFAULT_BASE_URL;
const OUT_FILE = path.resolve(process.env.AUDIT_PERF_OUT || 'output/audits/runtime-performance.json');

const GAMES = [
  ['hangman', 'Le Pendu', '.hg-game-container, .hangman-container, .hangman-game-container, #hangman-game'],
  ['mots-meles', 'Mots Mêlés', '.ws-game-container, .word-search-container, .mm-container, #word-search-grid'],
  ['paires', 'Paires', '.pa-game-container, .memory-grid, .paires-grid, .paires-container'],
  ['sudoku', 'Sudoku', '#sudoku-grid, .sudoku-container'],
  ['match-3', 'Match-3', '.m3-playfield, .match3-board, .match3-container'],
  ['capitales', 'Capitales', '.capitales-container, .cap-game-container, #cap-options'],
  ['scrabble', 'Scrabble', '.scr-game-container, #scr-board'],
  ['tetris', 'Tetris', '.tetris-game-container, .tetris-container, #tetris-board, canvas'],
  ['objets-caches', 'Objets Cachés', '#oc-scene, .oc-game-container'],
  ['blind-test', 'Blind Test 8-Bits', '.blindtest-container, .bt-game-container, #bt-options'],
  ['snake', 'Snake', '.sk-game-container, .snake-container, #snake-board, canvas'],
  ['neon-pulse', 'Neon Pulse', '.np-container, .np-game-container, #neon-pulse-canvas, canvas'],
  ['421', '421', '.d421-game-container'],
  ['uno', 'UNO', '.uno-game-container'],
  ['suite-logique', 'Suite Logique', '.sl-game-container'],
  ['mastermind', 'Mastermind', '.mmind-shell'],
  ['solitaire', 'Solitaire', '.sol-shell'],
  ['bataille-navale', 'Bataille navale', '.bn-shell'],
  ['echecs', 'Échecs', '.ec-game-container, .ec-board'],
];

const ANIMATED_GAMES = new Set(['tetris', 'snake', 'neon-pulse']);

async function openFreshHome(page) {
  await page.goto(`${BASE_URL}?test=true&tour=off`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.games-grid', { state: 'visible', timeout: 10000 });
}

async function startGame(page, name) {
  const card = page.locator('.game-card').filter({ hasText: name }).first();
  await card.scrollIntoViewIfNeeded();
  await page.evaluate(() => performance.mark('arcade-game-click'));
  await card.click({ force: true });

  const modal = page.locator('#game-start-modal');
  const modalReady = await modal
    .waitFor({ state: 'visible', timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  if (modalReady) {
    const activeDiff = modal.locator('.modal-diff-btn.active').first();
    if (!(await activeDiff.count())) {
      const firstDiff = modal.locator('.modal-diff-btn').first();
      if (await firstDiff.count()) await firstDiff.click({ force: true });
    }
    await page.locator('#modal-btn-start').click({ force: true });
  }
}

async function sampleAnimation(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const frames = [];
        let previous = performance.now();
        const started = previous;
        const tick = (now) => {
          frames.push(now - previous);
          previous = now;
          if (now - started >= 1000) {
            const intervals = frames.slice(1);
            resolve({
              frameCount: intervals.length,
              averageMs: intervals.length
                ? Number((intervals.reduce((sum, value) => sum + value, 0) / intervals.length).toFixed(2))
                : null,
              p95Ms: intervals.length
                ? Number([...intervals].sort((a, b) => a - b)[Math.ceil(intervals.length * 0.95) - 1].toFixed(2))
                : null,
              droppedFrames: intervals.filter((value) => value > 20).length,
            });
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      })
  );
}

async function collectPageMetrics(page, id, selector) {
  await page.waitForSelector(selector, { state: 'visible', timeout: 10000 });
  await page.evaluate(() => performance.mark('arcade-game-mounted'));

  const metrics = await page.evaluate(
    ({ gameId, animated }) => {
      const navigation = performance.getEntriesByType('navigation')[0] || {};
      const paints = performance.getEntriesByType('paint');
      const resources = performance
        .getEntriesByType('resource')
        .filter((entry) => entry.name.startsWith(location.origin))
        .map((entry) => ({
          name: entry.name.replace(`${location.origin}/`, '/'),
          durationMs: Number(entry.duration.toFixed(2)),
          encodedBytes: entry.encodedBodySize || 0,
          transferBytes: entry.transferSize || 0,
        }));
      const localEncodedBytes = resources.reduce((sum, entry) => sum + entry.encodedBytes, 0);
      const localTransferBytes = resources.reduce((sum, entry) => sum + entry.transferBytes, 0);
      const sortedResources = [...resources].sort((a, b) => b.encodedBytes - a.encodedBytes);
      const measure = performance.getEntriesByName('arcade-game-mount')[0];
      const memory = performance.memory
        ? {
            usedJsHeapBytes: performance.memory.usedJSHeapSize,
            totalJsHeapBytes: performance.memory.totalJSHeapSize,
            heapLimitBytes: performance.memory.jsHeapSizeLimit,
          }
        : null;

      return {
        gameId,
        navigation: {
          domContentLoadedMs: Number((navigation.domContentLoadedEventEnd || 0).toFixed(2)),
          loadEventMs: Number((navigation.loadEventEnd || 0).toFixed(2)),
          firstContentfulPaintMs: paints.find((entry) => entry.name === 'first-contentful-paint')?.startTime || null,
        },
        gameMountMs: measure ? Number(measure.duration.toFixed(2)) : null,
        resources: {
          localCount: resources.length,
          localEncodedBytes,
          localTransferBytes,
          largest: sortedResources.slice(0, 5),
        },
        memory,
        longTasks: (window.__arcadeLongTasks || []).map((duration) => Number(duration.toFixed(2))),
        viewport: { width: innerWidth, height: innerHeight },
        animated,
      };
    },
    { gameId: id, animated: ANIMATED_GAMES.has(id) }
  );

  if (ANIMATED_GAMES.has(id)) metrics.animation = await sampleAnimation(page);
  return metrics;
}

(async () => {
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-precise-memory-info'],
  });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.route('https://api.github.com/**', (route) => route.abort());
  await context.route('https://formspree.io/**', (route) => route.abort());
  await context.route('https://mini-arcade.goatcounter.com/**', (route) => route.abort());
  await context.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('arcade_theme_mode', 'fixed');
    localStorage.setItem('arcade_theme_fixed', 'dark');
    window.__arcadeLongTasks = [];
    if (window.PerformanceObserver) {
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__arcadeLongTasks.push(entry.duration);
        }).observe({ type: 'longtask', buffered: true });
      } catch (_error) {
        // L'API n'est pas disponible dans tous les moteurs Chromium.
      }
    }
  });

  const page = await context.newPage();
  const results = [];
  await openFreshHome(page);

  for (const [id, name, selector] of GAMES) {
    await openFreshHome(page);
    await startGame(page, name);
    await page.waitForSelector(selector, { state: 'visible', timeout: 10000 });
    await page.evaluate(() => {
      performance.mark('arcade-game-mounted');
      performance.measure('arcade-game-mount', 'arcade-game-click', 'arcade-game-mounted');
    });
    results.push(await collectPageMetrics(page, id, selector));
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    environment: {
      browser: 'Chromium headless',
      viewport: '1920x1080',
      externalApiRequests: 'blocked for reproducibility',
      notes: 'Baseline local desktop. Android WebView is outside this audit.',
    },
    budgets: {
      initialDomContentLoadedMs: 1500,
      gameMountMs: 2500,
      animatedP95FrameMs: 40,
      maxLongTaskMs: 200,
    },
    results,
  };
  const maxDomContentLoadedMs = Math.max(...results.map((result) => result.navigation.domContentLoadedMs));
  const maxGameMountMs = Math.max(...results.map((result) => result.gameMountMs || 0));
  const maxLongTaskMs = Math.max(0, ...results.flatMap((result) => result.longTasks));
  const animatedP95FrameMs = Math.max(
    0,
    ...results.filter((result) => result.animation).map((result) => result.animation.p95Ms || 0)
  );
  summary.evaluation = {
    maxDomContentLoadedMs,
    maxGameMountMs,
    maxLongTaskMs,
    animatedP95FrameMs,
    checks: {
      initialDomContentLoaded: maxDomContentLoadedMs <= summary.budgets.initialDomContentLoadedMs,
      gameMount: maxGameMountMs <= summary.budgets.gameMountMs,
      animatedFrameP95: animatedP95FrameMs <= summary.budgets.animatedP95FrameMs,
      longTasks: maxLongTaskMs <= summary.budgets.maxLongTaskMs,
    },
  };
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');

  console.table(
    results.map((result) => ({
      game: result.gameId,
      mountMs: result.gameMountMs,
      localMiB: Number((result.resources.localEncodedBytes / 1024 / 1024).toFixed(2)),
      heapMiB: result.memory ? Number((result.memory.usedJsHeapBytes / 1024 / 1024).toFixed(2)) : null,
      frameP95Ms: result.animation?.p95Ms || null,
      longTaskMaxMs: result.longTasks.length ? Math.max(...result.longTasks) : 0,
    }))
  );

  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
