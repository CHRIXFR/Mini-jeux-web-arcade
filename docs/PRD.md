# Document de Conception Produit : Plateforme de Mini-Jeux Web - Arcade Minimaliste

> Ce document conserve l’historique des fonctionnalités de l’arcade. La [cible web v2](ARCHITECTURE-WEB.md) est dans `web/`. Les références à l’ancien accueil, à Driver.js et à l’APK concernent le [site historique](../archive/pre-refonte-2026/).

## 1. Vision du projet
L'objectif est de proposer une application web moderne, fluide et élégante qui regroupe une collection de mini-jeux rejouables.
Le produit doit conserver une expérience "app-like", une identité visuelle forte, et une architecture simple à faire évoluer.

- Repository GitHub : [https://github.com/CHRIXFR/Mini-jeux-web-arcade](https://github.com/CHRIXFR/Mini-jeux-web-arcade)
- Application live : [https://chrixfr.github.io/Mini-jeux-web-arcade/](https://chrixfr.github.io/Mini-jeux-web-arcade/)

## 2. Objectifs produit (état actuel)
- Engagement : proposer des sessions courtes, variées et rejouables.
- Accessibilité : application gratuite, sans installation, utilisable sur mobile et desktop.
- Qualité perçue : interface premium avec animations, audio et interactions soignées.
- Évolutivité : architecture modulaire permettant d'ajouter rapidement de nouveaux jeux et des fonctionnalités transverses.

## 3. Principes UX/UI
### 3.1 Design visuel
- Esthétique minimaliste et moderne.
- Typographie principale : Outfit.
- Palette sobre avec gestion de thèmes.
- Thèmes visuels disponibles : Clair, Sombre, Violet Néon, Bleu Océan.

### 3.2 Interaction et animations
- Micro-animations discrètes pour confirmer les actions utilisateur.
- Feedback visuel cohérent (succès, erreur, transition) entre les jeux.

### 3.3 Accessibilité et ergonomie
- Interface adaptée aux formats desktop et mobile (portrait/paysage).
- Contrôles tactiles intégrés sur les jeux qui le nécessitent.
- Lisibilité et densité d'information optimisées en contexte de jeu.

### 3.4 Localisation
- Interface exclusivement en français.

## 4. Périmètre fonctionnel actuel
### 4.1 Hub d'accueil
- Grille de sélection des jeux avec accès direct.
- Entrée unique pour lancer les jeux et revenir au hub.

### 4.2 Cycle de vie standard d'un jeu
- Démarrage via écran de lancement/modal de départ.
- Session de jeu.
- Écran de fin/modal de fin avec relance possible.

### 4.3 Persistance locale
- Préférences et états utiles sauvegardés localement via `localStorage`.
- Nouveau socle v2 : registre JSON, routeur hash, services ES modules et 16 modules de jeu autonomes ; aucun global applicatif n’est requis par la version web publiée.
- Le stockage de la nouvelle base utilise le namespace versionné `arcade_v2_*` sans migration des anciennes clés.

## 5. Catalogue des jeux (état actuel)
### 5.1 Le Pendu (Hangman)
- Gameplay : deviner un mot caché lettre par lettre avant complétion du pendu.
- Modes : thèmes de mots variés (animaux, pays, objets, etc.).
- Fonctionnalités : dessin progressif du pendu, clavier virtuel mobile.
- Statut : terminé et jouable sur desktop/mobile.

### 5.2 Mots Mêlés (Word Search)
- Gameplay : retrouver des mots dans une grille.
- Modes : niveaux de difficulté (taille de grille, temps limité).
- Fonctionnalités : génération dynamique des grilles en français.
- Statut : terminé.

### 5.3 Jeu de Paires (Memory)
- Gameplay : retrouver toutes les paires en un minimum d'essais.
- Modes : facile (12 cartes), moyen (16 cartes), difficile (36 cartes).
- Fonctionnalités : minuteur, suivi des essais, thèmes d'emojis.
- Statut : terminé.

### 5.4 Sudoku
- Gameplay : compléter une grille 9x9 selon les règles classiques.
- Modes : facile, moyen, difficile.
- Fonctionnalités : notes, surbrillance, erreurs en temps réel, chronomètre.
- Statut : terminé.

### 5.5 Match-3
- Gameplay : aligner des gemmes identiques.
- Modes : progression par maîtrise des combinaisons.
- Fonctionnalités :
  - Combo 4 : gemme ligne/colonne.
  - Combo 5 : gemme croix, également créée par une forme en L ou en T.
  - Combo 6 : gemme arc-en-ciel (nettoyage de couleur), également créée par la fusion de deux bonus croix.
  - Fusion de bonus : deux bonus 4 fusionnent en bonus 5 ; deux bonus 5 fusionnent en bonus 6.
  - Double arc-en-ciel : nettoyage total de la grille.
  - Compteurs de combos en temps réel dans le header.
- Statut : terminé.

### 5.6 Scrabble Solo
- Gameplay : poser des lettres sur une grille 15x15 pour former des mots valides.
- Modes : IA 4 niveaux (débutant, intermédiaire, confirmé, pro).
- Fonctionnalités :
  - Validation stricte via dictionnaire ODS.
  - Comptage officiel des points (LT/LD/MT/MD) appliqué aux nouvelles tuiles.
  - Respect des règles de pose (étoile centrale au premier mot, rattachement obligatoire).
  - Bouton Aide avec suggestion valide (niveau confirmé) et prévisualisation.
  - Surbrillance visuelle des lettres posées par l’IA.
  - Écran de fin de partie avec score final et bonus de fin de sac.
  - Optimisations phase 15 : dictionnaire JSON, compteur de jetons restants, correction du biais de placement IA, isolation des simulations IA.
  - Refonte « Word / Board Protocol » : grille 15x15 dominante, chevalet comme zone de décision, télémétrie du score, du sac, du tour et des placements temporaires.
  - Guide latéral des bonus et règle express conservés à proximité du plateau ; placement par clic/tactile et clavier avec cases et lettres labellisées.
  - Joker, aide, validation, échange, passe, IA, historique et règles de score conservés ; reset de session et nettoyage du timer IA fiabilisés.
  - Responsive desktop, mobile portrait et paysage, mode réduit et cache PWA validés par tests fonctionnels/visuels dédiés.
  - Jouable sur mobile.
- Statut : terminé.

#### Règles du jeu (standard)
1. Préparation : chaque joueur commence avec 7 lettres. Les jokers valent 0 point et remplacent n'importe quelle lettre.
2. Distribution officielle : 102 jetons lettres (9 A, 2 B, 2 C, 3 D, 15 E, 2 F, 2 G, 2 H, 8 I, 1 J, 1 K, 5 L, 3 M, 6 N, 6 O, 2 P, 1 Q, 6 R, 6 S, 6 T, 6 U, 2 V, 1 W, 1 X, 1 Y, 1 Z, 2 jokers).
3. Déroulement :
   - Premier mot sur l'étoile centrale.
   - Mots suivants rattachés aux lettres déjà présentes.
   - À chaque tour : poser, échanger, passer, ou demander de l'aide.
4. Score :
   - Bleu clair/foncé : lettre double/triple.
   - Rose/rouge : mot double/triple.
   - Bonus Scrabble : +50 points si 7 lettres posées en un tour.
5. Fin de partie : sac vide + un joueur sans lettres, ou deux tours de passes consécutifs de tous les joueurs. Les points des lettres restantes sont déduits.

### 5.7 Jeu des Capitales
- Gameplay : deviner le pays ou la capitale associée au drapeau affiché.
- Modes :
  - Nommer le pays.
  - Nommer la capitale.
  - Mode mixte aléatoire.
- Fonctionnalités :
  - Drapeaux SVG embarqués depuis `web/images/flags/4x3`, générés ponctuellement depuis `flag-icons`.
  - QCM à 5 choix (1 bonne réponse, 4 distracteurs).
  - Feedback visuel animé sur réponse correcte/incorrecte.
  - Localisation post-réponse via carte SVG intégrée (`web/games/data/world-map.min.svg`) avec surlignage du pays cible.
  - Module carte dédié `web/games/capitales/map.js` importé par le jeu.
  - Label de localisation affiché après validation (`capitale, pays`) et carte conservée jusqu'à "Question suivante".
  - Données enrichies dans `web/games/data/capitales.json` avec `latlng: [latitude, longitude]` (pipeline `scripts/data/fetch-countries.js`).
  - Optimisation mobile : après validation, les mauvaises réponses sont masquées sur petit écran pour libérer l'espace.
- Statut : terminé (V2 localisation carte).

### 5.8 Tetris Glassmorphism
- Gameplay : gérer la chute des tétrominos, compléter des lignes, survivre à l'accélération.
- Modes : progression classique score + niveaux.
- Fonctionnalités :
  - Preview de la pièce suivante.
  - Contrôles clavier desktop + boutons tactiles mobile.
  - Design system « Stack / Drop Protocol » avec plateau 10×20, télémétrie lignes/niveau/vitesse et statut de partie.
  - Support responsive portrait et paysage sans verrouillage d’orientation.
  - Effets sonores Web Audio et playlist de musiques de fond MP3.
  - Effets premium : secousse sur Tetris, flash lors des lignes complétées, modales début/fin personnalisées.
- Statut : terminé.

### 5.9 Objets Cachés
- Gameplay : retrouver des objets cibles dans une scène chargée avant la fin du temps.
- Modes : thèmes immersifs (cuisine, nature, espace).
- Fonctionnalités :
  - Assets V2 haute résolution (génération IA).
  - Chronomètre global avec bonus/malus de temps selon précision du clic.
  - Effets visuels (shake erreur, pop succès).
  - Difficulté progressive automatique.
  - Modales start/end standardisées et effets sonores.
- Statut : terminé.

### 5.10 Blind Test Musical
- Gameplay : identifier une musique jouée au synthétiseur 8-bits.
- Modes : film, animation, classique, mixte/pop/jeu-vidéo.
- Fonctionnalités :
  - Base de +40 partitions générées via Node.js (`gen-partition`).
  - QCM à 5 choix dynamiques.
  - Interruption propre de la boucle audio.
  - Animation d'onde CSS synchronisée avec le moteur audio (`playMelody`).
- Statut : terminé.

### 5.11 Snake
- Gameplay : faire grandir le serpent sans collision.
- Modes : progression dynamique par paliers.
- Fonctionnalités :
  - Difficulté évolutive tous les 5 fruits.
  - Obstacles/murs générés aléatoirement selon le niveau.
  - Refonte « Route / Growth Protocol » : plateau 20×20 dominant, trace néon, télémétrie pommes/palier/longueur/vitesse et feedbacks de collision/palier.
  - Contrôles hybrides clavier (`Flèches`/`ZQSD`) + D-Pad tactile visible sur desktop et mobile.
  - Nettoyage explicite de la boucle de jeu et prise en charge de `prefers-reduced-motion`.
- Statut : terminé.

### 5.12 Neon Pulse
- Gameplay : variante néon du casse-briques.
- Modes : 10 niveaux progressifs, objectif de progression (3 vies max).
- Fonctionnalités :
  - Effets glow et traînée dynamique de balle.
  - Bonus/malus aléatoires : multiballe, raquette géante, double lasers, vie supplémentaire rare.
  - Gestion audio dynamique via Web Audio API pour limiter latence et crashs.
  - Refonte « Signal / Breaker Protocol » : canvas principal, télémétrie score/niveau/vies/briques, état de manche et lecture des bonus.
  - Contrôles clavier, souris, glisser tactile et laser accessible sur mobile.
  - Nettoyage explicite des écouteurs, timers et animation frame, avec support `prefers-reduced-motion`.
- Statut : terminé.

### 5.13 Jeu de dés 421
- Gameplay : optimiser 3 dés sur un maximum de 3 lancers par manche.
- Modes :
  - Solo score-attack (10 manches, objectif 30 points).
  - Duel local 2 joueurs en pass-and-play (alternance par ronde sur le même appareil).
- Fonctionnalités :
  - Verrouillage manuel des dés (hold) entre les lancers.
  - Validation volontaire de manche + bonus "sec" x2 si validation au 1er lancer.
  - Évaluation déterministe des combinaisons (`421`, `Mac 1`, `Fiche`, `Baraque`, `Suite`, `Nénette`).
  - Tie-break décisif en duel en cas d'égalité (bonus sec désactivé pendant le tie-break).
  - Topbar standardisée (manche/score), panneau comparatif J1/J2, modales start/end unifiées.
  - Refonte « Dice / Decision Protocol » : table de dés dominante, télémétrie mode/progression/score/lancers, états de verrouillage lisibles et référentiel des combinaisons.
  - Contrôles clavier/tactiles accessibles avec `aria-pressed`, annonces de statut et responsive desktop, mobile portrait et paysage ; cache PWA mis à jour.
- Persistance record local conservée uniquement pour le mode solo.
- Statut : terminé.

### 5.14 UNO
- Gameplay : se défausser de toutes ses cartes avant les autres selon les règles UNO classiques.
- Modes :
  - Solo contre IA (1 joueur humain vs 1 IA).
  - Multijoueur local pass-and-play (2, 3 ou 4 joueurs sur le même appareil).
- Fonctionnalités :
  - Deck UNO standard 108 cartes.
  - Cartes action gérées : `skip`, `reverse`, `draw2`, `wild`, `wild draw4`.
  - Règles strictes par défaut + menu de règles activables en pré-partie.
  - Règles activables : `stackDraw`, `allowPlayAfterDraw`, `scoreLosersPoints`, `jumpIn`, `sevenZero`, `wild4Challenge`.
  - Écran de passation obligatoire en multi local pour masquer les mains.
  - Hooks de test déterministes (`setTestDeck`, `setRules`, `getRules`, `getState`) pour scénarios E2E.
  - Stats solo persistées localement (`victoires / parties`) sans leaderboard multi.
  - Refonte « Color / Hand Protocol » : table active, main dominante, télémétrie du tour/couleur/pioche/règles, cartes jouables mieux signalées et référentiel latéral.
  - Dialogues de passation et de choix de couleur accessibles, annonces de statut, responsive desktop/mobile et cache PWA mis à jour.
- Statut : terminé.

### 5.15 Échecs
- Gameplay : jouer une partie d'échecs complète en local 2 joueurs ou contre l'ordinateur.
- Modes :
  - Duel local pass-and-play (2 joueurs sur le même appareil).
  - Solo contre IA (3 niveaux : facile, moyen, difficile).
- Fonctionnalités :
  - Moteur d'échecs permissif `js-chess-engine` (MIT) pour validation des coups et calcul IA.
  - Échiquier interactif 8x8 (sélection pièce + case cible), surbrillance des coups légaux et dernier coup.
  - Topbar standardisée (mode, trait, niveau IA si actif).
  - Historique des coups (notation simplifiée), action Annuler (mode local), Rejouer, Abandonner.
  - Modale de fin de partie (`échec et mat`, `pat`, `abandon`) avec statistiques.
- Refonte visuelle : direction « Chess / Decision Protocol », échiquier dominant, cases ivoire/bleu nuit, destinations légales cyan, dernier coup ambre et télémétrie du mode/trait/journal/état.
- Accessibilité et responsive : cases `gridcell` labellisées, sélection clavier par flèches + Entrée/Espace, journal visible, actions conservées en portrait et paysage, cache PWA mis à jour.
- Statut : terminé.

## 6. Fonctionnalités transverses (hors ajout de jeu)
### 6.1 Gestion des thèmes
- Commutateur manuel disponible dans l'interface.
- Mode global `fixe` / `aléatoire` persistant (`localStorage`) avec bascule depuis le hero.
- Variables CSS centralisées pour garantir la cohérence visuelle.
- Catalogue des thèmes : Sombre, Clair, Néon, Océan, Volcanic, Forest, Sunset, Mono, Retro, Aurora.
- Fonds 100% CSS gradients (sans dépendance image externe) pour stabilité offline et cohérence visuelle.

### 6.2 Audio global
- Effets sonores contextuels dans plusieurs jeux.
- Lecture de musiques de fond MP3 (selon le jeu et le contexte) avec démarrage direct depuis l'action utilisateur et cache en arrière-plan.

### 6.3 Modale Changelog & Suggestions
- Modale accessible via avatar flottant.
- Onglet Nouveautés : historique des mises à jour produit.
- Onglet Suggérer : formulaire Formspree (`https://formspree.io/f/xqedogeo`) pour nouvelles idées.
- Soumission AJAX (`fetch` + `try...catch`) sans rechargement.
- Message de confirmation visuel après envoi.

### 6.4 Responsive & mobile
- Layout adaptatif via Grid/Flex.
- Styles mobiles partagés sous `web/styles/`.
- Ajustements ergonomiques en mode jeu (viewport, header, bouton retour).
- Compression contextuelle des options dans Capitales (masquage des mauvaises réponses après validation sur mobile).
- Audit portrait S24 via ADB, avec topbar densifiée et corrections ciblées des jeux à forte surface de jeu.

### 6.5 PWA & Android familial
- `manifest.webmanifest` et `service-worker.js` préparent un socle offline-first après une première ouverture connectée.
- `web/install.html` explique l’installation de la PWA. La page d’installation Android se trouve dans l’archive.
- APK Android minimal en WebView (`android/`) ciblant GitHub Pages, avec gestion des insets système et fallback hors ligne.
- APK signé familial versionné dans `archive/pre-refonte-2026/site/dist/android/arcade-minimaliste.apk`.

### 6.6 Performance et qualité
- Optimisations d'assets et de chargement.
- Revue régulière de la qualité perçue et des performances Lighthouse.

## 7. Architecture technique & standards
### 7.1 Stack technique
- Langage : Vanilla JavaScript (ES6+).
- Styling : Vanilla CSS avec variables de design system.
- État : services partagés et persistance locale `localStorage` avec le préfixe `arcade_v2_`.

### 7.2 Organisation et conventions
- Architecture modulaire orientée jeux + socle transverse.
- Normalisation des conventions de nommage et de structure.

### 7.3 Templates obligatoires
- Documents de référence : `js-game-template.md` et `css-game-template.md` (dans `.agents/rules/`).
- Règle d'or : un nouveau jeu est incomplet s'il ne respecte pas l'API de modales standardisées et le système responsive défini.

### 7.4 Tests
- Tests de non-régression visuelle automatisés avec Playwright.
- Vérification de compatibilité mobile/desktop sur les écrans cibles.

## 8. Processus d'évolution du produit
### 8.1 Ajouter un nouveau jeu
#### Critères produit
- Proposer un gameplay identifiable en moins de 30 secondes.
- Avoir une boucle de jeu claire (début, progression, fin).

#### Checklist technique
- Respect des templates JS/CSS obligatoires.
- Intégration au hub d'accueil.
- Utiliser les services partagés et la persistance locale si nécessaire.

#### Checklist UX/UI
- Cohérence visuelle avec le design system.
- Feedback visuels/audio cohérents.
- Contrôles desktop + mobile selon le besoin.

#### Checklist tests
- Test manuel complet (début, fin, relance, retour hub).
- Ajout/maj des scénarios Playwright utiles.
- Validation responsive desktop/mobile.

### 8.2 Ajouter une fonctionnalité transverse
#### Critères produit
- Apporter une valeur mesurable à plusieurs jeux ou au hub.
- Ne pas dégrader la fluidité globale.

#### Analyse d'impact
- Cartographier les jeux et écrans impactés.
- Vérifier la compatibilité avec thèmes, audio, navigation et persistance.

#### Compatibilité multi-jeux
- Prévoir un comportement par défaut pour les jeux non adaptés immédiatement.
- Documenter le plan de migration si adaptation progressive.

#### Checklist tests
- Couvrir au minimum 3 jeux représentatifs + hub.
- Vérifier les régressions visuelles et ergonomiques.
- Valider la stabilité sur mobile.

## 9. Historique des décisions & roadmap
### 9.1 Vue chronologique complète (phases 1 à 40)
1. Phase 1 : Initialisation et design system (terminé).
2. Phase 2 : Mise en place du socle de progression initial + Sudoku (terminé).
3. Phase 3 : Développement de Mots Mêlés (terminé).
4. Phase 4 : Sélecteur de thème manuel + itération hub (terminé).
5. Phase 5 : Niveaux de difficulté de Mots Mêlés (terminé).
6. Phase 6 : Développement complet de Match-3 (combos + effets) (terminé).
7. Phase 7 : Développement de Le Pendu (terminé).
8. Phase 8 : Implémentation de Scrabble Solo (terminé).
9. Phase 9 : Développement du Jeu de Paires (terminé).
10. Phase 10 : Optimisation responsive (PC 1920x1080 / mobile) + automatisation Playwright (terminé).
11. Phase 11 : Améliorations Scrabble v2 (Aide, FR) + Lighthouse (terminé).
12. Phase 12 : Formulaire de suggestions intégré à la modale Changelog via Formspree (terminé).
13. Phase 13 : Création du Jeu des Capitales avec 3 modes + drapeaux locaux vendorizés (terminé).
14. Phase 14 : Optimisation avatar flottant (GIF vers MP4/JPEG) (terminé).
15. Phase 15 : Debug et amélioration Scrabble (fuite de lettres, compteur, placement IA, JSON dictionnaire) (terminé).
16. Phase 16 : Optimisation architecture CSS (découpage + minification) (terminé).
17. Phase 17 : Refonte UI/UX premium et ajout de deux thèmes visuels supplémentaires (Violet Néon, Bleu Océan) (terminé).
18. Phase 18 : Création et implémentation de Tetris Glassmorphism (terminé).
19. Phase 19 : Ajout gestion sons et musiques de fond (Web Audio + player MP3) (terminé).
20. Phase 20 : Amélioration interface d'accueil, sons jeux, préchargement ressources (terminé).
21. Phase 21 : Standardisation cycle de vie des jeux (modales start/end) + templates JS/CSS obligatoires (terminé).
22. Phase 22 : Implémentation Objets Cachés V2 (thèmes + assets IA) (terminé).
23. Phase 23 : Ajout Blind Test Musical (moteur audio, QCM, partitions) (terminé).
24. Phase 24 : Conception et implémentation Snake (glassmorphism + contrôles hybrides) (terminé).
25. Phase 25 : Création Neon Pulse (casse-briques), stabilisation audio, progression par niveaux/bonus (terminé).
26. Phase 26 : Optimisation mobile avec `mobile.css` (media queries, header masqué en jeu, bouton retour compact flottant, viewport maximisé) (terminé).
27. Phase 27 : Standardisation des titres et menus des jeux (terminé) : topbar unifiée sur les 12 jeux (`icône + titre + difficulté (si applicable) + score/stat`), optimisations responsive mobile portrait/paysage, validation Playwright multi-résolutions (1080p/1440p/2160p + Samsung A51 412x914).
28. Phase 28 : Ajout du jeu de dés 421 (terminé) : mode solo arcade en 10 manches, système hold + bonus sec, topbar/manches-score, intégration responsive desktop/mobile, scénario Playwright ciblé.
29. Phase 29 : Évolution 421 en mode 2 joueurs local (terminé) : alternance Joueur 1/Joueur 2 par ronde, sélection de mode dans la modale de départ, tie-break décisif sans bonus sec, tests Playwright duo + tie-break.
30. Phase 30 : Ajout du jeu UNO (terminé) : moteur unique règles classiques, mode solo contre IA, multi local 2/3/4 avec passation, intégration responsive et scénarios Playwright dédiés.
31. Phase 31 : Ajout du jeu Suite Logique (terminé) : modes `forme`, `chiffre` et `mixte` (alternance déterministe), session courte en 10 questions, 3 erreurs max, difficulté progressive, indice avec réduction de score, topbar/stat standardisée, record local et scénarios Playwright dédiés.
32. Phase 32 : Ajout du jeu Échecs (terminé) : mode local 2 joueurs + mode IA 3 niveaux, moteur permissif `js-chess-engine` (MIT), échiquier interactif responsive, historique des coups, abandon/annulation locale, hooks E2E et scénarios Playwright dédiés.
33. Phase 33 : Optimisation UI globale (terminé) : consolidation des tokens UI, refonte du hero et des cartes hub, normalisation topbar/shell in-game, harmonisation responsive desktop/mobile, extension des captures Playwright (hub + topbar jeux représentatifs).
34. Phase 34 : Extension thèmes globaux (terminé) : ajout de 6 thèmes contrastés, mode global fixe/aléatoire, rotation aléatoire au retour accueil, gradients CSS unifiés et audit de conformité template/modales.
35. Phase 35 : UNO règles activables (terminé) : menu de variantes pré-partie (stacking, jeu après pioche, points perdants, jump-in, 7-0, contestation +4), moteur UNO adapté solo+multi, hooks tests enrichis et couverture Playwright dédiée.
36. Phase 36 : Capitales V2 (terminé) : ajout d'une carte SVG locale détaillée (surlignage pays après réponse), enrichissement des données avec `latlng`, chargement dédié du module carte, et optimisation mobile (masquage des mauvaises réponses après validation).
37. Phase 37 : PWA offline-first + Android familial (terminé) : service worker, manifeste PWA, drapeaux locaux `flag-icons`, page QR d'installation, APK WebView signé et tests offline/installation.
38. Phase 38 : Stabilisation audio BGM mobile (terminé) : lecture MP3 directe au geste utilisateur, cache audio en arrière-plan et régression Playwright dédiée.
39. Phase 39 : Optimisation mobile portrait via ADB (terminé) : audit S24 réel, script de captures portrait, topbar compacte, désactivation du tour dans l'APK et corrections ciblées sur Pendu, Sudoku/Scrabble/Mots Mêlés, Tetris/Snake/Neon Pulse, Objets Cachés, UNO/Échecs/421.
40. Phase 40 : Première intégration de la refonte visuelle (terminé) : sélection de la direction B rétro-futuriste, nouveau hero d'accueil, section « à la une », cartes de catalogue, navigation mobile, harmonisation du shell/topbar/modales en jeu, refontes ciblées de Paires, du Pendu, de Mots Mêlés, de Suite Logique, de Sudoku, de Capitales, d’Objets Cachés, de Blind Test, de Match-3, de Tetris, de Snake, de Neon Pulse, de 421, de UNO, de Scrabble et d’Échecs, snapshots Playwright dédiés et cache PWA des nouvelles feuilles de style.
41. Phase 41 : Audit final de la refonte (quasi terminé) : suite Playwright complète verte (457 tests réussis, 27 ignorés selon les profils), matrice multi-résolutions validée, audit portrait local des 16 jeux sans débordement horizontal, baseline runtime locale sous 260 ms pour le DOMContentLoaded et sous 66 ms pour le montage des jeux, documentation de livraison et plan de retour arrière ajoutés ; seule la validation Android WebView post-refonte reste ouverte.

### 9.2 Lecture par type de décision
#### Phases orientées ajout de jeux
- 3, 5, 6, 7, 8, 9, 13, 18, 22, 23, 24, 25, 28, 29, 30, 31, 32.

#### Phases orientées fonctionnalités transverses / plateforme
- 1, 2, 4, 10, 12, 14, 16, 17, 19, 20, 21, 26, 33, 34, 35, 36, 37, 38, 39.

#### Phases orientées optimisation / qualité
- 10, 11, 15, 16, 20, 25, 26, 27, 33, 34, 35, 36, 37, 38, 39, 40.

## 10. Idées futures (backlog)
### 10.1 Idées de nouveaux jeux
- Priorité en fonction de la complémentarité avec le catalogue actuel.
- Favoriser les concepts jouables en sessions courtes.

### 10.2 Idées de fonctionnalités transverses
- Améliorations de navigation, personnalisation et confort de jeu.
- Évolutions du hub et des standards de qualité globaux.
- Amélioration de la prise en charge mobile.

### 10.3 Priorisation
- Utiliser une matrice Impact / Effort.
- Prioriser les sujets à fort impact transverse et faible complexité.

### 10.4 Critères d'entrée en roadmap
- Définition claire du besoin utilisateur.
- Estimation d'impact produit et technique.
- Plan de test minimum (manuel + régression visuelle si nécessaire).
