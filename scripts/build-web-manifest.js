const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const webRoot = path.join(repoRoot, 'web');
const outputPath = path.join(webRoot, 'app', 'precache-manifest.json');

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    // Les fichiers cachés ne sont pas inclus dans l'artefact Pages.
    if (entry.name.startsWith('.') || entry.name === 'package.json' || entry.name.endsWith('.md')) return [];
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(absolute);
    return [absolute];
  });
}

const files = walk(webRoot)
  .filter((file) => file !== outputPath)
  .map((file) => `./${path.relative(webRoot, file).split(path.sep).join('/')}`)
  .sort();

fs.writeFileSync(outputPath, `${JSON.stringify({ files }, null, 2)}\n`, 'utf8');
console.log(`Web precache manifest: ${files.length} fichiers`);
