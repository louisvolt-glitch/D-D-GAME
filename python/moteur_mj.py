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
    # Cartes Universal VTT de Tessa Presents Maps (murs, portes et lumières dans web/grille.js)
    "phandalin_place.jpg", "phandalin_place_nuit.jpg", "road_ambush.jpg", "barthen_provisions.jpg",
    "edermath_orchard.jpg", "miners_exchange.jpg", "alderleaf_farm.jpg", "sleeping_giant.jpg",
    "sleeping_giant_nuit.jpg", "tresendar_manor.jpg", "tresendar_manor_restaure.jpg", "tresendar_manor_restaure_nuit.jpg",
    "conyberry.jpg", "agatha_lair.jpg", "old_owl_well.jpg", "wyvern_tor.jpg",
    "rencontre_gobelins.jpg", "rencontre_gobelins_nuit.jpg", "rencontre_goules_nuit.jpg", "rencontre_hibours.jpg",
    "rencontre_hibours_nuit.jpg", "rencontre_hobgobelins.jpg", "rencontre_hobgobelins_nuit.jpg", "rencontre_loups.jpg",
    "rencontre_loups_nuit.jpg", "rencontre_ogre.jpg", "rencontre_orcs.jpg", "rencontre_orcs_nuit.jpg",
    "rencontre_stirges.jpg", "rencontre_stirges_nuit.jpg", "gos_lizardfolk_lair.jpg", "gos_emperor_of_the_waves.jpg",
    "hob_goblin_trouble.jpg", "sdq_broken_silence.jpg", "sdq_eye_in_the_sky.jpg", "sdq_eye_in_the_sky_maze.jpg",
    "sdq_scales_of_war.jpg", "cotn_ruins_of_sorrow.jpg", "cotn_betrayers_rise_ground_floor.jpg", "cotn_betrayers_sanctum.jpg",
    "dsv_cianta_l1_dark.jpg", "dsv_cianta_l1_light.jpg", "dsv_cianta_l2.jpg", "dsv_cianta_l3.jpg",
    "dsv_cianta_l4.jpg", "dsv_vecnas_sanctum.jpg", "dsi_dragons_rest_lower.jpg", "dsi_dragons_rest_upper.jpg",
    "dsi_hot_springs_havoc.jpg", "dsi_there_there_owlbear.jpg", "dsi_kobold_renegades.jpg", "dsi_seagrow_caves.jpg",
    "dsi_the_wreck_of_the_compass_rose.jpg", "dsi_clifftop_observatory.jpg", "idrf_triglio.jpg", "idrf_black_swords_level_1.jpg",
    "idrf_black_swords_level_2.jpg", "idrf_black_swords_cistern.jpg", "idrf_the_unseen_outpost.jpg", "idrf_holed_up_frost_giant_ice_lodge.jpg",
    "idrf_toil_and_trouble_cauldron_caves.jpg", "idrf_town_hall_1st_floor.jpg", "idrf_town_hall_2nd_floor.jpg", "idrf_town_hall_3rd_floor.jpg",
    "idrf_town_hall_dungeon.jpg", "idrf_the_mead_must_flow_lair.jpg", "idrf_white_moose_elven_tomb.jpg", "idrf_mountain_climb_frozen_cave.jpg",
    "idrf_a_beautiful_mine.jpg", "idrf_angajuks_bell.jpg", "idrf_black_cabin.jpg", "idrf_cackling_chasm.jpg",
    "idrf_cave_of_the_berserkers.jpg", "idrf_dark_duchess.jpg", "idrf_id_ascendant_approach.jpg", "idrf_id_ascendant_cargo_deck.jpg",
    "idrf_id_ascendant_battle_deck.jpg", "idrf_id_ascendant_command_deck.jpg", "idrf_jarlmoot_ring_of_thrones.jpg", "idrf_jarlmoot_vault.jpg",
    "idrf_karkolohk.jpg", "idrf_lost_spire_of_netheril_1_and_2.jpg", "idrf_lost_spire_of_netheril_3_and_4.jpg", "idrf_reghed_tribe_camp.jpg",
    "idrf_revels_end.jpg", "idrf_skytower_shelter.jpg", "idrf_wyrmdoom_crag.jpg", "idrf_sunblight_command.jpg",
    "idrf_sunblight_ice_gate.jpg", "idrf_sunblight_forge.jpg", "idrf_grimskalle_entry.jpg", "idrf_grimskalle_palace_and_battlement.jpg",
    "idrf_grimskalle_dungeon.jpg", "idrf_grimskalle_test_of_preservation.jpg", "idrf_caves_of_hunger.jpg", "idrf_spire_of_iriolarthas_entry_hall.jpg",
    "idrf_spire_of_irolarthas_high_court.jpg", "idrf_spire_of_iriolarthas_study.jpg", "kgv_revels_end.jpg", "pab_phandalin_town_centre.jpg",
    "qis_entrance_1_stage_curtain.jpg", "qis_entrance_2_lich_tomb.jpg", "qis_entrance_3_giants_outhouse.jpg", "qis_entrance_4_mind_flayer_lab.jpg",
    "qis_entrance_5_inventors_workshop.jpg", "qis_entrance_6_nobles_mansion.jpg", "qis_entrance_7_art_gallery.jpg", "qis_entrance_8_wizards_tower.jpg",
    "qis_entrance_9_famous_tavern.jpg", "qis_entrance_10_enchanted_forest.jpg", "qis_encounters_0107_empyrean.jpg", "qis_encounters_0814_memory_web.jpg",
    "qis_encounters_1521_aarakocra.jpg", "qis_encounters_2228_melvin.jpg", "qis_encounters_2935_bearded_devils.jpg", "qis_encounters_3642_dwarf.jpg",
    "qis_encounters_4349_deva.jpg", "qis_encounters_5056_shadow_dragon.jpg", "qis_encounters_5763_githyanki.jpg", "qis_encounters_6470_modrons.jpg",
    "qis_encounters_7177_pall_of_gloom.jpg", "qis_encounters_7884_mastiff.jpg", "qis_encounters_8591_merrow.jpg", "qis_encounters_9298_gibberlings.jpg",
    "qis_encounters_9900_staircase_of_light.jpg", "qis_censer_of_dreams.jpg", "sja_right_into_the_action.jpg", "sja_cadet_quarters.jpg",
    "sja_intruder_alert.jpg", "sja_test_of_mettle.jpg", "sja_tyrant_trap.jpg", "sja_spindle_cavern.jpg",
    "sja_journey_interrupted.jpg", "sja_docked_hammerhead.jpg", "sja_cadet_quarters_2.jpg", "sja_wildspace_01.jpg",
    "sja_wildspace_02.jpg", "sja_wildspace_03.jpg", "wbw_archfey_library.jpg", "wbw_downfall.jpg",
    "wbw_bavlornas_cottage.jpg", "wbw_loomlurch.jpg", "wbw_motherhorn.jpg", "wbw_palace_of_hearts_desire_lower.jpg",
    "wbw_palace_of_hearts_desire_upper.jpg", "wbw_palace_of_hearts_desire_upper_black_book.jpg", "wbw_palace_of_hearts_desire_upper_vault.jpg",
    "cragmaw_castle.jpg", "cragmaw_hideout.jpg", "redbrand_hideout.jpg", "thundertree_ruins.jpg",
    "wave_echo_cave.jpg", "dip_axeholm_lower.jpg", "dip_axeholm_upper.jpg", "dip_butterskull_ranch.jpg",
    "dip_butterskull_ranch_upper.jpg", "dip_circle_of_thunder.jpg", "dip_dragon_barrow.jpg", "dip_icespire_hold.jpg",
    "dip_icespire_hold_1st.jpg", "dip_icespire_hold_undercroft.jpg", "dip_loggers_camp.jpg", "dip_mountains_toe_gold_mine.jpg",
    "dip_shrine_of_savras.jpg", "dip_tower_of_storms.jpg", "dip_umbrage_hill.jpg", "dip_woodland_manse.jpg",
    "dip_woodland_manse_upper.jpg", "gos_firewatch_island.jpg", "gos_firewatch_island_2nd.jpg", "gos_firewatch_island_upper.jpg",
    "gos_isle_of_abbey.jpg", "gos_empty_net.jpg", "gos_empty_net_1st.jpg", "gos_sahuagin_fortress_1.jpg",
    "gos_sahuagin_fortress_2.jpg", "gos_sahuagin_fortress_3.jpg", "gos_dorys_warehouse.jpg", "gos_dorys_warehouse_nuit.jpg",
    "gos_landgraves_folly.jpg", "gos_temple_of_tharizdun.jpg", "gos_tower_of_zenopus.jpg", "hob_caves_of_chaos.jpg",
    "divers_desert_tomb.jpg", "divers_ebondeath_mausoleum.jpg", "divers_flying_islands_temple.jpg"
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
    "sleeping_giant.jpg": "ambiance_taverne.mp3", "sleeping_giant_nuit.jpg": "ambiance_taverne.mp3", "road_ambush.jpg": "ambiance_foret.mp3",
    "agatha_lair.jpg": "ambiance_foret.mp3", "rencontre_gobelins.jpg": "ambiance_foret.mp3", "rencontre_gobelins_nuit.jpg": "ambiance_foret.mp3",
    "rencontre_goules_nuit.jpg": "ambiance_foret.mp3", "rencontre_hibours.jpg": "ambiance_foret.mp3", "rencontre_hibours_nuit.jpg": "ambiance_foret.mp3",
    "rencontre_hobgobelins.jpg": "ambiance_foret.mp3", "rencontre_hobgobelins_nuit.jpg": "ambiance_foret.mp3", "rencontre_loups.jpg": "ambiance_foret.mp3",
    "rencontre_loups_nuit.jpg": "ambiance_foret.mp3", "rencontre_ogre.jpg": "ambiance_foret.mp3", "rencontre_orcs.jpg": "ambiance_foret.mp3",
    "rencontre_orcs_nuit.jpg": "ambiance_foret.mp3", "rencontre_stirges.jpg": "ambiance_foret.mp3", "rencontre_stirges_nuit.jpg": "ambiance_foret.mp3",
    "gos_lizardfolk_lair.jpg": "ambiance_grotte_eau.mp3", "sdq_eye_in_the_sky.jpg": "ambiance_donjon.mp3", "sdq_eye_in_the_sky_maze.jpg": "ambiance_donjon.mp3",
    "cotn_betrayers_sanctum.jpg": "ambiance_donjon.mp3", "dsv_cianta_l1_dark.jpg": "ambiance_donjon.mp3", "dsv_vecnas_sanctum.jpg": "ambiance_donjon.mp3",
    "dsi_hot_springs_havoc.jpg": "ambiance_grotte_eau.mp3", "dsi_there_there_owlbear.jpg": "ambiance_foret.mp3", "dsi_kobold_renegades.jpg": "ambiance_foret.mp3",
    "dsi_seagrow_caves.jpg": "ambiance_grotte_eau.mp3", "idrf_triglio.jpg": "ambiance_donjon.mp3", "idrf_black_swords_level_1.jpg": "ambiance_donjon.mp3",
    "idrf_black_swords_level_2.jpg": "ambiance_donjon.mp3", "idrf_black_swords_cistern.jpg": "ambiance_grotte_eau.mp3", "idrf_the_unseen_outpost.jpg": "ambiance_donjon.mp3",
    "idrf_holed_up_frost_giant_ice_lodge.jpg": "ambiance_donjon.mp3", "idrf_toil_and_trouble_cauldron_caves.jpg": "ambiance_donjon.mp3", "idrf_town_hall_1st_floor.jpg": "ambiance_donjon.mp3",
    "idrf_town_hall_2nd_floor.jpg": "ambiance_donjon.mp3", "idrf_town_hall_3rd_floor.jpg": "ambiance_donjon.mp3", "idrf_town_hall_dungeon.jpg": "ambiance_donjon.mp3",
    "idrf_the_mead_must_flow_lair.jpg": "ambiance_donjon.mp3", "idrf_white_moose_elven_tomb.jpg": "ambiance_donjon.mp3", "idrf_mountain_climb_frozen_cave.jpg": "ambiance_donjon.mp3",
    "idrf_a_beautiful_mine.jpg": "ambiance_donjon.mp3", "idrf_angajuks_bell.jpg": "ambiance_donjon.mp3", "idrf_black_cabin.jpg": "ambiance_donjon.mp3",
    "idrf_cackling_chasm.jpg": "ambiance_donjon.mp3", "idrf_cave_of_the_berserkers.jpg": "ambiance_donjon.mp3", "idrf_dark_duchess.jpg": "ambiance_donjon.mp3",
    "idrf_id_ascendant_approach.jpg": "ambiance_donjon.mp3", "idrf_id_ascendant_cargo_deck.jpg": "ambiance_donjon.mp3", "idrf_id_ascendant_battle_deck.jpg": "ambiance_donjon.mp3",
    "idrf_id_ascendant_command_deck.jpg": "ambiance_donjon.mp3", "idrf_jarlmoot_ring_of_thrones.jpg": "ambiance_donjon.mp3", "idrf_jarlmoot_vault.jpg": "ambiance_donjon.mp3",
    "idrf_karkolohk.jpg": "ambiance_donjon.mp3", "idrf_lost_spire_of_netheril_1_and_2.jpg": "ambiance_donjon.mp3", "idrf_lost_spire_of_netheril_3_and_4.jpg": "ambiance_donjon.mp3",
    "idrf_reghed_tribe_camp.jpg": "ambiance_donjon.mp3", "idrf_revels_end.jpg": "ambiance_donjon.mp3", "idrf_skytower_shelter.jpg": "ambiance_donjon.mp3",
    "idrf_wyrmdoom_crag.jpg": "ambiance_donjon.mp3", "idrf_sunblight_command.jpg": "ambiance_donjon.mp3", "idrf_sunblight_ice_gate.jpg": "ambiance_donjon.mp3",
    "idrf_sunblight_forge.jpg": "ambiance_donjon.mp3", "idrf_grimskalle_entry.jpg": "ambiance_donjon.mp3", "idrf_grimskalle_palace_and_battlement.jpg": "ambiance_donjon.mp3",
    "idrf_grimskalle_dungeon.jpg": "ambiance_donjon.mp3", "idrf_grimskalle_test_of_preservation.jpg": "ambiance_donjon.mp3", "idrf_caves_of_hunger.jpg": "ambiance_donjon.mp3",
    "idrf_spire_of_iriolarthas_entry_hall.jpg": "ambiance_donjon.mp3", "idrf_spire_of_irolarthas_high_court.jpg": "ambiance_donjon.mp3", "idrf_spire_of_iriolarthas_study.jpg": "ambiance_donjon.mp3",
    "kgv_revels_end.jpg": "ambiance_donjon.mp3", "qis_entrance_1_stage_curtain.jpg": "ambiance_donjon.mp3", "qis_entrance_2_lich_tomb.jpg": "ambiance_donjon.mp3",
    "qis_entrance_3_giants_outhouse.jpg": "ambiance_donjon.mp3", "qis_entrance_4_mind_flayer_lab.jpg": "ambiance_donjon.mp3", "qis_entrance_5_inventors_workshop.jpg": "ambiance_donjon.mp3",
    "qis_entrance_6_nobles_mansion.jpg": "ambiance_donjon.mp3", "qis_entrance_7_art_gallery.jpg": "ambiance_donjon.mp3", "qis_entrance_8_wizards_tower.jpg": "ambiance_donjon.mp3",
    "qis_entrance_9_famous_tavern.jpg": "ambiance_taverne.mp3", "qis_entrance_10_enchanted_forest.jpg": "ambiance_foret.mp3", "qis_encounters_0107_empyrean.jpg": "ambiance_donjon.mp3",
    "qis_encounters_0814_memory_web.jpg": "ambiance_donjon.mp3", "qis_encounters_1521_aarakocra.jpg": "ambiance_donjon.mp3", "qis_encounters_2228_melvin.jpg": "ambiance_donjon.mp3",
    "qis_encounters_2935_bearded_devils.jpg": "ambiance_donjon.mp3", "qis_encounters_3642_dwarf.jpg": "ambiance_donjon.mp3", "qis_encounters_4349_deva.jpg": "ambiance_donjon.mp3",
    "qis_encounters_5056_shadow_dragon.jpg": "ambiance_donjon.mp3", "qis_encounters_5763_githyanki.jpg": "ambiance_donjon.mp3", "qis_encounters_6470_modrons.jpg": "ambiance_donjon.mp3",
    "qis_encounters_7177_pall_of_gloom.jpg": "ambiance_donjon.mp3", "qis_encounters_7884_mastiff.jpg": "ambiance_donjon.mp3", "qis_encounters_8591_merrow.jpg": "ambiance_donjon.mp3",
    "qis_encounters_9298_gibberlings.jpg": "ambiance_donjon.mp3", "qis_encounters_9900_staircase_of_light.jpg": "ambiance_donjon.mp3", "qis_censer_of_dreams.jpg": "ambiance_donjon.mp3",
    "sja_right_into_the_action.jpg": "ambiance_donjon.mp3", "sja_intruder_alert.jpg": "ambiance_donjon.mp3", "sja_spindle_cavern.jpg": "ambiance_donjon.mp3",
    "wbw_archfey_library.jpg": "ambiance_donjon.mp3", "wbw_motherhorn.jpg": "ambiance_donjon.mp3", "wbw_palace_of_hearts_desire_upper_vault.jpg": "ambiance_donjon.mp3",
    "cragmaw_hideout.jpg": "ambiance_donjon.mp3", "redbrand_hideout.jpg": "ambiance_donjon.mp3", "thundertree_ruins.jpg": "ambiance_foret.mp3",
    "wave_echo_cave.jpg": "ambiance_grotte_eau.mp3", "dip_butterskull_ranch.jpg": "ambiance_foret.mp3", "dip_butterskull_ranch_upper.jpg": "ambiance_foret.mp3",
    "dip_circle_of_thunder.jpg": "ambiance_grotte_eau.mp3", "dip_dragon_barrow.jpg": "ambiance_donjon.mp3", "dip_icespire_hold_undercroft.jpg": "ambiance_donjon.mp3",
    "dip_loggers_camp.jpg": "ambiance_foret.mp3", "dip_mountains_toe_gold_mine.jpg": "ambiance_donjon.mp3", "dip_umbrage_hill.jpg": "ambiance_foret.mp3",
    "dip_woodland_manse.jpg": "ambiance_foret.mp3", "dip_woodland_manse_upper.jpg": "ambiance_foret.mp3", "gos_empty_net.jpg": "ambiance_taverne.mp3",
    "gos_empty_net_1st.jpg": "ambiance_taverne.mp3", "gos_sahuagin_fortress_1.jpg": "ambiance_grotte_eau.mp3", "gos_sahuagin_fortress_2.jpg": "ambiance_grotte_eau.mp3",
    "gos_sahuagin_fortress_3.jpg": "ambiance_grotte_eau.mp3", "gos_dorys_warehouse_nuit.jpg": "ambiance_donjon.mp3", "gos_temple_of_tharizdun.jpg": "ambiance_donjon.mp3",
    "hob_caves_of_chaos.jpg": "ambiance_donjon.mp3", "divers_desert_tomb.jpg": "ambiance_donjon.mp3", "divers_ebondeath_mausoleum.jpg": "ambiance_donjon.mp3"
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
13. Si tu affiches l'état du groupe ou des statistiques récapitulatives, encadre TOUJOURS ce texte avec les balises [ETAT_GROUPE] et [/ETAT_GROUPE].GUIDE STRICT DES CARTES (les zones en % ci-dessous servent quand une carte n'a pas de salle listée dans [LIEUX] ; sinon place les pions avec zone=, contact=, vers=, porte=) :

- Toutes les cartes sont des cartes de combat détaillées (1 case = 1,50 m). Choisis la carte qui correspond au lieu exact de la scène : un bâtiment, une salle, une grotte ou une rencontre. Si aucune carte ne correspond vraiment au lieu (voyage, grande ville, autre lieu), garde la carte précédente ou prends une carte de rencontre proche de l'ambiance (forêt, route, grotte), et ne change pas de carte à chaque message.
- Les murs, portes, lumières et repères de chaque carte sont connus de l'application : appuie-toi sur le bloc [LIEUX] et place les pions avec des mots (zone=<salle>, contact=<pion>, vers=<pion>, porte=<porte>) : l'application choisit la case exacte. Une carte « sombre » est dans le noir sans lumière.

LOST MINE OF PHANDELVER :
- Si la carte choisie est "tresendar_manor.jpg" (Ruines du manoir Tresendar en surface, de jour) : le chemin arrive par l'ouest (x entre 0% et 30%, y entre 30% et 50%) jusqu'au perron à l'ouest des ruines ; les ruines du manoir occupent le centre (x entre 34% et 72%, y entre 28% et 68%), un appentis en bois à l'est (x entre 82% et 92%, y entre 35% et 48%) et un éboulis au sud (x entre 64% et 72%, y entre 68% et 80%).
- Si la carte choisie est "sleeping_giant.jpg" (Le Géant Endormi, taverne miteuse de Phandalin, de jour ; "sleeping_giant_nuit.jpg" la nuit) : la salle commune avec ses tables occupe le haut-centre (x entre 34% et 60%, y entre 20% et 44%), le comptoir à gauche (x entre 36% et 45%, y entre 20% et 32%) ; on entre par le porche au sud (x entre 38% et 58%, y entre 45% et 50%). Dehors : la rue passe au centre (x entre 0% et 100%, y entre 55% et 75%) et des cabanes entourent la taverne.
- Si la carte choisie est "old_owl_well.jpg" (Puits de la Vieille Chouette) : une cour pavée entourée d'un muret de pierres (x entre 5% et 80%, y entre 8% et 87%), la tour ronde en ruine au nord-ouest (x entre 5% et 30%, y entre 8% et 40%), le vieux puits au centre (x entre 40% et 47%, y entre 47% et 56%) et la tente rouge du nécromancien au nord-est (x entre 52% et 75%, y entre 15% et 52%). Le groupe arrive par les bois au sud ou à l'est (x entre 80% et 95% ou y entre 88% et 98%).
- Si la carte choisie est "wyvern_tor.jpg" (Wyvern Tor, camp des orcs) : un replat rocheux entouré de falaises (x entre 5% et 65%, y entre 5% et 95%), le feu de camp et les couchages au sud-ouest (x entre 10% et 30%, y entre 65% et 90%), l'abri sous roche au nord (x entre 25% et 45%, y entre 5% et 30%) ; le sentier d'accès est la bande d'herbe à l'est (x entre 70% et 90%, y entre 5% et 95%).
- Si la carte choisie est "road_ambush.jpg" (Embuscade gobeline sur la piste de Triboar) : la piste serpente d'ouest en est (x entre 0% et 100%, y entre 40% et 70%) ; les deux chevaux morts sont sur la piste à gauche (x entre 20% et 30%, y entre 60% et 75%). Les gobelins sont embusqués dans les fourrés au-dessus et au-dessous de la piste (y entre 10% et 35% ou entre 75% et 95%). Un sentier de gibier part au nord-ouest vers le repaire de Cragmaw (x entre 0% et 15%, y entre 0% et 30%).
- Si la carte choisie est "phandalin_place.jpg" (Place centrale de Phandalin, de jour ; "phandalin_place_nuit.jpg" la nuit, mêmes emplacements) : la grande place pavée au centre-gauche (x entre 20% et 60%, y entre 25% et 60%), le sanctuaire de la Chance (arche de pierre) en haut au centre (x entre 36% et 50%, y entre 20% et 35%), l'auberge Stonehill en haut à droite (x entre 62% et 88%, y entre 10% et 40%), la maison du bourgmestre (Townmaster's Hall) en bas au centre (x entre 52% et 78%, y entre 55% et 82%), une boutique en bas à gauche (x entre 10% et 32%, y entre 57% et 95%). En bas à droite, deux encarts séparés : l'étage de l'auberge Stonehill (x entre 80% et 100%, y entre 62% et 82%) et la cave de la maison du bourgmestre (x entre 85% et 98%, y entre 85% et 98%) ; on y place les pions seulement quand le groupe y est monté ou descendu. Utilise cette carte pour toute scène sur la place, à l'auberge Stonehill ou chez le bourgmestre ; pour se déplacer dans tout le village, utilise "pab_phandalin_town_centre.jpg" (le village entier de Phandalin, 120×120 cases).
- Si la carte choisie est "barthen_provisions.jpg" (Comptoir Barthen, épicerie de Phandalin) : la boutique de Barthen est le bâtiment à droite (x entre 63% et 93%, y entre 18% et 82%), avec le comptoir au centre (x entre 72% et 85%, y entre 42% et 65%) et la réserve au nord-est (x entre 82% et 97%, y entre 18% et 45%) ; un atelier en pierre à gauche (x entre 3% et 35%, y entre 33% et 80%). La rue traverse la carte en diagonale.
- Si la carte choisie est "edermath_orchard.jpg" (Verger de Daran Edermath) : la maisonnette de Daran à gauche (x entre 17% et 43%, y entre 43% et 87%), le verger et les arbres tout autour à gauche (x entre 0% et 30%), le chemin et le muret de pierres en diagonale vers le nord-est, des granges en bas à droite.
- Si la carte choisie est "miners_exchange.jpg" (Comptoir des mineurs de Phandalin) : le bâtiment du comptoir en bas à gauche (x entre 6% et 32%, y entre 58% et 100%) avec ses bureaux et la salle aux tables ; un autre bâtiment en haut à droite (x entre 53% et 80%, y entre 5% et 40%) ; des chemins de terre au centre.
- Si la carte choisie est "alderleaf_farm.jpg" (Ferme Alderleaf, chez Qelline) : la ferme en haut à gauche (x entre 10% et 42%, y entre 18% et 50%), une remise au nord (x entre 19% et 25%, y entre 3% et 13%), de grands champs cultivés au centre et à droite (x entre 15% et 100%, y entre 30% et 100%).
- Si la carte choisie est "tresendar_manor_restaure.jpg" (Manoir Tresendar restauré, de jour ; "tresendar_manor_restaure_nuit.jpg" la nuit) : le corps principal du manoir (x entre 34% et 72%, y entre 28% et 70%) avec salle à manger et salons au nord, une grande salle centrale, des chambres au sud ; un encart séparé en bas à gauche montre l'étage (x entre 0% et 31%, y entre 66% et 98%).
- Si la carte choisie est "conyberry.jpg" (Ruines de Conyberry) : village en ruines, maisons effondrées et murets envahis par l'herbe ; un chemin traverse la carte en diagonale (du bas-gauche au haut-droite). Place le groupe sur le chemin et les créatures dans les ruines.
- Si la carte choisie est "agatha_lair.jpg" (Antre d'Agatha la banshie, forêt de Neverwinter) : la hutte ronde d'Agatha à gauche (x entre 8% et 38%, y entre 15% et 68%), ouverte à l'est ; un sentier forestier descend du haut (x entre 40% et 55%) vers le bas-droite ; forêt dense ailleurs.
LOST MINE OF PHANDELVER, DONJONS ET RUINES : "cragmaw_castle.jpg" (Château de Cragmaw — 32×32 cases, 20 portes) ; "cragmaw_hideout.jpg" (Repaire des Cragmaw, grotte gobeline — 32×32 cases, sombre, murs) ; "redbrand_hideout.jpg" (Repaire des Brigands Rouges, sous le manoir Tresendar — 30×20 cases, sombre, 12 portes) ; "thundertree_ruins.jpg" (Ruines de Thundertree — 58×38 cases, 22 portes) ; "wave_echo_cave.jpg" (Caverne de l'Écho des Vagues — 85×88 cases, sombre, 13 portes).
- Cartes de rencontres sur les routes et dans les bois (Lost Mine of Phandelver), à utiliser pour un combat ou une rencontre en pleine nature ; place le groupe sur le chemin et les créatures à couvert dans les arbres :
  "rencontre_stirges.jpg" (bois et clairière de jour) / "rencontre_stirges_nuit.jpg" (campement autour d'un feu, la nuit) ; "rencontre_goules_nuit.jpg" (feu de camp en forêt, la nuit) ; "rencontre_ogre.jpg" (sous-bois clairsemé, de jour) ; "rencontre_gobelins.jpg" (piste dans un ravin, de jour) / "rencontre_gobelins_nuit.jpg" (sentier en forêt, la nuit) ; "rencontre_hobgobelins.jpg" (piste rocailleuse entre deux talus, de jour) / "rencontre_hobgobelins_nuit.jpg" (camp et feu près d'une piste, la nuit) ; "rencontre_orcs.jpg" (pont de pierre sur une rivière, le pont va de x 45% à 55%, la rivière de y 25% à 75%) / "rencontre_orcs_nuit.jpg" (camp d'orcs avec un squelette géant, la nuit) ; "rencontre_loups.jpg" (forêt de jour) / "rencontre_loups_nuit.jpg" (feu de camp en forêt, la nuit) ; "rencontre_hibours.jpg" (rivière en diagonale et grotte au nord-est, de jour) / "rencontre_hibours_nuit.jpg" (clairière fleurie entourée de rochers).

GHOSTS OF SALTMARSH : "gos_lizardfolk_lair.jpg" (Lizardfolk Lair — 64×40 cases, sombre, 63 portes) ; "gos_emperor_of_the_waves.jpg" (Emperor of the Waves — 48×40 cases, 14 portes) ; "gos_firewatch_island.jpg" (Île de Firewatch, ermitage, rez-de-chaussée — 64×96 cases, 13 portes) ; "gos_firewatch_island_2nd.jpg" (Île de Firewatch, ermitage, 1er étage — 64×96 cases, 13 portes) ; "gos_firewatch_island_upper.jpg" (Île de Firewatch, ermitage, étage supérieur — 64×96 cases, 11 portes) ; "gos_isle_of_abbey.jpg" (Île de l'Abbaye, ruines — 42×56 cases, murs) ; "gos_empty_net.jpg" (Le Filet Vide, taverne de Saltmarsh, rez-de-chaussée — 45×32 cases, 23 portes) ; "gos_empty_net_1st.jpg" (Le Filet Vide, étage — 45×32 cases, 23 portes) ; "gos_sahuagin_fortress_1.jpg" (Forteresse sahuagin, niveau 1 — 58×86 cases, sombre, 56 portes) ; "gos_sahuagin_fortress_2.jpg" (Forteresse sahuagin, niveau 2 — 67×86 cases, sombre, 40 portes) ; "gos_sahuagin_fortress_3.jpg" (Forteresse sahuagin, niveau 3 — 72×106 cases, sombre, 17 portes) ; "gos_dorys_warehouse.jpg" (Entrepôt de M. Dory, les Styes — 60×45 cases, 5 portes) ; "gos_dorys_warehouse_nuit.jpg" (Entrepôt de M. Dory, la nuit — 60×45 cases, sombre, 5 portes) ; "gos_landgraves_folly.jpg" (La Folie du Landgrave, les Styes — 34×25 cases, murs) ; "gos_temple_of_tharizdun.jpg" (Temple de Tharizdun, les Styes — 44×28 cases, sombre, murs) ; "gos_tower_of_zenopus.jpg" (Tour de Zenopus, près de Saltmarsh — 52×82 cases, 49 portes).

HEROES OF THE BORDERLANDS : "hob_goblin_trouble.jpg" (Goblin Trouble — 32×30 cases, murs) ; "hob_caves_of_chaos.jpg" (Cavernes du Chaos — 128×90 cases, sombre, 40 portes).

SHADOW OF THE DRAGON QUEEN : "sdq_broken_silence.jpg" (Broken Silence — 32×20 cases, murs) ; "sdq_eye_in_the_sky.jpg" (Eye in the Sky — 32×20 cases, sombre, 16 portes) ; "sdq_eye_in_the_sky_maze.jpg" (Eye in the Sky Maze — 32×20 cases, sombre, 16 portes) ; "sdq_scales_of_war.jpg" (Scales of War — 32×20 cases).

CALL OF THE NETHERDEEP : "cotn_ruins_of_sorrow.jpg" (Ruins of Sorrow — 30×32 cases) ; "cotn_betrayers_rise_ground_floor.jpg" (Betrayers Rise Ground Floor — 30×65 cases, 39 portes) ; "cotn_betrayers_sanctum.jpg" (Betrayers Sanctum — 36×63 cases, sombre, 2 portes).

DON'T SAY VECNA : "dsv_cianta_l1_dark.jpg" (Cianta L1 Dark — 12×12 cases, sombre, 2 portes) ; "dsv_cianta_l1_light.jpg" (Cianta L1 Light — 12×12 cases, 2 portes) ; "dsv_cianta_l2.jpg" (Cianta L2 — 26×18 cases, 11 portes) ; "dsv_cianta_l3.jpg" (Cianta L3 — 10×11 cases, 1 portes) ; "dsv_cianta_l4.jpg" (Cianta L4 — 12×13 cases, 1 portes) ; "dsv_vecnas_sanctum.jpg" (Vecnas Sanctum — 8×18 cases, sombre, murs).

DRAGONS OF STORMWRECK ISLE : "dsi_dragons_rest_lower.jpg" (Dragons Rest Lower — 50×16 cases, 8 portes) ; "dsi_dragons_rest_upper.jpg" (Dragons Rest Upper — 50×16 cases, 4 portes) ; "dsi_hot_springs_havoc.jpg" (Hot Springs Havoc — 32×20 cases) ; "dsi_there_there_owlbear.jpg" (There There Owlbear — 32×20 cases) ; "dsi_kobold_renegades.jpg" (Kobold Renegades — 32×20 cases) ; "dsi_seagrow_caves.jpg" (Seagrow Caves — 50×48 cases, sombre, murs) ; "dsi_the_wreck_of_the_compass_rose.jpg" (The Wreck of the Compass Rose — 30×48 cases, 4 portes) ; "dsi_clifftop_observatory.jpg" (Clifftop Observatory — 50×32 cases, murs).

ICEWIND DALE: RIME OF THE FROSTMAIDEN : "idrf_triglio.jpg" (Triglio — 22×16 cases, sombre, 11 portes) ; "idrf_black_swords_level_1.jpg" (Black Swords Level 1 — 44×32 cases, sombre, 23 portes) ; "idrf_black_swords_level_2.jpg" (Black Swords Level 2 — 44×32 cases, sombre, 20 portes) ; "idrf_black_swords_cistern.jpg" (Black Swords Cistern — 32×11 cases, sombre, 2 portes) ; "idrf_the_unseen_outpost.jpg" (The Unseen Outpost — 62×40 cases, sombre, 28 portes) ; "idrf_holed_up_frost_giant_ice_lodge.jpg" (Holed Up Frost Giant Ice Lodge — 64×44 cases, sombre, murs) ; "idrf_toil_and_trouble_cauldron_caves.jpg" (Toil and Trouble Cauldron Caves — 72×44 cases, sombre, murs) ; "idrf_town_hall_1st_floor.jpg" (Town Hall 1st Floor — 16×10 cases, sombre, 13 portes) ; "idrf_town_hall_2nd_floor.jpg" (Town Hall 2nd Floor — 16×10 cases, sombre, 9 portes) ; "idrf_town_hall_3rd_floor.jpg" (Town Hall 3rd Floor — 16×10 cases, sombre, 16 portes) ; "idrf_town_hall_dungeon.jpg" (Town Hall Dungeon — 16×10 cases, sombre, 10 portes) ; "idrf_the_mead_must_flow_lair.jpg" (The Mead Must Flow Lair — 36×26 cases, sombre, murs) ; "idrf_white_moose_elven_tomb.jpg" (White Moose Elven Tomb — 32×22 cases, sombre, 3 portes) ; "idrf_mountain_climb_frozen_cave.jpg" (Mountain Climb Frozen Cave — 16×22 cases, sombre, murs) ; "idrf_a_beautiful_mine.jpg" (A Beautiful Mine — 32×22 cases, sombre, murs) ; "idrf_angajuks_bell.jpg" (Angajuks Bell — 16×22 cases, sombre, 5 portes) ; "idrf_black_cabin.jpg" (Black Cabin — 16×22 cases, sombre, 14 portes) ; "idrf_cackling_chasm.jpg" (Cackling Chasm — 16×22 cases, sombre, murs) ; "idrf_cave_of_the_berserkers.jpg" (Cave of the Berserkers — 32×44 cases, sombre, murs) ; "idrf_dark_duchess.jpg" (Dark Duchess — 32×22 cases, sombre, 14 portes) ; "idrf_id_ascendant_approach.jpg" (Id Ascendant Approach — 16×22 cases, sombre) ; "idrf_id_ascendant_cargo_deck.jpg" (Id Ascendant Cargo Deck — 22×16 cases, sombre, 5 portes) ; "idrf_id_ascendant_battle_deck.jpg" (Id Ascendant Battle Deck — 16×11 cases, sombre, 2 portes) ; "idrf_id_ascendant_command_deck.jpg" (Id Ascendant Command Deck — 16×11 cases, sombre, 3 portes) ; "idrf_jarlmoot_ring_of_thrones.jpg" (Jarlmoot Ring of Thrones — 32×22 cases, sombre) ; "idrf_jarlmoot_vault.jpg" (Jarlmoot Vault — 32×22 cases, sombre, 5 portes) ; "idrf_karkolohk.jpg" (Karkolohk — 64×50 cases, sombre, 10 portes) ; "idrf_lost_spire_of_netheril_1_and_2.jpg" (Lost Spire of Netheril 1 and 2 — 16×22 cases, sombre, 12 portes) ; "idrf_lost_spire_of_netheril_3_and_4.jpg" (Lost Spire of Netheril 3 and 4 — 16×22 cases, sombre, 9 portes) ; "idrf_reghed_tribe_camp.jpg" (Reghed Tribe Camp — 32×44 cases, sombre) ; "idrf_revels_end.jpg" (Revels End — 72×100 cases, sombre, 68 portes) ; "idrf_skytower_shelter.jpg" (Skytower Shelter — 32×44 cases, sombre, murs) ; "idrf_wyrmdoom_crag.jpg" (Wyrmdoom Crag — 32×44 cases, sombre, murs) ; "idrf_sunblight_command.jpg" (Sunblight Command — 50×29 cases, sombre, 37 portes) ; "idrf_sunblight_ice_gate.jpg" (Sunblight Ice Gate — 40×16 cases, sombre, 14 portes) ; "idrf_sunblight_forge.jpg" (Sunblight Forge — 80×38 cases, sombre, 63 portes) ; "idrf_grimskalle_entry.jpg" (Grimskalle Entry — 24×32 cases, sombre, 9 portes) ; "idrf_grimskalle_palace_and_battlement.jpg" (Grimskalle Palace and Battlement — 22×48 cases, sombre, murs) ; "idrf_grimskalle_dungeon.jpg" (Grimskalle Dungeon — 54×64 cases, sombre, 14 portes) ; "idrf_grimskalle_test_of_preservation.jpg" (Grimskalle Test of Preservation — 32×44 cases, sombre) ; "idrf_caves_of_hunger.jpg" (Caves of Hunger — 82×112 cases, sombre, 3 portes) ; "idrf_spire_of_iriolarthas_entry_hall.jpg" (Spire of Iriolarthas Entry Hall — 22×40 cases, sombre, 10 portes) ; "idrf_spire_of_irolarthas_high_court.jpg" (Spire of Irolarthas High Court — 22×40 cases, sombre, 50 portes) ; "idrf_spire_of_iriolarthas_study.jpg" (Spire of Iriolarthas Study — 22×16 cases, sombre, murs).

KEYS FROM THE GOLDEN VAULT : "kgv_revels_end.jpg" (Revels End — 72×100 cases, sombre, 84 portes).

PHANDELVER AND BELOW: THE SHATTERED OBELISK : "pab_phandalin_town_centre.jpg" (Phandalin Town Centre — 120×120 cases, 151 portes).

QUESTS FROM THE INFINITE STAIRCASE : "qis_entrance_1_stage_curtain.jpg" (Entrance 1 Stage Curtain — 32×20 cases, sombre, 1 portes) ; "qis_entrance_2_lich_tomb.jpg" (Entrance 2 Lich Tomb — 32×20 cases, sombre, 2 portes) ; "qis_entrance_3_giants_outhouse.jpg" (Entrance 3 Giants Outhouse — 32×20 cases, sombre, 1 portes) ; "qis_entrance_4_mind_flayer_lab.jpg" (Entrance 4 Mind Flayer Lab — 32×20 cases, sombre, 2 portes) ; "qis_entrance_5_inventors_workshop.jpg" (Entrance 5 Inventors Workshop — 32×20 cases, sombre, 16 portes) ; "qis_entrance_6_nobles_mansion.jpg" (Entrance 6 Nobles Mansion — 32×20 cases, sombre, 23 portes) ; "qis_entrance_7_art_gallery.jpg" (Entrance 7 Art Gallery — 32×20 cases, sombre, 3 portes) ; "qis_entrance_8_wizards_tower.jpg" (Entrance 8 Wizards Tower — 32×20 cases, sombre, 6 portes) ; "qis_entrance_9_famous_tavern.jpg" (Entrance 9 Famous Tavern — 32×20 cases, sombre, 17 portes) ; "qis_entrance_10_enchanted_forest.jpg" (Entrance 10 Enchanted Forest — 32×20 cases, sombre, 1 portes) ; "qis_encounters_0107_empyrean.jpg" (Encounters 01–07 Empyrean — 32×20 cases, sombre) ; "qis_encounters_0814_memory_web.jpg" (Encounters 08–14 Memory Web — 32×20 cases, sombre) ; "qis_encounters_1521_aarakocra.jpg" (Encounters 15–21 Aarakocra — 32×20 cases, sombre) ; "qis_encounters_2228_melvin.jpg" (Encounters 22–28 Melvin — 32×20 cases, sombre) ; "qis_encounters_2935_bearded_devils.jpg" (Encounters 29–35 Bearded Devils — 32×20 cases, sombre) ; "qis_encounters_3642_dwarf.jpg" (Encounters 36–42 Dwarf — 32×20 cases, sombre, 4 portes) ; "qis_encounters_4349_deva.jpg" (Encounters 43–49 Deva — 32×20 cases, sombre) ; "qis_encounters_5056_shadow_dragon.jpg" (Encounters 50–56 Shadow Dragon — 32×20 cases, sombre) ; "qis_encounters_5763_githyanki.jpg" (Encounters 57–63 Githyanki — 32×20 cases, sombre) ; "qis_encounters_6470_modrons.jpg" (Encounters 64–70 Modrons — 32×20 cases, sombre) ; "qis_encounters_7177_pall_of_gloom.jpg" (Encounters 71–77 Pall of Gloom — 32×20 cases, sombre) ; "qis_encounters_7884_mastiff.jpg" (Encounters 78–84 Mastiff — 32×20 cases, sombre) ; "qis_encounters_8591_merrow.jpg" (Encounters 85–91 Merrow — 32×20 cases, sombre) ; "qis_encounters_9298_gibberlings.jpg" (Encounters 92–98 Gibberlings — 32×20 cases, sombre) ; "qis_encounters_9900_staircase_of_light.jpg" (Encounters 99–00 Staircase of Light — 32×20 cases, sombre) ; "qis_censer_of_dreams.jpg" (Censer of Dreams — 64×40 cases, sombre, 71 portes).

SPELLJAMMER: ADVENTURES IN SPACE / ACADEMY : "sja_right_into_the_action.jpg" (Right into the Action — 32×20 cases, sombre) ; "sja_cadet_quarters.jpg" (Cadet Quarters — 20×16 cases, 7 portes) ; "sja_intruder_alert.jpg" (Intruder Alert — 20×16 cases, sombre, 4 portes) ; "sja_test_of_mettle.jpg" (Test of Mettle — 60×32 cases) ; "sja_tyrant_trap.jpg" (Tyrant Trap — 80×80 cases, 5 portes) ; "sja_spindle_cavern.jpg" (Spindle Cavern — 32×30 cases, sombre, murs) ; "sja_journey_interrupted.jpg" (Journey Interrupted — 32×30 cases) ; "sja_docked_hammerhead.jpg" (Docked Hammerhead — 40×48 cases, 26 portes) ; "sja_cadet_quarters_2.jpg" (Cadet Quarters — 20×16 cases, 7 portes) ; "sja_wildspace_01.jpg" (Wildspace-01 — 80×80 cases) ; "sja_wildspace_02.jpg" (Wildspace-02 — 80×80 cases) ; "sja_wildspace_03.jpg" (Wildspace-03 — 80×80 cases).

THE WILD BEYOND THE WITCHLIGHT : "wbw_archfey_library.jpg" (Archfey Library — 30×16 cases, sombre, 4 portes) ; "wbw_downfall.jpg" (Downfall — 80×74 cases, 20 portes) ; "wbw_bavlornas_cottage.jpg" (Bavlornas Cottage — 30×32 cases, 33 portes) ; "wbw_loomlurch.jpg" (Loomlurch — 80×98 cases, 36 portes) ; "wbw_motherhorn.jpg" (Motherhorn — 78×99 cases, sombre, 38 portes) ; "wbw_palace_of_hearts_desire_lower.jpg" (Palace of Hearts Desire Lower — 65×108 cases, 281 portes) ; "wbw_palace_of_hearts_desire_upper.jpg" (Palace of Hearts Desire Upper — 65×108 cases, 158 portes) ; "wbw_palace_of_hearts_desire_upper_black_book.jpg" (Palace of Hearts Desire Upper Black Book — 65×108 cases, 1 portes) ; "wbw_palace_of_hearts_desire_upper_vault.jpg" (Palace of Hearts Desire Upper Vault — 65×108 cases, sombre, 1 portes).

DRAGON OF ICESPIRE PEAK, RÉGION DE PHANDALIN : "dip_axeholm_lower.jpg" (Axeholm, niveau inférieur — 47×42 cases, sombre, 26 portes) ; "dip_axeholm_upper.jpg" (Axeholm, niveau supérieur — 47×42 cases, sombre, 11 portes) ; "dip_butterskull_ranch.jpg" (Ranch Butterskull, rez-de-chaussée — 50×50 cases, 18 portes) ; "dip_butterskull_ranch_upper.jpg" (Ranch Butterskull, étage — 50×50 cases, 16 portes) ; "dip_circle_of_thunder.jpg" (Cercle du Tonnerre, grottes — 42×42 cases, sombre, murs) ; "dip_dragon_barrow.jpg" (Tertre du Dragon, sous terre — 30×27 cases, sombre, murs) ; "dip_icespire_hold.jpg" (Fort d'Icespire, rez-de-chaussée — 51×42 cases, 21 portes) ; "dip_icespire_hold_1st.jpg" (Fort d'Icespire, 1er étage — 51×42 cases, murs) ; "dip_icespire_hold_undercroft.jpg" (Fort d'Icespire, crypte — 18×21 cases, sombre, 3 portes) ; "dip_loggers_camp.jpg" (Camp des bûcherons — 66×42 cases, 7 portes) ; "dip_mountains_toe_gold_mine.jpg" (Mine d'or du Pied-de-la-Montagne — 66×40 cases, 6 portes) ; "dip_shrine_of_savras.jpg" (Sanctuaire de Savras — 54×42 cases, 8 portes) ; "dip_tower_of_storms.jpg" (Tour des Tempêtes — 66×42 cases, murs) ; "dip_umbrage_hill.jpg" (Colline d'Umbrage, moulin — 66×42 cases) ; "dip_woodland_manse.jpg" (Manoir des bois, rez-de-chaussée — 41×42 cases, 12 portes) ; "dip_woodland_manse_upper.jpg" (Manoir des bois, étage — 41×42 cases, 7 portes).

AUTRES LIEUX, TOUTES CAMPAGNES : "divers_desert_tomb.jpg" (Tombeau dans le désert — 42×42 cases, sombre, murs) ; "divers_ebondeath_mausoleum.jpg" (Mausolée d'Ebondeath — 78×45 cases, sombre, 12 portes) ; "divers_flying_islands_temple.jpg" (Temple sur des îles volantes — 40×40 cases, 19 portes).

Format exact à respecter en fin de message (une ligne par pion présent sur la carte, y compris ceux qui ne bougent pas) :
[CARTE: nom_exact_de_la_carte.jpg]
- NomDuJoueur1: zone=A14, type=pj
- NomDuJoueur2: contact=GobelinSentinelle, type=pj
- GobelinSentinelle: reste, type=ennemi
- Gobelin 2: vers=NomDuJoueur1, m=9, type=ennemi
- NomDuJoueur3: porte=Porte 3, type=pj
DÉCRIS LES POSITIONS AVEC DES MOTS, l'application calcule la case exacte (libre, dans la bonne pièce, sans traverser de mur) :
- zone=<nom ou code d'une salle listée dans [LIEUX]> : n'importe où dans cette salle (ex. zone=A14, zone=Auberge Stonehill).
- contact=<nom d'un pion> : sur une case collée à ce pion (corps à corps).
- vers=<nom d'un pion>, m=<mètres> : avance de ce nombre de mètres vers lui par le vrai chemin.
- porte=<nom d'une porte>, escalier=<nom d'un escalier ou passage>, objet=<nom d'un objet> : juste devant (ou dessus pour un escalier, ce qui fait changer d'étage).
- reste : ne bouge pas.
- x=<0-100>, y=<0-100> (pourcentages de l'image) seulement pour un point précis sans nom, ou sur une carte sans salles listées.
type vaut 'pj', 'ennemi' ou 'pnj'.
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
        nom_carte = CARTES_DISPONIBLES[0]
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
        nom_carte = CARTES_DISPONIBLES[0]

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
