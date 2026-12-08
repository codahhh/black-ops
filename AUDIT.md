# BLACK OPS — suivi BUG HUNT / MISS HUNT

État du lot : **audit et stabilisation partiels**, pas certification d'un jeu complet. Ce fichier sert de liste de reprise. Les données ci-dessous distinguent les essais exécutés des risques à vérifier.

## Périmètre inspecté

- Inventaire initial : 141 fichiers du projet hors dépendances et compilation, dont 15 modules/feuilles `src` et 9 fichiers de tests initiaux ; environ 53 Mo dans `public`. Aucun TypeScript dans les sources.
- Lecture des modules jeu, contrôles, environnement/chunks, port, rigs, animation, AFK, audio, carte, interface, paramètres et stockage ; examen du service worker, manifeste, HTML, configuration et tests. Contrôle syntaxique Node de tous les modules JS et build Vite.
- Vérification structurelle de 26 GLB et de leurs références externes : aucun fichier référencé manquant. Cela ne valide ni leur qualité artistique ni toutes leurs animations. Tests de présence des sons Ogg/MP3 existants ; le cache hors ligne a été exercé dans Chromium.
- `npm audit --omit=dev` : aucune vulnérabilité signalée lors de ce passage. Cela n'est pas un audit de sécurité exhaustif.
- Les ressources binaires, les licences, les capacités GPU et les navigateurs n'ont pas tous été examinés manuellement. Les requêtes et la console ont été observées dans les scénarios mentionnés, pas dans toutes les situations possibles.

## Bugs identifiés et corrigés dans ce lot

| ID | Gravité | Reproduction / problème | Correction et vérification |
|---|---|---|---|
| B01 | P0 | En bloquant `fp-rifle.glb`, une nouvelle partie échouait et `destroy()` écrasait l'ancienne sauvegarde. | Nettoyage sans sauvegarde après échec ; sauvegarde initiale différée. Reproduction avant/après et test navigateur permanent. |
| B02 | P1 | Tir puis rechargement immédiat de la page avant l'autosave : munitions non enregistrées. | Sauvegarde à `pagehide` et quand le document devient caché ; comparaison navigateur avec/sans les écouteurs et test permanent. Une fermeture forcée du processus peut toujours empêcher ces événements. |
| B03 | P1 | Une sauvegarde avec `stage: "bad"` reprenait avec objectif `NaN`, puis était écrasée. Des coordonnées extrêmes pouvaient aussi bloquer les boucles de terrain. | Validation, désactivation de Continuer et message pour sauvegarde illisible ; données conservées et confirmation avant remplacement. Anciens champs optionnels admis. Tests unitaires et navigateur. |
| B04 | P1 | Perte de capture du joystick tactile : l'entrée restait active. | Réinitialisation à perte de capture, pause et perte de focus ; idem pour la capture du regard et du sprint. Événements tactiles CDP ; test permanent pour le joystick. |
| B05 | P2 | Le brouillard restait à la distance POTATO après passage à OVERRIDE. | Mise à jour immédiate de `fog.far` ; essai bas/haut en navigateur. |
| B06 | P2 | Les arbres chargés en POTATO gardaient leurs ombres désactivées en OVERRIDE. | Mise à jour des modèles partagés avant reconstruction des chunks ; test des trois modes. |
| B07 | P1 | À l'activation, le service worker supprimait tous les caches de l'origine, y compris ceux d'autres applications. | Suppression limitée aux anciens caches `blackops-`, lecture du cache courant et écriture réseau attendue. Tests simulés et activation réelle avec cache étranger conservé. |
| B08 | P2 | Un fichier de végétation manquant faisait échouer le lot entier de quatre modèles. | Chargement indépendant, avertissement conservé et ressources disponibles utilisées. Test navigateur avec un GLB bloqué. |
| B09 | P1 | Le joueur traversait la table de la radio. | Collision de la table ; les collisions permettent aussi de sortir d'un objet si une ancienne sauvegarde place le joueur à l'intérieur. Reproduction avant/après, tests unitaires et navigateur, mission rejouée à pied. |

Total de ce lot : **9 problèmes identifiés et corrigés**, pas une estimation du nombre total de bugs du projet. Le changement de capture du regard/sprint, la conservation des champs inconnus à la racine d'une sauvegarde et l'attente des écritures cache sont des renforcements préventifs ; ils ne sont pas comptés séparément comme bugs reproduits. Les tests de perte de ressource provoquent volontairement des erreurs réseau.

## MISS HUNT — état réel

| Système | État et travail restant |
|---|---|
| Campagne / missions | Une seule mission, trois objectifs, introduction et dossier textuels. Pas de missions secondaires, dialogues jouables, récompenses ni véritable fin de campagne. Créer scénario, contenu, objectifs et transitions dédiés. |
| Carte | Carte schématique de la zone construite, découverte et destination ; pas de guidage d'itinéraire ni carte d'île complète. |
| Personnalisation | Absente : modèles adaptés, aperçu, choix et synchronisation des rigs à produire. |
| Inventaire / loadouts | Deux armes et leurs munitions existent ; pas d'inventaire complet, configurations, objets de mission ou déblocages. |
| Véhicules | Modèles de décor seulement, aucun véhicule pilotable, caméra de conduite ou physique. |
| Monde dynamique | Pas de PNJ, faune simulée, météo, jour/nuit, circulation ou événements dynamiques. Le vent des arbres n'est animé que dans la scène AFK. |
| Monde / collisions | Terrain procédural limité ; base principalement fermée et objets décoratifs sans collisions exhaustives. La radio est corrigée, pas tous les accessoires. Collisions et caméra AFK restent approximatives. |
| Animation et rendu | La main de la carabine ne saisit pas le chargeur ; modèles et décors demandent un travail artistique. Pas de garantie de rendu réaliste commercial. |
| Audio | Mixeur et catégories réellement utilisés ; pas de voix enregistrées, acoustique intérieure ou mix professionnel validé à l'écoute. |
| Expérience utilisateur | Guide de commandes maintenant accessible depuis le menu et la pause ; le briefing n'est pas un tutoriel interactif. Pas de gestion multi-sauvegardes, export ou restauration de sauvegarde endommagée. |
| PWA | Cache hors ligne testé dans Chromium ; installation native, quota limité, mises à jour multi-onglets, Safari/iOS et Android réels restent à vérifier. |

## Vérifications exécutées

- `npm test` : 28/28. `npm run build` : succès, avertissement de bundle principal supérieur à 500 Ko. `node --check` : tous les modules JS contrôlés.
- `npm run test:browser` avec Chromium local et Vite : sept scénarios (échec de chargement et sauvegarde, sauvegarde endommagée, rechargement rapide, qualités, collision/ancienne position, perte de capture tactile, échec partiel de végétation). Test réexécutable via les instructions du README.
- Chromium en rendu logiciel : nouvelle partie, trois objectifs **à pied avec clavier et interaction**, pause, quitter, continuer et progression conservée. Un premier script de chemin s'est arrêté contre le mur du port après dépassement de la trajectoire ; un second itinéraire par la route a réussi sans modifier les collisions du port.
- Desktop et tactile émulés : carte, destinations, progression et dossier ; zoom/glissement tactile ; trois qualités et nombre de chunks ; menu commandes/crédits/paramètres ; audio, volumes et tir tactile. Certains tests de carte placent le joueur directement près des objectifs pour isoler les états : ce ne sont pas des tests de trajet.
- Deux cycles AFK : gameplay et rechargement figés, caméra/animation, retour et sauvegarde ; échec de chargement AFK et reprise ; audio et carte hors ligne. Service worker v21 activé avec conservation d'un cache d'une autre application.
- Mesure indicative **en Chromium logiciel uniquement** : au point d'essai, environ 166/170/195 appels de rendu et 792 213/882 321/1 321 551 triangles pour POTATO/BALANCED/OVERRIDE ; échantillon court environ <1/3/2 images/s dans cet environnement. Ces chiffres ne représentent pas un GPU réel et ne prouvent pas la fluidité mobile ; la charge graphique mérite un profilage et une optimisation sur appareils réels. Trois allers-retours de chunks, au même point, ont stabilisé les compteurs Three.js à 170 géométries et 52 textures ; ce n'est pas un test mémoire longue durée.

## Prochains lots prioritaires

- [ ] P0/P1 : tests avec stockage plein/interdit, coupure brutale, ancien service worker et plusieurs onglets ; récupération/export de sauvegarde sans écrasement ; tests de longue durée et perte de contexte WebGL.
- [ ] P1 : mesurer et réduire la charge GPU/mémoire sur Android, iOS et PC réels ; vérifier prise en main tactile, audio et installation PWA natives ; compléter les collisions des accessoires sans piéger d'anciennes sauvegardes.
- [ ] P2 : finaliser un tutoriel utilisable et un retour de fin de mission, animation de recharge, cohérence des décors et accessibilité ; améliorer carte et gestion des sauvegardes.
- [ ] P2/P3 : concevoir et produire séparément personnalisation, inventaire/loadouts, véhicules, PNJ, monde dynamique et campagne. Ne pas les annoncer avant intégration et essais réels.
- [ ] Vérifier Firefox, Safari, iOS/Android, compatibilité installée, FPS/mémoire sur longues sessions et scénarios de navigation/interactions non couverts. Aucun de ces résultats n'est revendiqué ici.

## Lot gameplay prioritaire — état partiel

**Plan de reprise** : (1) tir/pistolet et audio, (2) contrôles simultanés, (3) transitions AFK, (4) matériaux et munitions, (5) véhicules, PNJ et navigation inter-îles, (6) HUD et personnalisation. Les points 4 à 6 ne sont pas réalisés ; ce lot ne constitue pas la mise à jour complète demandée.

- Le son de tir préchargé et décodé démarre dans l'événement de tir accepté. Un son de tir non disponible n'est pas joué en retard ; une erreur de chargement reste signalée dans la console. Les autres effets conservent leur comportement de chargement différé. Ceci ne garantit pas une latence matérielle nulle.
- L'option persistante « I’m listening to music » coupe toutes les catégories via le bus général, sans modifier leurs réglages individuels.
- Le pistolet conserve la dernière pose du clip pendant le fondu de retour. Cela évite que le clip soit désactivé avant le fondu ; ce n'est pas une validation artistique des mains ou de toutes les transitions.
- Tir et sprint tactiles identifient le doigt propriétaire et libèrent leurs captures à la pause ou perte de focus ; le joystick, le regard et les actions restent indépendants. La caméra AFK utilise désormais un balayage borné au lieu d'une rotation continue en terrain dégagé. Ces corrections ne certifient pas toutes les positions et collisions possibles.
- `public/sw.js` est passé en v23 pour actualiser les ressources de l'application installée ; le stockage de progression n'a pas changé.

**Vérifications exécutées pour ce lot** : `npm test` (32/32), `npm run build` (réussi, avertissement bundle > 500 Ko), `scripts/browser-regressions.mjs` (7/7), `scripts/priority-regressions.mjs` (tir synchrone sur buffer en cache, refus sans doublon, deux tirs au pistolet et fondu idle, joystick/tir/sprint simultanés en événements tactiles CDP, sourdine persistante et réactivation). Deux cycles AFK en Chromium ont aussi vérifié le gel de la position, du regard, de l'état et du rechargement, le mouvement caméra/tête et le retour. Tests navigateur en Chromium logiciel uniquement : aucune mesure de latence acoustique réelle, aucun test sur PC ou mobile physiques, ni validation des 16 scénarios demandés.

**Restant** : impacts différenciés, vraies caisses et réapprovisionnement sauvegardé, véhicules jouables, ennemis et avant-postes, plusieurs îles et bateau, personnalisation et aperçu, refonte complète du HUD, tests sur appareils et tous les scénarios demandés. Les véhicules de décor et les caisses de décor ne sont pas des systèmes jouables. La version v23 a été vérifiée hors ligne sur un aperçu de production en Chromium : démarrage, cinq lieux de la carte, destination et dossier. Installation native et autres navigateurs restent à tester.

## Lot correctif — nouvelles régressions

- **Sauvegarde d'équipement :** des champs de munitions malformés ou hors limites étaient acceptés, puis remplacés/clampés à la reprise. Ils sont désormais signalés comme illisibles sans écraser les données ; les anciens champs optionnels manquants restent acceptés. Tests unitaires et navigateur.
- **Audio de tir :** `Promise.all` terminait la préparation dès le premier échec alors que d'autres sons chargeaient encore. On attend les autres résultats avec une limite de huit secondes pour éviter un écran de chargement indéfini ; une variante de carabine disponible remplace immédiatement une variante manquante. Si aucun son n'est disponible à temps, le tir reste silencieux plutôt que tardif. Tests unitaires avec échec et chargement bloqué simulés ; pas de mesure acoustique réelle.
- **Entrées mixtes :** un `mouseup` ou une perte de verrouillage souris pouvait relâcher un tir tactile encore maintenu. Les sources souris et tactile sont suivies séparément ; les tests reproduisent les événements en Chromium et vérifient aussi le tir souris avec verrouillage effectif.
- **Carte :** un deuxième doigt pouvait interrompre le glissement du premier. La capture appartient désormais au pointeur initial et la perte de capture le libère ; test multitouche CDP.
- Service worker incrémenté en v24 pour propager le nouveau code. Le test hors ligne de l'aperçu de production a vérifié le lancement, la carte, une destination et le dossier.

Vérifications effectuées : `npm test` 36/36 ; `npm run build` réussi avec avertissement de bundle >500 Ko ; sept tests navigateur existants, tests ciblés de contrôles/carte/sauvegarde, tests prioritaires et deux cycles AFK réussis sous Chromium en rendu logiciel. Un premier test navigateur de sauvegarde était mal isolé : le `pagehide` du jeu écrasait la donnée injectée par le test ; relancé dans un contexte vierge, le scénario passe. Pas de tests sur matériel mobile/PC physique, ni de garantie d'absence d'autres bugs.
