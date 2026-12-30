const loaded = new Set();

const legacyByGame = {
  pendu: ['hangman.js'],
  'mots-meles': ['mots-meles.js'],
  paires: ['paires.js'],
  sudoku: ['sudoku.js'],
  'match-3': ['match-3.js'],
  capitales: ['capitales-map.js', 'capitales.js'],
  scrabble: ['scrabble.js'],
  tetris: ['tetris.js'],
  'objets-caches': ['objets-caches.js'],
  'blind-test': ['blind-test.js'],
  snake: ['snake.js'],
  'neon-pulse': ['neon-pulse.js'],
  421: ['421.js'],
  uno: ['uno.js'],
  'suite-logique': ['suite-logique.js'],
  echecs: ['vendor/js-chess-engine.js', 'echecs.js'],
};

const initByGame = {
  pendu: 'initHangman',
  'mots-meles': 'initMotsMeles',
  paires: 'initPaires',
  sudoku: 'initSudoku',
  'match-3': 'initMatch3',
  capitales: 'initCapitales',
  scrabble: 'initScrabble',
  tetris: 'initTetris',
  'objets-caches': 'initObjetsCaches',
  'blind-test': 'initBlindTest',
  snake: 'initSnake',
  'neon-pulse': 'initNeonPulse',
  421: 'init421',
  uno: 'initUno',
  'suite-logique': 'initSuiteLogique',
  echecs: 'initEchecs',
};

function loadScript(file) {
  if (loaded.has(file)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const relativePath = file.startsWith('vendor/') ? `../games/${file}` : `../legacy/games/${file}`;
    script.src = new URL(relativePath, import.meta.url).href;
    script.async = false;
    script.dataset.arcadeLegacy = file;
    script.onload = () => {
      loaded.add(file);
      resolve();
    };
    script.onerror = () => reject(new Error(`Module legacy indisponible : ${file}`));
    document.head.append(script);
  });
}

export async function mountLegacy({ root, game }) {
  await loadScript('game-modal.js');
  await loadScript('audio.js');
  for (const file of legacyByGame[game.id] || []) await loadScript(file);
  const init = window[initByGame[game.id]];
  if (typeof init !== 'function') throw new Error(`Initialisation absente pour ${game.id}`);
  window.arcade.state.currentView = game.id;
  init(root);
  const globalKey = {
    pendu: '_hangmanGame',
    'mots-meles': '_wordSearchGame',
    paires: '_pairesGame',
    sudoku: '_sudokuGame',
    'match-3': '_match3Game',
    capitales: '_capitalesGame',
    scrabble: '_scrabbleGame',
    tetris: 'tetris',
    'objets-caches': '_objetsCachesGame',
    'blind-test': '_blindTestGame',
    snake: '_snakeGame',
    'neon-pulse': '_neonPulseGame',
    421: '_d421Game',
    uno: '_unoGame',
    'suite-logique': '_suiteLogiqueGame',
    echecs: '_echecsGame',
  }[game.id];
  return {
    destroy() {
      try {
        window[globalKey]?.stop?.();
      } catch (_error) {}
      try {
        window[globalKey]?.cleanup?.();
      } catch (_error) {}
      window.arcade.cleanupGameResources?.(game.id);
      root.replaceChildren();
    },
  };
}
