# 🎮 Arcade Minimaliste

Une collection de mini-jeux classiques, élégants et entièrement gratuits — jouables directement dans le navigateur, sans installation.

**[▶ Jouer maintenant](https://chrixfr.github.io/Mini-jeux-web-arcade/)**

## Démarrer en local

Utilisez Node.js 24 et npm depuis la racine du dépôt.

Si le registre npm renvoie `UNABLE_TO_VERIFY_LEAF_SIGNATURE` sous Windows et que le certificat est approuvé par le système, exécutez `$env:NODE_USE_SYSTEM_CA='1'` dans la session PowerShell avant `npm ci`.

```sh
npm ci
npm start
```

Ouvrez [l’arcade locale](http://localhost:8081/). Au démarrage, le serveur génère le manifeste du cache hors ligne et sert uniquement `web/`. L’[écran d’installation](http://localhost:8081/install.html) explique comment ajouter l’application à l’écran d’accueil.

## Jeux disponibles

| Jeu | Style | Description |
|---|---|---|
| 😵 **Le Pendu** | Classique | Devinez le mot avant que le pendu soit complet |
| 🔍 **Mots Mêlés** | Observation | Trouvez les mots cachés dans la grille |
| 🃏 **Paires** | Mémoire | Trouvez toutes les paires d'emojis contre la montre |
| 🧩 **Sudoku** | Réflexion | Le classique avec notes, indices et chronomètre |
| 💎 **Match-3** | Puzzle | Alignez des gemmes et déclenchez des combos spéciaux |
| 🌍 **Capitales** | Culture G | Drapeaux, pays et capitales avec localisation sur carte après réponse |
| 🔡 **Scrabble** | Expert | Affrontez une IA avec l'historique de vos 10 dernières parties |
| 🧱 **Tetris** | Arcade | Une console de chute moderne, lisible et fluide |
| 🕵️‍♂️ **Objets Cachés** | Observation | Retrouvez les objets perdus dans des décors générés par IA |
| 🎷 **Blind Test** | Musical | Devinez les musiques cultes jouées au synthétiseur 8-bits |
| 🐍 **Snake** | Arcade | Suivez une trajectoire néon avec des paliers de vitesse et des murs aléatoires |
| ☄️ **Neon Pulse** | Casse-briques | Lisez les rebonds dans une console néon de 10 niveaux avec bonus |
| 🎲 **421** | Dés / Arcade | Jouez en solo (score attack) ou en duel local 2 joueurs avec tie-break |
| 🃏 **UNO** | Cartes / Stratégie | Jouez en local 2/3/4 joueurs ou en solo contre une IA |
| 🧠 **Suite Logique** | Réflexion | Complétez des suites en mode forme, chiffre ou mixte sur 10 questions |
| 🎯 **Mastermind** | Logique | Décodez une combinaison en solo ou choisie par un joueur en local |
| ♠️ **Solitaire** | Cartes | Construisez les quatre fondations dans une partie de Klondike classique |
| 🚢 **Bataille navale** | Stratégie | Placez votre flotte et affrontez l’ordinateur ou un joueur en local |
| ♟️ **Échecs** | Stratégie | Affrontez un joueur local ou une IA à 3 niveaux sur un échiquier interactif |

## Organisation

| Dossier | Contenu |
| --- | --- |
| [web/](web/) | Site publié sur GitHub Pages, pages HTML, manifeste PWA et service worker |
| [web/app/](web/app/) | [Catalogue des jeux](web/app/game-registry.json), navigation, stockage et services |
| [web/games/](web/games/) | Un dossier par jeu avec `index.js` et `style.css`, données communes et moteur d’échecs |
| [web/shared/](web/shared/) et [web/styles/](web/styles/) | Composants communs, cycle de vie, thèmes et styles |
| [web/images/](web/images/) | Icône, drapeaux et scènes d’Objets Cachés |
| [scripts/](scripts/) | Serveur, préparation de la PWA, validation, audits et [outils de données](scripts/data/) |
| [tests/](tests/) | Contrats Node, parcours web et suite historique sous `legacy/` |
| [docs/](docs/) | Spécifications, architecture, guides et rapports d’audit |
| [android/](android/) | Sources de l’application Android et instructions de compilation |
| [archive/pre-refonte-2026/](archive/pre-refonte-2026/) | Ancien site, APK familial et outils de migration |

Les rapports, journaux et captures générés restent dans `output/` en local. Les images de référence des assertions Playwright restent versionnées.

## Développement

La v2 utilise des modules JavaScript natifs. Le catalogue est accessible sur `#/` et chaque jeu sur `#/jeu/<id>`. Le navigateur charge son module et son style à l’ouverture. Les scores et préférences de la v2 utilisent le préfixe `arcade_v2_`. Les anciens records et l’ordre des jeux restent disponibles en lecture seule sur le même navigateur.

Le site et les tests historiques partagent la police [Outfit](https://fonts.google.com/specimen/Outfit) au format WOFF2 dans [web/fonts/](web/fonts/) avec sa [licence SIL OFL](web/fonts/OFL.txt). Les images et la vidéo de l’avatar sont dans [web/images/avatar/](web/images/avatar/).

Pour préparer un jeu, consultez le [contrat des modules](docs/ARCHITECTURE-WEB.md) et le [guide de contribution](docs/GAME-REFONTE-GUIDE.md). Pour prévisualiser les fichiers du générateur, exécutez la commande suivante.

```sh
npm run create:game -- --id mon-jeu --name "Mon Jeu" --icon "🎮" --category arcade --difficulty Normal --description "Une courte description." --dry-run
```

### Contrôles de la v2

```sh
npx playwright install chromium
npm run format:check
npm run lint
npm run build:web
npm run validate:web
npm run test:contracts
npm run test:web -- --workers=1
```

Avec `npm start` actif, lancez `npm run audit:mobile-portrait` et `npm run audit:runtime` dans un second terminal. Les résultats se trouvent dans `output/audits/`. Les [mesures portrait](docs/audits/mobile-portrait-audit-web.md) et [mesures de performance](docs/audits/runtime-performance-audit-web.md) de référence sont conservées dans la documentation.

### Version historique

`npm run start:legacy` sert [l’ancien site](http://localhost:8080/). La commande `npm run test:e2e -- --workers=1` démarre son serveur automatiquement et inclut les tests de résolution. Les captures de référence de cette suite ont été produites sous Windows.

## Publication

Le [workflow de contrôle](.github/workflows/ci.yml) s’exécute sur les branches et les demandes de fusion. Le [workflow de publication](.github/workflows/release.yml) déploie `web/` sur GitHub Pages après déclenchement manuel ou envoi d’un tag `v*` correspondant à la version du projet. L’APK reste séparé de cette publication.

Consultez la [procédure de livraison](docs/RELEASE-REFONTE.md), le [journal des changements](CHANGELOG.md), les [spécifications](docs/PRD.md) et la [feuille de route](docs/ROADMAP-REFONTE.md).

## Licence

ISC.
