# Note de migration joueur — refonte Direction B

La refonte conserve les règles existantes par défaut. Les changements suivants sont visibles pour les joueurs :

## Avancement de la base web v2

- Le dossier `web/` est désormais la cible canonique de publication.
- Le catalogue est centralisé dans `web/app/game-registry.json` et les routes publiques utilisent `#/` et `#/jeu/<id>`.
- Les 16 jeux du registre utilisent directement le contrat ESM natif `mount/destroy`.
- Le pont de transition web a été retiré du chemin actif et archivé dans `archive/pre-refonte-2026/web-legacy-bridge/`.
- Tetris est désormais un module autonome ; le moteur local d’Échecs est chargé à la demande, uniquement lorsqu’une partie est ouverte.
- Le générateur de jeu, le precache et les workflows CI/release sont en place.

- l’accueil, les cartes et les barres d’information adoptent la direction « Signal Arcade » ;
- les jeux affichent une topbar, une progression et des retours d’état plus homogènes ;
- les cartes de Paires se retournent plus rapidement pour réduire l’impression de latence ;
- Suite Logique utilise des propositions de formes plus distinctes afin que la réponse ne dépende pas d’une rotation difficile à percevoir ;
- Match-3 récompense les formations L/T par un bonus croix et permet la fusion progressive de deux bonus de même niveau ;
- le lancement d’un jeu depuis une carte basse du catalogue replace le début de la partie en haut du viewport.

Les records, préférences de thème, données locales et fonctionnement offline restent compatibles avec le périmètre actuel. En cas de difficulté, le retour à l’accueil reste disponible depuis chaque jeu.
