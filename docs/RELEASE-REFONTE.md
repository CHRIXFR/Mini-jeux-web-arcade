# Publication et retour arrière — refonte Direction B

Ce plan prépare la mise en ligne sans la déclencher automatiquement. La publication reste une action explicite du mainteneur du dépôt.

## Version cible

- Version fonctionnelle de l’artefact web préparé : `2.0.0`.
- Prochaine version proposée : `2.0.0` pour la nouvelle base web modulaire.
- Étiquette suggérée : `v2.0.0`.
- Le changelog reste sous `[Unreleased]` tant que le commit de publication n’est pas créé.

## Pré-vol local

1. Installer les dépendances avec `npm ci` et Chromium avec `npx playwright install chromium`.
2. Suivre les [contrôles de la v2](../README.md#contrôles-de-la-v2) puis exécuter `npm run test:e2e -- --workers=1` sous Windows pour la version historique.
3. Lancer `npm start` puis les audits de [rendu mobile](audits/mobile-portrait-audit-web.md) et de [performance](audits/runtime-performance-audit-web.md). Les mesures locales sont écrites dans `output/audits/`.
4. Vérifier le manifeste, le service worker, les ressources et la navigation hors ligne. Contrôler les liens de documentation et le changelog.
5. Examiner `git status` et `git diff --cached --check`. Vérifier que les fichiers de signature, journaux et sorties temporaires sont exclus.
6. Réserver la validation Android WebView au jalon APK.

## Publication GitHub Pages

- Dans les réglages Pages, choisir la source **GitHub Actions**. La racine de `main` ne contient plus l’accueil.
- Déclencher manuellement **Arcade web release** sur `main` après validation. L’environnement `github-pages` du dépôt autorise actuellement cette branche uniquement.
- Publier le contenu de `web/` via l’artefact GitHub Pages.
- Contrôler l’accueil, un jeu à grille, un jeu temps réel, un jeu audio et le manifeste depuis l’URL publique.
- Vérifier que les modules ES, les données, les assets et le service worker sont servis avec succès.
- Attendre le renouvellement du cache du service worker avant de conclure la validation publique.
- Un tag `v*` déclenche aussi le workflow. Vérifier les règles de l’environnement avant de choisir une publication par tag.

## Retour arrière

Si une régression bloquante apparaît :

1. Identifier le dernier commit public connu comme stable.
2. Réactiver ce commit via le mécanisme de déploiement du dépôt, sans réécrire l’historique partagé.
3. Vérifier à nouveau l’accueil, le lancement d’un jeu, le service worker et l’installation familiale.
4. Documenter la régression dans `ROADMAP-REFONTE.md` et le changelog.
5. Corriger sur une branche dédiée, puis refaire toute la pré-vol.

Les anciennes clés de stockage ne doivent pas être supprimées pendant un retour arrière. La v2 lit uniquement `arcade_v2_*`; les anciennes données restent intactes mais ne sont pas migrées.

## Conditions de clôture

- Tous les tests locaux sont verts.
- Les snapshots modifiés sont justifiés.
- Le plan de version est renseigné.
- Le contrôle Android WebView n’est pas une condition de clôture de cette livraison web ; il reste suivi séparément pour le futur jalon APK.
