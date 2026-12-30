# Roadmap de refonte de l’arcade web

> Roadmap de travail pour la refonte visuelle, UX et technique de l’arcade web.
> Cette roadmap démarre après la phase 39 et complète l’historique conservé dans `PRD.md`.

## 1. Objectif et périmètre

L’objectif est de faire évoluer l’arcade vers une expérience web cohérente, lisible,
moderne et durable, tout en conservant la variété des jeux et la simplicité d’accès.

La refonte couvre :

- l’identité visuelle globale et le design system ;
- la page d’accueil et la navigation ;
- le shell commun des jeux : topbar, modales, boutons, scores, états et transitions ;
- l’UX, le responsive et les contrôles des 16 jeux ;
- le recodage ciblé des jeux lorsque l’audit montre qu’une amélioration locale ne suffit pas ;
- l’accessibilité, les performances, l’audio, l’offline, la PWA et la cible Android ;
- les tests fonctionnels et visuels, la documentation et la mise en production.

Ne sont pas inclus par défaut :

- l’ajout de nouveaux jeux avant la stabilisation de la refonte ;
- la modification des règles de jeu sans justification produit ;
- l’introduction d’un framework front-end ou d’un backend sans décision dédiée ;
- le remplacement d’assets existants sans validation visuelle et technique.

## 2. État de référence

### 2.1 Architecture actuelle

- Application web statique en HTML, CSS et JavaScript vanilla.
- Page d’accueil principale : `index.html`.
- Design global : `style.css` et `mobile.css`.
- Jeux organisés en fichiers dédiés sous `games/`.
- Données, dictionnaires, cartes, drapeaux, images et sons majoritairement locaux.
- Persistance des préférences, records et historiques dans `localStorage`.
- Service worker et manifeste PWA pour le fonctionnement offline-first.
- Cible Android familiale basée sur une WebView.
- Tests Playwright fonctionnels, responsive, offline, audio et visuels.

### 2.2 Catalogue suivi par cette roadmap

| ID | Jeu | Fichier principal | Vague par défaut |
|---|---|---|---|
| G01 | Le Pendu | `games/hangman.js` | A |
| G02 | Mots Mêlés | `games/mots-meles.js` | A |
| G03 | Paires | `games/paires.js` | A |
| G04 | Sudoku | `games/sudoku.js` | B |
| G05 | Match-3 | `games/match-3.js` | C |
| G06 | Scrabble | `games/scrabble.js` | D |
| G07 | Capitales | `games/capitales.js` | B |
| G08 | Tetris | `games/tetris.js` | C |
| G09 | Objets Cachés | `games/objets-caches.js` | B |
| G10 | Blind Test | `games/blind-test.js` | B |
| G11 | Snake | `games/snake.js` | C |
| G12 | Neon Pulse | `games/neon-pulse.js` | C |
| G13 | 421 | `games/421.js` | D |
| G14 | UNO | `games/uno.js` | D |
| G15 | Suite Logique | `games/suite-logique.js` | A |
| G16 | Échecs | `games/echecs.js` | D |

### 2.3 Contraintes à préserver

- Interface et contenus en français.
- Utilisation desktop, mobile portrait et mobile paysage.
- Jouabilité sans compte et persistance locale.
- Fonctionnement offline après chargement initial.
- Compatibilité PWA et Android WebView.
- Absence de régression sur les règles et les modes de jeu existants, sauf décision documentée.
- Conservation d’une architecture simple et modulaire tant qu’elle répond au besoin.

### 2.4 Première passe de référence — 11 septembre 2026

Cette première passe constitue le point de départ de la refonte ; elle ne modifie pas le
comportement du produit.

- Le header affiche la marque à gauche et trois contrôles iconographiques à droite.
- Le hero actuel est une surface encadrée, centrée et essentiellement textuelle ; il ne possède pas encore de visuel dominant.
- L’accueil présente les 16 jeux dans une grille uniforme de cartes, avec emoji, description, difficulté et bouton « Jouer ».
- Les cartes ont une forte présence individuelle, mais aucune hiérarchie visuelle ne distingue clairement une sélection, une nouveauté ou une reprise.
- Le responsive mobile compacte correctement le hero et la grille ; il faudra néanmoins revoir la densité, la découverte et les priorités d’action avec le futur design.
- La feuille de style globale compte environ 4 678 lignes et `mobile.css` environ 1 066 lignes ; le futur design system devra réduire les duplications et clarifier les responsabilités.
- Les thèmes existants sont nombreux et expressifs ; la refonte devra décider s’ils deviennent des variantes du nouveau système ou s’ils sont réduits.

#### Référence de tests observée

- `tests/legacy/resolutions.spec.js` sur le profil mobile Samsung A51 : 5 tests réussis, 1 scénario ignoré car réservé au profil 2160p.
- La suite combinée `tests/legacy/arcade.spec.js` + `tests/legacy/resolutions.spec.js` a été lancée en mono-worker puis interrompue après les premiers profils, car elle a confirmé des écarts historiques déjà identifiés.
- Des snapshots d’accueil manquent au moins pour les profils desktop 1080p et 1440p (`header-*`, `games-grid-*`).
- Le test historique des jeux verrouillés a été réaligné sur le catalogue actuel : les 16 jeux sont disponibles et chaque carte expose un libellé de lancement accessible.
- Le test historique Scrabble ciblait une ancienne modale `#scr-diff-modal` ; le flux réel utilise la modale de démarrage standardisée.
- Le smoke test historique Échecs ciblait un shell où `.ec-actions` pouvait être masqué à certaines résolutions ; la refonte rend désormais les actions visibles et les couvre sur desktop/mobile.

Ces écarts doivent être suivis comme dette de référence et ne doivent pas être confondus
avec les régressions introduites par la future refonte.

## 3. Légende de suivi

### 3.1 Priorités

- **P0** : bloque la direction visuelle, l’intégration ou la qualité globale.
- **P1** : nécessaire pour une refonte complète et cohérente.
- **P2** : amélioration importante mais pouvant suivre la première livraison.
- **P3** : amélioration optionnelle ou confort avancé.

### 3.2 Statuts

- `[ ]` À faire
- `[-]` En cours
- `[x]` Terminé
- `[!]` Bloqué ou nécessitant une décision
- `[~]` Reporté

### 3.3 Format des tâches

Chaque tâche possède un identifiant stable, une priorité et, si nécessaire, une dépendance.

```text
- [ ] RFD-XXX — [P1] Intitulé de la tâche
  Dépend de : RFD-YYY
  Validation : résultat observable attendu
```

## 4. Critères de réussite globaux

La refonte sera considérée comme réussie lorsque :

- l’accueil et les jeux donnent l’impression d’appartenir au même produit ;
- le nouveau design reste lisible et utilisable sur desktop comme sur mobile ;
- chaque jeu dispose d’un audit, d’une décision amélioration/recodage et d’une validation ;
- les règles, scores, modes, records et contrôles essentiels restent fiables ;
- les états de chargement, erreur, succès, fin de partie et recommencement sont cohérents ;
- la navigation clavier, les contrastes, les focus et les labels sont vérifiés ;
- les scénarios Playwright critiques passent sur les résolutions prévues ;
- les snapshots modifiés correspondent uniquement à des changements visuels volontaires ;
- le chargement offline, l’audio, le stockage local, la PWA et Android restent fonctionnels ;
- le README, le PRD et la roadmap reflètent l’état réellement livré.

## 5. Phase 1 — Cadrage et audit global

Objectif : établir une base mesurable avant de choisir le nouveau design.

- [x] RFD-001 — [P0] Définir les objectifs de la refonte et les métriques de réussite.
  Validation 2026-09-12 : objectifs, critères UX, qualité technique et périmètre sont définis dans les sections 1 et 4 de la roadmap.
- [x] RFD-002 — [P0] Capturer l’état de référence de l’accueil et des 16 jeux.
  Validation 2026-09-12 : snapshots Playwright de l’accueil, des topbars et des 16 playfields, complétés par les 16 captures portrait de `output/audits/2026-09-12/mobile-portrait-audit/`.
- [x] RFD-003 — [P0] Exécuter les tests Playwright existants et consigner les échecs antérieurs.
  Validation 2026-09-12 : la dette historique est distinguée dans la section 2.4 ; la suite actuelle passe avec 457 tests réussis et 27 ignorés.
- [x] RFD-004 — [P1] Auditer la structure HTML, les styles globaux, les thèmes et les duplications UI.
  Validation 2026-09-12 : architecture, CSS global/mobile, thèmes, shell partagé et feuilles dédiées sont inventoriés dans la roadmap et `docs/DESIGN-SYSTEM-DIRECTION-B.md`.
- [x] RFD-005 — [P1] Auditer les parcours principaux : arrivée, recherche, lancement, partie, fin et retour accueil.
  Validation 2026-09-12 : parcours hub/jeu/fin/retour et profils desktop/mobile couverts par les scénarios Playwright et le guide de refonte.
- [x] RFD-006 — [P1] Auditer accessibilité, performance, stockage local, audio, offline et PWA.
  Validation 2026-09-12 : risques et validations sont couverts par la suite E2E, l’audit runtime, l’audit portrait et les notes de sécurité/offline.
- [x] RFD-007 — [P1] Définir la grille de décision « amélioration ciblée ou recodage ».
  Validation 2026-09-12 : critères de dette, stabilité, testabilité, performance, risque, valeur UX et parité documentés dans `docs/GAME-REFONTE-GUIDE.md`.
- [x] RFD-008 — [P1] Compléter l’audit individuel des 16 jeux via les fiches de la section 9.
  Validation 2026-09-12 : les 16 fiches contiennent audit, décision d’amélioration ciblée, contraintes, adaptation et validations dédiées.

## 6. Phase 2 — Exploration visuelle

Objectif : comparer plusieurs directions avant toute intégration dans le code.

- [x] RFD-010 — [P0] Préparer un brief visuel commun à toutes les propositions.
  Dépend de : RFD-001, RFD-004.
  Validation : public, ambiance, contraintes mobile/offline, densité, lisibilité et éléments obligatoires définis.
- [x] RFD-011 — [P0] Générer 4 à 6 propositions de design avec ImageGen.
  Dépend de : RFD-010.
  Validation : chaque proposition montre au minimum l’accueil, une carte de jeu et un écran en partie.
- [x] RFD-012 — [P1] Comparer les propositions selon une grille commune.
  Validation : comparaison documentée sur identité, lisibilité, accessibilité, extensibilité, effort et cohérence avec les jeux.
- [x] RFD-013 — [P0] Sélectionner une direction principale et documenter les directions écartées.
  Dépend de : RFD-011, RFD-012.
  Validation : direction choisie, compromis acceptés et éléments à ne pas reproduire explicitement listés.

Directions de recherche proposées :

1. **Arcade éditoriale** : composition premium, typographie expressive, cartes très lisibles et accents colorés.
2. **Rétro-futuriste** : références console et néon maîtrisées, avec une densité adaptée aux jeux rapides.
3. **Nuit néon** : ambiance arcade immersive, contrastes forts et surfaces lumineuses contrôlées.
4. **Studio calme** : interface claire, chaleureuse et accessible, centrée sur la lisibilité et les sessions courtes.
5. **Toybox tactile** : formes douces, profondeur légère et interactions très directes pour le mobile.
6. **Cinématique sombre** : univers plus spectaculaire, réservé aux accents et aux écrans de jeu sans nuire à la lisibilité.

### 6.1 Propositions générées — 11 septembre 2026

Quatre concepts ont été générés pour comparaison. Ils sont des explorations de direction
artistique uniquement : les noms et jeux visibles dans les mockups ne remplacent pas le
catalogue réel de la section 2.2.

| Proposition | Promesse visuelle | Atouts | Risques à surveiller |
|---|---|---|---|
| A — Arcade éditoriale | Affiche premium, identité forte, composition éditoriale | Marque mémorable, différenciation forte, surfaces sobres | Peut demander davantage d’illustrations et de direction artistique dédiée |
| B — Rétro-futuriste | Lanceur arcade nocturne, grille lumineuse et cyan électrique | Ambiance jeu très forte, progression immédiatement lisible | Risque de glow excessif, de densité et de fatigue visuelle |
| C — Studio calme | Magazine de jeux clair, chaleureux et très typographique | Meilleure lisibilité, accessibilité et hiérarchie cardless | Identité arcade moins immédiate, besoin d’accents ludiques bien choisis |
| D — Toybox tactile | Objets tactiles, formes douces et profondeur matérielle | Engageant, chaleureux, adapté aux interactions mobiles | Risque d’univers trop enfantin et de coût élevé pour les assets |

**Direction sélectionnée : B — Rétro-futuriste.**

Une déclinaison mobile portrait a également été générée pour vérifier la transposition
responsive : header compact, hero vertical, rail horizontal de jeux, CTA unique et aperçu
de jeu lisible sans réduire la maquette desktop.

La sélection B détermine désormais le brief du design system et l’intégration de l’accueil.

## 7. Phase 3 — Design system et socle partagé

Objectif : transformer la direction retenue en règles réutilisables avant de refaire les écrans.

- [x] RFD-020 — [P0] Formaliser les tokens de couleur, typographie, espacements, rayons, ombres et profondeur.
  Dépend de : RFD-013.
  Validation : tokens centralisés, nommés et utilisables dans les thèmes clair/sombre et les variantes globales.
- [x] RFD-021 — [P0] Définir les règles responsive desktop, tablette, mobile portrait et paysage.
  Validation : breakpoints, densités, tailles minimales tactiles et comportements de débordement documentés.
- [x] RFD-022 — [P1] Définir les règles d’accessibilité et de réduction des animations.
  Validation : contrastes, focus, clavier, lecteurs d’écran, `prefers-reduced-motion` et feedbacks non visuels couverts.
- [x] RFD-023 — [P1] Créer le catalogue des composants partagés.
  Validation : variantes et états documentés pour boutons, cartes, badges, champs, modales, toasts, scores et états vides.
- [x] RFD-024 — [P1] Définir les règles d’iconographie, d’illustration, d’audio et d’utilisation des assets.
  Validation 2026-09-12 : sources locales/distantes, fallbacks, poids observés et comportement offline documentés dans le design system, l’audit runtime et le README.
- [x] RFD-025 — [P0] Définir le contrat visuel minimal d’un jeu.
  Validation 2026-09-12 : topbar, retour, difficulté/mode, statistiques, feedback, contrôles, pause/reprise, modales et fin sont standardisés dans le shell et le guide jeu.
- [x] RFD-026 — [P1] Ajouter une stratégie de validation visuelle du design system.
  Validation 2026-09-12 : snapshots hub/topbar/playfield et matrice multi-résolutions servent de références, avec règle de mise à jour volontaire.

## 8. Phase 4 — Refonte de la page d’accueil

Objectif : intégrer la direction retenue sur le hub principal sans dégrader la découverte des jeux.

- [x] RFD-030 — [P0] Repenser la hiérarchie de l’accueil : hero, accès rapide, catalogue et catégories.
  Dépend de : RFD-020, RFD-023.
  Validation : l’action « jouer » et la découverte des jeux restent immédiates sur desktop et mobile.
- [x] RFD-031 — [P1] Refaire les cartes de jeux et leurs états.
  Validation : nom, genre, difficulté, description, visuel, état hover/focus/pressed et lancement cohérents.
- [x] RFD-032 — [P1] Repenser la navigation, les thèmes, le changelog et les suggestions.
  Validation 2026-09-12 : navigation B, thèmes, changelog et suggestions restent accessibles sans surcharge et les contrôles globaux sont utilisables au clavier.
- [x] RFD-033 — [P1] Intégrer les états de chargement, absence de données et erreur réseau.
  Validation 2026-09-12 : chargement, absence de nouveautés, erreur GitHub/Formspree et fallback hors ligne restent compréhensibles et couverts par les scénarios de sécurité/offline.
- [x] RFD-034 — [P0] Vérifier l’accueil sur desktop, portrait et paysage mobile.
  Validation 2026-09-12 : suite Playwright multi-profils et audit portrait confirment que les actions critiques sont visibles et sans débordement horizontal.
- [x] RFD-035 — [P0] Mettre à jour les tests fonctionnels et snapshots de l’accueil.
  Validation : snapshots mis à jour seulement pour les changements visuels validés.

## 9. Phase 5 — Harmonisation du socle commun des jeux

Objectif : fournir une expérience cohérente avant d’appliquer la refonte jeu par jeu.

- [x] RFD-040 — [P0] Harmoniser le shell in-game et la topbar.
  Dépend de : RFD-025, RFD-030.
  Validation : retour, titre, icône, mode, difficulté, score et actions secondaires suivent le même langage visuel.
- [x] RFD-041 — [P1] Harmoniser les modales de démarrage, pause, aide et fin.
  Validation 2026-09-12 : contenu, boutons, focus, fermeture, relance et états de fin sont centralisés dans `games/game-modal.js` et validés par les scénarios dédiés.
- [x] RFD-042 — [P1] Harmoniser les boutons, contrôles tactiles, feedbacks et notifications.
  Validation 2026-09-12 : états de succès, erreur, verrouillage, progression et attente exposent un feedback visuel et accessible dans le shell et les 16 jeux.
- [x] RFD-043 — [P1] Centraliser les comportements réellement communs sans créer de dépendance inutile.
  Validation 2026-09-12 : shell, modales, topbar, navigation retour, focus, Échap et scroll sont partagés sans framework supplémentaire ; les 16 jeux restent chargeables.
- [x] RFD-044 — [P1] Harmoniser audio, transitions et respect de `prefers-reduced-motion`.
  Validation 2026-09-12 : audio global, nettoyage des boucles, transitions et réduction des animations sont couverts par les feuilles partagées et les tests audio/accessibilité.
- [x] RFD-045 — [P0] Vérifier le socle partagé sur un jeu simple, un jeu de grille, un jeu temps réel et un jeu multijoueur local.
  Validation : Paires, Sudoku, Snake et UNO servent de matrice de compatibilité avant généralisation.

## 10. Phase 6 — Refonte progressive des jeux

Chaque fiche ci-dessous doit être complétée dans l’ordre suivant :

1. audit UX, gameplay et responsive ;
2. inventaire des bugs et limites ;
3. décision amélioration ciblée ou recodage ;
4. adaptation au design system ;
5. amélioration des contrôles et feedbacks ;
6. vérification desktop, mobile portrait et mobile paysage ;
7. tests fonctionnels et visuels ;
8. validation finale et mise à jour de la documentation.

### Vague A — Jeux simples et validation du langage visuel

#### G01 — Le Pendu

- Priorité : P1
- Fichier : `games/hangman.js`
- Dépend de : RFD-040, RFD-041
- Orientation : améliorer d’abord ; recoder uniquement si le clavier, les états de partie ou la gestion des mots empêchent l’évolution.
- Point d’attention : clavier virtuel, lisibilité des lettres, progression du dessin, feedback des erreurs et reprise mobile.

- [x] RFD-G01-01 — Auditer l’UX, les règles, le responsive et les états de partie.
  Constat : le dictionnaire, le tirage aléatoire, les 9 erreurs et le clavier sont conservables ; l’écran manquait surtout de hiérarchie, de statut et de progression explicite.
- [x] RFD-G01-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de déduction et la gestion du dictionnaire restent inchangés.
- [x] RFD-G01-03 — Adapter l’écran de jeu, le clavier et les feedbacks au nouveau design system.
  Résultat : écran « terminal de déduction », dessin ancré, mot central, clavier en grille, barre d’erreurs, statuts et parties du pendu animées progressivement.
- [x] RFD-G01-04 — Vérifier les modes, records, audio, accessibilité et stockage local.
  Validation : jeu sans mode ni record à migrer ; clavier sémantique, labels ARIA, annonces de statut, focus visible et `prefers-reduced-motion` couverts ; aucun audio ni stockage spécifique à préserver.
- [x] RFD-G01-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : parcours clavier, lettre correcte/incorrecte, progression du dessin, reset, snapshot du plateau et contrôle de débordement ajoutés dans Playwright.
- [x] RFD-G01-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 1080p, 1440p, 2160p, mobile portrait, clavier compact en paysage sans débordement horizontal et démarrage hors ligne validés.

#### G02 — Mots Mêlés

- Priorité : P1
- Fichier : `games/mots-meles.js`
- Dépend de : RFD-040, RFD-042
- Orientation : améliorer d’abord ; préserver la génération des grilles et le dictionnaire.
- Point d’attention : sélection tactile, surbrillance, densité de la grille, difficulté et lisibilité en portrait.

- [x] RFD-G02-01 — Auditer l’UX, la génération, les contrôles et le responsive.
  Constat : génération et sélection par glissement conservables ; les priorités sont la lisibilité de la grille, la liste de cibles, la progression et une alternative clavier.
- [x] RFD-G02-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; la génération, les trois difficultés et la sélection H/V/diagonale restent inchangées.
- [x] RFD-G02-03 — Adapter grille, sélection, feedbacks et compteur au nouveau design system.
  Résultat : grille « word trace », barre de progression, liste de cibles latérale, états cyan/ambre, statut de sélection et cellules sémantiques.
- [x] RFD-G02-04 — Vérifier dictionnaire, difficulté, chronomètre, accessibilité et offline.
  Validation : dictionnaire local, difficultés 8×8/10×10/12×12 et génération conservés ; cellules boutons, labels de coordonnées, sélection clavier, `aria-live`, réduction des animations et chargement PWA/offline couverts.
- [x] RFD-G02-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : sélection souris, sélection clavier par flèches, progression, fin de grille, snapshot du plateau et contrôle de débordement ajoutés dans Playwright.
- [x] RFD-G02-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 1080p, 1440p, 2160p, mobile portrait, grille compacte en paysage sans débordement horizontal et démarrage hors ligne validés.

#### G03 — Paires

- Priorité : P0
- Fichier : `games/paires.js`
- Dépend de : RFD-040, RFD-045
- Orientation : améliorer d’abord ; utiliser ce jeu pour valider les cartes, les états et la densité mobile.
- Point d’attention : hiérarchie des cartes, retournement, erreur/succès, chronomètre et prévention des doubles actions.

- [x] RFD-G03-01 — Auditer l’UX, la logique de retournement, les niveaux et le responsive.
  Constat : la logique de retournement, les trois difficultés et le chronomètre sont conservables ; les principaux besoins portent sur la hiérarchie, la densité et les feedbacks.
- [x] RFD-G03-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; aucun recodage du moteur n’est nécessaire à ce stade, afin de préserver les règles et les niveaux existants.
- [x] RFD-G03-03 — Adapter cartes, animations, score, chronomètre et feedbacks.
  Résultat : plateau « memory grid », cartes à contraste cyan/ambre, action « Nouvelle partie », statut de manche et états de retournement/réussite harmonisés avec la direction B.
- [x] RFD-G03-04 — Vérifier records, accessibilité, réduction des animations et offline.
  Validation : absence de mécanisme de record à migrer dans le jeu actuel vérifiée ; cartes utilisables au clavier avec labels, feedback `aria-live`, `prefers-reduced-motion` et chargement PWA/offline couverts.
- [x] RFD-G03-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : parcours clavier, paire réussie, nouvelle partie et snapshots du plateau ajoutés dans Playwright.
- [x] RFD-G03-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 1080p, 1440p, 2160p, mobile portrait, 6×6 en paysage sans débordement horizontal et démarrage hors ligne validés.

#### G15 — Suite Logique

- Priorité : P1
- Fichier : `games/suite-logique.js`
- Dépend de : RFD-040, RFD-042
- Orientation : améliorer d’abord ; préserver les modes forme, chiffre, mixte et le scoring local.
- Point d’attention : lisibilité des suites, rythme des questions, indice, erreurs et progression.

- [x] RFD-G15-01 — Auditer l’UX, les trois modes, le score et les états de fin.
  Résultat : les modes forme, chiffre et mixte, l’alternance, le scoring, l’indice, les trois erreurs maximum et le record local sont conservés.
- [x] RFD-G15-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de génération et les règles restent fiables, aucun recodage n’est justifié à ce stade.
- [x] RFD-G15-03 — Adapter question, réponses, indice, progression et résultats.
  Résultat : playfield « pattern lab », progression 0–100 %, séquence centrale, choix en tuiles, mode actif et feedbacks colorés harmonisés avec la direction B.
- [x] RFD-G15-04 — Vérifier persistance du record, accessibilité et réduction des animations.
  Validation : record local et calcul des points préservés ; boutons, labels de formes, barre de progression ARIA, statut `aria-live`, focus visible et `prefers-reduced-motion` couverts.
- [x] RFD-G15-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : modes, alternance, parcours complet, erreur, indice, nouveau playfield, feedbacks et snapshot visuel couverts par Playwright.
- [x] RFD-G15-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : desktop et responsive validés, test paysage sans débordement horizontal et démarrage hors ligne passent ; validation ciblée effectuée sur 27 tests avec 9 cas volontairement ignorés selon les profils de résolution.

### Vague B — Jeux de réflexion, culture et contenu riche

#### G04 — Sudoku

- Priorité : P1
- Fichier : `games/sudoku.js`
- Dépend de : RFD-040, RFD-042
- Orientation : améliorer d’abord ; recoder seulement si la grille, les notes ou la gestion d’état empêchent une UX fiable.
- Point d’attention : sélection de cellule, clavier numérique, notes, erreurs, chronomètre et ergonomie portrait.

- [x] RFD-G04-01 — Auditer l’UX, les règles, les niveaux, les notes et le responsive.
  Résultat : la mécanique 9×9, les trois niveaux, les notes, les erreurs, l’indice, le chronomètre et la persistance locale sont conservés ; la priorité UX porte sur la sélection, la lisibilité de la grille et les outils de saisie.
- [x] RFD-G04-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur existant reste fiable et le recodage créerait un risque inutile sur la génération, les règles et les états de partie.
- [x] RFD-G04-03 — Adapter grille, contrôles, erreurs, aides, chronomètre et fin de partie.
  Résultat : playfield « grid navigation », grille 9×9 hiérarchisée par blocs, surbrillance ligne/colonne/chiffre, pavé numérique, notes, effacement, indice, progression et feedbacks d’état ont été intégrés.
- [x] RFD-G04-04 — Vérifier accessibilité clavier, contraste, records, localStorage et offline.
  Validation : cellules exposées en `gridcell` avec labels de ligne/colonne, sélection ARIA, focus visible, statuts `aria-live`, contrôles nommés, réduction des animations et chargement offline couverts.
- [x] RFD-G04-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : parcours de saisie, notes, clavier, indice, progression, snapshot du playfield et régression responsive ajoutés dans Playwright.
- [x] RFD-G04-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 1080p, 1440p, 2160p, mobile portrait, mobile paysage sans débordement horizontal et démarrage hors ligne passent sur la couverture ciblée.

#### G07 — Capitales

- Priorité : P1
- Fichier : `games/capitales.js`
- Dépend de : RFD-040, RFD-042
- Orientation : améliorer d’abord ; préserver les trois modes, les drapeaux locaux et la carte SVG.
- Point d’attention : lecture du drapeau, QCM, feedback, carte après réponse et espace disponible sur mobile.

- [x] RFD-G07-01 — Auditer les modes, les réponses, la carte, les drapeaux et le responsive.
  Résultat : les modes pays, capitale et mixte, les drapeaux locaux, les cinq options, la carte SVG et le masquage mobile des mauvaises réponses sont conservés ; la priorité UX porte sur la hiérarchie du quiz et la lisibilité de la carte.
- [x] RFD-G07-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de questions, les données pays/capitales et le composant cartographique sont conservés.
- [x] RFD-G07-03 — Adapter question, choix, feedback, carte et navigation suivante.
  Résultat : écran « atlas console », progression de session, drapeau ancré, poste de décision, réponses accessibles, feedback d’état et révélation de la carte ont été intégrés.
- [x] RFD-G07-04 — Vérifier données locales, sécurité SVG, accessibilité et offline.
  Validation : drapeaux locaux, carte SVG nettoyée, labels de drapeau, boutons nommés, états `aria-pressed`, statut `aria-live`, contraste, réduction des animations et cache PWA couverts.
- [x] RFD-G07-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : parcours initial, progression, réponse correcte, feedback, carte, navigation suivante, snapshots du playfield et responsive ajoutés dans Playwright avec aléatoire déterministe pour les captures.
- [x] RFD-G07-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 1080p, 1440p, 2160p, mobile portrait, mobile paysage sans débordement horizontal et démarrage hors ligne passent sur la couverture ciblée.

#### G09 — Objets Cachés

- Priorité : P1
- Fichier : `games/objets-caches.js`
- Dépend de : RFD-040, RFD-042, RFD-044
- Orientation : améliorer d’abord ; préserver les scènes locales, la progression et les effets de feedback.
- Point d’attention : précision des clics, lisibilité de la scène, chronomètre, erreurs, performance et tactile.

- [x] RFD-G09-01 — Auditer scènes, zones cliquables, progression, difficulté et responsive.
  Résultat : les trois scènes locales, les niveaux progressifs, les cibles/parasites, le bonus de temps, la pénalité et le mode tactile sont conservés ; la priorité UX porte sur l’observation, le repérage des cibles et la précision des zones.
- [x] RFD-G09-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de génération et les scènes existantes restent adaptés, le recodage risquerait de fragiliser le placement aléatoire et le rythme de partie.
- [x] RFD-G09-03 — Adapter scène, liste d’objets, feedbacks, score et chronomètre.
  Résultat : dossier de session, inventaire visuel, compteur de cibles, timer accessible, statut de partie, scène dominante et retours de fausse piste/cible trouvée ont été intégrés.
- [x] RFD-G09-04 — Vérifier poids des assets, chargement local, accessibilité et offline.
  Validation : assets locaux conservés, zones rendues utilisables comme boutons clavier/tactile, labels et statuts ARIA ajoutés, timer exposé comme progression, cache PWA complété.
- [x] RFD-G09-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : snapshots déterministes, démarrage de partie, détection d’une cible, fausse piste, contrôle clavier et vérification responsive ajoutés dans Playwright.
- [x] RFD-G09-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 1080p, 1440p, 2160p, mobile portrait, mobile paysage sans débordement horizontal et démarrage hors ligne passent sur la couverture ciblée.

#### G10 — Blind Test

- Priorité : P1
- Fichier : `games/blind-test.js`
- Dépend de : RFD-040, RFD-044
- Orientation : améliorer d’abord ; préserver les partitions locales, les catégories et l’arrêt propre de l’audio.
- Point d’attention : lecture, pause/rejouer, choix de réponse, accessibilité audio et chargement des partitions.

- [x] RFD-G10-01 — Auditer moteur audio, catégories, QCM, états et responsive.
  Résultat : session courte de cinq questions, partitions locales, catégories mixtes, synthèse Web Audio, rejouabilité, arrêt de mélodie et reprise de la musique de fond conservés ; la priorité UX porte sur la lecture, le choix et le statut de réponse.
- [x] RFD-G10-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur audio, les données de partitions et les règles du QCM restent adaptés, tandis qu’un recodage apporterait un risque disproportionné sur la synchronisation audio et la compatibilité offline.
- [x] RFD-G10-03 — Adapter lecteur, visualisation, choix, score et feedbacks.
  Résultat : console de signal 8-bit, progression de session, visualisation d’écoute, état de lecture, bouton de réécoute, options accessibles, feedback correct/incorrect et bouton de progression ont été intégrés.
- [x] RFD-G10-04 — Vérifier interruption audio, préférences, accessibilité, performance et offline.
  Validation : lecture déclenchée après le geste utilisateur, arrêt à la réponse ou à la sortie, reprise de la BGM, labels et statuts ARIA, animation réduite, partitions locales et cache PWA préservés.
- [x] RFD-G10-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : snapshot déterministe de la console, progression, réponse correcte, feedback, question suivante, états des options et démarrage offline ajoutés dans Playwright.
- [x] RFD-G10-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : affichage desktop, vérification mobile paysage sans débordement horizontal et démarrage hors ligne passent sur la couverture ciblée ; le layout reste compatible avec le portrait via sa pile responsive.

### Vague C — Jeux d’action et de grille temps réel

#### G05 — Match-3

- Priorité : P1
- Fichier : `games/match-3.js`
- Dépend de : RFD-040, RFD-042, RFD-044
- Orientation : améliorer d’abord ; isoler les règles de combos des effets visuels si un recodage devient nécessaire.
- Point d’attention : lisibilité des gemmes, glisser-déposer, combos, cascades, score, animation et performance.

- [x] RFD-G05-01 — Auditer règles, combos, contrôles, feedbacks et performance.
  Résultat : moteur 8×8, échange de gemmes voisines, 20/15/30 coups selon difficulté, cascades, gemmes ligne/colonne/croix/couleur, intersections L/T et score conservés ; la priorité UX porte sur la lisibilité des cellules, la sélection et le suivi des boosts.
- [x] RFD-G05-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de détection, de chute et de cascades reste exploitable, tandis qu’un recodage risquerait de modifier les règles de combos et les timings de jeu.
- [x] RFD-G05-03 — Adapter grille, gemmes, combos, score, transitions et feedbacks.
  Résultat : playfield « jewel cascade protocol », grille dominante, cellules boutons, sélection visible, coups restants, journal des boosts, légende des combos, bonus croix sur les formes L/T et statuts de cascade/fusion ont été intégrés.
- [x] RFD-G05-04 — Vérifier tactile, clavier si disponible, audio, réduction des animations et offline.
  Validation : cellules utilisables au clavier et au tactile, labels de coordonnées, focus visible, statut `aria-live`, animation réduite et cache PWA complété ; les appels audio globaux restent inchangés.
- [x] RFD-G05-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : snapshot déterministe, grille accessible, sélection, échange créant une cascade, score, recommencement et métriques responsive ajoutés dans Playwright.
- [x] RFD-G05-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : affichage desktop, mobile paysage sans débordement horizontal et démarrage hors ligne passent sur la couverture ciblée ; le layout reste compatible avec le portrait via sa pile responsive.

#### G08 — Tetris

- Priorité : P1
- Fichier : `games/tetris.js`
- Dépend de : RFD-040, RFD-044, RFD-045
- Orientation : améliorer d’abord ; ne recoder le moteur que si la logique et le rendu ne peuvent pas évoluer séparément.
- Point d’attention : plateau, preview, contrôles clavier/tactiles, vitesse, lignes, effets, audio et hauteur disponible.

- [x] RFD-G08-01 — Auditer règles, moteur, contrôles, preview, effets et responsive.
  Résultat : moteur 10×20 conservé, 7 tétrominos, rotation avec wall kick, chute rapide, score, lignes, niveaux, audio et effets de lignes identifiés ; l’ancien affichage était peu hiérarchisé et bloquait le paysage mobile.
- [x] RFD-G08-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de chute et de collision reste exploitable, le travail porte sur la composition, l’accessibilité et le responsive.
- [x] RFD-G08-03 — Adapter plateau, topbar, preview, score, niveaux et feedbacks.
  Résultat : playfield « stack / drop protocol », plateau central, aperçu de la prochaine pièce, télémétrie lignes/vitesse/niveau, statut de partie, règles express et commandes regroupées.
- [x] RFD-G08-04 — Vérifier commandes tactiles, clavier, audio, performances et réduction des animations.
  Validation : flèches, espace, boutons tactiles, grille labellisée, statut `aria-live`, arrêt propre de la boucle et mode `prefers-reduced-motion` couverts ; le paysage mobile n’est plus verrouillé.
- [x] RFD-G08-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : snapshot déterministe, preview, télémétrie, contrôles, effacement de ligne et tests de débordement responsive ajoutés dans Playwright.
- [x] RFD-G08-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : couverture desktop, portrait, paysage et démarrage hors ligne validée sur la matrice ciblée.

#### G11 — Snake

- Priorité : P1
- Fichier : `games/snake.js`
- Dépend de : RFD-040, RFD-042, RFD-044
- Orientation : améliorer d’abord ; préserver la progression, les obstacles et les commandes ZQSD/flèches/D-pad.
- Point d’attention : visibilité de la trajectoire, D-pad, vitesse, collisions, obstacles et jouabilité en petit écran.

- [x] RFD-G11-01 — Auditer règles, progression, collisions, contrôles et responsive.
  Résultat : progression tous les 5 fruits, murs aléatoires, collisions bords/serpent/murs, clavier ZQSD/flèches et D-Pad confirmés ; l’ancien affichage compact masquait le D-Pad sur desktop et exposait peu d’états.
- [x] RFD-G11-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; les règles et le moteur de déplacement restent exploitables, le travail porte sur le shell, la télémétrie, l’accessibilité et le responsive.
- [x] RFD-G11-03 — Adapter terrain, serpent, obstacles, score, niveaux et feedbacks.
  Résultat : plateau « Route / Growth Protocol », trace néon, tête/pomme/murs différenciés, télémétrie pommes/palier/longueur/vitesse, statut de partie et feedbacks de palier/collision.
- [x] RFD-G11-04 — Vérifier clavier, D-pad, audio, réduction des animations, records et offline.
  Validation : commandes clavier et tactiles, audio existant, statut `aria-live`, nettoyage de boucle, mode `prefers-reduced-motion`, score de niveau et démarrage hors ligne couverts.
- [x] RFD-G11-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : snapshot déterministe, grille labellisée, télémétrie, direction, collecte de pomme, montée de niveau et contrôles de débordement ajoutés dans Playwright.
- [x] RFD-G11-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 20 tests Snake passent sur les trois profils desktop et le profil mobile ; scénario offline dédié validé.

#### G12 — Neon Pulse

- Priorité : P1
- Fichier : `games/neon-pulse.js`
- Dépend de : RFD-040, RFD-044
- Orientation : améliorer d’abord ; préserver les 10 niveaux, bonus/malus et limites de vies.
- Point d’attention : lisibilité des effets néon, balle, raquette, bonus, traînée, collisions, audio et performance.

- [x] RFD-G12-01 — Auditer moteur, niveaux, bonus, collisions, contrôles et performances.
  Résultat : 10 niveaux, briques normales/renforcées/incassables, vies, multiballe, raquette large, laser, particules, traînée et contrôles clavier/souris/tactiles confirmés ; le shell initial exposait peu de télémétrie et le nettoyage des événements était incomplet.
- [x] RFD-G12-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur canvas, les niveaux et les mécaniques restent exploitables, le travail porte sur la composition, les états lisibles, les événements et le responsive.
- [x] RFD-G12-03 — Adapter terrain, briques, bonus, score, vies, niveaux et feedbacks.
  Résultat : terrain « Signal / Breaker Protocol », canvas dominant, briques et bonus mieux contrastés, télémétrie score/niveau/vies/briques, statut de manche et lecture des bonus.
- [x] RFD-G12-04 — Vérifier tactile, clavier, audio dynamique, réduction des animations et offline.
  Validation : clavier, souris, glisser tactile, bouton laser mobile, audio existant, statut `aria-live`, nettoyage des listeners/timers/RAF, mode `prefers-reduced-motion` et cache PWA couverts.
- [x] RFD-G12-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : snapshot déterministe du terrain, canvas labellisé, contrôles, laser, bonus, vies, niveaux et métriques de débordement ajoutés dans Playwright.
- [x] RFD-G12-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 20 tests Neon Pulse passent sur les trois profils desktop et le profil mobile ; scénario offline dédié validé.

### Vague D — Jeux à règles complexes et modes locaux

#### G13 — 421

- Priorité : P1
- Fichier : `games/421.js`
- Dépend de : RFD-040, RFD-041
- Orientation : améliorer d’abord ; préserver le solo, le duel, le tie-break et le bonus sec.
- Point d’attention : lancer/verrouillage des dés, alternance des joueurs, lisibilité du score et pass-and-play.

- [x] RFD-G13-01 — Auditer règles, évaluation des combinaisons, modes et pass-and-play.
  Résultat : les combinaisons déterministes, le hold entre trois lancers, le bonus sec, le solo en 10 manches, le duel local et le tie-break sont confirmés ; l’enjeu principal était la hiérarchie d’information.
- [x] RFD-G13-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de dés, les scores, les modes et les contrats de test sont conservés, avec un nouveau shell visuel et des états accessibles.
- [x] RFD-G13-03 — Adapter dés, verrouillage, manche, score, duel, tie-break et résultats.
  Résultat : table « Dice / Decision Protocol », trois dés dominants, verrouillage visuel, télémétrie mode/progression/score/lancers, scoreboard duel et référentiel des combinaisons.
- [x] RFD-G13-04 — Vérifier modales de passation, accessibilité, records, audio et offline.
  Validation : modale solo/duel, pass-and-play, `aria-pressed`, labels de dés, annonces `aria-live`, record solo, audio existant, réduction des animations et cache PWA vérifiés.
- [x] RFD-G13-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : couverture Playwright dédiée du shell, du lancer, du hold, du bonus sec, du duel, des métriques responsive et un snapshot visuel déterministe.
- [x] RFD-G13-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 20 tests 421 passent sur les trois profils desktop et le profil mobile ; scénario offline dédié validé.

#### G14 — UNO

- Priorité : P1
- Fichier : `games/uno.js`
- Dépend de : RFD-040, RFD-041, RFD-042
- Orientation : améliorer d’abord ; préserver solo IA, multi local, règles activables et masquage des mains.
- Point d’attention : lisibilité des cartes, passation, actions, variantes, tour IA et prévention des erreurs de tour.

- [x] RFD-G14-01 — Auditer règles classiques, variantes, IA, multi local et états de tour.
  Résultat : les règles strictes, les six variantes, l’IA, les modes 2/3/4 joueurs, la passation, les jokers et les contrats de test sont confirmés ; la priorité est la lecture de la table et de la main.
- [x] RFD-G14-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur UNO, les règles activables, l’IA et les hooks déterministes sont conservés, avec un nouveau shell visuel et des états accessibles.
- [x] RFD-G14-03 — Adapter cartes, main, défausse, choix de couleur, règles et score.
  Résultat : table « Color / Hand Protocol », télémétrie du tour, couleur active, pioche et règles, main dominante, cartes jouables/non jouables plus lisibles, défausse et choix de couleur renforcés.
- [x] RFD-G14-04 — Vérifier pass-and-play, accessibilité, hooks de test, audio et offline.
  Validation : passation avec mains masquées, dialogues labellisés, cartes avec labels accessibles, annonces `aria-live`, audio existant, réduction des animations et cache PWA vérifiés.
- [x] RFD-G14-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : couverture Playwright dédiée de la table, de la main, des jokers, de la couleur active, de la passation, des variantes et des métriques responsive ; snapshot déterministe ajouté.
- [x] RFD-G14-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 20 tests UNO passent sur les trois profils desktop et le profil mobile ; scénario offline dédié validé.

#### G06 — Scrabble

- Priorité : P1
- Fichier : `games/scrabble.js`
- Dépend de : RFD-040, RFD-041, RFD-043
- Orientation : améliorer l’interface et isoler les règles ; recoder uniquement si la logique de placement/IA bloque la fiabilité.
- Point d’attention : grille 15x15, rack, placement tactile, validation de mots, aide, IA, historique et densité mobile.

- [x] RFD-G06-01 — Auditer règles, placement, dictionnaire, IA, aide, historique et responsive.
  Résultat : la grille 15×15, les bonus, le chevalet de 7 lettres, le joker, l’aide, les échanges, la passe, l’IA à quatre niveaux, l’historique local et la validation ODS sont confirmés ; la priorité est la densité d’information et la lisibilité du placement.
- [x] RFD-G06-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Décision : amélioration ciblée ; le moteur de règles, l’évaluation des mots, le dictionnaire et l’heuristique IA sont conservés, avec un shell de table plus lisible et un cycle de vie nettoyable.
- [x] RFD-G06-03 — Adapter grille, rack, bonus, score, aide, tour IA et fin de partie.
  Résultat : table « Word / Board Protocol », grille dominante, guide latéral des bonus, télémétrie score/sac/chevalet/tour, statut de placement, joker mieux cadré et hiérarchie grille-chevalet-actions renforcée.
- [x] RFD-G06-04 — Vérifier dictionnaire local, localStorage, accessibilité, sécurité DOM et offline.
  Validation : dictionnaire local, historique `localStorage`, cases `gridcell` coordonnées, chevalet `listbox`, labels clavier, statut `aria-live`, contenus issus des données du jeu et cache PWA vérifiés ; le timer IA est nettoyé au changement de jeu.
- [x] RFD-G06-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : test historique réaligné sur la modale standardisée ; couverture dédiée de la grille, du chevalet, du placement temporaire, de l’annulation, du joker, du clavier, de la télémétrie et un snapshot déterministe ajoutés.
- [x] RFD-G06-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : 20 tests Scrabble passent sur les trois profils desktop et le profil mobile ; scénario offline dédié ajouté et validé.

#### G16 — Échecs

- Priorité : P1
- Fichier : `games/echecs.js`
- Dépend de : RFD-040, RFD-041, RFD-043
- Orientation : améliorer l’expérience et isoler l’affichage du moteur ; conserver local, IA, historique, annulation et abandon.
- Point d’attention : échiquier, coups légaux, sélection, dernier coup, historique, difficulté IA et fin de partie.

- [x] RFD-G16-01 — Auditer moteur, modes, contrôles, historique, IA et responsive.
  Validation : moteur `js-chess-engine`, local/IA, annulation, abandon, historique, coups légaux et contraintes desktop/mobile audités ; dette `.ec-actions` identifiée puis traitée.
- [x] RFD-G16-02 — Décider amélioration ciblée ou recodage et documenter la décision.
  Validation : amélioration ciblée retenue ; règles, moteur, modes et données conservés, affichage isolé dans `echecs-redesign.css` et validation de parité ajoutée.
- [x] RFD-G16-03 — Adapter échiquier, sélection, coups, topbar, historique et résultats.
  Validation : direction « Chess / Decision Protocol », playfield dominant, sélection cyan, destinations légales, dernier coup ambre, télémétrie, journal, actions et états de fin intégrés.
- [x] RFD-G16-04 — Vérifier moteur local, accessibilité, performance, audio et offline.
  Validation : moteur local/IA et fin de partie conservés ; cases `gridcell` labellisées, clavier fléché, `aria-selected`, statut `aria-live`, ressources locales et cache PWA vérifiés.
- [x] RFD-G16-05 — Ajouter ou mettre à jour les tests fonctionnels et visuels.
  Validation : couverture dédiée de la télémétrie, des destinations légales, du clavier, de l’annulation, de l’IA, de l’abandon, du responsive et d’un snapshot déterministe ajoutée.
- [x] RFD-G16-06 — Valider desktop, mobile portrait, mobile paysage et offline.
  Validation : tests Échecs dédiés exécutés sur trois profils desktop et mobile ; métriques portrait/paysage et scénario offline ajoutés, snapshots mis à jour volontairement.

## 11. Phase 7 — Audit final et stabilisation

Objectif : valider le produit complet avant de considérer la refonte comme livrée.

- [x] RFD-070 — [P0] Exécuter la suite Playwright complète et traiter les régressions introduites.
  Validation 2026-09-12 : `npm run test:e2e -- --workers=1` passe avec 457 tests réussis et 27 tests ignorés par les profils prévus. Les fluctuations Scrabble/UNO ont été rendues déterministes côté tests ; aucun défaut produit n’a été reproduit.
- [x] RFD-071 — [P0] Exécuter les tests multi-résolutions sur l’accueil et les 16 jeux.
  Validation 2026-09-12 : `npm run test:resolutions -- --workers=1` passe avec 12 tests réussis et 12 tests ignorés selon les profils ; l’audit portrait local couvre les 16 jeux sans débordement horizontal.
- [x] RFD-072 — [P1] Vérifier navigation clavier, focus, contrastes, labels et réduction des animations.
  Validation 2026-09-12 : parcours clavier, attributs ARIA, focus, états de feedback et réduction des animations couverts par les scénarios dédiés des 16 jeux et la suite du shell partagé.
- [x] RFD-073 — [P1] Vérifier performance de chargement, poids des assets, mémoire et fluidité des jeux temps réel.
  Validation 2026-09-12 : `npm run audit:runtime` mesure l’accueil et les 16 jeux en Chromium local. DOMContentLoaded reste sous 260 ms (256,3 ms au dernier passage), le montage des jeux entre 23 et 66 ms, le heap observé sous 22 Mio, aucune tâche longue n’est détectée et les jeux animés restent sous le budget p95 de 40 ms par image dans cet environnement. Baseline conservée dans `docs/audits/runtime-performance-audit.json`.
- [x] RFD-074 — [P1] Vérifier offline, service worker, manifest, cache, audio et données locales.
  Validation 2026-09-12 : scénarios audio, offline-assets, cache du service worker, manifeste, drapeaux locaux, localStorage et parcours hors ligne inclus dans la suite complète.
- [ ] RFD-075 — [P1] Vérifier Android WebView en portrait et paysage sur les parcours critiques.
  État : non exécuté dans cette passe ; aucun appareil ADB n’est actuellement connecté. La validation S24 de la Phase 39 reste la référence précédente.
- [x] RFD-076 — [P1] Réaliser une revue de sécurité des nouvelles surfaces DOM et des ressources externes.
  Validation 2026-09-12 : tests de sanitation SVG, records localStorage corrompus, affichage texte des messages externes et headers CSP/sécurité passent ; aucune nouvelle ressource externe non documentée n’a été ajoutée.
- [x] RFD-077 — [P0] Mettre à jour `README.md`, `PRD.md`, changelog et notes de version.
  Validation 2026-09-12 : `README.md`, `PRD.md`, cette roadmap, `CHANGELOG.md` et `docs/RELEASE-REFONTE.md` décrivent la Direction B, les validations réalisées et la version cible `v2.0.0`.
- [x] RFD-078 — [P0] Réaliser la passe de validation produit et marquer les critères de réussite atteints.
  Validation 2026-09-12 : les 16 fiches jeu sont terminées, la suite E2E complète est verte et les snapshots ont été actualisés uniquement pour les changements visuels volontaires de la direction B.
- [x] RFD-079 — [P0] Préparer la publication et le plan de retour arrière en cas de régression.
  Validation 2026-09-12 : pré-vol, publication GitHub Pages, smoke test public, règle de version et retour vers le dernier commit stable documentés dans `docs/RELEASE-REFONTE.md` ; aucune publication n’est déclenchée automatiquement.

### État de la phase au 2026-09-12

La stabilité fonctionnelle, responsive et runtime locale est validée. Le seul contrôle technique volontairement ouvert dans cette passe est la vérification Android WebView post-refonte sur appareil ou émulateur. La publication reste une action explicite, préparée mais non déclenchée.

## 12. Tests et validation par jalon

### Avant chaque jalon

- [ ] Capturer l’état avant modification.
- [ ] Vérifier les scénarios fonctionnels concernés.
- [ ] Vérifier desktop, mobile portrait et mobile paysage.
- [ ] Identifier les snapshots attendus à mettre à jour.

### Après chaque jalon

- [ ] Relancer les tests ciblés puis la suite globale concernée.
- [ ] Vérifier les focus clavier et les contrastes.
- [ ] Vérifier les états d’erreur, de succès, d’attente, de pause et de fin.
- [ ] Vérifier localStorage, audio, offline et retour à l’accueil.
- [ ] Mettre à jour la documentation et le journal des décisions.

### Critère de mise à jour des snapshots

Un snapshot ne doit être mis à jour que si :

1. le changement est volontaire ;
2. la nouvelle capture correspond à la direction validée ;
3. le comportement fonctionnel associé est couvert ou vérifié manuellement ;
4. aucune différence inattendue ne reste dans la capture.

## 13. Documentation et livraison

- [x] RFD-090 — [P1] Documenter la direction visuelle retenue et ses règles d’utilisation.
  Validation 2026-09-12 : tokens, composition, usage des accents, responsive et règles d’accessibilité documentés dans `docs/DESIGN-SYSTEM-DIRECTION-B.md`.
- [x] RFD-091 — [P1] Documenter les composants partagés et leurs variantes.
  Validation 2026-09-12 : topbar, boutons, modales, focus, états et adaptations responsive décrits dans `docs/DESIGN-SYSTEM-DIRECTION-B.md`.
- [x] RFD-092 — [P1] Documenter la procédure d’ajout ou de refonte d’un jeu.
  Validation 2026-09-12 : procédure d’audit, décision de recodage, intégration CSS et checklist de validation réunies dans `docs/GAME-REFONTE-GUIDE.md`.
- [x] RFD-093 — [P1] Mettre à jour le catalogue des jeux, les captures et les fonctionnalités du README.
  Validation 2026-09-12 : catalogue des 16 jeux, fonctionnalités de la refonte, captures Playwright et audit portrait référencés dans `README.md`.
- [x] RFD-094 — [P1] Mettre à jour le PRD avec les décisions et phases réellement terminées.
  Validation 2026-09-12 : Phase 41 et ses validations locales sont reportées dans `PRD.md` ; le contrôle WebView reste distingué comme ouvert.
- [x] RFD-095 — [P2] Archiver les anciennes références visuelles devenues obsolètes.
  Validation 2026-09-12 : inventaire documenté dans `docs/LEGACY-VISUAL-REFERENCES.md` ; aucune maquette obsolète versionnée n’a été trouvée et aucun asset runtime encore utilisé n’a été déplacé.
- [x] RFD-096 — [P2] Ajouter une note de migration si certains comportements changent pour les joueurs.
  Validation 2026-09-12 : changements visuels et gameplay visibles, compatibilité localStorage/offline et comportement de retour documentés dans `docs/MIGRATION-REFONTE.md`.

## 14. Journal des décisions

| Date | Décision | Raisons | Impact | Référence |
|---|---|---|---|---|
| 2026-09-11 | Création d’une roadmap dédiée | Séparer la nouvelle refonte de l’historique des phases 1 à 39 | Ajout de `ROADMAP-REFONTE.md` | Demande de refonte |
| 2026-09-11 | Première étape : exploration visuelle | Choisir une direction avant de modifier l’accueil | ImageGen intervient après le cadrage | RFD-010 à RFD-013 |
| 2026-09-11 | Quatre directions visuelles générées puis comparaison | Comparer des partis pris éditorial, rétro-futuriste, calme et tactile | Direction B sélectionnée ; déclinaison mobile ajoutée comme référence | RFD-011 à RFD-013 |
| 2026-09-11 | Première intégration de la direction B sur l’accueil | Tester le langage visuel sur un écran réel avant d’attaquer les jeux | Hero rétro-futuriste, section « à la une », cartes numérotées, navigation mobile et rail horizontal ; les jeux conservent leur shell actuel | `index.html`, `homepage-redesign.css`, snapshots Phase 32 |
| 2026-09-11 | Première harmonisation du shell en jeu | Décliner la direction B sur les écrans jouables sans modifier les mécaniques | Topbar, boutons, modales de démarrage/fin, focus clavier, Échap, `aria-live` et réduction des animations ; validation complète multi-jeux encore à faire | `game-shell-redesign.css`, `games/game-modal.js`, snapshots topbar/modal |
| 2026-09-11 | Validation de la matrice représentative | Vérifier que le shell n’introduit pas de régression sur des mécaniques différentes | Paires, Sudoku, Snake et UNO validés sur les parcours desktop/mobile disponibles ; passage à la Vague A autorisé | RFD-045, tests Playwright ciblés |
| 2026-09-11 | Amélioration par défaut, recodage après audit | Réduire le risque de régression et préserver les règles existantes | Décision obligatoire dans chaque fiche jeu | RFD-007 |
| 2026-09-11 | Refonte ciblée de Paires | Valider le langage visuel sur un jeu à grille et états de mémoire sans toucher aux règles | Plateau memory grid, cartes accessibles, feedbacks de manche, variante 6×6 responsive et cache PWA ; moteur conservé | RFD-G03-01 à RFD-G03-06, `paires-redesign.css` |
| 2026-09-11 | Ajustement du retournement de Paires | Supprimer la sensation de contenu retardé observée sur les cartes | Rotation déplacée sur l’intérieur de la carte et durée réduite à 180 ms ; test de durée ajouté | `paires-redesign.css`, test Playwright Paires |
| 2026-09-11 | Refonte ciblée du Pendu | Valider le langage visuel sur un jeu de déduction et de clavier sans toucher aux règles | Terminal de déduction, clavier accessible, progression des erreurs, états animés et fallback dictionnaire conservés | RFD-G01-01 à RFD-G01-06, `pendu-redesign.css` |
| 2026-09-11 | Refonte ciblée de Mots Mêlés | Valider le langage visuel sur une grille de recherche et une interaction par glissement | Grille word trace, barre de progression, liste de cibles, sélection clavier et validation offline ; générateur conservé | RFD-G02-01 à RFD-G02-06, `mots-meles-redesign.css` |
| 2026-09-11 | Refonte ciblée de Suite Logique | Clarifier une boucle courte de déduction sans changer les règles des trois modes | Playfield « pattern lab », progression, séquence centrale, tuiles de réponses, feedbacks d’indice et validation offline ; moteur conservé | RFD-G15-01 à RFD-G15-06, `suite-logique-redesign.css` |
| 2026-09-11 | Clarification des énigmes de formes | Éviter que des rotations invisibles ou des distracteurs quasi identiques transforment la réponse en hasard | Générateurs faciles/moyens/difficiles basés sur des variations perceptibles, dédoublonnage selon les symétries visuelles et tests de distinctivité ; cache PWA invalidé | `games/suite-logique.js`, RFD-G15-03 à RFD-G15-06 |
| 2026-09-11 | Refonte ciblée de Sudoku | Rendre la résolution 9×9 plus lisible et plus fiable sans changer les règles | Playfield « grid navigation », outils de notes/effacement/indice, pavé numérique accessible, progression et validations desktop/mobile/offline ; moteur conservé | RFD-G04-01 à RFD-G04-06, `sudoku-redesign.css` |
| 2026-09-11 | Refonte ciblée de Capitales | Structurer le quiz autour du drapeau, de la décision et de la preuve cartographique | Playfield « atlas console », progression, réponses accessibles, feedbacks et carte de localisation ; moteur et données conservés | RFD-G07-01 à RFD-G07-06, `capitales-redesign.css` |
| 2026-09-11 | Refonte ciblée d’Objets Cachés | Rendre l’observation et la recherche de cibles lisibles sans dénaturer les scènes | Playfield « visual search casefile », inventaire visuel, timer accessible, zones clavier/tactile et feedbacks ; moteur et assets conservés | RFD-G09-01 à RFD-G09-06, `objets-caches-redesign.css` |
| 2026-09-11 | Refonte ciblée de Blind Test | Transformer l’écoute et l’identification en une console de signal lisible sans changer les partitions ni les règles | Progression, visualisation d’écoute, réécoute, réponses accessibles, feedbacks, arrêt audio propre et validation offline ; moteur et données conservés | RFD-G10-01 à RFD-G10-06, `blind-test-redesign.css` |
| 2026-09-11 | Refonte ciblée de Match-3 | Donner à la grille et aux cascades une hiérarchie tactique sans changer le moteur de combos | Playfield « jewel cascade protocol », grille accessible, sélection visible, journal des boosts, coups restants, statuts de cascade et validation offline ; moteur conservé | RFD-G05-01 à RFD-G05-06, `match-3-redesign.css` |
| 2026-09-11 | Extension gameplay de Match-3 | Rendre les formes L/T gratifiantes et donner une voie progressive vers le bonus couleur | Les intersections L/T créent un bonus croix ; deux bonus 4 fusionnent en bonus 5 et deux bonus 5 en bonus 6 ; tests dédiés ajoutés | `games/match-3.js`, tests Playwright Match-3 |
| 2026-09-11 | Stabilisation des cascades de Match-3 | Éviter les alignements parasites après remplissage et garder les compteurs synchronisés | Les gemmes générées n’achèvent plus spontanément un alignement ; les cascades issues de la chute sont résolues après fusion ; les compteurs croix/couleur sont mis à jour lors des fusions | `games/match-3.js`, tests Playwright Match-3 |
| 2026-09-11 | Refonte ciblée de Tetris | Donner au jeu de chute une console lisible et jouable sur tous les formats sans réécrire le moteur | Plateau central 10×20, preview, télémétrie, statut, contrôles clavier/tactiles, support portrait/paysage, accessibilité, snapshots et validation offline ; moteur conservé | RFD-G08-01 à RFD-G08-06, `tetris-redesign.css` |
| 2026-09-12 | Refonte ciblée de Snake | Donner à la trajectoire une hiérarchie lisible et des contrôles toujours accessibles sans toucher aux règles | Plateau 20×20 « Route / Growth Protocol », trace néon, télémétrie, statut, D-Pad desktop/mobile, nettoyage de boucle, responsive, snapshots et validation offline ; moteur conservé | RFD-G11-01 à RFD-G11-06, `snake-redesign.css` |
| 2026-09-12 | Refonte ciblée de Neon Pulse | Donner au casse-briques une surface de jeu dominante et des états lisibles sans réécrire le moteur canvas | Canvas « Signal / Breaker Protocol », télémétrie, statut, briques/bonus contrastés, contrôles clavier/souris/tactiles, nettoyage des ressources, responsive, snapshots et validation offline ; moteur conservé | RFD-G12-01 à RFD-G12-06, `neon-pulse-redesign.css` |
| 2026-09-12 | Refonte ciblée de 421 | Donner aux décisions de lancer et de verrouillage une hiérarchie claire sans réécrire le moteur de dés | Table « Dice / Decision Protocol », télémétrie, états de dés accessibles, référentiel des combinaisons, duel local/tie-break préservés, responsive, snapshot et validation offline ; moteur conservé | RFD-G13-01 à RFD-G13-06, `d421-redesign.css` |
| 2026-09-12 | Refonte ciblée de UNO | Rendre la décision de jouer, piocher, passer ou annoncer UNO immédiatement lisible sans réécrire le moteur de cartes | Table « Color / Hand Protocol », main dominante, cartes jouables accessibles, télémétrie, défausse/couleur active, pass-and-play masqué, variantes préservées, responsive, snapshot et validation offline ; moteur conservé | RFD-G14-01 à RFD-G14-06, `uno-redesign.css` |
| 2026-09-12 | Refonte ciblée de Scrabble | Donner à la construction des mots une hiérarchie claire et un placement fiable sans réécrire le moteur de règles | Table « Word / Board Protocol », grille dominante, guide des bonus, chevalet accessible, télémétrie, joker, statut de placement, clavier, responsive, snapshot et validation offline ; moteur et IA conservés | RFD-G06-01 à RFD-G06-06, `scrabble-redesign.css` |
| 2026-09-12 | Refonte ciblée d’Échecs | Donner aux décisions de déplacement une hiérarchie calme et une lecture immédiate sans réécrire le moteur | Échiquier « Chess / Decision Protocol », télémétrie du mode/trait/journal/état, destinations légales cyan, dernier coup ambre, journal et actions visibles, navigation clavier, responsive, snapshot et validation offline ; moteur et IA conservés | RFD-G16-01 à RFD-G16-06, `echecs-redesign.css` |
| 2026-09-12 | Audit final fonctionnel et responsive | Sécuriser le passage de la refonte complète à la stabilisation | Suite E2E mono-worker verte (457 réussis, 27 ignorés), matrice multi-résolutions verte (12 réussis, 12 ignorés), audit portrait des 16 jeux sans débordement horizontal ; reset de scroll centralisé au changement de jeu, snapshots volontaires et tests de synchronisation stabilisés | RFD-070 à RFD-078, `index.html`, `scripts/audit-mobile-portrait.js`, `tests/legacy/arcade.spec.js` |
| 2026-09-12 | Baseline runtime locale et préparation de livraison | Mesurer la refonte sur un navigateur reproductible et rendre la mise en ligne réversible | DOMContentLoaded sous 260 ms, montage des 16 jeux sous 66 ms, heap sous 22 Mio, aucune tâche longue ; design system, guide jeu, changelog, migration et publication documentés ; Android WebView reste hors de cette passe | RFD-073, RFD-077, RFD-079, RFD-090 à RFD-096, `scripts/audit-runtime-performance.js` |

## 15. Hypothèses et règles de gouvernance

- La roadmap est rédigée en français et reste la source de suivi opérationnelle de la refonte.
- Tous les statuts commencent à « À faire » ; ils doivent refléter l’état réel du dépôt.
- Le nommage `RFD-*` signifie « Refonte Design » et reste stable lorsque la tâche est déplacée.
- Les dépendances indiquent l’ordre recommandé, mais une tâche peut être avancée si son prérequis est satisfait.
- Une décision de recodage doit expliquer ce qui est remplacé, ce qui est conservé et comment la parité sera vérifiée.
- Les règles de jeu et les données existantes sont conservées par défaut.
- Aucun changement d’API publique, de format de sauvegarde ou de contrat externe n’est prévu par la création de cette roadmap.
- Les contraintes offline, PWA, Android, performance et tests font partie du périmètre dès le début, pas d’une passe optionnelle finale.
