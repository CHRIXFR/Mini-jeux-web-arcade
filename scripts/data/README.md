# Données des jeux

Toutes les commandes se lancent depuis la racine du dépôt. Les deux versions du site lisent les fichiers de `web/`.

| Commande | Effet |
| --- | --- |
| `npm run build:dictionary` | Convertit le dictionnaire source de `sources/` en `web/games/data/French ODS dictionary.json`. |
| `npm run build:blind-test-index` | Reconstruit l’index texte à partir du catalogue JSON de Blind Test. |
| `node scripts/data/fetch-countries.js` | Actualise `web/games/data/capitales.json` depuis la source publique des pays. |
| `npm run sync:flags` | Copie les drapeaux de `flag-icons` dans `web/images/flags/` avec le manifeste et la licence. |
| `npm run sync:flags -- --check` | Contrôle les drapeaux locaux sans réécrire les fichiers. |

Après ajout ou retrait de fichiers dans `web/`, exécutez `npm run build:web` pour actualiser le manifeste hors ligne.
