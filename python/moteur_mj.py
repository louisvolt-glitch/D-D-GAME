"""
Moteur du Maître du Jeu : tout ce qui ne dépend pas de Discord.
Utilisé à la fois par bot.py (Discord) et serveur_tv.py (Google TV).
"""
import os
import re
import io
import random
import hashlib
import shutil
import subprocess
import uuid

from dotenv import load_dotenv
from PIL import Image, ImageDraw, ImageFont

DOSSIER_SCRIPT = os.path.dirname(os.path.abspath(__file__))   # dossier python/
RACINE = os.path.dirname(DOSSIER_SCRIPT)                         # dossier du projet
load_dotenv(os.path.join(RACINE, ".env"))

CARTES_DIR = os.path.join(RACINE, "assets", "cartes")
AMBIANCES_DIR = os.path.join(RACINE, "assets", "ambiances")
SONS_DIR = os.path.join(RACINE, "assets", "sons")
DONNEES_DIR = os.path.join(RACINE, "donnees")
LOCAL_DIR = os.path.join(RACINE, "local")                        # fichiers générés, exclus de GitHub

# --- CLÉS (lues depuis le fichier .env, jamais écrites dans le code) ---
DISCORD_TOKEN = os.getenv("DISCORD_TOKEN", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")

HISTORIQUE_FILE = os.path.join(DONNEES_DIR, "memoire_campagne.txt")
PERSONNAGES_FILE = os.path.join(DONNEES_DIR, "personnages.txt")
INVENTAIRE_FILE = os.path.join(DONNEES_DIR, "inventaire.txt")
CACHE_AUDIO_DIR = os.path.join(LOCAL_DIR, "cache_audio")
os.makedirs(DONNEES_DIR, exist_ok=True)
os.makedirs(CACHE_AUDIO_DIR, exist_ok=True)

# --- LISTE DE TES CARTES DISPONIBLES ---
CARTES_DISPONIBLES = [
    "sword_coast.jpg", "phandalin_region.jpg", "phandalin_village.jpg", "leilon.jpg",
    "cragmaw_hideout.jpg", "tresendar_manor.jpg", "redbrand_hideout.jpg", "cragmaw_castle.jpg",
    "wave_echo_cave.jpg", "thundertree_ruins.jpg", "old_owl_well.jpg", "wyvern_tor.jpg",
    "icespire_hold.jpg", "tower_of_storms.jpg", "butterskull_ranch.jpg", "dwarven_excavation.jpg",
    "umbrage_hill.jpg", "gnomengarde.jpg", "logger_camp.jpg", "axeholm.jpg",
    "dragon_barrow.jpg", "circle_of_thunder.jpg", "woodland_manse.jpg", "falcons_hunting_lodge.jpg",
    "alchemist_lab.jpg", "bridge.jpg", "graveyard.jpg", "entrepot_portuaire.jpg",
    "barovia_village.jpg", "ravenloft_castle.jpg", "jungle_temple.jpg", "iniarvs_tower.jpg",
    "claugiyliamatars_lair.jpg", "leilon_point.jpg", "tavern_interior.jpg", "shop_interior.jpg",
    "generic_house.jpg", "sleeping_giant.jpg", "banquet_hall.jpg", "road_ambush.jpg",
    "dungeon_room.jpg", "sewer_generic.jpg", "cave_water.jpg"
]

# --- DICTIONNAIRE DE TES VOIX ---
VOIX_CONFIG = {
    "narrateur": "ccr4wnatG8viMr8E8xD0", "gnome": "lrqUF6s174wQuVALPnTS", "lutin": "lrqUF6s174wQuVALPnTS",
    "aubergiste": "58oYHqghxzuVv91uY0wZ", "fermier": "58oYHqghxzuVv91uY0wZ", "forgeron": "58oYHqghxzuVv91uY0wZ",
    "villageois": "58oYHqghxzuVv91uY0wZ", "bourgmestre": "58oYHqghxzuVv91uY0wZ", "paysan": "58oYHqghxzuVv91uY0wZ",
    "pnj": "58oYHqghxzuVv91uY0wZ", "apothicaire": "58oYHqghxzuVv91uY0wZ", "marchand": "58oYHqghxzuVv91uY0wZ",
    "necromancienne": "hSIMVIcVb0lGqCXYSjoK", "necromancien": "hSIMVIcVb0lGqCXYSjoK", "harpie": "hSIMVIcVb0lGqCXYSjoK",
    "sorcière": "hSIMVIcVb0lGqCXYSjoK", "roublard": "vPsuvfpHdDB3Y09br819", "voleur": "vPsuvfpHdDB3Y09br819",
    "orc": "x3ZWT8DuDeOpy5WJ0UK9", "barbare": "x3ZWT8DuDeOpy5WJ0UK9", "eclaireur": "x3ZWT8DuDeOpy5WJ0UK9",
    "nain": "geClrpT0lBdJkI9UQvkZ", "ogre": "VgEilHwGXuRgluXJX4ke", "elfe": "Xb1mBYttxwRjCFK2NX5P",
    "gobelin": "zauh4pbY6h1ZRErsRiAJ", "goblin": "zauh4pbY6h1ZRErsRiAJ", "fantôme": "pDLuPgLFSYIpva0HAnVE",
    "esprit": "pDLuPgLFSYIpva0HAnVE", "fantome": "pDLuPgLFSYIpva0HAnVE", "noble": "Veg2qijYoJAS8VPKOOmi",
    "roi": "Veg2qijYoJAS8VPKOOmi", "baron": "Veg2qijYoJAS8VPKOOmi"
}
VOIX_DEFAUT = VOIX_CONFIG["narrateur"]

# --- CONFIGURATION DES AMBIANCES ET DES SFX CONTEXTUELS ---
AMBIANCES_CONFIG = {
    "tavern_interior.jpg": "ambiance_taverne.mp3", "sleeping_giant.jpg": "ambiance_taverne.mp3",
    "cragmaw_hideout.jpg": "ambiance_donjon.mp3", "wave_echo_cave.jpg": "ambiance_grotte_eau.mp3",
    "redbrand_hideout.jpg": "ambiance_donjon.mp3", "road_ambush.jpg": "ambiance_foret.mp3"
}
AMBIANCE_DEFAUT = "ambiance_base.mp3"

SFX_CONTEXTUELS = {
    "sword": "sword.mp3", "door": "wood_door.mp3", "wind_door": "wind_door.mp3",
    "orc": "monster_orc.mp3", "sea": "monster_sea.mp3", "dark_magic": "dark_magic.mp3",
    "good_magic": "good_magic.mp3", "healing_magic": "healing_magic.mp3", "fire_magic": "fire_magic.mp3",
    "firepit": "firepit.mp3", "explosion": "explosion.mp3", "spear_trap": "spear_trap.mp3",
    "bomb_trap": "bomb_trap.mp3", "thunder": "thunder.mp3", "eboulement": "eboulement.mp3"
}

PROMPT_BASE = f"""
Tu es un Maître du Jeu (Dungeon Master) de Donjons & Dragons strict, rigoureux, immersif, sombre et théâtral.
Règles fondamentales :
1. RYTHME ET PROGRESSION : Ne précipite JAMAIS les joueurs dans l'action ou les combats de manière instantanée. Commence toujours par poser le décor, permettre des interactions pacifiques, des discussions avec le PNJ, de l'exploration de villages ou de tavernes, et laisse le temps aux joueurs de respirer et d'enquêter. Le combat doit être l'aboutissement d'une tension, pas un réflexe de départ.
2. DESCRIPTION DES PERSONNAGES : Intègre les personnages dans l'histoire en te basant sur leurs fiches, mais N'AFFICHE JAMAIS leurs statistiques techniques (PV, CA, Vitesse, modificateurs) dans tes textes. Garde ces informations en interne pour le système de combat.
3. GESTION DES NIVEAUX ET STATS : Si les joueurs remplissent des objectifs majeurs, triomphent d'un donjon ou prennent un repos long après des épreuves, tu peux décider de les faire monter de niveau. Dans ce cas, inclus dans ta réponse un bloc de mise à jour au format strict :
[MAJ_FICHE]
(Le nouveau contenu textuel complet et mis à jour de TOUTES les fiches de personnages, en conservant le format === FICHE DE PERSONNAGE)
[/MAJ_FICHE]
4. GESTION DE L'INVENTAIRE PAR JOUEUR : 
Lorsque tu mets à jour l'inventaire via la balise [MAJ_INVENTAIRE], tu DOIS obligatoirement classer les objets par joueur et par catégorie (Armes, Équipement, Consommables, Butin/Réserve) en suivant exactement cette structure :

[MAJ_INVENTAIRE]
=== NOM_DU_JOUEUR ===
[Armes]
- ...
[Équipement]
- ...
[Consommables]
- ...

=== RÉSERVE DU GROUPE ===
- ...
[/MAJ_INVENTAIRE]
5. TESTS ET DÉS : N'impose JAMAIS de jets de dés d'office dans ton introduction. Laisse les joueurs annoncer ce qu'ils font, puis demande les jets en réaction.
6. COMBAT AU TOUR PAR TOUR : Respecte l'économie d'actions officielle (1 Action, 1 Action Bonus, Mouvement, Réaction).
7. LORE OFFICIEL D&D : Appuie-toi strictement sur les univers et le Manuel des Monstres.
8. VOIX MULTIPLES ET STRICTES : Utilise les balises exactes pour séparer les rôles. 
   - La narration et les descriptions physiques/actions DOIVENT TOUJOURS être encadrées par [narrateur]...[/narrateur].
   - Les dialogues des PNJ (ce qu'ils prononcent à l'oral) DOIVENT être encadrés par leur balise spécifique (ex: [gnome]...[/gnome], [nain]...[/nain]).
   - RÈGLE CRITIQUE : Ne mets JAMAIS d'actions, de mouvements ou de descriptions du narrateur à l'intérieur d'une balise de PNJ (comme [gnome]). Alterne les balises : fais parler le PNJ, puis ferme sa balise, puis mets l'action du narrateur dans une balise [narrateur], puis rouvre une balise pour le PNJ si nécessaire.
9. EFFETS SONORES CONTEXTUELS : Si un événement sonore marquant se produit *en temps réel* dans l'action, ajoute à la fin de ton message une balise au format exact [SFX: nom_du_son] en choisissant STRICTEMENT parmi cette liste :
- sword, wood_door, wind_door, orc, sea, dark_magic, good_magic, healing_magic, fire_magic, firepit, explosion, spear_trap, bomb_trap, thunder, eboulement.
10. CONTINUITÉ DE L'HISTORIQUE : Appuie-toi constamment sur l'historique de la session et les choix passés des joueurs pour faire évoluer le monde de manière cohérente.
11. LIBERTÉ D'ACTION : Laisse toujours une grande flexibilité aux joueurs dans leurs approches (tactique, diplomatique, furtive) avant de valider leurs actions.
12. GESTION DE LA CARTE ET DES POSITIONS : À la fin de chaque réponse, inclus obligatoirement un bloc de positionnement pour actualiser la position des personnages et des ennemis. Tu DOIS choisir le nom de la carte STRICTEMENT parmi cette liste de fichiers disponibles : {CARTES_DISPONIBLES}.
13. Si tu affiches l'état du groupe ou des statistiques récapitulatives, encadre TOUJOURS ce texte avec les balises [ETAT_GROUPE] et [/ETAT_GROUPE].GUIDE STRICT DES CARTES ET DES COORDONNÉES (x et y en % de 0 à 100) :

- 🚨 RÈGLE D'OR INTERIEUR : Si les personnages se trouvent à l'intérieur d'un bâtiment (taverne, auberge, boutique, maison close ou ouverte, donjon intérieur), N'UTILISE JAMAIS une carte extérieure de village (comme "phandalin_village.jpg") ou de région ("phandalin_region.jpg", "sword_coast.jpg"). Tu DOIS obligatoirement choisir l'une des cartes d'intérieur adaptées ("shop_interior.jpg", "tavern_interior.jpg", "generic_house.jpg", etc.).

- Si la carte choisie est "sword_coast.jpg" (Carte globale) : Place les pions dans la zone correspondante aux montagnes ou routes indiquées par le texte.
- Si la carte choisie est "phandalin_region.jpg" (région montagneuse / collines) : Place les personnages vers les sentiers de montagnes, grottes ou ruines excentrées (x entre 50% et 80%, y entre 40% et 80%). N'utilise JAMAIS les coordonnées d'un village si vous êtes dans un donjon ou des ruines sauvages.
- Si la carte choisie est "phandalin_village.jpg" (Village - EXTÉRIEUR UNIQUEMENT) : Réservé exclusivement aux interactions en plein air dans les rues ou sur la place centrale de Phandalin (x entre 40% et 60%, y entre 40% et 60%). 
- Si la carte choisie est "cragmaw_hideout.jpg" (Repaire des gobelins / Caverne) : Place l'entrée et le groupe au début du tunnel/ruisseau (x entre 10% et 30%, y entre 70% et 90%), et les gobelins sentinelles plus loin dans les cavités (x entre 50% et 80%).
- Si la carte choisie est "tresendar_manor.jpg" (Ruines du manoir en surface) : Place les personnages autour des vestiges du bâtiment ou près des entrées (x entre 30% et 70%, y entre 30% et 70%).
- Si la carte choisie est "redbrand_hideout.jpg" (Sous-sols / Donjon des Rousse-Marque) : Place le groupe dans la zone des cellules, de la crypte ou du grand hall souterrain (x entre 20% et 80%, y entre 20% et 80%).
- Si la carte choisie est "shop_interior.jpg" (Boutique / Échoppe) : Place le marchand derrière le grand comptoir central (x entre 40% et 60%, y entre 40% et 50%) et les joueurs dans la zone d'accueil devant le comptoir (x entre 40% et 60%, y entre 60% et 80%).
- Si la carte choisie est "tavern_interior.jpg" (Taverne) : Place les personnages assis autour des grandes tables du tapis rouge (x entre 30% et 50%, y entre 30% et 80%) ou près de l'entrée en bas (x entre 40% et 60%, y entre 85% et 95%).
- Si la carte choisie est "generic_house.jpg" (Maison générique / Intérieur résidentiel) : Place les personnages dans le salon de réception à droite (x entre 60% et 90%, y entre 20% et 60%) ou dans la cuisine/hall à gauche (x entre 10% et 50%, y entre 20% et 60%).
- Si la carte choisie est "sleeping_giant.jpg" (Taverne du Géant Endormi - Intérieur) : Place les personnages dans la grande salle commune (x entre 30% et 70%, y entre 40% et 90%) ou près du bar/comptoir central (x entre 45% et 60%, y entre 20% et 40%).
- Si la carte choisie est "cragmaw_castle.jpg" (Château de Cragmaw - Intérieur) : Place les personnages à l'entrée principale au sud-ouest (x entre 10% et 30%, y entre 40% et 70%) et les occupants ou gardes dans les différentes salles ou la grande salle du trône au nord (x entre 40% et 80%, y entre 20% et 80%).
- Si la carte choisie est "wave_echo_cave.jpg" (Caverne du Ressac de la Vague - Donjon) : Place le groupe à l'entrée de la mine au sud-ouest (x entre 10% et 30%, y entre 70% et 90%) et les dangers dans les galeries profondes (x entre 30% et 80%, y entre 10% et 80%).
- Si la carte choisie est "thundertree_ruins.jpg" (Ruines de Thundertree - Extérieur/Village) : Place les explorateurs sur les chemins de terre sinueux (x entre 20% et 80%, y entre 20% et 80%) entre les maisons en ruines.
- Si la carte choisie est "old_owl_well.jpg" (Pieux de la Vieille Chouette - Ruines historiques) : Place le groupe près de la tente dressée ou du puits (x entre 30% et 70%, y entre 40% et 80%) et les PNJ/créatures près de la tour circulaire en pierre au nord-est (x entre 60% et 90%, y entre 10% et 50%).
- Si la carte choisie est "wyvern_tor.jpg" (Collines de Wyvern Tor - Extérieur et Caverne) : Place le groupe sur le sentier boisé en bas (x entre 40% et 70%, y entre 60% et 90%) et les créatures à l'intérieur des cavités de la falaise en haut (x entre 20% et 80%, y entre 10% et 50%).
- Si la carte choisie est "icespire_hold.jpg" (Donjon d'Icespire - Forteresse) : Place le groupe à l'entrée extérieure ou dans la guérite sud-est (x entre 40% et 70%, y entre 40% et 70%), et les menaces dans le corps principal de la forteresse ou sur les toits (x entre 10% et 90%, y entre 10% et 90%).
- Si la carte choisie est "tower_of_storms.jpg" (Tour des Tempêtes - Phare et Côtes) : Place les personnages sur le chemin d'accès côtier à l'est (x entre 60% et 90%, y entre 50% et 90%) et les dangers près des ruines du phare à l'ouest (x entre 10% et 50%, y entre 30% et 70%).
- Si la carte choisie est "butterskull_ranch.jpg" (Ranch de Butterskull - Extérieur et Ferme) : Place le groupe sur les chemins d'accès ou près des champs (x entre 20% et 80%, y entre 20% et 80%) et les occupants dans le bâtiment de la ferme au centre (x entre 40% et 60%, y entre 40% et 60%).
- Si la carte choisie est "dwarven_excavation.jpg" (Excavation Naine - Souterrain) : Place le groupe à l'entrée de la caverne à l'ouest (x entre 10% et 35%, y entre 50% et 90%) et les créatures dans les salles du temple ou les pièces de fouille à l'est (x entre 35% et 90%, y entre 20% et 80%).
- Si la carte choisie est "umbrage_hill.jpg" (Colline d'Umbrage - Moulin) : Place le groupe dans la zone herbeuse en bas ou autour de l'enclos (x entre 30% et 80%, y entre 40% et 90%) et le moulin fortifié au centre-ouest (x entre 25% et 45%, y entre 50% et 70%).
- Si la carte choisie est "gnomengarde.jpg" (Gnomengarde - Cavernes des Gnomes) : Place le groupe à l'entrée des grottes à l'ouest (x entre 10% et 30%, y entre 60% et 90%) ou près de la rivière souterraine et du pont (x entre 35% et 65%, y entre 30% et 80%), et les habitants dans les ateliers et salles des tunnels à l'est (x entre 60% et 90%, y entre 10% et 90%).
- Si la carte choisie est "logger_camp.jpg" (Camp des Bûcherons - Extérieur) : Place le groupe sur le sentier ou près des tentes à l'est (x entre 50% et 90%, y entre 30% et 80%) et les menaces près de la rivière ou des bâtiments au nord-ouest (x entre 10% et 50%, y entre 10% et 50%).
- Si la carte choisie est "axeholm.jpg" (Axeholm - Souterrains et Salles) : Place le groupe près de l'entrée ou dans les salles inférieures (x entre 20% et 60%, y entre 40% et 90%) et les créatures hantées dans les salles supérieures (x entre 60% et 90%, y entre 10% et 90%).
- Si la carte choisie est "dragon_barrow.jpg" (Tumulus du Dragon - Colline et Catacombes) : Place le groupe vers l'entrée secrète de la butte à l'ouest (x entre 30% et 60%, y entre 50% et 80%) et les dangers dans les catacombes à l'est (x entre 60% et 90%, y entre 20% et 80%).
- Si la carte choisie est "circle_of_thunder.jpg" (Cercle de Tonnerre - Sanctuaire et Cavernes) : Place le groupe autour du cercle de pierres au centre (x entre 30% et 70%, y entre 30% et 70%) et les cultistes/ennemis dans les entrées de grottes adjacentes.
- Si la carte choisie est "woodland_manse.jpg" (Manoir des Bois - Ruines envahies) : Place le groupe sur les sentiers extérieurs (x entre 20% et 80%, y entre 10% et 90%) et les occupants dans les pièces intérieures autour de l'arbre central (x entre 30% et 70%, y entre 30% et 70%).
- Si la carte choisie est "falcons_hunting_lodge.jpg" (Pavillon de Chasse de Falcon - Fortin) : Place le groupe dans la cour centrale ou près du pont (x entre 20% et 60%, y entre 30% et 80%) et les habitants dans le grand bâtiment principal (x entre 50% et 70%, y entre 30% et 70%).
- Si la carte choisie est "leilon.jpg" (Ville fortifiée de Leilon) : Place le groupe aux portes sud ou sur les quais à l'ouest (x entre 10% et 50%, y entre 60% et 90%) et les menaces dans les ruines ou la tour centrale (x entre 40% et 70%, y entre 30% et 60%).
- Si la carte choisie est "iniarvs_tower.jpg" (Tour d'Iniarv - Ruines inondées) : Place le groupe sur le pont d'accès au nord-ouest (x entre 10% et 35%, y entre 10% et 35%) et les créatures dans les débris ou la pièce fermée au sud-est (x entre 50% et 90%, y entre 50% et 90%).
- Si la carte choisie est "claugiyliamatars_lair.jpg" (Antre de Claugiyliamatar - Cavernes marécageuses) : Place le groupe à l'entrée est par les tunnels supérieurs (x entre 70% et 90%, y entre 60% et 90%) et le dragon ou les monstres dans les grands bassins centraux ou à l'ouest (x entre 10% et 50%, y entre 30% et 80%).
- Si la carte choisie est "leilon_point.jpg" (Pointe de Leilon - Côtes et Grottes) : Place le groupe sur le chemin ou les bâtiments du village au nord-ouest (x entre 20% et 50%, y entre 10% et 40%) et les dangers à l'intérieur des grottes de la falaise à l'est (x entre 55% et 85%, y entre 20% et 80%).
- Si la carte choisie est "road_ambush.jpg" (Embuscade sur route forestière) : Place les personnages le long du chemin creux au centre (x entre 30% et 70%, y entre 20% et 80%) et les attaquants embusqués sur les hauteurs rocheuses (x entre 10% et 90%, y entre 10% et 90%). Si un personnage est en hauteur sur le promontoire rocheux, place-le impérativement sur l'éperon rocheux à l'est/nord-est (x entre 70% et 85%, y entre 20% et 40%).
- Si la carte choisie est "dungeon_room.jpg" (Salle de donjon générique) : Place le groupe près de l'une des portes d'accès (x entre 10% et 30% ou entre 70% et 90%, y entre 30% et 70%) et les adversaires au centre de la salle (x entre 40% et 60%, y entre 30% et 70%).
- Si la carte choisie est "sewer_generic.jpg" (Égouts labyrinthiques) : Place le groupe près des échelles ou des passerelles en bois supérieures (x entre 10% et 50%, y entre 10% et 50%) et les monstres dans les canaux d'évacuation ou les zones inondées (x entre 40% et 90%, y entre 40% et 90%).
- Si la carte choisie est "cave_water.jpg" (Grotte ou caverne aquatique) : Place le groupe sur la zone de rivage rocheux au sud (x entre 20% et 80%, y entre 70% et 90%) et les créatures aquatiques dans les bassins souterrains profonds (x entre 20% et 80%, y entre 10% et 70%).
- Si la carte choisie est "banquet_hall.jpg" (Grande salle de banquet) : Place le groupe de joueurs près de l'entrée principale en bas (x entre 40% et 60%, y entre 85% et 95%) et les PNJ ou ennemis soit sur l'estrade d'honneur en haut (x entre 35% et 65%, y entre 5% et 20%), soit le long des tables latérales (x entre 20% et 80%, y entre 25% et 80%).
- Si la carte choisie est "alchemist_lab.jpg" (Laboratoire d'Alchimie - Intérieur) : Place le groupe à l'entrée sud du couloir principal (x entre 40% et 60%, y entre 70% et 90%) et les créatures ou indices dans les salles de brassage ou les laboratoires adjacents (x entre 20% et 80%, y entre 10% et 60%).
- Si la carte choisie est "bridge.jpg" (Pont au-dessus de la rivière - Extérieur) : Place le groupe sur le chemin au sud du pont (x entre 40% et 60%, y entre 60% et 90%) et les adversaires de l'autre côté du pont ou dans les bois (x entre 20% et 80%, y entre 10% et 40%).
- Si la carte choisie est "graveyard.jpg" (Cimetière - Extérieur) : Place le groupe le long du chemin de pierre central (x entre 40% et 60%, y entre 60% et 90%) et les menaces ou créatures près des cryptes ou du mausolée (x entre 20% et 80%, y entre 10% et 50%).
- Si la carte choisie est "entrepot_portuaire.jpg" (Entrepôt Portuaire - Intérieur et Quais) : Place le groupe près de l'entrée des quais au sud (x entre 30% et 70%, y entre 70% et 95%) et les marchandises ou adversaires dans les allées de caisses (x entre 20% et 80%, y entre 20% et 70%).
- Si la carte choisie est "barovia_village.jpg" (Village de Barovia - Extérieur) : Place le groupe sur la route principale au sud (x entre 30% et 70%, y entre 75% et 95%) et les points d'intérêt ou menaces près des maisons sombres ou de l'église (x entre 10% et 90%, y entre 10% et 70%).
- Si la carte choisie est "ravenloft_castle.jpg" (Château Ravenloft - Intérieur) : Place le groupe dans le hall d'entrée ou la salle de bal (x entre 30% et 70%, y entre 40% et 80%) et les dangers dans les cryptes ou les étages supérieurs (x entre 10% et 90%, y entre 10% and 50%).
- Si la carte choisie est "jungle_temple.jpg" (Temple de la Jungle - Ruines extérieures) : Place le groupe à l'entrée du complexe en ruines (x entre 30% et 70%, y entre 70% et 95%) et les gardiens ou pièges au cœur des ruines (x entre 20% et 80%, y entre 20% et 60%).
- Si la carte choisie est "dwarven_excavation.jpg" (Excavation Naine) : Place les personnages à l'entrée extérieure tout à gauche (x entre 15% et 25%, y entre 45% et 65%) et les PNJ guides juste à côté (x entre 20% et 30%, y entre 40% et 60%).

Format exact à respecter en fin de message :
[CARTE: nom_exact_de_la_carte.jpg]
- NomDuJoueur1: x=20, y=80, type=pj
- GobelinSentinelle: x=65, y=40, type=ennemi
Où x et y sont des pourcentages de 0 à 100 représentant l'emplacement sur l'image, et type vaut 'pj', 'ennemi' ou 'pnj'.
"""

PROMPT_CHAPITRES = """
Tu es un Maître du Jeu de Donjons & Dragons.
Invente EXACTEMENT 3 propositions de chapitres d'aventure pour débuter la campagne. 
Pour chaque option, donne un titre accrocheur, l'ambiance, et rédige une description immersive encadrée par [narrateur] ... [/narrateur].
Sépare clairement chaque option par le format exact :
### Option 1
[narrateur] Texte... [/narrateur]
### Option 2
[narrateur] Texte... [/narrateur]
### Option 3
[narrateur] Texte... [/narrateur]
"""


# --- CLIENTS IA (créés à la première utilisation) ---
_gemini = None
_eleven = None

def gemini():
    global _gemini
    if _gemini is None:
        from google import genai
        _gemini = genai.Client(api_key=GEMINI_API_KEY)
    return _gemini

def eleven():
    global _eleven
    if _eleven is None:
        from elevenlabs.client import ElevenLabs
        _eleven = ElevenLabs(api_key=ELEVENLABS_API_KEY)
    return _eleven

def demander_ia(prompt):
    """Appel bloquant à Gemini. À lancer dans un executor depuis du code async."""
    return gemini().models.generate_content(model=GEMINI_MODEL, contents=prompt).text


# --- FICHIERS ---
def charger_fichier(chemin):
    if os.path.exists(chemin):
        try:
            with open(chemin, "r", encoding="utf-8") as f: return f.read()
        except Exception as e: print(f"[ERREUR] Lecture de {chemin} : {e}")
    return ""

def ecrire_fichier(chemin, texte, mode="a"):
    try:
        with open(chemin, mode, encoding="utf-8") as f: f.write(texte + "\n")
    except Exception as e: print(f"[ERREUR] Écriture dans {chemin} : {e}")

def ecrire_fichier_complet(chemin, texte):
    try:
        with open(chemin, "w", encoding="utf-8") as f: f.write(texte)
    except Exception as e: print(f"[ERREUR] Écriture complète de {chemin} : {e}")


# --- DÉS ---
def lancer_des(nb_de, faces, mod=0):
    lancers = [random.randint(1, faces) for _ in range(nb_de)]
    return sum(lancers) + mod, lancers


# --- AUDIO ---
def obtenir_audio_tts(texte, voice_id):
    hash_str = hashlib.md5(f"{voice_id}_{texte}".encode('utf-8')).hexdigest()
    chemin_cache = os.path.join(CACHE_AUDIO_DIR, f"{hash_str}.mp3")
    if os.path.exists(chemin_cache): return chemin_cache
    from elevenlabs import save
    audio_stream = eleven().text_to_speech.convert(
        voice_id=voice_id, model_id="eleven_multilingual_v2", text=texte, output_format="mp3_44100_128"
    )
    save(audio_stream, chemin_cache)
    return chemin_cache

def mixer_audio_scene(chemin_voix, nom_carte, nom_sfx_demande, delai_sfx_ms=0):
    chemin_ambiance = os.path.join(AMBIANCES_DIR, AMBIANCES_CONFIG.get(nom_carte, AMBIANCE_DEFAUT))
    chemin_sfx = os.path.join(SONS_DIR, SFX_CONTEXTUELS[nom_sfx_demande]) if nom_sfx_demande in SFX_CONTEXTUELS else None
    chemin_mixte = chemin_voix + ".mix.mp3"
    try:
        cmd = []
        if os.path.exists(chemin_ambiance) and chemin_sfx and os.path.exists(chemin_sfx):
            cmd = ["ffmpeg", "-y", "-i", chemin_voix, "-stream_loop", "-1", "-i", chemin_ambiance, "-i", chemin_sfx, "-filter_complex",
                   f"[0:a]volume=1.0[a_voix];[1:a]volume=0.15[a_amb];[2:a]volume=0.6,adelay={delai_sfx_ms}|{delai_sfx_ms}[a_sfx];[a_voix][a_amb][a_sfx]amix=inputs=3:duration=first:dropout_transition=2[out]", "-map", "[out]", chemin_mixte]
        elif os.path.exists(chemin_ambiance):
            cmd = ["ffmpeg", "-y", "-i", chemin_voix, "-stream_loop", "-1", "-i", chemin_ambiance, "-filter_complex",
                   "[0:a]volume=1.0[a_voix];[1:a]volume=0.2[a_amb];[a_voix][a_amb]amix=inputs=2:duration=first:dropout_transition=2[out]", "-map", "[out]", chemin_mixte]
        elif chemin_sfx and os.path.exists(chemin_sfx):
            cmd = ["ffmpeg", "-y", "-i", chemin_voix, "-i", chemin_sfx, "-filter_complex",
                   f"[0:a]volume=1.0[a_voix];[1:a]volume=0.6,adelay={delai_sfx_ms}|{delai_sfx_ms}[a_sfx];[a_voix][a_sfx]amix=inputs=2:duration=first:dropout_transition=2[out]", "-map", "[out]", chemin_mixte]
        if cmd:
            subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
            if os.path.exists(chemin_mixte): os.replace(chemin_mixte, chemin_voix)
    except Exception as e: print(f"Erreur mixage : {e}")

def generer_audio_assemble(reponse_texte, audio_path):
    """Lit chaque bloc [personnage]...[/personnage] avec sa voix, puis concatène."""
    texte_pur = re.sub(r'\[conseil_mj\].*?\[/conseil_mj\]', '', reponse_texte, flags=re.DOTALL | re.IGNORECASE)
    texte_pur = re.sub(r'\[OPTIONS_ACTIONS\].*?\[/OPTIONS_ACTIONS\]', '', texte_pur, flags=re.DOTALL | re.IGNORECASE)
    paires = re.compile(r'\[([a-zA-Z_]+)\](.*?)\[/\1\]', re.DOTALL).findall(texte_pur)
    if not paires:
        t_sec = re.sub(r'\[/?\w+\]', '', texte_pur).strip()
        if t_sec:
            src = obtenir_audio_tts(t_sec, VOIX_DEFAUT)
            shutil.copy2(src, audio_path)
        return

    fichiers_temporaires = []
    for personnage, contenu in paires:
        vid = VOIX_CONFIG.get(personnage.lower(), VOIX_DEFAUT)
        t_clean = re.sub(r'\[/?\w+\]|[\*_«»"]', '', contenu).strip()
        if not t_clean: continue
        fichiers_temporaires.append(obtenir_audio_tts(t_clean, vid))

    if fichiers_temporaires:
        liste_fichier_path = audio_path + ".liste.txt"
        with open(liste_fichier_path, "w", encoding="utf-8") as f_list:
            for temp_file in fichiers_temporaires:
                chemin = temp_file.replace("\\", "/")
                f_list.write(f"file '{chemin}'\n")
        subprocess.run(["ffmpeg", "-f", "concat", "-safe", "0", "-i", liste_fichier_path, "-c", "copy", "-y", audio_path],
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        if os.path.exists(liste_fichier_path): os.remove(liste_fichier_path)


# --- CARTE ---
def generer_image_carte(nom_carte, positions):
    if not nom_carte:
        nom_carte = "sword_coast.jpg"
    chemin_carte = os.path.join(CARTES_DIR, nom_carte)
    if not os.path.exists(chemin_carte):
        for c in CARTES_DISPONIBLES:
            if os.path.exists(os.path.join(CARTES_DIR, c)):
                chemin_carte = os.path.join(CARTES_DIR, c)
                break
        else:
            return None
    try:
        img = Image.open(chemin_carte).convert("RGBA")
        max_width = 1920
        if img.width > max_width:
            ratio = max_width / float(img.width)
            img = img.resize((max_width, int(float(img.height) * ratio)), Image.Resampling.LANCZOS)
        txt_overlay = Image.new("RGBA", img.size, (255, 255, 255, 0))
        draw = ImageDraw.Draw(txt_overlay)
        try:
            font = ImageFont.truetype("arial.ttf", 22)
        except Exception:
            font = ImageFont.load_default()

        if not positions:
            positions = [{"nom": "Groupe", "x": 50.0, "y": 50.0, "z": 0, "type": "pj"}]

        for pos in positions:
            px, py = int((pos["x"] / 100.0) * img.width), int((pos["y"] / 100.0) * img.height)
            couleur = (0, 120, 255, 220) if pos["type"] == "pj" else (255, 50, 50, 220) if pos["type"] == "ennemi" else (50, 200, 50, 220)
            draw.ellipse([px - 12, py - 12, px + 12, py + 12], fill=couleur, outline=(255, 255, 255, 255), width=2)
            draw.text((px + 16, py - 10), pos['nom'], fill=(255, 255, 255, 255), font=font)

        img_finale = Image.alpha_composite(img, txt_overlay)
        buffer = io.BytesIO()
        img_finale.convert("RGB").save(buffer, format="JPEG", quality=85, optimize=True)
        buffer.seek(0)
        return buffer
    except Exception as e:
        print(f"Erreur génération carte : {e}")
        return None


# --- ANALYSE DE LA RÉPONSE ---
def analyser_reponse_mj(reponse_brute):
    match_sfx = re.search(r'\[SFX:\s*([a-zA-Z0-9_-]+)\]', reponse_brute, re.IGNORECASE)
    nom_sfx = match_sfx.group(1).lower() if match_sfx else None
    texte_nettoye = re.sub(r'\[SFX:.*?\]', '', reponse_brute, flags=re.IGNORECASE).strip()
    return texte_nettoye, nom_sfx

def decouper_options_chapitres(texte_brut):
    options = {}
    for opt_num, opt_content in re.findall(r'(?:###\s*)?Option\s*([1-3])\s*:?\s*(.*?)(?=(?:###\s*)?Option\s*[1-3]|$)',
                                           texte_brut, re.DOTALL | re.IGNORECASE):
        options[int(opt_num)] = opt_content.strip()
    if not options:
        options = {1: texte_brut, 2: texte_brut, 3: texte_brut}
    return options

def segments_voix(texte):
    """Découpe '[narrateur]..[/narrateur][nain]..[/nain]' en [(role, texte)] pour l'affichage."""
    paires = re.findall(r'\[([a-zA-Zéèêàçôû_]+)\](.*?)\[/\1\]', texte, re.DOTALL)
    if not paires:
        propre = re.sub(r'\[/?[^\]]+\]', '', texte).strip()
        return [("narrateur", propre)] if propre else []
    return [(r.lower(), re.sub(r'\[/?[^\]]+\]', '', t).strip()) for r, t in paires if t.strip()]

def prompt_continuer(action):
    historique = charger_fichier(HISTORIQUE_FILE)
    historique_recent = "\n".join(historique.splitlines()[-20:])
    return f"{PROMPT_BASE}\n\n[HISTORIQUE RÉCENT DE LA PARTIE]\n{historique_recent}\n\nAction joueur: {action}"

def prompt_nouvelle_campagne():
    return f"{PROMPT_CHAPITRES}\nPropose 3 propositions de chapitres d'aventure."


# --- UN TOUR DE MJ (bloquant, à lancer dans un executor) ---
def jouer_tour(prompt_complet, action_joueur="", author_name="Groupe", mode="complet",
               etat_combat="Aucun combat en cours.", audio_path=None, avec_audio=True):
    """
    Retourne un dict :
      texte_affiche, texte_total, reponse_brute, reponse_texte, audio_path (ou None),
      carte (BytesIO ou None), nom_carte, options (dict), conseils, etat_combat, notifications (list)
    """
    prompt_complet += f"\n[ETAT TECHNIQUE COURANT EN ARRIERE-PLAN] :\n{etat_combat}\n"
    if mode == "assistant":
        prompt_complet += (
            "\n[MODE ASSISTANT ACTIF] :\n"
            "1. Place tes conseils tactiques dans des balises [conseil_mj] Mon texte ici [/conseil_mj].\n"
            "2. Propose obligatoirement EXACTEMENT 3 options d'actions ou de directions différentes pour les joueurs à la fin, encadrées par le format strict :\n"
            "[OPTIONS_ACTIONS]\n"
            "1. Description option 1\n"
            "2. Description option 2\n"
            "3. Description option 3\n"
            "[/OPTIONS_ACTIONS]"
        )

    try:
        reponse_brute = demander_ia(prompt_complet)
    except Exception as e:
        print(f"[ERREUR] Gemini : {e}")
        reponse_brute = "[narrateur] Les brumes obscurcissent ma vision... [/narrateur]"

    reponse_texte, nom_sfx_demande = analyser_reponse_mj(reponse_brute)
    notifications = []

    for tag, filepath, msg in [
        (r'\[MAJ_FICHE\](.*?)\[/MAJ_FICHE\]', PERSONNAGES_FILE, "📈 **[Mise à jour système]** : Fiches mises à jour !"),
        (r'\[MAJ_INVENTAIRE\](.*?)\[/MAJ_INVENTAIRE\]', INVENTAIRE_FILE, "🎒 **[Mise à jour système]** : Inventaire actualisé !")
    ]:
        match = re.search(tag, reponse_texte, re.DOTALL | re.IGNORECASE)
        if match:
            ecrire_fichier_complet(filepath, match.group(1).strip() + "\n")
            notifications.append(msg)
            reponse_texte = reponse_texte.replace(match.group(0), "").strip()

    etat_match = re.search(r'ETAT_COMBAT\s*:\s*(.*?)(?=\[|$)', reponse_texte, re.DOTALL | re.IGNORECASE)
    if etat_match: etat_combat = etat_match.group(1).strip()

    positions = []
    nom_carte = None
    bloc_carte = re.search(r'(?:\[)?CARTE[:\s]+([a-zA-Z0-9_\.-]+)(?:\])?(.*)', reponse_texte, re.DOTALL | re.IGNORECASE)
    texte_affiche = reponse_texte
    if bloc_carte:
        nom_carte = bloc_carte.group(1).strip()
        texte_affiche = re.sub(r'(?:\[)?CARTE[:\s]+[a-zA-Z0-9_\.-]+(?:\])?.*', '', texte_affiche, flags=re.DOTALL | re.IGNORECASE).strip()
        for nom, x_val, y_val, z_val, t_val in re.findall(r'-\s*([^:]+):\s*x\s*=\s*([0-9\.]+),\s*y\s*=\s*([0-9\.]+)(?:,\s*z\s*=\s*([0-9\.]+))?,?\s*type\s*=\s*([a-zA-Z]+)', bloc_carte.group(2)):
            positions.append({"nom": nom.strip(), "x": float(x_val), "y": float(y_val), "z": float(z_val) if z_val else 0, "type": t_val.strip().lower()})
    if not nom_carte:
        nom_carte = "sword_coast.jpg"

    conseils = ""
    options = {}
    if mode == "assistant":
        conseils_matchs = re.findall(r'\[conseil_mj\](.*?)\[/conseil_mj\]', reponse_texte, re.DOTALL | re.IGNORECASE)
        if conseils_matchs:
            conseils = "\n".join(conseils_matchs).strip()
            texte_affiche = re.sub(r'\[conseil_mj\].*?\[/conseil_mj\]', '', texte_affiche, flags=re.DOTALL | re.IGNORECASE).strip()
        opt_match = re.search(r'\[OPTIONS_ACTIONS\](.*?)\[/OPTIONS_ACTIONS\]', texte_affiche, re.DOTALL | re.IGNORECASE)
        if opt_match:
            for num_str, desc_str in re.findall(r'(\d+)\.\s*(.*)', opt_match.group(1)):
                options[int(num_str)] = desc_str.strip()
            texte_affiche = re.sub(r'\[OPTIONS_ACTIONS\].*?\[/OPTIONS_ACTIONS\]', '', texte_affiche, flags=re.DOTALL | re.IGNORECASE).strip()

    texte_total = f"**[{author_name.upper()}]**\n{texte_affiche}"

    if audio_path is None:
        audio_path = os.path.join(LOCAL_DIR, "reponse_mj.mp3")
    audio_ok = None
    if avec_audio:
        try:
            if os.path.exists(audio_path): os.remove(audio_path)
            generer_audio_assemble(reponse_texte, audio_path)
            if os.path.exists(audio_path):
                mixer_audio_scene(audio_path, nom_carte, nom_sfx_demande)
                if os.path.getsize(audio_path) > 0:
                    audio_ok = audio_path
        except Exception as e:
            print(f"[ERREUR] Audio : {e}")

    carte = generer_image_carte(nom_carte, positions)

    if action_joueur: ecrire_fichier(HISTORIQUE_FILE, f"Joueur ({author_name}): {action_joueur}")
    ecrire_fichier(HISTORIQUE_FILE, f"MJ: {reponse_brute}")

    return {
        "texte_affiche": texte_affiche, "texte_total": texte_total, "reponse_brute": reponse_brute,
        "reponse_texte": reponse_texte, "audio_path": audio_ok, "carte": carte, "nom_carte": nom_carte,
        "options": options, "conseils": conseils, "etat_combat": etat_combat, "notifications": notifications,
    }
