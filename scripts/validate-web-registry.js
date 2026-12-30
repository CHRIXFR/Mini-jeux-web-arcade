const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const webRoot = path.join(root, 'web');
const registryPath = path.join(webRoot, 'app', 'game-registry.json');
const games = JSON.parse(fs.readFileSync(registryPath, 'utf8'));

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(absolute);
    return [absolute];
  });
}

if (!Array.isArray(games) || games.length !== 16) throw new Error('Le registre doit contenir exactement 16 jeux.');
const ids = new Set();
for (const game of games) {
  if (!game || !/^[a-z0-9-]+$/.test(game.id)) throw new Error(`Identifiant invalide : ${game?.id}`);
  if (ids.has(game.id)) throw new Error(`Identifiant dupliqué : ${game.id}`);
  ids.add(game.id);
  for (const field of ['name', 'icon', 'category', 'difficulty', 'description', 'module', 'stylesheet', 'testId']) {
    if (typeof game[field] !== 'string' || !game[field].trim()) throw new Error(`Champ absent : ${game.id}.${field}`);
  }
  if (!Array.isArray(game.assets)) throw new Error(`Assets invalides : ${game.id}`);
  const modulePath = path.resolve(webRoot, game.module);
  const stylesheetPath = path.resolve(webRoot, game.stylesheet);
  if (path.dirname(modulePath) !== path.dirname(stylesheetPath))
    throw new Error(`Module et feuille CSS doivent partager le dossier du jeu : ${game.id}`);
  for (const relativePath of [game.module, game.stylesheet, ...game.assets]) {
    const candidate = path.resolve(webRoot, relativePath);
    if (!candidate.startsWith(`${webRoot}${path.sep}`) || !fs.existsSync(candidate))
      throw new Error(`Fichier introuvable : ${game.id} -> ${relativePath}`);
  }
  const gameDirectory = path.dirname(path.resolve(webRoot, game.module));
  if (!fs.existsSync(path.join(gameDirectory, 'assets'))) throw new Error(`Dossier assets absent : ${game.id}`);
  const stylesheetSource = fs.readFileSync(stylesheetPath, 'utf8');
  if (/@import|styles[\\/]legacy/.test(stylesheetSource)) throw new Error(`Feuille CSS non autonome : ${game.id}`);
  const moduleSource = fs.readFileSync(modulePath, 'utf8');
  if (!/export\s+(?:async\s+)?function\s+mount\b|export\s+(?:const|let)\s+mount\b/.test(moduleSource))
    throw new Error(`Contrat mount absent : ${game.id}`);
}
const activeSourceFiles = [path.join(webRoot, 'app'), path.join(webRoot, 'shared'), path.join(webRoot, 'games')]
  .flatMap((directory) => walk(directory))
  .filter(
    (file) =>
      file.endsWith('.js') &&
      !file.includes(`${path.sep}legacy${path.sep}`) &&
      !file.includes(`${path.sep}vendor${path.sep}`)
  );
for (const sourceFile of activeSourceFiles) {
  const source = fs.readFileSync(sourceFile, 'utf8');
  if (/C:\\Users\\|C:\/Users\/|Antigravity|window\.arcade|window\.init[A-Z]|window\._[A-Za-z]/.test(source))
    throw new Error(`Référence legacy ou chemin absolu : ${sourceFile}`);
}
console.log(`Registre valide : ${games.length} jeux`);
