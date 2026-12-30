# Design system — Direction B « Signal Arcade »

Ce document formalise la direction visuelle retenue pour la refonte de l’arcade. Il complète les captures de conception sans devenir un catalogue de pixels : le code reste la source de vérité pour les valeurs effectivement livrées.

## Intention

Créer une arcade rétro-futuriste lisible, énergique et calme à l’usage. La hiérarchie doit guider immédiatement vers le jeu à lancer, puis laisser chaque jeu donner la priorité à sa surface de décision : grille, plateau, scène, cartes ou échiquier.

Le langage visuel repose sur quatre idées :

- une base bleu nuit profonde, utilisable en faible luminosité ;
- des accents cyan pour l’action, le focus et la progression ;
- un ambre réservé aux objectifs, alertes douces et résultats importants ;
- des surfaces structurées par des lignes fines et une profondeur légère, jamais par des effets décoratifs indispensables à la compréhension.

## Tokens de référence

Les tokens sont définis dans `homepage-redesign.css` et `game-shell-redesign.css`.

| Rôle             | Valeur de référence                  | Usage                                         |
| ---------------- | ------------------------------------ | --------------------------------------------- |
| Fond profond     | `#020b1b`                            | page, arrière-plan de jeu                     |
| Surface          | `rgba(4, 18, 38, 0.86)`              | hero, cartes, panneaux                        |
| Cyan signal      | `#22e8ff`                            | CTA principal, focus, sélection, progression  |
| Ambre objectif   | `#ffbd42`                            | kicker, score clé, attention, état à résoudre |
| Texte principal  | `#effbff`                            | titres et décisions                           |
| Texte secondaire | `#91aac4`                            | aide, métadonnées, libellés                   |
| Ligne            | `rgba(110, 190, 224, 0.24)`          | séparateurs et contours                       |
| Focus            | `0 0 0 3px rgba(34, 232, 255, 0.24)` | clavier et navigation assistée                |

Les variantes clair et thèmes historiques restent supportées. Une nouvelle règle doit conserver une lisibilité équivalente dans les thèmes disponibles ou être limitée explicitement à `body:not(.in-game)` / `body.in-game`.

## Composition

### Accueil

- Header compact : marque, navigation, commandes globales.
- Hero en deux temps : message éditorial à gauche, écran/cabinet visuel à droite.
- Un jeu « à la une » avant le catalogue.
- Catalogue numéroté, cartes orientées vers une action unique.
- Navigation mobile transformée en menu compact et catalogue conservé dans une largeur lisible.

### Écrans de jeu

- Topbar commune : icône, titre, difficulté éventuelle et statistique principale.
- Surface de jeu dominante au-dessus des explications secondaires.
- Panneaux latéraux pour règles, progression, historique ou contrôles.
- Modales de démarrage et de fin avec actions alignées et focus visible.
- Retour à l’accueil toujours accessible, y compris quand le header global est masqué sur mobile.

## Règles d’usage

1. Un seul CTA primaire visible par zone de décision.
2. Le cyan signale l’action possible ou le focus ; il ne sert pas à décorer tous les éléments.
3. L’ambre signale une information à regarder, pas une erreur automatique.
4. Les textes d’aide restent complémentaires : un jeu doit rester compréhensible par ses contrôles et son état `aria-live`.
5. Les transitions doivent rendre le changement d’état perceptible en moins d’une seconde et être désactivables via `prefers-reduced-motion`.
6. Les grilles et surfaces tactiles ne doivent pas dépendre d’une couleur seule : ajouter libellé, forme, sélection, bordure ou statut textuel.
7. Les images et assets de décoration ne doivent pas retarder l’accès à la première décision jouable.

## Responsive

- Desktop : composition en colonnes, surface de jeu large et panneau d’aide stable.
- Mobile portrait : priorité au plateau et aux contrôles primaires ; topbar densifiée ; aucun débordement horizontal.
- Mobile paysage : conserver une zone jouable dominante et permettre le défilement vertical des aides si nécessaire.
- Les surfaces tactiles visent au minimum une zone confortable et un espacement qui évite les activations voisines.
- Après une navigation vers `#/jeu/<id>`, le viewport revient au début de l’écran de jeu pour éviter d’ouvrir une partie au milieu du catalogue.

## Accessibilité et qualité

- Titres reliés aux régions avec `aria-labelledby`.
- Contrôles nommés et états exposés avec `aria-label`, `aria-selected`, `aria-pressed` ou `aria-live` selon le besoin.
- Focus clavier visible sur les boutons, cartes interactives, cases et contrôles de jeu.
- Contrastes vérifiés dans les états normal, survol, sélection, succès, erreur et désactivation.
- Toute différence de snapshot doit correspondre à une décision de design documentée dans la roadmap.
