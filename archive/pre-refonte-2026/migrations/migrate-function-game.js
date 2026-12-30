const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const definitions = {
  'blind-test': { source: 'blind-test.js', init: 'initBlindTest', cleanup: 'stop' },
  capitales: { source: 'capitales.js', init: 'initCapitales', cleanup: 'STATE.mapWidget?.destroy?.();' },
};

function replaceServices(source) {
  return source
    .replaceAll("window.arcade.registerGameCleanup(() => window._capitalesGame?.stop?.(), 'capitales');", '')
    .replaceAll("window.arcade.registerGameCleanup(stop, 'blind-test');", '')
    .replaceAll('window.arcade.showStartModal', 'gameServices.modal.start')
    .replaceAll('window.arcade.showGameOverModal', 'gameServices.modal.over')
    .replaceAll('window.arcade.showToast', 'gameServices.toast')
    .replaceAll('window.arcade.renderHome()', 'gameServices.router.navigateHome()')
    .replaceAll('window.arcade.renderGameTopbar', 'gameServices.topbar.render')
    .replaceAll('window.arcade.updateGameTopbarStat', 'gameServices.topbar.update')
    .replaceAll('window.arcade.updateGameTopbarDifficulty', 'gameServices.topbar.updateDifficulty')
    .replaceAll('window.arcade.audio', 'gameServices.audio')
    .replaceAll('gameServices.audio.isMuted', 'gameServices.audio.muted')
    .replaceAll('window.arcade && ', 'gameServices && ');
}

function convert(id, definition) {
  const source = fs.readFileSync(path.join(root, 'games', definition.source), 'utf8');
  let body = source
    .replace(/^[\s\S]*?\(function \(\) \{\s*/, '')
    .replace(/\s*window\.init[A-Za-z0-9]+[\s\S]*\}\)\(\);\s*$/, '');
  body = body.replace(/\s*window\._[A-Za-z0-9]+\s*=\s*\{[\s\S]*?\};\s*/g, '');
  body = replaceServices(body);
  const imports = id === 'capitales' ? "import { create as createCapitalesMap } from './map.js';\n\n" : '';
  if (id === 'capitales') {
    body = body
      .replaceAll('window.CapitalesMap.create', 'createCapitalesMap')
      .replaceAll(
        "window.CapitalesMap && typeof createCapitalesMap === 'function'",
        "typeof createCapitalesMap === 'function'"
      );
  }
  const moduleSource = `${imports}let gameServices;\n\n${body.trim()}\n\nexport function mount({ root, services }) {\n  gameServices = services;\n  ${definition.init}(root);\n  return {\n    destroy() {\n      ${definition.cleanup}\n      gameServices = null;\n      root.replaceChildren();\n    },\n  };\n}\n`;
  fs.writeFileSync(path.join(root, 'web', 'games', id, 'index.js'), moduleSource, 'utf8');
  console.log(`Module ESM migré : ${id}`);
}

const requested = process.argv.slice(2);
for (const id of requested.length ? requested : Object.keys(definitions)) {
  if (!definitions[id]) throw new Error(`Jeu non pris en charge : ${id}`);
  convert(id, definitions[id]);
}
