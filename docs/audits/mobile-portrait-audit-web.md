# Audit mobile portrait — cible web v2

## Périmètre

Audit reproductible de la cible de publication `web/` avec Chromium headless, viewport Galaxy A51 en portrait (`412×914`, tactile simulé), animations désactivées pour mesurer la géométrie utile. Les 16 jeux sont ouverts et démarrés avant la capture. La validation Android WebView reste hors périmètre de ce jalon.

Le détail des mesures est conservé dans [`mobile-portrait-audit-web.json`](mobile-portrait-audit-web.json) et les captures sont générées localement dans `output/audits/mobile-portrait/`.

## Résultat

| Contrôle                                                      |                      Résultat |
| ------------------------------------------------------------- | ----------------------------: |
| Jeux parcourus                                                |                       16 / 16 |
| Débordement horizontal                                        |                        0 / 16 |
| Capitales et Blind Test démarrés après chargement des données |                            ✅ |
| Vérification des trois profils Playwright                     | ✅ desktop, portrait, paysage |

Le débordement vertical observé est attendu pour les jeux dont le plateau dépasse la hauteur d’un écran mobile. Le critère bloquant est l’absence de débordement horizontal, afin que l’action reste accessible par défilement vertical.

## Workflow reproductible

Dans un terminal, servir la cible canonique :

```powershell
npm start
```

Dans un second terminal, générer les captures et métriques :

```powershell
npm run audit:mobile-portrait
```

Cet audit ne lance aucun contrôle Android, ADB ou WebView.
