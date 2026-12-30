---
description: Vérifier les versions web et historique avec Playwright
---

# Tests Playwright

Depuis la racine du dépôt, utiliser Node.js 24 et exécuter `npm ci` puis `npx playwright install chromium`.

## Cible web

1. Préparer le cache hors ligne avec `npm run build:web`.
2. Exécuter `npm run validate:web` et `npm run test:contracts`.
3. Lancer `npm run test:web -- --workers=1`. Les profils couvrent ordinateur, mobile portrait et mobile paysage sur le port 8081.
4. Pour une exécution interactive, utiliser `npx playwright test --ui`.

## Suite historique

- `npm run test:e2e -- --workers=1` lance les scénarios de `tests/legacy/` sur le port 8080, y compris les contrôles de résolution.
- `npm run test:resolutions` exécute uniquement la matrice de résolutions.
- `npm run test:e2e -- --project=desktop-chrome-1080p` sélectionne un profil.
- `npx playwright show-report output/reports/legacy` ouvre le rapport HTML.

Les captures de référence ont été créées sous Windows. Pour un changement visuel intentionnel, vérifier le diff puis cibler les tests concernés avec `--update-snapshots`. Les résultats temporaires restent dans `output/tests/`.
