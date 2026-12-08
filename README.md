# BLACK OPS — Opération Sillage

Prototype d'exploration FPS solo en français sous Three.js. Cette itération améliore la base côtière et ajoute un stand de tir : elle ne constitue **pas** un FPS commercial terminé. Les sources et licences des ressources utilisées sont détaillées dans [ASSET-CREDITS.md](ASSET-CREDITS.md).

## Démarrer

```sh
npm install
npm run dev
```

Ouvrir l'adresse affichée dans un navigateur compatible WebGL. Pour la production : `npm run build`, puis `npm run preview`. Tests unitaires : `npm test`. Le suivi des limites et de l’audit est dans [AUDIT.md](AUDIT.md). L'installation PWA et le service worker nécessitent HTTPS (ou localhost) et une version de production. Après une première visite en ligne et l'installation du service worker, les ressources du prototype sont mises en cache pour une utilisation hors ligne. Les données de progression et paramètres sont stockés dans le navigateur ; vider les données du site les efface. Les sauvegardes ne sont pas transférées automatiquement entre adresses ou appareils.

Pour installer l’application, ouvrez **INSTALLER** dans le menu principal. Sur Chrome ou Edge, utilisez le bouton d’installation lorsqu’il est proposé ou le menu du navigateur. Sur iPhone/iPad, ouvrez le site dans Safari puis choisissez **Partager → Sur l’écran d’accueil**. Une connexion est nécessaire à la première visite pour télécharger les ressources ; l’installation et le mode hors ligne dépendent du navigateur et de l’espace disponible.

## Jouer

Nouvelle partie → Déployer. Sur ordinateur, cliquer dans le jeu pour capturer la souris : ZQSD ou WASD pour se déplacer, souris pour regarder, Shift pour courir, espace pour sauter, C pour s'accroupir et E pour interagir. Clic gauche tire (maintenir pour la carabine), R recharge, 1 et 2 changent d'équipement. Les trois cibles d'entraînement sur la route réagissent aux tirs. Échap ou Pause ouvre le menu de pause. Approchez-vous de la radio marquée, puis du belvédère, et interagissez à chaque étape. Position, mission, équipement et munitions sont enregistrés automatiquement et à la pause.

Depuis la pause, **CARTE LOCALE** présente un relevé schématique calculé depuis le terrain jouable, les lieux découverts et l’objectif actuel. La carte se déplace au doigt ou à la souris et se zoome avec les boutons ou la molette ; sélectionnez un lieu pour afficher sa fiche et définir une destination. La distance à vol d’oiseau est affichée dans le HUD, sans guidage automatique. Les découvertes et la destination sont sauvegardées. Le **DOSSIER DE MISSION** récapitule les trois étapes réelles et leur progression.

Les paramètres (aussi accessibles depuis la pause) règlent la qualité, l’échelle de rendu, la sensibilité, le volume général et les volumes musique, effets, ambiance, interface et voix, le champ de vision et les mouvements de caméra. Les changements sont immédiats, sauf l’anticrénelage qui nécessite de relancer une partie.

Dans le menu pause, **AFK MODE** présente le commando dans la scène actuelle, sans faire avancer le gameplay ; **RESUME GAME** ou Échap reprend la partie. La musique suit les volumes général et musique. Désactiver les mouvements de caméra (ou demander les mouvements réduits au système) fige la caméra cinématique.

Sur tactile, utiliser le joystick à gauche, faire glisser le doigt sur la scène pour regarder et utiliser les boutons à droite. Le sprint se maintient. Le mode paysage est recommandé.

## Technique et limites

Le terrain est chargé par chunks autour du joueur et libéré hors de portée. La végétation et les rochers utilisent des scans GLB et un LOD masqué au loin ; la qualité règle le nombre d'objets, la résolution et les ombres. La base utilise des formes architecturales et des textures PBR, mais les bâtiments restent procéduraux, simples et fermés. Les arbres et bâtiments ont des collisions approximatives ; les petits accessoires n'en ont pas. Les deux équipements utilisent des modèles de bras skinnés avec gants : le pistolet dispose de clips de repos, marche, tir et recharge ; la carabine utilise une pose de prise, le mouvement du doigt au tir et une recharge procédurale. Une couche commune anime les déplacements, la course, la posture, le saut, l’atterrissage, les interactions, le regard et les changements d’équipement. La main de la carabine ne saisit pas encore le chargeur : ce n’est pas une animation complète de manipulation. Le pistolet dispose d’une représentation animée et d’un modèle Poly Haven en secours ; les accessoires du port sont stylisés. Le ciel utilise une photographie HDR, tandis que les bâtiments et plusieurs éléments restent des formes simples : le rendu réaliste demandé reste incomplet. Les musiques (menu, terrain, côte et AFK), le vent, la mer, les oiseaux et les effets sont locaux. Les impacts et interactions émettent depuis leur position 3D ; les pas, armes et ambiances de fond sont centrés sur le joueur. Le volume général et les cinq catégories sont indépendants et sauvegardés ; le réglage voix est prévu pour de futures voix, absentes du prototype. Les fichiers Ogg possèdent une version MP3 de repli pour les navigateurs qui ne les décodent pas. La lecture démarre après une interaction, selon les règles du navigateur.

Les préréglages POTATO, BALANCED et OVERRIDE correspondent aux qualités basse, équilibrée et élevée : les mêmes rigs FPS sont utilisés aux trois niveaux. Les bras sont requis au chargement pour éviter une arme flottante en cas de fichier manquant. AFK MODE utilise un personnage tactique distinct du viewmodel FPS, avec deux clips de posture retargetés et un mouvement de tête procédural. La caméra évite les obstacles approximatifs du jeu et des volumes autour des accessoires proches : cela ne garantit pas une absence de traversée dans toutes les configurations. La tenue et les animations sont des ressources adaptées, pas un commando marine sur mesure.

L’audio utilise des ressources sous licence, non des compositions originales pour BLACK OPS. Il n’y a pas de voix, de simulation acoustique intérieure ou de système de combat dynamique ; le mix et la compatibilité doivent être évalués à l’écoute sur matériel réel.

La carte est une zone d'essai procédurale, pas une île complète. Il n'y a ni ennemis, ni personnalisation de l’opérateur, ni inventaire complet ou véhicules pilotables, ni PNJ, météo ou cycle jour/nuit. La carte est limitée aux lieux construits et ne représente pas une île complète. Le briefing est textuel. La qualité artistique n'atteint pas celle d'un jeu commercial ; une production de décors, d'animations et de sons dédiés reste nécessaire. Le tactile a été vérifié en émulation, mais les performances, l'audio et l'installation doivent encore être testés sur de véritables appareils Android et iOS.

## Régressions navigateur (facultatif)

Le paquet de test ne télécharge pas de navigateur. Lancez d’abord `npm run dev -- --port 5175`, puis dans un autre terminal, avec Chromium installé localement :

```sh
CHROMIUM_PATH=/chemin/vers/chromium npm run test:browser
```

`AUDIT_URL` permet de changer l’adresse du serveur Vite. Les essais utilisent un contexte Chromium isolé et testent notamment les chargements interrompus, sauvegardes, collisions et contrôles tactiles émulés. Ils ne remplacent pas les essais sur appareils réels.
