# Audit runtime historique — 2026-09-12

> Ce document conserve la baseline de l’ancienne cible locale. Pour la version web v2 publiée depuis `web/`, consulter [`runtime-performance-audit-web.md`](runtime-performance-audit-web.md) et son rapport JSON associé.

## Périmètre

Pour reproduire cet audit, lancer `npm run start:legacy` puis définir `AUDIT_BASE_URL=http://127.0.0.1:8080/` dans un deuxième terminal. Mesure avec `npm run audit:runtime`, Chromium headless, viewport desktop `1920×1080`, serveur statique local et APIs externes neutralisées (`GitHub`, `Formspree`, `GoatCounter`) pour éviter que le réseau ne fausse la baseline. La validation Android WebView est hors périmètre.

Le détail machine et les ressources mesurées sont conservés dans [`runtime-performance-audit.json`](runtime-performance-audit.json).

## Budgets retenus

| Mesure | Budget | Résultat observé | État |
|---|---:|---:|---|
| DOMContentLoaded de l’accueil | ≤ 1 500 ms | 256,3 ms max | ✅ |
| Montage d’un jeu après activation | ≤ 2 500 ms | 65,9 ms max | ✅ |
| p95 d’une image sur les jeux animés | ≤ 40 ms | 33,4 ms max | ✅ |
| Tâche longue navigateur | ≤ 200 ms | 0 ms observé | ✅ |
| Heap JS au lancement d’un jeu | suivi | 21,11 Mio max | ✅ baseline |

## Résultats

- Les 16 jeux se montent tous sous 70 ms dans l’environnement local.
- Le heap JS reste sous 22 Mio dans le parcours initial mesuré ; le moteur d’Échecs est le point haut à 21,11 Mio.
- Les trois jeux animés échantillonnés (`Tetris`, `Snake`, `Neon Pulse`) ont une cadence moyenne proche de 60 i/s ; quelques intervalles autour de 33 ms expliquent le p95 mesuré.
- Aucune tâche longue n’a été signalée par `PerformanceObserver`.
- Le rapport conserve les cinq ressources locales les plus lourdes observées par parcours. L’avatar vidéo et les pistes audio sont les principaux éléments médias à surveiller.

## Limites et suite

Cette baseline est destinée à comparer les prochaines évolutions du code dans un navigateur local. Elle ne mesure pas la consommation d’un appareil Android, les performances d’un réseau mobile, la mémoire GPU ni le comportement d’une WebView. Ces points restent suivis séparément dans `RFD-075` de [`ROADMAP-REFONTE.md`](../ROADMAP-REFONTE.md).
