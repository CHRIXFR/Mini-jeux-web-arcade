const { chromium, devices } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const DEFAULT_BASE_URL = 'http://127.0.0.1:8081/';
const BASE_URL = process.env.AUDIT_BASE_URL || DEFAULT_BASE_URL;
const OUT_DIR = path.resolve(process.env.AUDIT_OUT_DIR || 'output/audits/mobile-portrait');

const GAMES = [
  ['hangman', 'Le Pendu'],
  ['mots-meles', 'Mots Mêlés'],
  ['paires', 'Paires'],
  ['sudoku', 'Sudoku'],
  ['match-3', 'Match-3'],
  ['capitales', 'Capitales'],
  ['scrabble', 'Scrabble'],
  ['tetris', 'Tetris'],
  ['objets-caches', 'Objets Cachés'],
  ['blind-test', 'Blind Test'],
  ['snake', 'Snake'],
  ['neon-pulse', 'Neon Pulse'],
  ['421', '421'],
  ['uno', 'UNO'],
  ['suite-logique', 'Suite Logique'],
  ['mastermind', 'Mastermind'],
  ['solitaire', 'Solitaire'],
  ['bataille-navale', 'Bataille navale'],
  ['echecs', 'Échecs'],
];

const MAIN_SELECTORS = {
  hangman: '.hg-game-container, .hangman-container, .hangman-game-container, #hangman-game',
  'mots-meles': '.ws-game-container, .word-search-container, .mm-container, #word-search-grid',
  paires: '.pa-game-container, .memory-grid, .paires-grid, .paires-container',
  sudoku: '#sudoku-grid, .sudoku-game-container, .sudoku-container',
  'match-3': '.m3-playfield, .match3-board, .match3-container',
  capitales: '.cap-game, .cap-game-container, #cap-options',
  scrabble: '.scr-game-container, #scr-board',
  tetris: '.tetris-container, #tetris-board, canvas',
  'objets-caches': '#oc-scene, .oc-game-container',
  'blind-test': '.bt-game, .bt-game-container, #bt-options',
  snake: '.snake-container, #snake-board, canvas',
  'neon-pulse': '.np-game-container, #neon-pulse-canvas, canvas',
  421: '.d421-game-container',
  uno: '.uno-game-container',
  'suite-logique': '.sl-game-container',
  mastermind: '.mmind-shell',
  solitaire: '.sol-shell',
  'bataille-navale': '.bn-shell',
  echecs: '.ec-game-container, .ec-board',
};

async function startGame(page, id, name) {
  await page.goto(`${BASE_URL}?test=true&tour=off`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.games-grid', { state: 'visible', timeout: 10000 });
  await page.addStyleTag({
    content: [
      '#dynamic-bg,#avatar-changelog{display:none!important}',
      '*,*:before,*:after{animation:none!important;transition:none!important}',
    ].join(''),
  });

  const card = page.locator('.game-card').filter({ hasText: name }).first();
  await card.scrollIntoViewIfNeeded();
  await card.click();

  const modal = page.locator('#game-start-modal');
  const modalReady = await modal
    .waitFor({ state: 'visible', timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  if (modalReady) {
    const activeDiff = modal.locator('.modal-diff-btn.active').first();
    if (!(await activeDiff.count())) {
      const firstDiff = modal.locator('.modal-diff-btn').first();
      if (await firstDiff.count()) await firstDiff.click();
    }
    // L'audit désactive volontairement les animations et redimensionne la
    // fenêtre entre les jeux : le bouton peut rester marqué "instable"
    // par Playwright alors qu'il est visible et prêt à être activé.
    await page.locator('#modal-btn-start').click({ force: true });
  }

  await page.waitForTimeout(id === 'scrabble' ? 1400 : 900);
}

async function collectMetrics(page, id) {
  const selector = MAIN_SELECTORS[id] || '#game-mount';
  return page.evaluate((mainSelector) => {
    const query = (selectorText) => document.querySelector(selectorText);
    const topbar = query('.game-topbar');
    const back = query('.game-view > .btn-secondary');
    const mount = query('#game-mount');
    const main = query(mainSelector) || mount;

    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        w: Math.round(r.width),
        h: Math.round(r.height),
        bottom: Math.round(r.bottom),
        right: Math.round(r.right),
      };
    };

    const visibleRatio = (el) => {
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      const width = Math.max(0, Math.min(r.right, window.innerWidth) - Math.max(r.left, 0));
      const height = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
      return r.width * r.height ? Number(((width * height) / (r.width * r.height)).toFixed(3)) : 0;
    };

    return {
      innerW: window.innerWidth,
      innerH: window.innerHeight,
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
      hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      verticalOverflowPx: Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
      topbar: rect(topbar),
      back: rect(back),
      mount: rect(mount),
      main: rect(main),
      mainVisibleRatio: visibleRatio(main),
    };
  }, selector);
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    ...devices['Galaxy A51'],
    viewport: { width: 412, height: 914 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('arcade_theme_mode', 'fixed');
    localStorage.setItem('arcade_theme_fixed', 'dark');
  });

  const results = [];
  for (const [id, name] of GAMES) {
    await startGame(page, id, name);
    const screenshot = `${id}.png`;
    await page.screenshot({ path: path.join(OUT_DIR, screenshot), fullPage: true });
    const metrics = await collectMetrics(page, id);
    results.push({ id, name, screenshot, ...metrics });
  }

  fs.writeFileSync(path.join(OUT_DIR, 'metrics.json'), `${JSON.stringify(results, null, 2)}\n`);
  console.table(
    results.map((result) => ({
      id: result.id,
      overflowX: result.hasHorizontalOverflow,
      overflowY: result.verticalOverflowPx,
      topbarH: result.topbar ? result.topbar.h : null,
      mainVisible: result.mainVisibleRatio,
    }))
  );

  await browser.close();
})();
