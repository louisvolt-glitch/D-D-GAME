# 🐉 Table D&D — Maître du Jeu IA pour Google TV

Une table de **Donjons et Dragons** (5e édition) sur la télévision : un Maître du Jeu IA raconte l'histoire avec des voix différentes, affiche les cartes tactiques, gère les fiches et les dés, et on joue **à la voix**, avec la manette de la Google TV.

- **Histoire** : Gemini (Google).
- **Voix** : ElevenLabs, avec la voix intégrée de la TV en secours.
- **Hébergement** : GitHub Pages, donc pas besoin de PC allumé.
- **Application Google TV** : un APK fabriqué automatiquement par GitHub, installé avec Downloader.

| Lien | Adresse |
|---|---|
| Table en ligne | https://louisvolt-glitch.github.io/D-D-GAME/ |
| Dernière application (à entrer dans Downloader) | https://github.com/louisvolt-glitch/D-D-GAME/releases/latest/download/TableDnD.apk |

---

## ✨ Ce que fait l'application

- **🏠 Menu d'accueil** : continuer la dernière campagne, en charger une autre, en commencer une nouvelle, ouvrir l'aide ou les réglages.
- **🛡️ Création de personnages pas à pas**, selon les règles officielles :
  - d'abord son physique (homme ou femme, âge, carrure, cheveux, coiffure, signe distinctif ; « Peu importe » laisse le hasard choisir) ;
  - le peuple et la sous-race, la classe, l'historique, l'équipement de départ, l'alignement, le nom, le trait de caractère et le passé ;
  - des ⭐ sur les choix les plus cohérents ;
  - les caractéristiques (répartition conseillée, placées soi-même ou aux dés 4d6), les compétences, la sous-classe du niveau 1, les sorts de départ et les langues ;
  - un récapitulatif avec la fiche calculée : points de vie, classe d'armure, sauvegardes, compétences ;
  - **un portrait unique peint par Gemini** (physique + peuple + tenue de sa classe, avec une pose, une expression, une lumière et un fond tirés au hasard ; « 🎨 Autre portrait » en peint un nouveau). Il est gardé sur l'appareil et s'affiche dans le panneau de combat et les cartes du groupe. Le modèle d'images se règle dans ⚙️ Réglages ; il demande une clé Gemini avec facturation.
- **📜 Choix de l'aventure** : trois chapitres adaptés au groupe, affichés en entier. L'histoire commence au tout début.
- **🎙️ Jeu à la voix** : on parle dans la manette et le MJ répond à voix haute. Le texte affiché **suit la voix**, et les cartes, les pions et l'ambiance sonore changent selon les lieux.
- **🎯 Aides de jeu** :
  - à qui c'est le tour, et l'ordre d'initiative en combat ;
  - trois actions suggérées ;
  - des **boutons 🎲 pour les jets demandés**, avec le bon bonus. Les résultats sont envoyés au MJ automatiquement.
- **❤️ Points de vie toujours visibles** sur la carte, qui deviennent rouges quand un personnage est en danger.
- **🐉 317 monstres officiels** du SRD 5.1 : la table garde leurs vraies statistiques, suit leurs points de vie (⚔️ Ennemis sur la carte), compare les attaques à leur CA et lance leurs propres attaques contre les personnages. Le MJ raconte les résultats.
- **📏 Règles du Manuel des joueurs appliquées par l'app** : coups critiques, jets contre la mort (comptés), PV temporaires, états (avantage, désavantage, critiques automatiques), épuisement, classe d'armure, bonus d'attaque et dégâts des armes, ressources de classe (Rage, ki…), emplacements de sorts, sorts préparés, repos court et long, amélioration de caractéristiques, initiative, capacités des monstres (attaques multiples, recharge, actions et Résistance légendaires). Règles optionnelles dans les réglages : dons, humain variante, multiclassage, points d'expérience.
- **🔮 317 sorts officiels** du SRD 5.1 : la table vérifie que le sort est connu ou préparé et que la cible est à portée, dépense l'emplacement, lance les dégâts ou les soins une seule fois, fait faire les sauvegardes, gère la concentration, les emplacements plus élevés et les tours de magie qui grandissent.
- **🛡️ Capacités de classe du SRD** ajoutées à la fiche à chaque niveau (une sous-classe officielle par classe) ; les plus courantes sont appliquées par la table : Attaque supplémentaire, Attaque sournoise, Châtiment divin, Second souffle, Imposition des mains, Fougue, Inspiration bardique, arts martiaux, Champion, Critique brutal, styles de combat et expertise.
- **📏 Grille de combat** : chaque carte a sa propre grille, posée sur la grille imprimée quand la carte en a une (1 case = 1,50 m ; les cartes à cases de 3 m sont subdivisées). La table vérifie les déplacements, l'allonge, la portée des armes et des sorts, et résout les attaques d'opportunité.
- **🗺️ Lieux et brouillard** : pour chaque carte, l'app connaît les murs, les portes (fermées, verrouillées, secrètes), l'eau, le terrain difficile, les gouffres, les hauteurs et les objets (coffres, pièges, leviers, trésors). Elle fait contourner les murs, ouvre les portes au passage, déclenche les pièges, applique les chutes, vérifie la ligne de vue et les abris, et dévoile la carte au fur et à mesure de ce que voient les personnages (brouillard désactivable dans les réglages). Gemini reçoit ce que le groupe voit et ce qui est caché.
- **📖 Livre d'aventure** : importe ta copie de l'aventure (fichier Markdown .md) dans Réglages → 📖 Importer un livre d'aventure. Elle reste dans la mémoire de la TV (jamais sur GitHub). Les cartes et leurs zones sont reliées aux sections du livre (ex. « Wave Echo Cave > W9 ») : le MJ reçoit le texte de la salle où se trouve le groupe et des lieux dont on parle. Les cartes de *Phandelver and Below* sont déjà reliées (Wave Echo Cave W1–W20, repaire de Cragmaw H1–H8, Phandalin, Thundertree, Old Owl Well, Wyvern Tor, château de Cragmaw, repaire des Rousse-Marque, embuscade gobeline). Range ton fichier dans le dossier `livres/` : il est exclu de GitHub.
- **🎲 Arbitrage** : le DD d'un test est fixé avant le jet et caché aux joueurs ; la difficulté des rencontres et le moral des monstres suivent le Guide du maître.
- **📜 Fiches de personnage** complètes, tenues à jour par le MJ.
- **📓 Carnet de quête** : objectifs, personnages rencontrés, lieux visités, chronique.
- **⭐ Montée de niveau guidée** : les gains expliqués simplement, les points de vie, puis les choix imposés par les règles.
- **🧠 Mémoire de la campagne** : une chronique résumée tenue à jour automatiquement, et un **« Précédemment dans… »** lu par le narrateur quand on reprend une partie.
- **📖 Aide et règles pour débutants** : 15 sujets, du « C'est quoi D&D ? » au combat et à la magie.
- **💾 Sauvegardes** : plusieurs campagnes, sauvegarde automatique dans la TV, export et import.

---

## 🚀 Mise en route

### 1. Publier la table en ligne (une seule fois)

1. Le dépôt doit être **public** : c'est obligatoire pour GitHub Pages gratuit.
2. Sur GitHub, va dans **Settings → Pages → Build and deployment → Source : Deploy from a branch**, choisis la branche `main` et le dossier `/ (root)`, puis **Save**.
3. Après une ou deux minutes, la table est en ligne à l'adresse indiquée plus haut.

### 2. Fabriquer l'application Google TV (une seule fois)

1. Sur le PC, ouvre `local/CLE_ANDROID_A_METTRE_DANS_GITHUB.txt`. Ce fichier n'est jamais publié.
2. Sur GitHub, va dans **Settings → Secrets and variables → Actions → New repository secret**, puis crée les deux secrets `KEYSTORE_PASSWORD` et `KEYSTORE_BASE64` avec les valeurs du fichier.
3. Dans l'onglet **Actions → Construire l'APK Google TV**, clique sur **Run workflow**. Après environ 3 minutes, une coche verte apparaît et l'APK est publié dans **Releases**.
4. ⚠️ Garde précieusement `local/tabledd.p12` et le fichier de la clé, par exemple sur une clé USB. Sans eux, les mises à jour ne pourront plus s'installer par-dessus l'application.

### 3. Installer sur la Google TV

1. Installe **Downloader** (AFTVnews) depuis le Play Store.
2. Autorise-le à installer des applications. Active d'abord le mode développeur : **Paramètres → Système → À propos**, puis appuie 7 fois sur « Build du système d'exploitation Android TV ». Ensuite, va dans **Paramètres → Applications → Sécurité et restrictions → Sources inconnues** et active **Downloader**. Le chemin exact peut varier selon le modèle.
3. Dans Downloader, entre l'adresse de la dernière application (tableau plus haut). Astuce : le raccourcisseur d'adresses d'AFTVnews donne un code de quelques chiffres, plus rapide à taper.
4. Installe. L'icône **Table D&D** apparaît dans les applications ; ajoute-la aux favoris de l'écran d'accueil.
5. Au premier lancement, entre tes clés **Gemini** et **ElevenLabs** dans ⚙️ Réglages, puis choisis **« Enregistrer et tester »**.
   - Le zéro est barré (0) pour ne pas le confondre avec la lettre O.
   - Pour éviter de taper les clés avec la manette, l'application Google TV du téléphone permet de coller du texte.
   - Les clés restent **uniquement dans la TV**, jamais sur GitHub.

On peut aussi ouvrir la table dans un navigateur, mais seule l'application donne accès au micro de la manette.

---

## 🎮 Jouer

### Commencer une campagne
**🛡️ Nouvelle campagne** se déroule en trois étapes :
1. Choisis le nombre d'aventuriers, de 1 à 6.
2. Chaque joueur crée son personnage, question par question. Tu peux aussi choisir « Décrire librement » pour le présenter en une phrase.
3. Choisis l'une des trois aventures proposées : le MJ commence l'histoire au tout début.

Une nouvelle campagne n'efface jamais les autres : elles restent dans **📚 Charger une autre campagne**.

- **Une vraie histoire derrière chaque option** : en plus de l'accroche, le MJ prépare pour chaque option un plan secret (but final, méchant, 4 à 6 étapes avec leurs lieux et cartes, secrets, rebondissements). Les joueurs ne voient que l'accroche. Pendant la partie, le MJ suit l'étape en cours sans jamais forcer les joueurs, et ramène doucement l'intrigue vers eux s'ils s'en écartent.
- **Livres intégrés, sans import sur la TV** : range tes livres (.md) dans `livres/` (jamais publié) et lance `chiffrer_livres.bat`. Il les chiffre avec ta clé Gemini du fichier `.env` dans `assets/livres/` ; envoie ce dossier sur GitHub. Au démarrage, la TV (qui a la même clé Gemini) les déchiffre toute seule. Sans ta clé, les fichiers publiés sont illisibles. Relance le .bat si tu ajoutes un livre ou changes de clé Gemini.
- **Monstres hors SRD** : l'application lit les fiches de monstres présentes dans tes livres, et un bestiaire au format CSV (export 5etools : colonnes Name, AC, HP, Strength…, Actions) rangé dans `livres/` (ex. `livres/Bestiary.csv`), chiffré par `chiffrer_livres.bat` comme les livres. Le MJ met alors en jeu un Nothic ou un Kobold Warrior avec leur vrai profil (CA, PV, attaques, résistances, sauvegardes, actions légendaires). Les profils restent en anglais. Ne publie jamais le CSV en clair.
- **Options tirées de tes livres** : si des livres d'aventure sont importés sur la TV, une des trois options est une vraie aventure de ces livres (marquée 📖), adaptée au niveau du groupe. Son plan suit les chapitres du livre et, à chaque étape, le MJ reçoit le texte de la section correspondante.

### La barre du bas
| Bouton | Rôle |
|---|---|
| 🎙️ **Parler — Lorien** (OK) | Dire ce que fait ce personnage. **◀** sur ce bouton change de personnage |
| 🔊 **Répéter** | Réécouter la dernière scène |
| ⌨️ | Écrire au clavier (secours) |
| 📜 | Fiches des personnages |
| 📓 | Carnet de quête et chronique |
| 📖 | Aide et règles |
| 🏠 | Menu d'accueil |
| ⚙️ | Réglages |

**Au-dessus de la barre**, la bande d'aide affiche :
- à qui c'est le tour ;
- les jets à lancer (🎲, avec ❓ pour comprendre le jet) ;
- les montées de niveau (⭐) ;
- trois actions suggérées.

**À la manette :**
- les flèches passent d'un bouton à l'autre ;
- **▲▼** fait défiler le récit ;
- **Retour** revient en arrière : depuis le jeu, il ouvre l'accueil.

### Commandes vocales
| Tu dis | Effet |
|---|---|
| « Nouvelle campagne » | Préparer le groupe et choisir une aventure |
| N'importe quelle action | Envoyée au MJ au nom du personnage qui a la parole : « J'ouvre la porte », « Je questionne l'aubergiste »… |
| « Varga, je fouille le coffre » | Donne la parole à Varga et envoie son action |
| « Lance le dé » | Lance le prochain jet demandé par le MJ |
| « Suggestion deux » | Choisit une des actions suggérées |
| « Lance un d20 plus 5 », « Jet 2d6 » | Jet de dé libre |
| « Répète » | Réécouter la dernière scène |
| « Aide » / « Règles » | Ouvrir l'aide |
| « Réglages » | Ouvrir les réglages |

Quand tu parles, la musique et la voix du MJ se coupent automatiquement.

### Chacun son tour
Comme à une vraie table, **le MJ ne fait jamais agir vos personnages à votre place** : il décrit le monde, joue les PNJ et les monstres, raconte le résultat de **votre** action en quelques phrases, puis vous rend la main.
- **Le bouton Parler** affiche le personnage qui a la parole. Il suit automatiquement celui à qui le MJ s'adresse : « Varga, que fais-tu ? ».
- **🔁 Tour de table**, hors combat, quand le MJ s'adresse à tout le groupe : l'application demande à chaque personnage, l'un après l'autre, ce qu'il fait. Quand tout le monde a parlé, les actions partent **ensemble** au MJ.
  - ⏭️ **Passer** : ce personnage ne fait rien de particulier.
  - 📤 **Envoyer maintenant** : sans attendre les autres.
  - **Retour** : annule le tour de table en cours.
  - Le tour de table se désactive dans ⚙️ Réglages.
- **En combat**, on suit l'ordre d'initiative : seul le personnage dont c'est le tour agit, puis le MJ fait jouer les monstres et s'arrête au personnage suivant.

---

## ⚔️ Tester les combats sur l'ordinateur

Double-clique sur `tester_combats.bat` (Python doit être installé). Une page s'ouvre dans le navigateur : choisis les personnages, le niveau, les monstres et la carte, puis **Lancer le combat**.

- La TV et les téléphones des joueurs s'affichent côte à côte. Sans Firebase, sans Wi-Fi.
- Le Maître du Jeu simulé répond tout de suite et ne consomme pas Gemini. On peut aussi choisir le vrai MJ.
- Choix « De vrais cellulaires » : le code QR ouvre la page des téléphones du site, avec ta base Firebase.
- Réglage des dés : l'application, un bouton sur le téléphone ou de vrais dés.
- **⭐ Niveau +1**, **😴 Repos** et **🤫 Secret** essaient les montées de niveau, les sorts du jour et les messages secrets.
- **📋 Copier le rapport** copie l'état du combat et les derniers messages, pour signaler une erreur.
- Tout reste sur l'ordinateur, à part des vraies campagnes.

## 📱 Téléphones des joueurs

Chaque joueur voit sa fiche sur son téléphone (attaques et sorts, inventaire, caractéristiques et compétences, talents) et y écrit son action **en secret** : la TV montre seulement qui est prêt. En combat, pendant son tour, il déplace aussi son pion en touchant une case bleue sur la carte du téléphone (vitesse, murs, pièges et attaques d'opportunité sont appliqués). Quand il écrit un sort, le téléphone le reconnaît et dit s'il peut être lancé : emplacements, préparation, portée, murs entre lui et la cible. Même chose pour les armes, avec l'avantage ou le désavantage.

Sur son téléphone, chaque joueur peut aussi :

- **lancer ses dés** (bouton 🎲) ou entrer le chiffre d'un vrai dé ; le résultat s'affiche sur la TV ;
- **répondre à ses réactions** (Bouclier, Esquive instinctive, Protection) ;
- **placer la zone d'un sort** du doigt et voir qui est touché, alliés compris, avant de confirmer ;
- **recevoir un message secret** du Maître du Jeu ;
- **donner un objet ou de l'or** à un autre joueur ;
- **monter de niveau et préparer ses sorts**, tous en même temps ;
- **être averti** que c'est son tour : son et écran lumineux, plus la vibration sur Android (Safari sur iPhone ne la permet pas aux pages web).

1. Dans la [console Firebase](https://console.firebase.google.com/), crée un projet gratuit, puis une **Realtime Database** en mode verrouillé.
2. Dans l'onglet **Règles**, colle le contenu de `outils/firebase_regles.json`, puis publie.
3. Sur la TV : ⚙️ Réglages → **📱 Téléphones** → colle l'adresse de la base, puis **Tester la connexion**.
4. Menu → **📱 Connecter les téléphones** : chacun scanne le code QR et touche son personnage.

Le code QR contient le code secret de la table : ne le publie pas. **🔄 Nouveau code** déconnecte tous les téléphones. L'adresse de la base et le code restent dans la TV, jamais sur GitHub.

---

## 💾 Sauvegardes

- **Automatique (application)** : tous les 3 tours, et à chaque « Continuer », la campagne est enregistrée dans **Téléchargements/TableDnD**, avec un fichier par campagne.
- **Manuelle** : ⚙️ Réglages → **📤 Exporter la partie** crée un fichier dans Téléchargements. Dans un navigateur, l'accueil le rappelle après 10 tours sans copie.
- **Import** : ⚙️ Réglages → **📥 Importer une partie**. Le fichier devient une nouvelle campagne, sans rien écraser. La TV a besoin d'un gestionnaire de fichiers : si l'application affiche « Aucun gestionnaire de fichiers », installe *File Commander* ou *X-plore* depuis le Play Store.

**Mettre à jour l'application sans perdre ses parties :** installe le nouvel APK **par-dessus** l'ancien, avec Downloader et la même adresse. **Ne désinstalle pas** : une désinstallation efface les campagnes et les clés de l'application.

Si tu dois quand même désinstaller :
1. Ouvre chaque campagne avec « Continuer » pour mettre sa sauvegarde à jour.
2. Désinstalle, puis réinstalle.
3. Remets tes clés dans ⚙️ Réglages.
4. Réimporte chaque fichier de **Téléchargements/TableDnD**.

Pour une vraie sécurité, copie aussi ces fichiers hors de la TV de temps en temps, par exemple vers Google Drive avec le gestionnaire de fichiers.

---

## 🔄 Mettre à jour

| Ce qui change | Quoi faire |
|---|---|
| La page (`index.html`, `web/…`), les cartes, les sons | Envoyer sur GitHub. La table se met à jour seule en 1 à 2 minutes, **sans réinstaller** |
| Un fichier de `web/` modifié à la main | Lancer d'abord `python python/versionner_scripts.py` : il change le numéro du fichier dans `index.html` pour que la TV recharge la nouvelle version au lieu de garder l'ancienne en cache |
| Le dossier `android/` | Envoyer sur GitHub. Un nouvel APK est fabriqué (onglet Actions), puis réinstalle-le **par-dessus** avec Downloader |

**Numéro de version :** il suit le numéro de fabrication sur GitHub. **apk-3** dans Releases donne la version **1.3** sur la TV, à vérifier dans **Paramètres → Applications → Table D&D**. Un lancement de la tâche qui n'a rien produit compte quand même : il peut donc manquer des numéros.

### Envoyer les fichiers sur GitHub
- **Recommandé : GitHub Desktop.** Ajoute le dossier, vérifie que `.env` n'apparaît **pas** dans la liste, puis *Commit* et *Push*. Le fichier `.gitignore` écarte tout seul les fichiers privés.
- **Sur le site de GitHub**, attention à trois pièges :
  - le site ignore `.gitignore` : n'envoie jamais `.env` ni le dossier `local/` ;
  - il refuse les fichiers de plus de 25 Mo ;
  - il ne crée pas les dossiers à partir de noms contenant `\`. Ouvre d'abord le bon dossier, puis utilise *Add file → Upload files*, ou tape le chemin avec des `/` dans le nom du fichier, comme `.github/workflows/apk-android.yml`.

---

## 📁 Organisation du dossier

```
├── index.html                 La table de jeu (doit rester à la racine pour GitHub Pages)
├── web/
│   ├── moteur.js              Moteur : Gemini, voix, carte, sauvegardes, fiches, chronique
│   ├── regles.js              Règles de création de personnage (peuples, classes, équipement…)
│   ├── combat.js              Monstres en jeu : PV, CA, attaques, sauvegardes ; sorts des personnages
│   ├── journal.js             Journal de combat round par round et bilan de fin de combat
│   ├── grille.js              Échelle des cartes, distances, déplacements, portées, attaques d'opportunité
│   ├── sorts.js               Les 317 sorts du SRD 5.1 (généré par python/extraire_sorts.py)
│   ├── capacites.js           Capacités de classe du SRD 5.1 (généré par python/extraire_capacites.py)
│   ├── monstres.js            Les 317 monstres du SRD 5.1 en français (généré par python/extraire_monstres.py)
│   ├── aide.js                Contenu de l'aide pour débutants
│   └── constantes.js          Prompts, cartes, voix et sons (généré depuis python/moteur_mj.py)
├── assets/
│   ├── cartes/                Cartes .jpg
│   ├── ambiances/             Musiques d'ambiance (ambiance_*.mp3)
│   └── sons/                  Effets sonores
├── donnees/                   personnages.txt, inventaire.txt (point de départ des anciennes versions)
├── outils/grilles.html        Réglage des grilles de combat de chaque carte
├── android/                   Application Google TV
├── .github/workflows/         Fabrication automatique de l'APK
├── python/                    Bot Discord et serveur local (ancienne version, voir plus bas)
├── local/                     NON publié : clé de l'application, ancien bot, gros fichiers
├── .env                       NON publié : clés pour le bot Discord et le serveur local
└── *.bat                      Raccourcis Windows
```

---

## 🎨 Personnaliser

- **Ajouter une carte** : place le `.jpg` dans `assets/cartes/`, ajoute son nom dans `CARTES_DISPONIBLES` (fichier `python/moteur_mj.py`), puis double-clique sur `generer_constantes.bat`. Pour la grille de combat, ajoute aussi sa grille dans `ECHELLES_CARTES` (`web/grille.js`) : taille de l'image en pixels, taille d'une case de 1,50 m en pixels et décalage de la première ligne ; sans ça, la carte s'affiche sans grille. Ça met à jour `web/constantes.js`, que tu envoies ensuite sur GitHub. Des images d'environ 2 000 pixels de large suffisent pour la TV, et elles s'affichent bien plus vite que des fichiers de 20 Mo.
- **Régler les grilles de combat** : double-clique sur `regler_grilles.bat` (ou ouvre `outils/grilles.html` sur ton site GitHub Pages). Choisis une carte à gauche, zoome avec la molette, puis ajuste la taille des cases et leur position (boutons, flèches du clavier, Maj + glisser, ou 📐 Mesurer en cliquant sur deux coins de cases dessinées). Avec 🖌️ Peindre la zone (rectangle, pinceau ou baguette magique), choisis les cases des vraies pièces et chemins : la grille ne s'affichera que là, et un pion posé dans un mur sera ramené dans la zone. Quand tu as fini, ⬇️ Télécharger grille.js, remplace `web/grille.js` et envoie-le sur GitHub.
  Les onglets 🧱 Murs, 🌊 Terrain, ⛰️ Hauteur, 🧭 Secteurs, 🚪 Objets et 👁️ Vue de l'outil servent à décrire chaque lieu. Les encarts d'une même image (grottes, étages, sous-sols) sont des secteurs séparés, reliés par des passages (escalier « Vers C2E » ↔ « Escalier C2E ») ; les étiquettes de zone (C1, C2 — A…) disent au MJ où sont les personnages : peins les murs, l'eau, le terrain difficile, le vide, les obstacles bas et les escaliers ; indique les hauteurs ; pose les portes (fermées, verrouillées, secrètes), les coffres, les pièges, les leviers et les trésors avec une note pour le MJ ; choisis si le lieu est éclairé ou sombre, et teste ce qu'un personnage voit depuis une case.
- **Cartes de jeu** : l'application utilise uniquement les 186 cartes Universal VTT de Tessa Presents Maps, avec leurs murs, portes et lumières : Lost Mine of Phandelver (35, avec repères et liens vers le livre, dont la grotte et le château des Cragmaw, le repaire des Brigands Rouges, Thundertree et la caverne de l'Écho des Vagues), Dragon of Icespire Peak (16, liées au livre), Phandelver and Below (le village entier de Phandalin), Icewind Dale: Rime of the Frostmaiden (44), Quests from the Infinite Staircase (26), Spelljammer (12), The Wild Beyond the Witchlight (9), Dragons of Stormwreck Isle (8), Don't Say Vecna (6), Shadow of the Dragon Queen (4), Call of the Netherdeep (3), Ghosts of Saltmarsh (15), Heroes of the Borderlands (2, dont les Cavernes du Chaos), Keys from the Golden Vault (1) et 3 lieux libres (tombeau du désert, mausolée d'Ebondeath, temple des îles volantes). Les noms commencent par le code de la campagne (`idrf_`, `qis_`, `sja_`, `wbw_`, `dsi_`, `dsv_`, `sdq_`, `cotn_`, `gos_`, `hob_`, `kgv_`, `pab_`, `dip_`, `divers_`) ; celles de Lost Mine of Phandelver gardent leurs noms (`phandalin_place`, `rencontre_…`). Les très grandes cartes sont réduites à 4096 pixels de côté pour la TV.
- **Salles des livres sur les cartes** : 755 étiquettes de salle (« A14 — Salle du trône ») sont posées sur 80 cartes de donjon, chacune reliée à sa section du livre. Quand un pion entre dans une salle, le MJ reçoit le texte de cette salle (créatures, pièges, trésors), quelle que soit la langue de la narration. Une case séparée de toutes les étiquettes par un mur ou une porte fermée n'en reçoit aucune. Les étiquettes se corrigent dans l'outil de grilles (onglet 🚪 Objets, « Étiquette de zone »). Les Cavernes du Chaos n'en ont pas : la carte VTT suit le plan de 1979, différent de celui de Heroes of the Borderlands.
- **Réglages** : menu par catégories (🎲 Options de jeu, 📜 Règles optionnelles, 🔊 Audio, 🔑 Clés API, 💾 Sauvegardes et livres). Audio : narration ElevenLabs, voix de l'appareil ou désactivée (la clé ElevenLabs devient alors facultative), volumes de la narration, de la musique et des effets, musique baissée quand le MJ parle, musique des menus.
- **Placement des pions par des mots** : dans le bloc [CARTE], le MJ écrit de préférence `zone=A14`, `contact=Gobelin 2`, `vers=Gobelin 2, m=9`, `porte=Porte 3`, `escalier=…`, `objet=…` ou `reste` ; l'application choisit la case exacte (libre, dans la bonne pièce, sans traverser de mur). Les positions en % restent acceptées ; si le récit fait entrer un personnage dans une salle nommée mais que ses x/y tombent ailleurs, il est replacé dans la salle.
- **Escaliers entre étages** : 48 escaliers, échelles et monte-charges relient les cartes d'un même lieu (Axeholm, Icespire Hold, Woodland Manse, Butterskull, forteresse sahuagin, hôtel de ville d'Easthaven, Black Swords, Sunblight, Grimskalle, Id Ascendant, Jarlmoot, palais de Witchlight, Betrayers' Rise, tour de Cianta…). Quand le MJ pose un pion sur un escalier, l'application passe à l'autre carte et pose les pions à l'arrivée. Hors combat, tout le groupe suit ; en combat, seul ce personnage change d'étage et l'écran montre l'étage du personnage dont c'est le tour. Dans l'outil de grilles, un passage peut être relié à un passage d'une autre carte (liste « Mène à »).
- **Importer les murs, portes et lumières d'un fichier VTT** : télécharge les fichiers Universal VTT (.dd2vtt, .uvtt, .df2vtt) de tes cartes dans le dossier `cartes_vtt/` (exclu de GitHub). Dans l'outil de grilles, choisis la carte, onglet 📏 Grille → 📥 Importer un fichier VTT. Accepte d'utiliser l'image du fichier (les murs tombent alors pile dessus), télécharge-la avec ⬇️ et remplace `assets/cartes/<carte>.jpg`. Ensuite, onglet 🧱 Murs → outil 🪣 « Remplir jusqu'aux murs » : un clic dans chaque pièce pour la grille. Les murs et les portes du fichier bloquent la vue et les déplacements dans le jeu, et les lumières éclairent les lieux sombres.
- **Associer une ambiance à une carte** : `AMBIANCES_CONFIG` dans `python/moteur_mj.py`, puis `generer_constantes.bat`.
- **Changer la musique des menus** : `MUSIQUE_MENU` en haut de la partie « Son » de `web/moteur.js`. Elle vaut `ambiance_base.mp3` par défaut.
- **Changer les prompts du MJ** : `PROMPT_BASE` et `PROMPT_CHAPITRES` dans `python/moteur_mj.py`, puis `generer_constantes.bat`.

---

## 🛠️ Dépannage

| Problème | Solution |
|---|---|
| « Clé Gemini refusée » | Vérifie la clé dans ⚙️ Réglages, en particulier les **0** (barrés) et les **O**. Utilise « Enregistrer et tester » |
| « Voix de secours : crédits ElevenLabs épuisés » | La formule gratuite d'ElevenLabs limite le nombre de caractères par mois. Attends le mois suivant ou change de formule |
| Le micro ne marche pas | Utilise l'**application** Table D&D, pas un navigateur. Vérifie la version dans Paramètres → Applications |
| L'application affiche « Réessayer » | La TV n'a pas Internet, ou GitHub Pages n'est pas activé |
| Le MJ oublie de mettre une fiche à jour | Dis-le-lui à voix haute : « Mets à jour la fiche de Lorien, il a perdu 5 PV ». Il renvoie alors la fiche complète |
| Une carte s'affiche lentement | Elle est trop lourde : voir « Personnaliser » |

**Sécurité de la clé Gemini :** dans la console Google Cloud, restreins-la aux « sites web » `https://louisvolt-glitch.github.io/*`. Même si quelqu'un la voyait, elle ne fonctionnerait nulle part ailleurs.

---

## 🖥️ Ancienne version : bot Discord et serveur local

Le dossier `python/` contient la première version du projet :
- **`python/bot.py`** est un bot Discord. Lance-le avec `lancer_bot_discord.bat`. Commandes : `!nouvelle_campagne`, `!continuer`, `!jet`, `!choisir`.
- **`python/serveur_tv.py`** est une table servie depuis le PC sur le Wi-Fi. Lance-la avec `lancer_tv.bat`.

Ils demandent Python 3.10+, **ffmpeg** et `pip install -r requirements.txt`, ainsi qu'un fichier `.env` à la racine, créé à partir de `.env.example`.

⚠️ Cette ancienne version **n'a pas reçu les nouveautés** de la table Google TV : création de personnage, aides de jeu, fiches, carnet, chronique, plusieurs campagnes. Elle partage seulement les prompts, les cartes et les sons.

---

## 📚 Licence du contenu de jeu

Ce travail comprend la documentation tirée du Document de Référence du Système 5.1 (« SRD 5.1 ») par Wizards of the Coast LLC et disponible à l'adresse https://dnd.wizards.com/fr/resources/systems-reference-document. Le SRD 5.1 est distribué en vertu de la licence Creative Commons Attribution 4.0 International, disponible à l'adresse https://creativecommons.org/licenses/by/4.0/legalcode.fr.

Toutes les cartes de `assets/cartes/` sont de Tessa Presents Maps (cartes Universal VTT de son Google Drive).

Les profils de monstres (`web/monstres.js`) sont extraits du PDF officiel en français par `python/extraire_monstres.py`.

Les cartes de la Maison hantée de *Ghosts of Saltmarsh* (`assets/cartes/gos_haunted_house_*.jpg`) sont de [Franz Warm](https://franzwarm.itch.io/haunted-mansion-map), sous licence [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (usage non commercial) ; elles ont été redimensionnées et les zones, murs et portes ajoutés pour l'application.

Les cartes du *Sea Ghost*, le navire des contrebandiers de *Ghosts of Saltmarsh* (`assets/cartes/gos_sea_ghost_*.jpg` : pont, gaillards, entrepont et cale, sentine, nid-de-pie), sont de [Franz Warm](https://franzwarm.itch.io/sea-ghost-map-pack), sous licence [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (usage non commercial) ; elles ont été redimensionnées, posées sur un fond de mer de nuit, et les zones, murs, portes, pièges et trésors ajoutés pour l'application.

Les cartes du comptoir des *Faithful Quartermasters of Iuz* (`assets/cartes/gos_iuz_*.jpg`) de la maison d'*Ingo the Drover* (`assets/cartes/gos_ingo_*.jpg`, version publique gratuite) du siège de la compagnie minière (`assets/cartes/gos_mining_hq_*.jpg`) et de la maison d'Eliander (`assets/cartes/gos_eliander_*.jpg`) sont de [DM_Andy](https://www.patreon.com/DM_Andy) ; la carte de la forge *The Dwarven Anvil* (`assets/cartes/gos_dwarven_anvil.jpg`) celles de *Crabber's Cove* (`assets/cartes/gos_crabbers_cove*.jpg`), du hall du conseil (`assets/cartes/gos_council_hall.jpg`) et du manoir Solmor (`assets/cartes/gos_solmor_*.jpg`) de la tour de Keledek (`assets/cartes/gos_keledek_*.jpg`, découpées dans une seule image) de la caserne (`assets/cartes/gos_barracks_*.jpg`) du Wicker Goat (`assets/cartes/gos_wicker_goat_*.jpg`) des quais (`assets/cartes/gos_docks.jpg`) du temple de Procan (`assets/cartes/gos_procan_*.jpg`) de la tour de Hoolwatch (`assets/cartes/gos_hoolwatch_*.jpg`) et des pierres levées (`assets/cartes/gos_pierres_levees.jpg`) viennent d'auteurs non identifiés. La carte du bosquet d'Obad-Hai (`assets/cartes/gos_bosquet_obad_hai.jpg`) est de [Dungeon Master Erik](https://www.patreon.com/dungeonmastererik). Les cartes du cimetière (`assets/cartes/gos_cimetiere.jpg`) et du Leap (`assets/cartes/gos_the_leap.jpg`) ont été générées par l'utilisateur avec Gemini. Les cartes de la porte de la ville (`assets/cartes/gos_porte_ville.jpg`), du pont Sharkfin (`assets/cartes/gos_pont_sharkfin*.jpg`), du marché vert (`assets/cartes/gos_marche_vert.jpg`), du marché hebdomadaire (`assets/cartes/gos_marche_hebdo.jpg`), de la maroquinerie de Kester (`assets/cartes/gos_kester.jpg`), des poissonneries (`assets/cartes/gos_poissonnerie_*.jpg`), des guildes des marins (`assets/cartes/gos_guilde_marins_*.jpg`) et des charpentiers (`assets/cartes/gos_guilde_charpentiers_*.jpg`) et de la boutique de Winston (`assets/cartes/gos_winston.jpg`) viennent d'auteurs non identifiés (certaines agrandies par l'utilisateur avec Gemini). Le décor `assets/decors/gos_saltmarsh.jpg` (vue d'ensemble de Saltmarsh) est la carte officielle de la ville du livre *Ghosts of Saltmarsh* (Wizards of the Coast), redessinée avec Gemini. Les portraits de combat (`assets/portraits/`, liste et textes dans `outils/portraits_a_generer.txt`) sont générés par l'utilisateur avec Gemini ; tant qu'un portrait manque, le panneau de combat garde son dessin vectoriel. La carte de la mine naine (`assets/cartes/gos_mine_naine.jpg`) est d'[Inspirasean86](https://www.patreon.com/inspirasean86). La carte de la maison Oweland (`assets/cartes/gos_oweland_house.jpg`) est de [PomPomGalli](https://www.patreon.com/PomPomGalli). La carte du Snapping Line (`assets/cartes/gos_snapping_line.jpg`) est de *Tendrils of Saltmarsh* (signature sur la carte). Les cartes du manoir Primewater (`assets/cartes/gos_primewater_*.jpg`) sont de [Roland_Kritz](https://www.reddit.com/user/Roland_Kritz/). Leurs licences n'ont pas été vérifiées : elles sont créditées ici et seront retirées à la demande de leurs auteurs.

La carte de combat des Dunes des Crânes (*Isle of the Abbey*, `assets/cartes/gos_skull_dunes.jpg`, 30 × 30 cases) est de [Canvas Quests](https://www.patreon.com/canvasquests) ; la carte de traversée (`assets/cartes/gos_skull_dunes_carte.jpg`) vient de Czepeku (aperçu « CZRPG »), avec le chemin des pirates effacé pour qu'il reste secret.

La vue d'ensemble de l'île de Firewatch (`assets/decors/gos_firewatch_vue.jpg`) est d'[InspiraSean86](https://www.patreon.com/inspirasean86).

Les cartes de l'épave du *Marshal* et des ruines de Warthalkeel, avec les quatre niveaux du temple (annexe A, `assets/cartes/gos_wreck_of_the_marshal.jpg`, `assets/cartes/gos_warthalkeel*.jpg`), sont de [Canvas Quests](https://www.patreon.com/canvasquests).

La carte de Cove Reef (annexe A, `assets/cartes/gos_cove_reef.jpg`) est une carte de fan partagée en ligne (Reddit) ; son auteur reste à créditer ici.

Les cartes de la Fosse de la Haine (*Tammeraut's Fate*, `assets/cartes/gos_pit_of_hatred*.jpg` : fond marin avec l'épave, et caverne de la faille) et les vues d'ensemble des environs de Saltmarsh, de l'île de l'Abbaye et du repaire de Dunwater (`assets/decors/gos_environs.jpg`, `assets/decors/gos_ile_abbaye.jpg`, `assets/decors/gos_dunwater.jpg`) sont des cartes de fans partagées en ligne (Reddit) ; leurs auteurs restent à créditer ici. Ce ne sont pas les cartes officielles du livre.

Les dés 3D animés (`assets/des/`) viennent du modèle « [Dungeons And Dragons Dice Set](https://sketchfab.com/3d-models/dungeons-and-dragons-dice-set-163950cff9694fe1a686d22fe7737236) » de [JayDesigns3D](https://sketchfab.com/JayDesigns), sous licence [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/) ; les dés ont été séparés et convertis dans un format compact pour l'application.

---

Le dépôt est public : le code, les cartes et les sons sont visibles par tous. Les clés ne le sont jamais : elles sont dans `.env` sur le PC, ou dans la TV.

Le code QR est dessiné avec [QR Code Generator for JavaScript](https://github.com/kazuhikoarase/qrcode-generator) (`web/qr.js`), © 2009 Kazuhiko Arase, licence MIT.
