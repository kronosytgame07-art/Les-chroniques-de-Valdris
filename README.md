# Les Chroniques de Valdris

Jeu de stratégie en 3D jouable dans un navigateur moderne compatible WebGL 2.

## Jouer

- **[Lancer le jeu](https://kronosytgame07-art.github.io/Les-chroniques-de-Valdris/)**
- [Ouvrir directement le jeu 3D](https://kronosytgame07-art.github.io/Les-chroniques-de-Valdris/chroniques_de_valdris_3d.html)

Le jeu et ses 40 modèles 3D sont intégrés dans le fichier HTML principal. Aucun téléchargement de modèles séparés n'est nécessaire.

## Commandes

- Glisser sur la carte pour déplacer la caméra.
- Pincer à deux doigts pour zoomer sur écran tactile.
- Utiliser les boutons à l'écran pour les actions, les armées et le village.
- Clavier : **V** pour basculer entre la carte et le village ; **1**, **2**, **3** pour sélectionner les légions disponibles ; **A** pour sélectionner toutes les armées.

## Dépôt

Le fichier jouable est `chroniques_de_valdris_3d.html`. La page d'accueil `index.html` redirige vers ce fichier.

Les vérifications automatiques contrôlent la structure HTML, les références aux éléments de l'interface, la syntaxe JavaScript et l'intégrité des 40 fichiers GLB intégrés.

## Sources et génération

- Le runtime additionnel maintenu est dans `src/valdris-runtime.js`, avec un seul exemplaire de chaque module Valdris.
- `build_valdris.py` assemble ce runtime dans `chroniques_de_valdris_3d.html` sans modifier le bundle Three.js, les 40 GLB intégrés ni les planches JPEG du prologue.
- Générer le HTML localement avec `python3 build_valdris.py`. Le script est idempotent : une seconde exécution ne change pas le fichier.
- `.github/scripts/fix_valdris_runtime.py` est conservé comme point d'entrée de compatibilité et délègue au générateur.
- La CI valide le résultat en lecture seule ; elle ne pousse plus de modifications automatiques sur la branche source.

## Avancement de la refonte

- Phase 2 en cours : nettoyage du cycle de vie des armées, annulation de placement sans destruction des géométries GLB partagées, mutualisation des matériaux VFX, cache des technologies et progression visuelle des bâtiments.
- Phase 3 en cours : caméra étendue à la quasi-totalité de la carte, zoom stratégique, brouillard et ombres directionnelles adaptatifs. Le réseau multi-biomes, l'hydrologie unifiée et le pathfinding A* restent à réaliser et à tester.
