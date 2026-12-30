# Architecture web v2

La nouvelle cible de publication est le dossier `web/`. Elle utilise des ES modules natifs, un registre JSON et des routes hash compatibles avec un hébergement statique.

Thèse visuelle : une arcade rétro-futuriste sobre, lisible et énergique, structurée autour d’un signal cyan sur des surfaces bleu nuit. L’accueil donne une seule action principale, le catalogue reste dense mais calme et les animations servent uniquement l’orientation et le feedback.

## Contrat d’un jeu

Chaque entrée de `web/app/game-registry.json` fournit les métadonnées, le module, la feuille de style et les assets locaux d’un jeu.

Le module exporte `mount({ root, game, services })`. Il retourne un contrôleur avec `destroy()` obligatoire et `pause()`/`resume()` optionnels. Le routeur détruit toujours le contrôleur précédent avant d’en charger un autre.

## Routes

- `#/` : accueil et catalogue.
- `#/jeu/<id>` : chargement différé d’un jeu.
- Toute route inconnue revient à `#/`.

## Ajouter un jeu

```text
npm run create:game -- --id mon-jeu --name "Mon Jeu" --icon "🎮" --category "arcade" --difficulty "Normal" --description "Une courte description."
```

La commande crée le module, le CSS, la documentation, le test Playwright et l’entrée du registre. Elle refuse les identifiants existants et les slugs ne respectant pas `[a-z0-9-]+`.

## Compatibilité de migration

Les 16 jeux actifs utilisent le contrat ESM `mount/destroy`. L’[ancien site](../archive/pre-refonte-2026/) et ses tests dans `tests/legacy/` restent disponibles pour la non-régression. Le serveur historique lit les ressources partagées sous `web/`. Le site publié fonctionne de façon autonome.

Le stockage v2 est préfixé `arcade_v2_`. Les anciennes clés sont conservées mais ne sont pas relues ni migrées.
