# Guide de refonte ou d’ajout d’un jeu

Ce guide est la procédure commune pour les 16 jeux de l’arcade. Il évite qu’une refonte visuelle modifie silencieusement les règles ou le contrat de navigation.

## 1. Cadrer

- Identifier le moteur, les règles, les données locales et les effets audio.
- Reproduire une partie courte en desktop, mobile portrait et mobile paysage.
- Relever bugs, limites UX, temps d’attente, débordements et états absents.
- Vérifier localStorage, PWA/offline, retour à l’accueil et remise à zéro d’une partie.
- Déterminer les sélecteurs et hooks Playwright utiles avant toute modification.

## 2. Décider

Par défaut, conserver le moteur et améliorer l’affichage. Le recodage est justifié uniquement si le moteur empêche une règle essentielle, crée une dette bloquante ou ne permet pas de garantir la parité.

La décision doit préciser :

- ce qui est conservé ;
- ce qui est remplacé ;
- les invariants de gameplay ;
- le plan de parité et les tests de non-régression ;
- le risque et la possibilité de retour arrière.

## 3. Intégrer la direction B

- Placer le style du jeu dans `web/games/<id>/style.css`, à côté de son module `index.js`.
- Donner au jeu une zone principale identifiable et un nommage CSS préfixé.
- Réutiliser la topbar, les boutons et les modales partagés.
- Exposer les états importants : attente, sélection, erreur, succès, pause, fin et chargement.
- Prévoir les interactions clavier, tactile et souris quand elles sont pertinentes.
- Ajouter une règle `prefers-reduced-motion` pour les animations non essentielles.

## 4. Checklist de validation

- [ ] Une partie nominale est jouable du démarrage à la fin.
- [ ] Les règles et le scoring précédents sont conservés ou la différence est documentée.
- [ ] Les contrôles et retours visuels sont compréhensibles sans couleur seule.
- [ ] Le focus clavier et les labels accessibles sont présents.
- [ ] Desktop, mobile portrait et mobile paysage sont vérifiés.
- [ ] Aucun débordement horizontal n’est présent.
- [ ] localStorage corrompu ou absent ne bloque pas l’écran.
- [ ] Audio, offline et service worker sont vérifiés si le jeu les utilise.
- [ ] Tests fonctionnels et visuels ajoutés ou mis à jour.
- [ ] Snapshots mis à jour uniquement pour un changement volontaire.
- [ ] Fiche `RFD-Gxx` et journal des décisions mis à jour.

## 5. Commandes de vérification

```powershell
npm run format:check
npm run lint
npm run build:web
npm run validate:web
npm run test:contracts
npm run test:web -- --workers=1
npm run test:e2e -- --workers=1
```

Pour les audits, lancer `npm start` puis suivre les instructions de [mesure du rendu mobile](audits/mobile-portrait-audit-web.md) et de [mesure des performances](audits/runtime-performance-audit-web.md). Le contrôle Android WebView reste séparé.
