const fs = require('fs');
const path = require('path');

const dataDirectory = path.resolve(__dirname, '../..', 'web', 'games', 'data');
const targetFile = path.join(dataDirectory, 'blind-test.json');
const outputFile = path.join(dataDirectory, 'blind-test-index.txt');
const existingData = JSON.parse(fs.readFileSync(targetFile, 'utf8'));

const lines = existingData.map((t) => `${t.id} - ${t.titre} - ${t.theme || 'mixte'}`);

fs.writeFileSync(outputFile, lines.join('\n'), 'utf8');

console.log('Index généré avec succès. Quantité de morceaux : ' + lines.length);
