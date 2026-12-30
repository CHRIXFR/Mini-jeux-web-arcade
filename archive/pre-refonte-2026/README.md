# Version historique

Le dossier [site/](site/) conserve l’ancienne interface et ses jeux pour la suite de non-régression. Il contient les feuilles de style sous `styles/`, les pistes audio, l’avatar, le QR code et la copie historique de l’APK. Seul `web/` est publié par le workflow Pages.

Depuis la racine du dépôt, lancez `npm run start:legacy` pour ouvrir [le site historique](http://localhost:8080/). Le serveur fournit les données, le moteur d’échecs, les drapeaux, l’icône et les scènes depuis `web/` aux mêmes URL que dans l’ancienne version. Une copie isolée de `site/` ne contient donc pas toutes les ressources.

La commande `npm run test:e2e -- --workers=1` lance les [tests historiques](../../tests/legacy/) avec leur serveur. `npm run test:resolutions` exécute uniquement les contrôles de résolution.

## Migration

[web-legacy-bridge/](web-legacy-bridge/) conserve l’adaptateur de transition. Ses 19 scripts de jeux identiques aux originaux sont maintenant réunis sous [site/games/](site/games/). Les [scripts de migration](migrations/) sont des traces de la conversion initiale. Leurs chemins correspondent à l’organisation de l’époque. Ils ne font pas partie de la compilation.

Conserver cette archive jusqu’à la validation publique de la v2 et à la fin de la période de retour arrière.
