// Script de conversion du dictionnaire ODS (.txt → .json)
// Depuis la racine du projet : npm run build:dictionary

const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, 'sources', 'French ODS dictionary.txt');
const destPath = path.join(__dirname, '../../web/games/data/French ODS dictionary.json');

// Lecture, filtrage et conversion en JSON
const text = fs.readFileSync(srcPath, 'utf8');
const words = text
  .split(/\r?\n/)
  .map((w) => w.trim().toUpperCase())
  .filter((w) => w.length >= 2 && w.length <= 15);

fs.writeFileSync(destPath, JSON.stringify(words));
console.log(`Conversion réussie : ${words.length} mots exportés → ${destPath}`);
