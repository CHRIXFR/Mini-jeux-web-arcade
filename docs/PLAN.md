# Plan de remise au propre et de préparation de la mise en ligne

> Ce plan décrit les objectifs initiaux. Consulter le [README](../README.md) pour l’arborescence et les commandes actuelles.

## Résumé

Réorganiser entièrement le projet autour d’une architecture web modulaire en Vanilla JavaScript, optimiser le chargement, uniformiser les templates et rendre l’ajout d’un jeu réalisable par une commande unique.

La prochaine version sera une nouvelle base technique web, publiée via GitHub Pages. L’APK Android restera dans le dépôt mais sera exclu de ce jalon.

## 1. Nouvelle organisation du projet

Créer une racine web dédiée :

```text
web/
  index.html
  manifest.webmanifest
  service-worker.js
  app/
    bootstrap.js
    router.js
    storage.js
    services.js
    game-registry.json
  shared/
    game-shell.js
    templates.js
    components.js
    audio.js
    modal.js
    lifecycle.js
  styles/
    tokens.css
    base.css
    layout.css
    components.css
    responsive.css
  games/
    <id-du-jeu>/
      index.js
      style.css
      assets/
  data/
  vendor/
```

Conserver à la racine :

```text
tests/
scripts/
docs/
android/
archive/
package.json
README.md
PRD.md
```

Actions prévues :

- Déplacer les fichiers actifs avec `git mv` afin de préserver l’historique.
- Regrouper les styles globaux et supprimer les doublons CSS.
- Placer chaque jeu, son style et ses ressources dans son propre dossier.
- Déplacer les éléments inutilisés dans `archive/pre-refonte-2026/`.
- Ne supprimer l’archive qu’après validation complète de la nouvelle version.
- Corriger les chemins absolus présents dans `scripts/data/build-blind-test-index.js`.
- Supprimer le code applicatif massif actuellement intégré à `index.html`.

## 2. Architecture applicative cible

Le catalogue canonique sera `web/app/game-registry.json` :

```json
{
  "id": "pendu",
  "name": "Le Pendu",
  "icon": "🔤",
  "category": "mots",
  "difficulty": "facile",
  "description": "Devinez le mot caché.",
  "module": "games/pendu/index.js",
  "stylesheet": "games/pendu/style.css",
  "assets": [],
  "testId": "game-pendu"
}
```

Les 16 jeux actuels devront être présents avec un identifiant unique :

- pendu
- mots-meles
- paires
- sudoku
- match-3
- scrabble
- capitales
- tetris
- objets-caches
- blind-test
- snake
- neon-pulse
- 421
- uno
- suite-logique
- echecs

Chaque module de jeu devra respecter le contrat suivant :

```js
export function mount({ root, game, services }) {
  return {
    pause() {},
    resume() {},
    destroy() {}
  };
}
```

`mount` pourra également retourner une `Promise`.

Les services partagés seront :

- `storage`
- `audio`
- `modal`
- `toast`
- `topbar`
- `router`

Règles obligatoires :

- Aucun jeu ne devra dépendre d’un `window.init...`.
- Aucun jeu ne devra exposer de variable globale de production.
- Le changement de route devra appeler `destroy()` avant de charger le jeu suivant.
- Tous les timers, événements, animations, sons et ressources devront être nettoyés.
- Les accès de test éventuels seront disponibles uniquement avec `?test=true`.

## 3. Navigation, stockage et PWA

Routes officielles :

```text
#/
#/jeu/<id>
```

Comportement attendu :

- La page d’accueil correspond à `#/`.
- Une route de jeu charge uniquement le module et le CSS nécessaires.
- Les boutons précédent/suivant du navigateur fonctionnent.
- Une route invalide revient automatiquement à l’accueil.
- Les anciennes URLs ne seront pas garanties.

Le stockage utilisera une nouvelle base versionnée :

```text
arcade_v2_*
```

Les anciennes clés seront laissées intactes mais ne seront pas migrées. Cette réinitialisation sera silencieuse pour l’utilisateur.

Le service worker devra :

- Mettre en cache le socle applicatif.
- Mettre en cache le registre, les 16 modules, leurs CSS, données et assets.
- Incrémenter proprement la version du cache.
- Supprimer les anciens caches devenus inutiles.
- Permettre le démarrage et le lancement des jeux hors ligne.
- Ne dépendre d’aucun CDN pour les éléments essentiels.

Les dépendances runtime nécessaires, notamment SortableJS et Driver.js si elles sont conservées, seront localisées dans `web/vendor/`.

## 4. Templates et ajout d’un nouveau jeu

Créer un générateur :

```text
npm run create:game -- --id <slug> --name "<nom>" --icon "<emoji>" --category "<catégorie>" --difficulty "<niveau>" --description "<description>"
```

Contraintes :

- `<slug>` doit respecter `[a-z0-9-]+`.
- Un identifiant existant provoque une erreur sans écraser de fichiers.
- Le générateur met à jour le registre.
- Le générateur crée automatiquement :

```text
web/games/<slug>/index.js
web/games/<slug>/style.css
web/games/<slug>/README.md
tests/games/<slug>.spec.js
docs/games/<slug>.md
```

Le squelette comprendra :

- Un écran de démarrage.
- Un conteneur de jeu.
- Les états chargement, pause, victoire et défaite.
- Le branchement au score et à la navigation.
- Le nettoyage via `destroy()`.
- Un test fonctionnel Playwright.
- Un test visuel.
- La documentation minimale du jeu.

L’ajout d’un jeu ne devra nécessiter aucune modification du routeur, du shell commun ou de la page d’accueil.

## 5. Nettoyage du code et des styles

Mettre en place :

- ESLint.
- Prettier.
- Une configuration de contrôle des fichiers générés et archivés.
- Des helpers DOM sécurisés.
- Des composants partagés pour boutons, cartes, modales, scores, topbar et transitions.
- Une gestion commune des ressources et des listeners.

Nettoyer progressivement :

- Les gestionnaires inline dans le HTML.
- Les chaînes `innerHTML` contenant des données variables.
- Les conditions `if` successives de chargement des jeux.
- Les styles redondants et les règles `!important` devenues inutiles.
- Les hooks globaux temporaires.
- Les dépendances CDN non indispensables.
- Les doublons de métadonnées entre `index.html`, JavaScript et documentation.

Les règles et mécaniques existantes seront conservées, y compris les modifications déjà validées du Match-3. Toute évolution supplémentaire devra être isolée et documentée.

## 6. Migration progressive des 16 jeux

Avant migration :

- Créer une référence fonctionnelle et visuelle.
- Recenser les bugs connus.
- Vérifier le comportement desktop, mobile portrait et paysage.
- Vérifier les données, sons, sauvegardes et contrôles.

Jeux pilotes :

1. Paires, pour valider les assets et le chargement différé.
2. Suite Logique, pour valider les templates de jeu.
3. Match-3, pour valider un jeu complexe avec animations, bonus et état persistant.

Puis migrer les autres jeux par vagues :

- Jeux simples et statiques.
- Jeux utilisant des données ou médias.
- Jeux avec animation temps réel.
- Jeux complexes comme UNO, Échecs et Match-3.

Chaque fiche de jeu devra contenir :

- Audit UX et gameplay.
- Bugs et limites connus.
- Décision amélioration ou recodage.
- Adaptation au design system.
- Contrôles clavier et tactile.
- États visuels et retours utilisateur.
- Validation desktop/mobile.
- Tests fonctionnels et visuels.
- Critères de validation finale.

## 7. Tests, qualité et optimisation

Tests Node :

- Validation du schéma du registre.
- Présence exacte des 16 jeux.
- Unicité des identifiants.
- Existence des modules, CSS et assets.
- Contrat `mount/destroy`.
- Parsing et génération des routes.
- Isolation du stockage `arcade_v2_*`.
- Nettoyage des ressources.
- Générateur de nouveau jeu et refus des doublons.

Tests Playwright :

- Accueil.
- Chargement direct des 16 routes.
- Navigation avant/arrière.
- Route invalide.
- Chargement différé des modules.
- Destruction correcte d’un jeu lors d’un changement de route.
- Tests desktop, mobile portrait et paysage.
- Tests fonctionnels et snapshots visuels.
- Mise à jour des snapshots uniquement pour les changements volontaires.

Audits :

- Navigation clavier.
- Focus visible.
- Labels et rôles accessibles.
- Contrastes.
- Mode `prefers-reduced-motion`.
- Absence de débordement horizontal.
- Fonctionnement audio.
- `localStorage`.
- PWA et démarrage hors ligne.
- Absence de chemins absolus.
- Absence de ressources runtime bloquantes externes.

Les budgets de référence actuels seront conservés : chargement initial raisonnable, montage rapide des jeux, aucune tâche longue bloquante et animation stable.

## 8. CI et mise en ligne

Créer deux workflows GitHub Actions :

`ci.yml`

- Déclenchement sur push et pull request.
- Installation via `npm ci`.
- Vérification Prettier.
- ESLint.
- Tests de contrats.
- Build et validation du registre.
- Tests Playwright.
- Audits responsive, runtime et offline.

`release.yml`

- Déclenchement manuel ou sur tag `v*`.
- Vérification de la version dans `package.json`.
- Exécution de toute la suite qualité.
- Génération de l’archive web.
- Publication du contenu de `web/` sur GitHub Pages.
- Conservation de l’artefact de release.
- Aucun build ni déploiement APK.

Le projet passera en version `2.0.0`, car l’architecture, les routes et l’espace de stockage changent de manière incompatible.

## Critères de réussite

- Les 16 jeux fonctionnent depuis le nouveau registre.
- Aucun jeu ne repose sur une initialisation globale spécifique.
- L’ajout d’un nouveau jeu se fait avec la commande du générateur.
- La page d’accueil ne contient plus le catalogue codé en dur.
- Les modules de jeux sont chargés à la demande.
- Le fonctionnement offline est conservé.
- Les tests fonctionnels, visuels, contrats et responsive passent.
- Aucun chemin absolu ni fichier obsolète actif ne subsiste.
- Le workflow de release web est reproductible.
- L’APK est explicitement hors périmètre de cette mise en ligne.
- Le README, le PRD, le changelog et la documentation des jeux sont mis à jour à chaque jalon.

## Hypothèses retenues

- Architecture Vanilla JavaScript avec ES modules natifs, sans framework ni bundler.
- GitHub Pages reste la cible de publication web.
- La nouvelle base technique est acceptée, avec réinitialisation silencieuse du stockage.
- Les anciennes URLs et anciens formats internes ne sont pas garantis.
- Les mécaniques existantes restent inchangées par défaut.
- Les fichiers archivés ne sont supprimés qu’après validation de la version publiée.
- L’APK Android fera l’objet d’un chantier séparé avec gestion de signature et publication dédiée.
