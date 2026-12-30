const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const webRoot = path.join(root, 'web');
const registryPath = path.join(webRoot, 'app', 'game-registry.json');

function readOption(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : '';
}

const id = readOption('id');
const name = readOption('name');
const icon = readOption('icon');
const category = readOption('category');
const difficulty = readOption('difficulty');
const description = readOption('description');
const dryRun = process.argv.includes('--dry-run');

if (!/^[a-z0-9-]+$/.test(id || '')) throw new Error('id doit respecter [a-z0-9-]+.');
if ([name, icon, category, difficulty, description].some((value) => !value))
  throw new Error('Options requises : --id --name --icon --category --difficulty --description.');

const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
if (registry.some((game) => game.id === id)) throw new Error(`Le jeu ${id} existe déjà.`);

const relativeModule = `games/${id}/index.js`;
const relativeStyle = `games/${id}/style.css`;
const gameDir = path.join(webRoot, 'games', id);
const testDir = path.join(root, 'tests', 'games');
const docDir = path.join(root, 'docs', 'games');
const outputFiles = [
  path.join(gameDir, 'index.js'),
  path.join(gameDir, 'style.css'),
  path.join(gameDir, 'assets', '.gitkeep'),
  path.join(gameDir, 'README.md'),
  path.join(testDir, `${id}.spec.js`),
  path.join(docDir, `${id}.md`),
];
if (dryRun) {
  console.log(JSON.stringify({ id, registryPath, outputFiles }, null, 2));
  process.exit(0);
}
fs.mkdirSync(gameDir, { recursive: false });
fs.mkdirSync(path.join(gameDir, 'assets'), { recursive: false });
fs.mkdirSync(testDir, { recursive: true });
fs.mkdirSync(docDir, { recursive: true });
fs.writeFileSync(path.join(gameDir, 'assets', '.gitkeep'), '', 'utf8');

const entry = {
  id,
  name,
  icon,
  category,
  difficulty,
  description,
  module: relativeModule,
  stylesheet: relativeStyle,
  assets: [],
  testId: `game-${id}`,
};
registry.push(entry);
fs.writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
fs.writeFileSync(
  path.join(gameDir, 'index.js'),
  `import { mountTemplateGame } from '../../shared/game-template.js';\n\nexport function mount(context) {\n  return mountTemplateGame(context);\n}\n`,
  'utf8'
);
fs.writeFileSync(
  path.join(gameDir, 'style.css'),
  `/* Styles spécifiques à ${name}. Le shell commun est fourni par web/shared/game-template.js. */\n`,
  'utf8'
);
fs.writeFileSync(
  path.join(gameDir, 'README.md'),
  `# ${name}\n\n## Règles\n\nDécris ici les règles et conditions de victoire.\n\n## Contrôles\n\nDécris les contrôles clavier, tactile et souris.\n\n## États à couvrir\n\n- Démarrage\n- Chargement\n- Partie active\n- Pause / reprise\n- Victoire / défaite\n- Erreur et recommencement\n\n## Ressources\n\nPlace les assets locaux dans le dossier assets/ et ajoute-les au registre.\n`,
  'utf8'
);
fs.writeFileSync(
  path.join(testDir, `${id}.spec.js`),
  `const { test, expect } = require('@playwright/test');\n\ntest.describe('${name}', () => {\n  test('monte le template et expose le cycle de vie', async ({ page }) => {\n    await page.goto('/?test=true#/jeu/${id}');\n    await expect(page.locator('[data-role="game-mount"]')).toBeVisible();\n    await expect(page.locator('.template-game-playfield')).toBeVisible();\n    await expect(page.locator('#game-start-modal')).toBeVisible();\n    await expect(page).toHaveScreenshot('${id}-start.png', { animations: 'disabled' });\n  });\n});\n`,
  'utf8'
);
fs.writeFileSync(
  path.join(docDir, `${id}.md`),
  `# ${name}\n\n- Statut : à compléter\n- Décision : amélioration ou recodage après audit\n- Tests : tests/games/${id}.spec.js\n`,
  'utf8'
);
console.log(`Jeu créé : ${id}`);
