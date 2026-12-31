const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const webRoot = path.join(root, 'web');
const registry = JSON.parse(fs.readFileSync(path.join(webRoot, 'app/game-registry.json'), 'utf8'));

test('le registre web contient les jeux et des chemins existants', () => {
  assert.ok(registry.some((game) => game.id === 'bataille-navale'));
  assert.equal(new Set(registry.map((game) => game.id)).size, registry.length);
  for (const game of registry) {
    assert.match(game.id, /^[a-z0-9-]+$/);
    assert.ok(fs.existsSync(path.join(webRoot, game.module)));
    assert.ok(fs.existsSync(path.join(webRoot, game.stylesheet)));
  }
});

test('chaque module de jeu exporte mount', async () => {
  for (const game of registry) {
    const module = await import(pathToFileURL(path.join(webRoot, game.module)).href);
    assert.equal(typeof module.mount, 'function', game.id);
  }
});

test('Mastermind compte chaque couleur une seule fois après les positions exactes', async () => {
  const { scoreGuess } = await import(pathToFileURL(path.join(webRoot, 'games/mastermind/index.js')).href);
  assert.deepEqual(scoreGuess(['r', 'r', 'b', 'v'], ['r', 'b', 'r', 'j']), { exact: 1, misplaced: 2 });
  assert.deepEqual(scoreGuess(['r', 'b', 'b', 'v'], ['b', 'r', 'r', 'r']), { exact: 0, misplaced: 2 });
  assert.deepEqual(scoreGuess(['r', 'r', 'r', 'r'], ['r', 'r', 'r', 'r']), { exact: 4, misplaced: 0 });
  assert.deepEqual(scoreGuess(['r', 'b', 'v', 'j'], ['o', 'o', 'o', 'o']), { exact: 0, misplaced: 0 });
});

test('chaque jeu possède une feuille CSS locale et autonome', () => {
  for (const game of registry) {
    assert.equal(path.dirname(game.module), path.dirname(game.stylesheet), game.id);
    const stylesheet = fs.readFileSync(path.join(webRoot, game.stylesheet), 'utf8');
    assert.doesNotMatch(stylesheet, /@import|styles[\\/]legacy/, game.id);
  }
});

test('le nouveau namespace de stockage est distinct de l’ancien', () => {
  const storageSource = fs.readFileSync(path.join(webRoot, 'app/storage.js'), 'utf8');
  assert.match(storageSource, /arcade_v2/);
  assert.doesNotMatch(storageSource, /arcade_theme_fixed/);
});

test('les records de la v2 conservent le meilleur score et le temps le plus court', async () => {
  const { createStorage, createCatalogue } = await import(pathToFileURL(path.join(webRoot, 'app/storage.js')).href);
  const data = new Map();
  const backend = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const previous = createStorage('arcade', backend);
  previous.set('hs_tetris', { score: 120, type: 'points' });
  const catalogue = createCatalogue(createStorage('arcade_v2', backend), previous);
  for (const score of [110, 150, 130]) catalogue.saveRecord('tetris', { score });
  for (const score of [80, 60, 75]) catalogue.saveRecord('paires', { score, scoreType: 'time' });
  assert.equal(catalogue.record('tetris').score, 150);
  assert.equal(catalogue.record('paires').score, 60);
  assert.equal(previous.get('hs_tetris').score, 120);
});

test('le routeur reconnait les routes publiques v2', async () => {
  const router = await import(pathToFileURL(path.join(webRoot, 'app/router.js')).href);
  assert.deepEqual(router.parseHash('#/'), { name: 'home' });
  assert.deepEqual(router.parseHash('#/jeu/paires'), { name: 'game', id: 'paires' });
  assert.equal(router.parseHash('#/ancienne-route').name, 'invalid');
});

test('le générateur expose un mode dry-run sans toucher au registre', () => {
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'scripts/create-game.js'),
      '--id',
      'demo-game',
      '--name',
      'Demo',
      '--icon',
      '🎮',
      '--category',
      'test',
      '--difficulty',
      'normal',
      '--description',
      'Demo',
      '--dry-run',
    ],
    { encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /demo-game/);
  assert.match(result.stdout, /index\.js/);
  assert.match(result.stdout, /gitkeep/);
});

test('le générateur produit le contrat complet d’un nouveau jeu', () => {
  const generatorSource = fs.readFileSync(path.join(root, 'scripts/create-game.js'), 'utf8');
  assert.match(generatorSource, /mountTemplateGame/);
  assert.match(generatorSource, /toHaveScreenshot/);
  assert.match(generatorSource, /Pause \/ reprise/);
  assert.match(generatorSource, /docs.*games/);
});
