# Changelog

Les changements notables du projet sont consignés ici. Les messages de commits `News:` restent affichés dans l’interface quand l’API GitHub est disponible, mais ce fichier constitue la référence versionnée.

## [2.0.6] — 2026-12-31

- Ajout du Solitaire Klondike avec pioche, fondations, déplacements tactiles et annulation des coups.

## [2.0.5] — 2026-12-31

- Ajout de Mastermind en solo ou à deux joueurs sur le même appareil, avec couleurs répétées et indices après chaque essai.
- Mise à jour du cache hors ligne et des audits pour inclure le nouveau jeu.

## [2.0.4] — 2026-12-31

- Ajout de la Bataille navale contre l’ordinateur ou à deux joueurs sur le même appareil, avec placement manuel ou aléatoire des navires.
- Passage de l’appareil entre joueurs pour garder les flottes secrètes, et intégration aux audits et au mode hors ligne.

## [2.0.3] — 2026-12-31

- Scrabble : l’interface reste réactive pendant la recherche de l’IA et les actions sont désactivées pendant son tour.
- Scrabble : vérification du cumul des scores et des bonus sur plusieurs tours, et arrêt des recherches à la fermeture de la partie.
- Renouvellement du cache hors ligne pour distribuer les corrections.

## [2.0.2] — 2026-12-30

- Capitales conserve uniquement les éléments et attributs nécessaires au dessin de la carte, dans le site et son archive.
- Le gestionnaire de partitions affiche les titres et métadonnées importés comme du texte.
- Les tâches de test GitHub Actions ont uniquement accès au contenu du dépôt en lecture.
- Renouvellement du cache hors ligne pour distribuer la correction de la carte.

## [2.0.1] — 2026-12-30

- Retour du décor de l’accueil, de la borne, de l’aperçu de Tetris, de l’avatar et des cartes numérotées. Le portrait reste visible sans lecture vidéo.
- Lecture des anciens records, du dernier jeu et de l’ordre du catalogue. Les nouveaux résultats sont enregistrés séparément dans la v2.
- Police Outfit livrée avec le site et disponible hors ligne. Les tests de Capitales attendent le décodage du drapeau et le chargement des polices.
- Mise à jour des dépendances npm et renouvellement du cache hors ligne.

## [2.0.0] — 2026-12-30

### Ajouté

- Nouveau langage visuel rétro-futuriste « Signal Arcade » sur l’accueil et le shell commun des jeux.
- Hero d’accueil, jeu à la une, catalogue numéroté et navigation mobile.
- Feuilles de style dédiées pour les 16 jeux et composants communs.
- Audit portrait automatisable et audit runtime local documenté.
- Couverture Playwright étendue aux parcours fonctionnels, responsive, accessibilité, offline et snapshots des jeux.
- Nouvelle cible `web/` avec registre de 16 jeux, routes hash et chargement différé.
- Générateur `npm run create:game` avec squelette de module, CSS, documentation et test.
- Contrats Node, lint ESLint, format Prettier et workflows GitHub Actions CI/release web.

### Amélioré

- Topbar, boutons, modales, focus clavier, annonces d’état et réduction des animations harmonisés.
- Les 16 jeux ont été audités et adaptés sans recodage moteur par défaut.
- Suite Logique : distracteurs de formes rendus perceptiblement distincts.
- Match-3 : formations L/T et fusion progressive des bonus prises en charge.
- Remise en haut du viewport lors du lancement d’un jeu depuis le catalogue.
- Le Pendu retrouve sa mise en page et peut être quitté pendant le chargement du dictionnaire.

### Organisation du dépôt

- Site publié et ressources communes réunis dans `web/`. Le serveur historique utilise la même copie des données et des images.
- Ancien site isolé dans `archive/pre-refonte-2026/site/` et tests de régression dans `tests/legacy/`.
- Rapports de référence dans `docs/audits/` et nouvelles mesures locales dans `output/`.
- Cache hors ligne allégé par le retrait des médias propres à l’ancien site.

### Compatibilité

- Les tests web et la publication Pages utilisent Ubuntu 24.04, compatible avec Chromium sous Playwright 1.59.
- Le service worker utilise le cache de la v2 après mise à jour, même si le navigateur a déjà visité la v1.
- La nouvelle base utilise `arcade_v2_*` sans migration des anciennes clés.
- L’APK Android est exclu du release web v2 et fera l’objet d’un jalon séparé.
