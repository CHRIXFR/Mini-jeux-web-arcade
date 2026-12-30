const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

test('Capitales garde les tracés de la carte sans importer les liens SVG', async ({ page }) => {
  await page.route('**/games/data/world-map.min.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
                  viewBox="0 0 10 10" href="#fr">
               <g id="fr" xlink:href="#fr"><path d="M0 0H10V10Z"/></g>
               <use href="#fr"/>
             </svg>`,
    })
  );
  await page.goto('/?test=true#/jeu/capitales');
  await page.locator('#modal-btn-start').click();
  await page.locator('.cap-option-btn').first().click();
  const map = page.locator('svg.cap-map-world');
  await expect(map).toBeVisible();
  await expect(map).toHaveAttribute('viewBox', '0 0 10 10');
  await expect(map.locator('g#fr path')).toHaveAttribute('d', 'M0 0H10V10Z');
  expect(await map.getAttribute('href')).toBeNull();
  expect(await map.locator('g#fr').getAttribute('xlink:href')).toBeNull();
  await expect(map.locator('use')).toHaveCount(0);
});

test('les titres et identifiants importés restent du texte après édition', async ({ page }) => {
  const editor = pathToFileURL(path.resolve(__dirname, '../../scripts/data/midi-to-json.html'));
  await page.goto(editor.href);
  const track = { id: 'duo <test>', titre: 'Duo <alto> & piano', bpm: 120, notes: [] };
  await page.getByRole('button', { name: /Importer JSON/ }).click();
  await page.locator('#import-text').fill(JSON.stringify([track]));
  await page.getByRole('button', { name: 'Importer', exact: true }).click();
  await expect(page.locator('.track-title')).toHaveText(track.titre);
  await expect(page.locator('.track-meta')).toHaveText('duo <test> • 120 BPM • 0 notes');
  await page.locator('.track-title').click();
  await page.locator('#titre').fill('Solo <piano>');
  await page.getByRole('button', { name: /Sauvegarder/ }).click();
  await expect(page.locator('.track-title')).toHaveText('Solo <piano>');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByTitle('Supprimer').click();
  await expect(page.locator('#track-count')).toHaveText('0');
  await expect(page.locator('#editor-empty')).toBeVisible();
});
