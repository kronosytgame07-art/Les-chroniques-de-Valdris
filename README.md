# Les Chroniques de Valdris

Jeu de stratégie 3D autonome, jouable dans un navigateur moderne compatible WebGL 2.

## Jouer

- **[Lancer le jeu](https://kronosytgame07-art.github.io/Les-chroniques-de-Valdris/)**
- [Ouvrir directement le jeu 3D](https://kronosytgame07-art.github.io/Les-chroniques-de-Valdris/chroniques_de_valdris_3d.html)

Le jeu publié reste un fichier HTML autonome. Les 40 modèles GLB sont intégrés dans le bloc window.__VALDRIS_GLB_B64__ et les trois planches de BD restent des ressources JPEG locales.

## Sources et assemblage

- src/game-core.js contient le cœur du jeu, hors bibliothèque Three.js et hors données GLB.
- src/modules/ contient une seule implémentation de chaque système gameplay.
- build_valdris.py assemble les sources dans chroniques_de_valdris_3d.html sans modifier le bloc GLB.
- .github/scripts/validate_valdris.py vérifie l'HTML, les identifiants, les modèles GLB, les planches BD, les marqueurs uniques et la syntaxe JavaScript.
- .github/scripts/fix_valdris_runtime.py reste un point d'entrée de compatibilité vers le nouvel assembleur.

Pour reconstruire et vérifier localement :

    python3 build_valdris.py
    python3 build_valdris.py --check
    python3 .github/scripts/validate_valdris.py

La CI exécute deux assemblages consécutifs et compare les SHA-256 du HTML. Elle ne pousse jamais de correctifs sur la branche source.

## Commandes

- Glisser sur la carte pour déplacer la caméra.
- Pincer à deux doigts pour zoomer sur écran tactile.
- Utiliser les boutons à l'écran pour les actions, les armées et le village.
- Clavier : V pour basculer entre la carte et le village ; 1, 2, 3 pour sélectionner les légions disponibles ; A pour sélectionner toutes les armées.

- Phase 3 — WorldMap initial : 3 rivières, 4 lacs, 11 ponts avec masque de franchissement partagé, surfaces d'eau, contrôle de ponts et bonus d'or ; palettes de biomes et végétation adaptées à la région. Le pathfinding A*, la dispersion complète et les validations visuelles restent en cours.
