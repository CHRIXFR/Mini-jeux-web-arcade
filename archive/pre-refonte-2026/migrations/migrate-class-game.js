const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sources = {
  421: { source: '421.js', className: 'Game421', start: 'showStartScreen', cleanup: 'stop' },
  'mots-meles': { source: 'mots-meles.js', className: 'WordSearchGame', start: 'showStartScreen', cleanup: null },
  scrabble: { source: 'scrabble.js', className: 'ScrabbleGame', start: 'start', cleanup: 'stop' },
  snake: { source: 'snake.js', className: 'SnakeGame', start: 'showStartScreen', cleanup: 'cleanup' },
  sudoku: { source: 'sudoku.js', className: 'SudokuGame', start: 'showStartScreen', cleanup: 'stop' },
  uno: { source: 'uno.js', className: 'UnoGame', start: 'showStartScreen', cleanup: 'stop' },
  'match-3': { source: 'match-3.js', className: 'Match3Game', start: 'showStartScreen', cleanup: 'stop' },
  'neon-pulse': { source: 'neon-pulse.js', className: 'NeonPulseGame', start: null, cleanup: 'stop' },
  'suite-logique': {
    source: 'suite-logique.js',
    className: 'SuiteLogiqueGame',
    start: 'startScreen',
    cleanup: 'stop',
    wrapper: 'iife',
  },
  echecs: { source: 'echecs.js', className: 'EchecsGame', start: 'showStartScreen', cleanup: 'stop', wrapper: 'iife' },
  'objets-caches': {
    source: 'objets-caches.js',
    className: 'ObjetsCachesGame',
    start: 'init',
    cleanup: 'stop',
    wrapper: 'iife',
  },
};

function replaceServices(source) {
  return source
    .replaceAll('window.arcade.showStartModal', 'this.services.modal.start')
    .replaceAll('window.arcade.showGameOverModal', 'this.services.modal.over')
    .replaceAll('window.arcade.showToast', 'this.services.toast')
    .replaceAll('window.arcade.renderHome()', 'this.services.router.navigateHome()')
    .replaceAll('window.arcade.renderGameTopbar', 'this.services.topbar.render')
    .replaceAll('window.arcade.updateGameTopbarStat', 'this.services.topbar.update')
    .replaceAll('window.arcade.updateGameTopbarDifficulty', 'this.services.topbar.updateDifficulty')
    .replaceAll('window.arcade.dictionaryCache', 'this.services.dictionary')
    .replaceAll('window.arcade.formatTime', 'this.services.formatTime')
    .replaceAll('window.arcade.state.testMode', 'this.services.testMode')
    .replaceAll('window.arcade.audio', 'this.services.audio')
    .replaceAll('window.arcade && window.arcade.audio', 'this.services && this.services.audio')
    .replaceAll('window.arcade.audio.isMuted', 'this.services.audio.muted')
    .replaceAll('this.services.audio.isMuted', 'this.services.audio.muted')
    .replaceAll('window.arcade && window.arcade.state && ', '')
    .replaceAll('window.arcade && ', 'this.services && ')
    .replaceAll('onQuit: function () {', 'onQuit: () => {');
}

function convert(id, definition) {
  const sourcePath = path.join(root, 'games', definition.source);
  const source = fs.readFileSync(sourcePath, 'utf8');
  const classIndex = source.indexOf(`class ${definition.className}`);
  if (classIndex < 0) throw new Error(`Classe absente pour ${id}`);

  let body =
    definition.wrapper === 'iife'
      ? source
          .replace(/^[\s\S]*?\(function \(\) \{\s*/, '')
          .replace(/\s*window\.init[A-Za-z0-9]+[\s\S]*\}\)\(\);\s*$/, '')
      : source.slice(classIndex).replace(/\s*window\.init[A-Za-z0-9]+[\s\S]*$/, '');
  body = body.replace(
    /constructor\(container\)\s*\{\s*this\.container = container;/,
    'constructor(container, services) {\n        this.container = container;\n        this.services = services;'
  );
  body = replaceServices(body);
  if (id === 'mots-meles') {
    body = body.replace(
      'window.onmouseup = () => { if (this.isSelecting) this.handleEnd(); };',
      'this.windowMouseupHandler = () => { if (this.isSelecting) this.handleEnd(); };\n        window.onmouseup = this.windowMouseupHandler;'
    );
  }

  const cleanup = definition.cleanup
    ? `game.${definition.cleanup}?.();`
    : `if (game.windowMouseupHandler && window.onmouseup === game.windowMouseupHandler) window.onmouseup = null;`;
  const startCall = definition.start ? `game.${definition.start}();` : '';
  const moduleSource = `/** ${id} — module ESM issu de la migration progressive. */\n\n${body.trim()}\n\nexport function mount({ root, services }) {\n  const game = new ${definition.className}(root, services);\n  ${startCall}\n  return {\n    pause() {\n      game.pause?.();\n    },\n    resume() {\n      game.resume?.();\n    },\n    destroy() {\n      ${cleanup}\n      root.replaceChildren();\n    },\n  };\n}\n`;
  fs.writeFileSync(path.join(root, 'web', 'games', id, 'index.js'), moduleSource, 'utf8');
  console.log(`Module ESM migré : ${id}`);
}

const requested = process.argv.slice(2);
const ids = requested.length ? requested : Object.keys(sources);
for (const id of ids) {
  if (!sources[id]) throw new Error(`Jeu non pris en charge : ${id}`);
  convert(id, sources[id]);
}
