# Audit runtime — cible web v2

## Périmètre

Audit reproductible avec Chromium headless, viewport desktop `1920×1080`, serveur statique local sur `web/` et APIs externes neutralisées (`GitHub`, `Formspree`, `GoatCounter`). Chaque jeu est monté puis mesuré après activation. La validation Android WebView est hors périmètre.

Le rapport détaillé est conservé dans [`runtime-performance-audit-web.json`](runtime-performance-audit-web.json).

## Résultats du 12 septembre 2026

| Mesure                              |     Budget | Résultat observé | État        |
| ----------------------------------- | ---------: | ---------------: | ----------- |
| DOMContentLoaded de l’accueil       | ≤ 1 500 ms |      48,9 ms max | ✅          |
| Montage d’un jeu après activation   | ≤ 2 500 ms |     154,6 ms max | ✅          |
| p95 d’une image sur les jeux animés |    ≤ 40 ms |      33,3 ms max | ✅          |
| Tâche longue navigateur             |   ≤ 200 ms |     0 ms observé | ✅          |
| Heap JS au lancement d’un jeu       |      suivi |    18,72 Mio max | ✅ baseline |

Les 16 jeux se montent sous 160 ms dans cet environnement local. Les jeux animés échantillonnés (`Tetris`, `Snake`, `Neon Pulse`) restent sous le budget p95 de 40 ms. Cette mesure est une baseline de comparaison et ne remplace pas une mesure sur appareil réel.

## Workflow reproductible

```powershell
npm start
```

Dans un second terminal :

```powershell
npm run audit:runtime
```

Le script attend la modale de démarrage avant de mesurer les jeux à chargement asynchrone, et bloque les appels externes pour garder la comparaison reproductible.
