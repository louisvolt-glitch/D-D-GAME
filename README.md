# 🐉 Maître du Jeu D&D : Discord + Google TV

Un Maître du Jeu IA (Gemini pour l'histoire, ElevenLabs pour les voix) qui gère la narration, les cartes tactiques, les ambiances sonores, les fiches et l'inventaire.

Trois façons de jouer :

| Fichiers | Usage | PC allumé ? |
|---|---|---|
| `index.html` + `web/` | **Table de jeu en ligne (GitHub Pages)**, ouverte sur la Google TV et pilotée à la voix | Non |
| `python/bot.py` + `python/moteur_mj.py` | Bot Discord (`!nouvelle_campagne`, `!continuer`, `!jet`, `!choisir`) | Oui |
| `python/serveur_tv.py` + `python/table_tv.html` | Table de jeu servie depuis le PC sur le Wi-Fi | Oui |

## Organisation du dossier

```
├── index.html              Table de jeu GitHub Pages (doit rester à la racine)
├── web/                    moteur.js, constantes.js (code de la table en ligne)
├── python/                 bot Discord, moteur Python, serveur TV local
├── assets/
│   ├── cartes/             cartes .jpg
│   ├── ambiances/          ambiance_*.mp3
│   └── sons/               effets sonores
├── donnees/                personnages.txt, inventaire.txt, memoire_campagne.txt
├── android/                application Google TV (APK fabriqué par GitHub Actions)
├── .github/workflows/      fabrication automatique de l'APK
├── local/                  NON publié : clé de l'application, ancien bot, modèle kokoro, audio généré
├── .env                    tes clés (NON publié, à créer depuis .env.example)
└── lancer_tv.bat, lancer_bot_discord.bat, generer_constantes.bat
```

Pour ajouter une carte : place le `.jpg` dans `assets/cartes/` et ajoute son nom dans `CARTES_DISPONIBLES` (fichier `python/moteur_mj.py`), puis lance `generer_constantes.bat`.

## ⭐ Jouer sur la Google TV sans PC (GitHub Pages)

1. Publie le dépôt sur GitHub en **public** (voir plus bas).
2. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
   Après une à deux minutes, ta table est en ligne à l'adresse `https://TON_NOM.github.io/NOM_DU_DEPOT/`.
3. Sur la Google TV, ouvre cette adresse dans un navigateur (par exemple TV Bro ou Puffin TV, sur le Play Store) et ajoute-la en favori.
4. Au premier lancement, l'écran **Réglages** demande tes clés Gemini et ElevenLabs. Elles sont gardées **uniquement dans le navigateur de la TV**, jamais sur GitHub.
   Astuce : l'application Google TV du téléphone permet de coller du texte sur la TV au lieu de le taper avec la manette.
5. Sélectionne le champ en bas, appuie sur le **micro de la manette** et parle.

**Sauvegarde** : la partie (historique, fiches, inventaire) est enregistrée dans le navigateur de la TV. Dans Réglages, « Exporter la partie » crée un fichier de sauvegarde, et « Importer une partie » le recharge. Fais un export de temps en temps.
Au tout premier lancement, la page part de `donnees/personnages.txt`, `donnees/inventaire.txt` et, s'il est publié, de `donnees/memoire_campagne.txt`.

**Si ElevenLabs ne répond pas** (clé invalide, plus de crédits), la page utilise la voix intégrée du navigateur comme voix de secours.

**Sécurité des clés** : dans la console Google Cloud, tu peux restreindre ta clé Gemini aux « sites web » `https://TON_NOM.github.io/*`. Ainsi, même si quelqu'un la voyait, elle ne marcherait nulle part ailleurs.

**Si tu modifies les prompts** dans `python/moteur_mj.py`, double-clique sur `generer_constantes.bat` pour mettre à jour `web/constantes.js`, puis publie sur GitHub.

## Comment ça marche avec la Google TV

GitHub sert seulement à **stocker** le code. Le programme tourne sur **ton PC**, et la Google TV affiche la table de jeu dans un navigateur, sur ton réseau Wi-Fi :

```
Manette (micro) ──▶ Google TV (navigateur) ──Wi-Fi──▶ PC : serveur_tv.py ──▶ Gemini + ElevenLabs
                         ▲                                     │
                         └──── carte + narration + voix ◀──────┘
```

## Installation sur le PC (une seule fois)

1. Installer **Python 3.10+** et **ffmpeg** (ffmpeg doit être dans le PATH).
2. Dans le dossier du projet :
   ```
   pip install -r requirements.txt
   ```
3. Copier `.env.example` en `.env` (à la racine du projet) et y mettre tes clés (Discord, Gemini, ElevenLabs).
   ⚠️ Le fichier `.env` est exclu de GitHub par `.gitignore` : ne le partage jamais.

## 📺 Application Google TV (icône sur l'écran d'accueil)

Le dossier `android/` contient une petite application qui ouvre la table en plein écran. GitHub la fabrique tout seul (onglet **Actions**) et la publie dans **Releases**.

**Une seule fois, sur le PC :**
1. Ouvre `local/CLE_ANDROID_A_METTRE_DANS_GITHUB.txt` (ce fichier n'est jamais publié).
2. Sur GitHub : **Settings → Secrets and variables → Actions → New repository secret**, puis crée les deux secrets `KEYSTORE_PASSWORD` et `KEYSTORE_BASE64` avec les valeurs du fichier.
3. Onglet **Actions → Construire l'APK Google TV → Run workflow**. Après environ 3 minutes, l'APK apparaît dans **Releases**.
4. Garde précieusement `local/tabledd.p12` et le fichier de la clé (par exemple sur une clé USB) : sans eux, les mises à jour ne pourront plus s'installer par-dessus l'application.

**Sur la Google TV :**
1. Installe **Downloader** (AFTVnews) depuis le Play Store.
2. Autorise Downloader à installer des applications : **Paramètres → Système → À propos → appuie 7 fois sur « Build du système d'exploitation Android TV »** pour activer le mode développeur, puis **Paramètres → Applications → Sécurité et restrictions → Sources inconnues → Downloader**. Le chemin exact peut varier selon le modèle.
3. Dans Downloader, entre l'adresse : `https://github.com/TON_NOM/NOM_DU_DEPOT/releases/latest/download/TableDnD.apk`
   (astuce : le raccourcisseur d'adresses d'AFTVnews donne un code à quelques chiffres, plus rapide à taper).
4. Installe : l'icône **Table D&D** apparaît dans tes applications. Ajoute-la à tes favoris de l'écran d'accueil.

**Mises à jour :**
- Changer la table (prompts, cartes, page) ne demande **pas** de réinstaller l'application : elle charge toujours la dernière version en ligne.
- Seule une modification du dossier `android/` produit un nouvel APK. Réinstalle-le alors avec la même adresse dans Downloader : ta partie est conservée.

Dans l'application, « Exporter la partie » enregistre la sauvegarde dans le dossier Téléchargements de la TV. Les clés Gemini et ElevenLabs sont à entrer une fois dans les Réglages de l'application : elle a son propre stockage, distinct de celui du navigateur.

## Jouer sur la Google TV depuis le PC (sans Internet public)

1. Sur le PC, double-clique sur `lancer_tv.bat`. La console affiche une adresse comme `http://192.168.1.42:5000`.
   Si Windows demande l'autorisation du pare-feu, accepte pour les **réseaux privés**.
2. Sur la Google TV, installe un navigateur depuis le Play Store (par exemple TV Bro ou Puffin TV), puis ouvre cette adresse. Ajoute-la en favori.
3. Sélectionne le champ en bas de l'écran, appuie sur le **bouton micro de la manette** et parle.
   Si le navigateur gère la reconnaissance vocale, un bouton « 🎙️ Parler » apparaît aussi.

Le PC et la TV doivent être sur le même réseau Wi-Fi, et le PC doit rester allumé pendant la partie.

### Commandes vocales

| Tu dis | Effet |
|---|---|
| « Nouvelle campagne » | Le MJ propose 3 chapitres |
| « Option deux » / « Choix 3 » | Choisit une des propositions |
| « Lance un d20 plus 5 », « Jet 2d6 » | Lance les dés à l'écran |
| « Répète » | Réaffiche et rejoue la dernière narration |
| N'importe quoi d'autre | Action envoyée au MJ (comme `!continuer`) |

## Bot Discord

Double-clique sur `lancer_bot_discord.bat` (ou `python python/bot.py`). Les commandes sont les mêmes qu'avant.

## Mettre le projet sur GitHub

Avec **GitHub Desktop** (le plus simple) : *File → Add local repository* → choisir ce dossier → *Create a repository* → *Publish repository* en **décochant** « Keep this code private » (GitHub Pages gratuit exige un dépôt public).

Ou en ligne de commande :
```
git init
git add .
git status          # vérifie que .env n'apparaît PAS dans la liste
git commit -m "Maître du Jeu D&D"
git branch -M main
git remote add origin https://github.com/TON_NOM/dnd-maitre-du-jeu.git
git push -u origin main
```

Le dépôt est public : tout le monde peut voir le code, les cartes et les fiches. Seules les clés (fichier `.env` et navigateur de la TV) restent privées.

Fichiers volontairement exclus du dépôt : `.env` (clés), tout le dossier `local/` (ancien bot, `kokoro-v1.0.onnx` de 325 Mo, `voices-v1.0.bin`, audio généré) et `donnees/memoire_campagne.txt` (retire la ligne correspondante dans `.gitignore` si tu veux reprendre ta campagne actuelle sur la TV : elle sera alors visible publiquement).
