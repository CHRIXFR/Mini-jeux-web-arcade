# Phase 39 — Audit Android Mobile Portrait (historique)

> Ce document décrit l’audit de la version Android/WebView de la phase 39. Il n’est pas exécuté ni requis pour la livraison web v2 ; l’audit de la cible publiée est documenté dans [`mobile-portrait-audit-web.md`](mobile-portrait-audit-web.md).

## Contexte
- Cible réelle: Samsung S24 en portrait via ADB.
- Écran physique de 1080 × 2340 pixels.
- APK installé avec succès avant l'audit.
- Capture ADB initiale: le guide d'accueil masquait l'interface, d'où la correction `?tour=off` dans l'URL Android.

## Jeux audités
Les 16 jeux sont inclus dans le périmètre: `hangman`, `mots-meles`, `paires`, `sudoku`, `match-3`, `capitales`, `scrabble`, `tetris`, `objets-caches`, `blind-test`, `snake`, `neon-pulse`, `421`, `uno`, `suite-logique`, `echecs`.

## Corrections prioritaires retenues
1. APK Android: désactiver le tour automatique au lancement pour éviter un écran bloquant sur mobile réel.
2. Topbar mobile: réduire hauteur, marges et typographies, avec padding gauche réservé au bouton retour flottant.
3. Jeux avec aides latérales: masquer les panneaux non indispensables en portrait pour garder l'action principale visible.
4. Jeux à plateau/canvas: compacter Pendu, Sudoku, Scrabble, Mots Mêlés, Tetris, Snake et Neon Pulse.
5. Objets Cachés: retirer le prompt paysage en portrait et réduire header/cibles pour préserver la scène.

## Workflow reproductible
1. Installer/lancer l'APK:
   `& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s <serial> install -r archive\pre-refonte-2026\site\dist\android\arcade-minimaliste.apk`
   `& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s <serial> shell am start -n fr.chrix.arcademinimaliste/.MainActivity`
2. Capturer l'état réel:
   `& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s <serial> exec-out screencap -p > output\phase39-s24.png`
3. Générer l'audit local des 16 jeux:
   `npm run start:legacy`
   `$env:AUDIT_BASE_URL = 'http://127.0.0.1:8080/'` puis `npm run audit:mobile-portrait`

## Notes de validation
- L'audit ADB a validé l'installation, le lancement et le problème de tour initial sur S24.
- Le lancement Chromium Playwright direct a été bloqué par le sandbox local pendant cette session; les tests Playwright standards restent la validation automatisée à lancer hors sandbox.
