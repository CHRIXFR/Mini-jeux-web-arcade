const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'games', 'tetris.js'), 'utf8').replace(/\r\n/g, '\n');
const startMarker = 'window.arcade.tetris = {';
const endMarker = "\n};\n\n// Injection d'initialiseur";
const start = source.indexOf(startMarker);
const end = source.indexOf(endMarker, start);

if (start < 0 || end < 0) throw new Error('Structure Tetris inattendue.');

let body = `const engine = {${source.slice(start + startMarker.length, end + 3)}`;
body = body
  .replace(
    /\s*if \(window\.arcade\.registerGameCleanup\) \{\s*window\.arcade\.registerGameCleanup\(\(\) => this\.cleanup\(\), 'tetris'\);\s*\}/,
    ''
  )
  .replaceAll('window.arcade.showStartModal', 'this.services.modal.start')
  .replaceAll('window.arcade.showGameOverModal', 'this.services.modal.over')
  .replaceAll('window.arcade.showToast', 'this.services.toast')
  .replaceAll('window.arcade.renderHome()', 'this.services.router.navigateHome()')
  .replaceAll('window.arcade.renderGameTopbar', 'this.services.topbar.render')
  .replaceAll('window.arcade.updateGameTopbarStat', 'this.services.topbar.update')
  .replaceAll('window.arcade.audio', 'this.services.audio')
  .replaceAll('console.log("GAME OVER");', '')
  .replaceAll('        let xpGained = this.lines * 10;\n', '');

const moduleSource = `/** tetris — module ESM issu de la migration progressive. */

${body.trim()}

export function mount({ root, services }) {
  engine.services = services;
  engine.init(root);
  engine.showStartModal();
  return {
    pause() {
      engine.isGameOver = true;
    },
    resume() {
      if (!engine.isGameOver && engine.animationId === null) engine.animationId = requestAnimationFrame(engine.gameLoopWrapper);
    },
    destroy() {
      engine.cleanup();
      engine.services = null;
      root.replaceChildren();
    },
  };
}
`;

fs.writeFileSync(path.join(root, 'web', 'games', 'tetris', 'index.js'), moduleSource, 'utf8');
console.log('Module ESM migré : tetris');
