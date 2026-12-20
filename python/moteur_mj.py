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
    "rencontre_stirges.jpg", "rencontre_stirges_nuit.jpg", "gos_lizardfolk_lair.jpg", "gos_emperor_pont_principal.jpg", "gos_emperor_pont_inferieur.jpg", "gos_emperor_cale.jpg", "gos_emperor_pont_principal_pieuvre.jpg", "gos_emperor_pont_inferieur_pieuvre.jpg", "gos_emperor_cale_pieuvre.jpg",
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
    "gos_pit_of_hatred.jpg", "gos_pit_of_hatred_faille.jpg", "gos_cove_reef.jpg",
    "gos_wreck_of_the_marshal.jpg", "gos_warthalkeel.jpg", "gos_warthalkeel_temple_1.jpg", "gos_warthalkeel_temple_2.jpg", "gos_warthalkeel_temple_3.jpg", "gos_warthalkeel_temple_4.jpg",
    "gos_isle_of_abbey.jpg", "gos_skull_dunes_carte.jpg", "gos_skull_dunes.jpg", "gos_empty_net.jpg", "gos_empty_net_1st.jpg", "gos_sahuagin_fortress_1.jpg",
    "gos_sahuagin_fortress_2.jpg", "gos_sahuagin_fortress_3.jpg", "gos_dorys_warehouse.jpg", "gos_dorys_warehouse_nuit.jpg",
    "gos_landgraves_folly.jpg", "gos_temple_of_tharizdun.jpg", "gos_tower_of_zenopus.jpg", "hob_caves_of_chaos.jpg",
    "divers_desert_tomb.jpg", "divers_ebondeath_mausoleum.jpg", "divers_flying_islands_temple.jpg",
    # Maison hantée (Ghosts of Saltmarsh, chap. 1) : cartes de Franz Warm, CC BY-NC 4.0
    "gos_haunted_house_rdc.jpg", "gos_haunted_house_etage.jpg", "gos_haunted_house_cave.jpg",
    # Le Sea Ghost (Ghosts of Saltmarsh, chap. 2) : cartes de Franz Warm, CC BY-NC 4.0
    "gos_sea_ghost_pont.jpg", "gos_sea_ghost_gaillards.jpg", "gos_sea_ghost_cale.jpg", "gos_sea_ghost_sentine.jpg", "gos_sea_ghost_nid_de_pie.jpg",
    # Saltmarsh (Ghosts of Saltmarsh, chap. 1) : forge (auteur inconnu) et comptoir d'Iuz (DM_Andy)
    "gos_dwarven_anvil.jpg", "gos_iuz_sanctuaire.jpg", "gos_iuz_comptoir.jpg", "gos_iuz_toit.jpg",
    # Maison d'Ingo the Drover (Saltmarsh) : DM_Andy
    "gos_ingo_exterieur.jpg", "gos_ingo_maison.jpg", "gos_ingo_sous_sol.jpg",
    # Crabber's Cove (Saltmarsh) : auteur non identifié
    "gos_crabbers_cove.jpg", "gos_crabbers_cove_cabane.jpg", "gos_crabbers_cove_cave.jpg",
    # Hall du conseil et manoir Solmor (Saltmarsh) : auteur non identifié
    "gos_council_hall.jpg", "gos_solmor_rdc.jpg", "gos_solmor_etage.jpg",
    # Manoir Primewater (Saltmarsh) : Roland_Kritz
    "gos_primewater_rdc.jpg", "gos_primewater_etage.jpg", "gos_primewater_combles.jpg", "gos_primewater_toit.jpg",
    # Siège de la compagnie minière (Saltmarsh) : DM_Andy
    "gos_mining_hq_rdc.jpg", "gos_mining_hq_etage.jpg", "gos_mining_hq_cave.jpg", "gos_mining_hq_toit.jpg",
    # Tour de Keledek (Saltmarsh) : auteur non identifié
    "gos_keledek_rdc.jpg", "gos_keledek_etage2.jpg", "gos_keledek_etage3.jpg", "gos_keledek_etage4.jpg", "gos_keledek_etage5.jpg", "gos_keledek_sous_sol.jpg", "gos_keledek_crypte.jpg",
    # Caserne et prison (Saltmarsh) : auteur non identifié
    "gos_barracks_rdc.jpg", "gos_barracks_etage.jpg", "gos_barracks_cave.jpg",
    # Taverne du Wicker Goat (Saltmarsh) : auteur non identifié
    "gos_wicker_goat_rdc.jpg", "gos_wicker_goat_etage.jpg",
    # Auberge du Snapping Line (Saltmarsh) : Tendrils of Saltmarsh
    "gos_snapping_line.jpg",
    # Maison Oweland (Saltmarsh) : PomPomGalli
    "gos_oweland_house.jpg",
    # Quais de Saltmarsh : auteur non identifié
    "gos_docks.jpg",
    # Temple de Procan (Saltmarsh) : auteur non identifié
    "gos_procan_rdc.jpg", "gos_procan_etage.jpg", "gos_procan_tours.jpg", "gos_procan_toit.jpg",
    # Cimetière de Saltmarsh : image générée par l'utilisateur (Gemini)
    "gos_cimetiere.jpg",
    # Tour de Hoolwatch (Saltmarsh) : auteur non identifié
    "gos_hoolwatch_rdc.jpg", "gos_hoolwatch_etage.jpg", "gos_hoolwatch_sommet.jpg",
    # Bosquet marin d'Obad-Hai (Saltmarsh) : Dungeon Master Erik
    "gos_bosquet_obad_hai.jpg",
    # Pierres levées (Saltmarsh) : auteur non identifié
    "gos_pierres_levees.jpg",
    # The Leap (Saltmarsh) : image générée par l'utilisateur (Gemini)
    "gos_the_leap.jpg",
    # Maison d'Eliander (Saltmarsh) : DM_Andy
    "gos_eliander_rdc.jpg", "gos_eliander_etage.jpg", "gos_eliander_toit.jpg",
    # Mine naine (Saltmarsh) : Inspirasean86
    "gos_mine_naine.jpg",
    # Lieux de la ville de Saltmarsh (porte, pont, marchés, boutiques, guildes)
    "gos_kester.jpg", "gos_winston.jpg", "gos_porte_ville.jpg", "gos_guilde_marins_rdc.jpg", "gos_guilde_marins_etage.jpg", "gos_poissonnerie_rdc.jpg", "gos_poissonnerie_etage.jpg", "gos_poissonnerie_toit.jpg", "gos_guilde_charpentiers_rdc.jpg", "gos_guilde_charpentiers_etage.jpg", "gos_guilde_charpentiers_toit.jpg", "gos_pont_sharkfin.jpg", "gos_pont_sharkfin_dessous.jpg", "gos_marche_vert.jpg", "gos_marche_hebdo.jpg"
]

# --- DICTIONNAIRE DE TES VOIX ---
VOIX_CONFIG = {
    "narrateur": "ccr4wnatG8viMr8E8xD0", "gnome": "lrqUF6s174wQuVALPnTS", "lutin": "erDKu42z7phU6LxTxYeZ",
    "aubergiste": "58oYHqghxzuVv91uY0wZ", "fermier": "58oYHqghxzuVv91uY0wZ", "forgeron": "58oYHqghxzuVv91uY0wZ",
    "villageois": "58oYHqghxzuVv91uY0wZ", "bourgmestre": "58oYHqghxzuVv91uY0wZ", "paysan": "58oYHqghxzuVv91uY0wZ",
    "pnj": "58oYHqghxzuVv91uY0wZ", "apothicaire": "58oYHqghxzuVv91uY0wZ", "marchand": "58oYHqghxzuVv91uY0wZ",
    "necromancienne": "hSIMVIcVb0lGqCXYSjoK", "necromancien": "hSIMVIcVb0lGqCXYSjoK", "harpie": "hSIMVIcVb0lGqCXYSjoK",
    "sorcière": "hSIMVIcVb0lGqCXYSjoK", "roublard": "vPsuvfpHdDB3Y09br819", "voleur": "vPsuvfpHdDB3Y09br819",
    "orc": "VgEilHwGXuRgluXJX4ke", "barbare": "VgEilHwGXuRgluXJX4ke", "eclaireur": "VgEilHwGXuRgluXJX4ke",
    "nain": "geClrpT0lBdJkI9UQvkZ", "ogre": "VgEilHwGXuRgluXJX4ke", "elfe": "Xb1mBYttxwRjCFK2NX5P",
    "gobelin": "zauh4pbY6h1ZRErsRiAJ", "goblin": "zauh4pbY6h1ZRErsRiAJ", "fantôme": "pDLuPgLFSYIpva0HAnVE",
    "esprit": "pDLuPgLFSYIpva0HAnVE", "fantome": "pDLuPgLFSYIpva0HAnVE", "noble": "Veg2qijYoJAS8VPKOOmi",
    "roi": "Veg2qijYoJAS8VPKOOmi", "baron": "Veg2qijYoJAS8VPKOOmi",
    "creature": "1XSJXu98OIr2zutf3jHf", "reptile": "xYWUvKNK6zWCgsdAK7Wi", "dragon": "xsiB5fGhEtknnqzudCO6",
    "vieillard": "MKlLqCItoCkvdhrxgtLv", "marin": "rZbZnXAJrO5SpeFzEHvF",
    "enfant": "erDKu42z7phU6LxTxYeZ", "fee": "erDKu42z7phU6LxTxYeZ"
}
VOIX_DEFAUT = VOIX_CONFIG["narrateur"]

# --- CONFIGURATION DES AMBIANCES ET DES SFX CONTEXTUELS ---
AMBIANCES_CONFIG = {
    "sleeping_giant.jpg": "ambiance_taverne.mp3", "sleeping_giant_nuit.jpg": "ambiance_taverne.mp3", "road_ambush.jpg": "ambiance_foret.mp3",
    "agatha_lair.jpg": "ambiance_foret.mp3", "rencontre_gobelins.jpg": "ambiance_foret.mp3", "rencontre_gobelins_nuit.jpg": "ambiance_foret.mp3",
    "rencontre_goules_nuit.jpg": "ambiance_foret.mp3", "rencontre_hibours.jpg": "ambiance_foret.mp3", "rencontre_hibours_nuit.jpg": "ambiance_foret.mp3",
    "rencontre_hobgobelins.jpg": "ambiance_foret.mp3", "rencontre_hobgobelins_nuit.jpg": "ambiance_foret.mp3", "rencontre_loups.jpg": "ambiance_foret.mp3",
    "rencontre_loups_nuit.jpg": "ambiance_foret.mp3", "rencontre_ogre.jpg": "ambiance_foret.mp3", "rencontre_orcs.jpg": "ambiance_foret.mp3",
    "rencontre_orcs_nuit.jpg": "ambiance_foret.mp3", "rencontre_stirges.jpg": "ambiance_foret.mp3", "rencontre_stirges_nuit.jpg": "ambiance_foret.mp3", "sdq_eye_in_the_sky.jpg": "ambiance_donjon.mp3", "sdq_eye_in_the_sky_maze.jpg": "ambiance_donjon.mp3",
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
    "dip_woodland_manse.jpg": "ambiance_foret.mp3", "dip_woodland_manse_upper.jpg": "ambiance_foret.mp3",
    "hob_caves_of_chaos.jpg": "ambiance_donjon.mp3", "divers_desert_tomb.jpg": "ambiance_donjon.mp3", "divers_ebondeath_mausoleum.jpg": "ambiance_donjon.mp3",
    # Ghosts of Saltmarsh
    "gos_barracks_rdc.jpg": "ambiance_port.mp3", "gos_barracks_etage.jpg": "ambiance_port.mp3", "gos_council_hall.jpg": "ambiance_port.mp3",
    "gos_crabbers_cove.jpg": "ambiance_port.mp3", "gos_crabbers_cove_cabane.jpg": "ambiance_port.mp3", "gos_docks.jpg": "ambiance_port.mp3",
    "gos_dwarven_anvil.jpg": "ambiance_port.mp3", "gos_eliander_rdc.jpg": "ambiance_port.mp3", "gos_eliander_etage.jpg": "ambiance_port.mp3",
    "gos_eliander_toit.jpg": "ambiance_port.mp3", "gos_guilde_charpentiers_rdc.jpg": "ambiance_port.mp3", "gos_guilde_charpentiers_etage.jpg": "ambiance_port.mp3",
    "gos_guilde_charpentiers_toit.jpg": "ambiance_port.mp3", "gos_guilde_marins_rdc.jpg": "ambiance_port.mp3", "gos_guilde_marins_etage.jpg": "ambiance_port.mp3",
    "gos_hoolwatch_rdc.jpg": "ambiance_port.mp3", "gos_hoolwatch_etage.jpg": "ambiance_port.mp3", "gos_hoolwatch_sommet.jpg": "ambiance_port.mp3",
    "gos_ingo_exterieur.jpg": "ambiance_port.mp3", "gos_ingo_maison.jpg": "ambiance_port.mp3", "gos_kester.jpg": "ambiance_port.mp3",
    "gos_marche_hebdo.jpg": "ambiance_port.mp3", "gos_marche_vert.jpg": "ambiance_port.mp3", "gos_mining_hq_rdc.jpg": "ambiance_port.mp3",
    "gos_mining_hq_etage.jpg": "ambiance_port.mp3", "gos_mining_hq_toit.jpg": "ambiance_port.mp3", "gos_oweland_house.jpg": "ambiance_port.mp3",
    "gos_poissonnerie_rdc.jpg": "ambiance_port.mp3", "gos_poissonnerie_etage.jpg": "ambiance_port.mp3", "gos_poissonnerie_toit.jpg": "ambiance_port.mp3",
    "gos_pont_sharkfin.jpg": "ambiance_port.mp3", "gos_porte_ville.jpg": "ambiance_port.mp3", "gos_primewater_rdc.jpg": "ambiance_port.mp3",
    "gos_primewater_etage.jpg": "ambiance_port.mp3", "gos_primewater_toit.jpg": "ambiance_port.mp3", "gos_procan_rdc.jpg": "ambiance_port.mp3",
    "gos_procan_etage.jpg": "ambiance_port.mp3", "gos_procan_toit.jpg": "ambiance_port.mp3", "gos_procan_tours.jpg": "ambiance_port.mp3",
    "gos_snapping_line.jpg": "ambiance_port.mp3", "gos_solmor_rdc.jpg": "ambiance_port.mp3", "gos_solmor_etage.jpg": "ambiance_port.mp3",
    "gos_the_leap.jpg": "ambiance_port.mp3", "gos_winston.jpg": "ambiance_port.mp3", "gos_dorys_warehouse.jpg": "ambiance_port.mp3",
    "gos_empty_net.jpg": "ambiance_taverne.mp3", "gos_empty_net_1st.jpg": "ambiance_taverne.mp3", "gos_wicker_goat_rdc.jpg": "ambiance_taverne.mp3",
    "gos_wicker_goat_etage.jpg": "ambiance_taverne.mp3",
    "gos_haunted_house_rdc.jpg": "ambiance_maison_hantee.mp3", "gos_haunted_house_etage.jpg": "ambiance_maison_hantee.mp3", "gos_cimetiere.jpg": "ambiance_maison_hantee.mp3",
    "gos_keledek_rdc.jpg": "ambiance_maison_hantee.mp3", "gos_keledek_etage2.jpg": "ambiance_maison_hantee.mp3", "gos_keledek_etage3.jpg": "ambiance_maison_hantee.mp3",
    "gos_keledek_etage4.jpg": "ambiance_maison_hantee.mp3", "gos_keledek_etage5.jpg": "ambiance_maison_hantee.mp3", "gos_primewater_combles.jpg": "ambiance_maison_hantee.mp3",
    "gos_tower_of_zenopus.jpg": "ambiance_maison_hantee.mp3", "gos_firewatch_island_2nd.jpg": "ambiance_maison_hantee.mp3",
    "gos_barracks_cave.jpg": "ambiance_donjon.mp3", "gos_ingo_sous_sol.jpg": "ambiance_donjon.mp3", "gos_iuz_comptoir.jpg": "ambiance_donjon.mp3",
    "gos_iuz_sanctuaire.jpg": "ambiance_donjon.mp3", "gos_iuz_toit.jpg": "ambiance_donjon.mp3", "gos_keledek_crypte.jpg": "ambiance_donjon.mp3",
    "gos_keledek_sous_sol.jpg": "ambiance_donjon.mp3", "gos_mining_hq_cave.jpg": "ambiance_donjon.mp3", "gos_temple_of_tharizdun.jpg": "ambiance_donjon.mp3",
    "gos_dorys_warehouse_nuit.jpg": "ambiance_donjon.mp3",
    "gos_haunted_house_cave.jpg": "ambiance_grotte_eau.mp3", "gos_crabbers_cove_cave.jpg": "ambiance_grotte_eau.mp3", "gos_pont_sharkfin_dessous.jpg": "ambiance_grotte_eau.mp3",
    "gos_sahuagin_fortress_1.jpg": "ambiance_grotte_eau.mp3", "gos_sahuagin_fortress_2.jpg": "ambiance_grotte_eau.mp3",
    "gos_sahuagin_fortress_3.jpg": "ambiance_sous_marin.mp3", "gos_emperor_pont_principal.jpg": "ambiance_sous_marin.mp3", "gos_emperor_pont_inferieur.jpg": "ambiance_sous_marin.mp3", "gos_emperor_cale.jpg": "ambiance_sous_marin.mp3", "gos_emperor_pont_principal_pieuvre.jpg": "ambiance_sous_marin.mp3", "gos_emperor_pont_inferieur_pieuvre.jpg": "ambiance_sous_marin.mp3", "gos_emperor_cale_pieuvre.jpg": "ambiance_sous_marin.mp3",
    "gos_lizardfolk_lair.jpg": "ambiance_marais.mp3",
    "gos_bosquet_obad_hai.jpg": "ambiance_foret.mp3", "gos_pierres_levees.jpg": "ambiance_foret.mp3", "gos_mine_naine.jpg": "ambiance_foret.mp3",
    "gos_sea_ghost_pont.jpg": "ambiance_navire.mp3", "gos_sea_ghost_gaillards.jpg": "ambiance_navire.mp3", "gos_sea_ghost_cale.jpg": "ambiance_navire.mp3",
    "gos_sea_ghost_nid_de_pie.jpg": "ambiance_navire.mp3", "gos_sea_ghost_sentine.jpg": "ambiance_navire.mp3", "gos_landgraves_folly.jpg": "ambiance_navire.mp3",
    "gos_firewatch_island.jpg": "ambiance_tempete.mp3", "gos_firewatch_island_upper.jpg": "ambiance_tempete.mp3", "gos_isle_of_abbey.jpg": "ambiance_tempete.mp3", "gos_skull_dunes_carte.jpg": "ambiance_tempete.mp3", "gos_skull_dunes.jpg": "ambiance_tempete.mp3",
    "gos_pit_of_hatred.jpg": "ambiance_sous_marin.mp3", "gos_pit_of_hatred_faille.jpg": "ambiance_sous_marin.mp3", "gos_cove_reef.jpg": "ambiance_sous_marin.mp3", "gos_wreck_of_the_marshal.jpg": "ambiance_sous_marin.mp3", "gos_warthalkeel.jpg": "ambiance_sous_marin.mp3", "gos_warthalkeel_temple_1.jpg": "ambiance_sous_marin.mp3", "gos_warthalkeel_temple_2.jpg": "ambiance_sous_marin.mp3", "gos_warthalkeel_temple_3.jpg": "ambiance_sous_marin.mp3", "gos_warthalkeel_temple_4.jpg": "ambiance_sous_marin.mp3"
}
AMBIANCE_DEFAUT = "ambiance_base.mp3"
AMBIANCE_COMBAT = "ambiance_combat.mp3"
# Ambiance des lieux sans carte (décor de scène) ; les autres gardent l'ambiance par défaut
AMBIANCES_DECORS = {
    "port": "ambiance_port.mp3", "cote": "ambiance_port.mp3", "village": "ambiance_port.mp3", "ville": "ambiance_port.mp3", "marche": "ambiance_port.mp3",
    "navire": "ambiance_navire.mp3", "taverne": "ambiance_taverne.mp3", "foret": "ambiance_foret.mp3", "foret_sombre": "ambiance_foret.mp3",
    "route": "ambiance_foret.mp3", "plaine": "ambiance_foret.mp3", "camp": "ambiance_foret.mp3", "riviere": "ambiance_foret.mp3",
    "marais": "ambiance_marais.mp3", "grotte": "ambiance_grotte_eau.mp3", "donjon": "ambiance_donjon.mp3", "souterrain": "ambiance_donjon.mp3",
    "ruines": "ambiance_maison_hantee.mp3", "temple": "ambiance_donjon.mp3", "chateau": "ambiance_donjon.mp3",
    "gos_saltmarsh": "ambiance_port.mp3", "gos_seaton": "ambiance_port.mp3", "gos_burle": "ambiance_port.mp3", "gos_styes": "ambiance_port.mp3",
    "gos_uskarn": "ambiance_port.mp3", "gos_phare": "ambiance_tempete.mp3", "gos_forteresse_mer": "ambiance_navire.mp3", "gos_sea_ghost_approche": "ambiance_navire.mp3",
    "gos_firewatch_vue": "ambiance_tempete.mp3", "gos_environs": "ambiance_port.mp3", "gos_ile_abbaye": "ambiance_tempete.mp3", "gos_dunwater": "ambiance_marais.mp3",
}
# Ambiances que le MJ peut imposer avec [AMBIANCE: nom] (ex. une tempête qui éclate)
AMBIANCES_MJ = ["port", "navire", "maison_hantee", "marais", "tempete", "sous_marin", "taverne", "foret", "donjon", "grotte_eau", "base"]

SFX_CONTEXTUELS = {
    "sword": "sword.mp3", "door": "wood_door.mp3", "wind_door": "wind_door.mp3",
    "orc": "monster_orc.mp3", "sea": "monster_sea.mp3", "dark_magic": "dark_magic.mp3",
    "good_magic": "good_magic.mp3", "healing_magic": "healing_magic.mp3", "fire_magic": "fire_magic.mp3",
    "firepit": "firepit.mp3", "explosion": "explosion.mp3", "spear_trap": "spear_trap.mp3",
    "bomb_trap": "bomb_trap.mp3", "thunder": "thunder.mp3", "eboulement": "eboulement.mp3",
    "arrow": "arrow.mp3", "impact": "impact.mp3", "shield": "shield.mp3", "splash": "splash.mp3", "bell": "bell.mp3",
    "lock": "lock.mp3", "coins": "coins.mp3", "glass_break": "glass_break.mp3", "roar": "roar.mp3", "dragon_roar": "dragon_roar.mp3",
    "ghost_wail": "ghost_wail.mp3", "lightning": "lightning.mp3", "ice_magic": "ice_magic.mp3", "war_horn": "war_horn.mp3", "evil_laugh": "evil_laugh.mp3",
    "dice_roll": "dice_roll.mp3"
}

# Décors de scène pour les lieux sans carte : image générique assets/decors/<clé>.jpg,
# ou image générée par Gemini à partir de la description du MJ (option payante dans les Réglages)
DECORS_GENERIQUES = {
    "route": {"nom": "Route de campagne", "image": "une route de terre qui serpente entre des champs et des haies, une borne de pierre, un ciel nuageux"},
    "foret": {"nom": "Forêt", "image": "un sentier dans une forêt de grands chênes, rayons de soleil à travers le feuillage, fougères et racines"},
    "foret_sombre": {"nom": "Forêt sombre", "image": "une forêt dense et sombre aux arbres tordus, brume au sol, lumière verdâtre et inquiétante"},
    "plaine": {"nom": "Plaines et collines", "image": "de vastes collines herbeuses balayées par le vent, quelques rochers et un arbre solitaire, horizon lointain"},
    "montagne": {"nom": "Col de montagne", "image": "un col de montagne rocailleux, sommets enneigés, un sentier étroit au bord d'un précipice"},
    "neige": {"nom": "Toundra enneigée", "image": "une toundra gelée sous la neige, vent glacial, aurore boréale pâle dans un ciel gris"},
    "desert": {"nom": "Désert", "image": "des dunes de sable doré sous un soleil écrasant, des ruines à moitié ensevelies au loin"},
    "marais": {"nom": "Marais", "image": "un marais brumeux aux eaux stagnantes, arbres morts couverts de mousse, roseaux et lucioles"},
    "riviere": {"nom": "Rivière", "image": "une rivière claire avec un gué de pierres et un vieux pont de bois, berges boisées"},
    "cote": {"nom": "Côte et plage", "image": "une côte rocheuse battue par les vagues, une plage de galets, des falaises et des mouettes"},
    "navire": {"nom": "Pont d'un navire", "image": "le pont d'un voilier en pleine mer, voiles gonflées, cordages, horizon océanique"},
    "port": {"nom": "Port", "image": "un port médiéval animé, quais de bois, navires amarrés, entrepôts et caisses"},
    "village": {"nom": "Village", "image": "un petit village de chaumières autour d'un puits, fumée des cheminées, palissade de bois"},
    "ville": {"nom": "Rue de ville", "image": "une rue pavée de grande ville médiévale, maisons à colombages serrées, enseignes suspendues, foule"},
    "marche": {"nom": "Place de marché", "image": "une place de marché pleine d'étals colorés, fontaine centrale, marchands et badauds"},
    "taverne": {"nom": "Taverne", "image": "l'intérieur chaleureux d'une taverne, cheminée, tables de bois, chopes, lanternes, comptoir"},
    "chateau": {"nom": "Salle de château", "image": "la grande salle d'un château, trône, bannières, hautes fenêtres, longue table de banquet"},
    "temple": {"nom": "Temple", "image": "l'intérieur d'un temple de pierre, colonnes, autel éclairé par des bougies, vitraux"},
    "ruines": {"nom": "Ruines antiques", "image": "des ruines antiques envahies par la végétation, colonnes brisées, statues effondrées"},
    "camp": {"nom": "Campement", "image": "un campement de voyageurs la nuit, feu de camp, tentes, chevaux attachés, ciel étoilé"},
    "grotte": {"nom": "Grotte", "image": "l'entrée d'une grotte sombre et humide, stalactites, faible lueur de torche"},
    "donjon": {"nom": "Couloir de donjon", "image": "un couloir de donjon en pierre, torches aux murs, toiles d'araignée, une lourde porte au fond"},
    "souterrain": {"nom": "Caverne géante", "image": "une immense caverne souterraine, champignons géants luminescents, lac noir, stalagmites"},
}
LISTE_DECORS = ", ".join(f"{k} ({v['nom'].lower()})" for k, v in DECORS_GENERIQUES.items())

# Décors des lieux des aventures officielles qui n'ont pas de carte : image assets/decors/<clé>.jpg ;
# « secours » = décor générique affiché tant que l'image du lieu n'existe pas. Seuls les lieux de l'aventure en cours sont proposés au MJ.
DECORS_LIEUX = {
    "pab_zorzulas_rest": {"nom": "Zorzula's Rest", "livre": "Shattered Obelisk", "image": "une falaise de montagne où le gravier devient noir de cendre, air brûlant, une immense double porte d'obsidienne nue taillée dans la roche", "secours": "montagne"},
    "pab_indigo_sanctum": {"nom": "Indigo Sanctum", "livre": "Shattered Obelisk", "image": "un immense sanctuaire nain en obsidienne, deux cascades de lave de chaque côté de l'entrée, statue géante et fissurée d'une naine au sourire bienveillant", "secours": "temple"},
    "pab_talhundereth": {"nom": "Talhundereth", "livre": "Shattered Obelisk", "image": "une caverne qui se termine sur une colossale double porte de pierre gravée de montagnes au cœur de gemme, escalier sculpté de trésors descendant sous terre", "secours": "grotte"},
    "pab_crypt_of_the_talhund": {"nom": "Crypte des Talhund", "livre": "Shattered Obelisk", "image": "une crypte de prêtres nains taillée dans la pierre, sarcophages alignés, souillure psychique violacée qui suinte des murs", "secours": "donjon"},
    "pab_gibbet_crossing": {"nom": "Gibbet Crossing", "livre": "Shattered Obelisk", "image": "un vieil atelier nain souterrain, scories et pierres effondrées, établis et tours métalliques, silhouettes spectrales qui travaillent encore", "secours": "grotte"},
    "pab_illithinoch": {"nom": "Illithinoch", "livre": "Shattered Obelisk", "image": "une salle souterraine baignée de lumière verte, statue géante de flagelleur mental de pierre verdâtre tenant un cerveau dans chaque main, mucus qui goutte", "secours": "grotte"},
    "pab_briny_maze": {"nom": "Le Labyrinthe saumâtre", "livre": "Shattered Obelisk", "image": "des tunnels organiques ridés et rose-gris comme l'intérieur d'un cerveau, toiles d'araignée diaphanes, ambiance du Royaume lointain", "secours": "grotte"},
    "pab_endless_void": {"nom": "Le Vide sans fin", "livre": "Shattered Obelisk", "image": "un îlot de roche flottant dans le néant, dôme de cristal noirci, passerelle de cristal, anneau de rivière d'eau noire autour", "secours": "souterrain"},
    "pab_ilvaashs_refraction": {"nom": "La Réfraction d'Ilvaash", "livre": "Shattered Obelisk", "image": "une vaste salle avec un bassin sans fond de fluide cérébral luisant, un énorme cerveau spectral flottant aux griffes pendantes", "secours": "souterrain"},
    "dip_dwarven_excavation": {"nom": "Fouilles naines", "livre": "Icespire Peak", "image": "un canyon rocheux qui mène à un mur de pierre noire et une porte naine brisée, une colonie naine en ruine au pied d'une grande montagne", "secours": "ruines"},
    "dip_falcons_hunting_lodge": {"nom": "Pavillon de chasse de Falcon", "livre": "Icespire Peak", "image": "un pavillon de chasse fortifié dans une clairière brumeuse au bord d'une rivière, palissade de rondins, maison de pierre et bois à pignons et tour crénelée", "secours": "foret"},
    "dip_gnomengarde": {"nom": "Gnomengarde", "livre": "Icespire Peak", "image": "une cascade au pied d'une montagne tombant dans un bassin, deux îlots couverts de champignons rouges verts et violets, entrées de grottes de gnomes sur les corniches", "secours": "grotte"},
    "gos_saltmarsh": {"nom": "Saltmarsh, vue d'ensemble", "livre": "Saltmarsh", "image": "le plan illustré du port de Saltmarsh vu du ciel : une baie bleue entourée de falaises, une petite île boisée au sud, les quais et leurs jetées, une rivière qui descend du nord avec un pont, des maisons aux toits colorés entre les arbres, des champs et des collines au nord", "secours": "port"},
    "gos_sea_ghost_approche": {"nom": "Approche du Sea Ghost en barque, de nuit", "livre": "Saltmarsh", "image": "vue depuis une barque sur une mer calme et noire, la nuit : un navire à deux mâts au mouillage au pied d'une falaise, une lanterne allumée sur son pont, une vieille maison à colombages au sommet de la falaise avec une fenêtre éclairée, lune voilée", "secours": "navire"},
    "gos_burle": {"nom": "Burle", "livre": "Saltmarsh", "image": "un avant-poste fortifié au bord d'une forêt sombre : un donjon de pierre sur une colline rocheuse, une palissade de pieux avec des tours de guet et une porte de bois, des maisons à colombages, des gardes avec des torches, ciel d'orage", "secours": "village"},
    "gos_seaton": {"nom": "Seaton", "livre": "Saltmarsh", "image": "une grande ville portuaire en déclin vue d'en haut : maisons à colombages délabrées aux toits troués, remparts et château de pierre, quais de bois, quelques navires, un phare sur un rocher, mer grise sous un ciel couvert", "secours": "port"},
    "gos_phare": {"nom": "Le phare de l'île", "livre": "Saltmarsh", "image": "un vieux phare de pierre allumé sur une île battue par la tempête, la maison du gardien à son pied, des dunes de sable pâle semées d'ossements blanchis, mer déchaînée et ciel d'orage", "secours": "cote"},
    "gos_forteresse_mer": {"nom": "La forteresse vue de la mer", "livre": "Saltmarsh", "image": "un château de pierre en ruine sur un îlot rocheux battu par les vagues, une grande arche sombre qui s'ouvre au ras de l'eau, des ailerons qui tournent dans l'écume, ciel d'orage", "secours": "cote"},
    "gos_uskarn": {"nom": "Village d'Uskarn", "livre": "Saltmarsh", "image": "un village de pêcheurs au bord d'une baie grise : chaumières de pierre, filets qui sèchent, barques sur la grève de galets, pontons de bois, et au large un monastère fortifié sur une île rocheuse", "secours": "village"},
    "gos_firewatch_vue": {"nom": "L'île de Firewatch, vue d'ensemble", "livre": "Saltmarsh", "image": "une petite île vue du ciel au milieu d'une mer turquoise : une jetée de bois au nord et un sentier dans le sable, un ermitage fortifié au toit de tuiles rouges avec une tour ronde, une cour herbeuse avec un bassin, de hautes collines rocheuses à l'est et au sud-ouest, des falaises abruptes au sud", "secours": "cote"},
    "gos_environs": {"nom": "Les environs de Saltmarsh (carte de la région)", "livre": "Saltmarsh", "image": "une carte de la région en hexagones, le nord vers la droite : la mer Azure à gauche, le port de Saltmarsh au bord d'une baie, Seaton au sud, Burle près de la forêt de Silverstand, la rivière Dunwater qui serpente dans les marais de Hool, la Drowned Forest et la Dreadwood, des sentiers en pointillés entre les villes", "secours": "port"},
    "gos_ile_abbaye": {"nom": "L'île de l'Abbaye, vue d'ensemble", "livre": "Saltmarsh", "image": "une île verte et allongée vue du ciel sur une mer bleue : prairies et rochers, quelques bosquets, une tour d'abbaye en ruine au centre, des collines de sable et de rochers à la pointe sud, un navire au large", "secours": "cote"},
    "gos_dunwater": {"nom": "Le repaire de Dunwater, vue d'ensemble", "livre": "Saltmarsh", "image": "vue du ciel d'une région de marais au bord de la mer : la rivière Dunwater qui serpente, un grand tertre rocheux en terrasses près de la côte, des sentiers en pointillés qui mènent à ses entrées", "secours": "marais"},
    "gos_styes": {"nom": "Les Styes", "livre": "Saltmarsh", "image": "un quartier portuaire pourri et brumeux : canaux d'eau verdâtre, maisons à colombages penchées sur pilotis, passerelles branlantes, barques, lanternes pâles, fumées vertes des ateliers d'alchimistes", "secours": "port"},
    "hob_keep": {"nom": "Le Fort des Frontières", "livre": "Borderlands", "image": "une grande forteresse sur un plateau de pierre aux parois abruptes, route sinueuse dans les montagnes boisées, deux tours encadrant la porte", "secours": "chateau"},
    "hob_travelers_inn": {"nom": "Auberge des voyageurs du Fort", "livre": "Borderlands", "image": "le hall chaleureux d'une auberge de voyageurs, comptoir de bois laqué avec une sonnette brillante, odeur de lavande", "secours": "taverne"},
    "hob_tavern": {"nom": "Taverne du Fort", "livre": "Borderlands", "image": "une taverne animée dans une forteresse, soldats retraités et marchands, petite scène vide dans un coin, comptoir et viande rôtie", "secours": "taverne"},
    "hob_temple": {"nom": "Temple du Fort", "livre": "Borderlands", "image": "l'intérieur majestueux d'un temple de pierre, rangées de bancs face à un autel, immense vitrail d'un lever de soleil", "secours": "temple"},
    "hob_fortress": {"nom": "Forteresse du châtelain", "livre": "Borderlands", "image": "un donjon à étages flanqué de deux tours rondes à toits pointus, archers sur les parapets, portes de fer gardées", "secours": "chateau"},
    "hob_trail": {"nom": "Le sentier des Frontières", "livre": "Borderlands", "image": "un large sentier entre racines noueuses et gros rochers dans une région sauvage, un chariot abandonné sur le chemin", "secours": "route"},
    "hob_woods": {"nom": "Les bois des Frontières", "livre": "Borderlands", "image": "une vieille forêt aux rayons de soleil tamisés, arbres abattus, champignons, une hutte d'écorce et de mousse d'où sort une fumée", "secours": "foret"},
    "hob_fens": {"nom": "Les marais des Frontières", "livre": "Borderlands", "image": "des marais stagnants, quenouilles, arbres tordus, moustiques, un ruisseau taché de sang dans la boue", "secours": "marais"},
    "hob_tamarack_stand": {"nom": "Le bosquet de mélèzes", "livre": "Borderlands", "image": "une forêt de conifères sur un sol tourbeux, gorge escarpée sans issue, fumée d'un incendie qui approche, toiles d'araignée géantes", "secours": "foret"},
    "idrf_bryn_shander": {"nom": "Bryn Shander", "livre": "Frostmaiden", "image": "une ville fortifiée sur une colline au milieu d'une toundra gelée, palissade de bois, cheminées fumantes, neige et ciel d'hiver sans soleil", "secours": "neige"},
    "idrf_bremen": {"nom": "Bremen", "livre": "Frostmaiden", "image": "un village de pêcheurs au bord d'un lac gelé, quais de bois grinçants, barques tirées sur la glace, maisons enneigées", "secours": "neige"},
    "idrf_caer_dineval": {"nom": "Caer-Dineval", "livre": "Frostmaiden", "image": "un château de pierre austère sur une falaise au-dessus d'une ville et d'un port gelé, quatre tours rondes, remparts glacés", "secours": "neige"},
    "idrf_caer_konig": {"nom": "Caer-Konig", "livre": "Frostmaiden", "image": "un petit village nordique au pied d'une montagne enneigée, maisons battues par la neige, habitants emmitouflés", "secours": "neige"},
    "idrf_dougans_hole": {"nom": "Dougan's Hole", "livre": "Frostmaiden", "image": "un hameau misérable de cabanes au bord d'un lac gelé, loups énormes rôdant dans la tempête de neige", "secours": "neige"},
    "idrf_easthaven": {"nom": "Easthaven", "livre": "Frostmaiden", "image": "une ville au bord d'un lac gelé, un bac pris dans la glace au bout d'un quai de bois, maisons fumantes", "secours": "neige"},
    "idrf_good_mead": {"nom": "Good Mead", "livre": "Frostmaiden", "image": "un village dans une forêt de pins enneigés, ruches et hydromellerie, neige fraîche et silence inquiétant", "secours": "neige"},
    "idrf_lonelywood": {"nom": "Lonelywood", "livre": "Frostmaiden", "image": "un village de bois au bord d'une forêt de pins enneigée et d'un lac gelé, maisons chaleureuses de halfelins", "secours": "neige"},
    "idrf_targos": {"nom": "Targos", "livre": "Frostmaiden", "image": "une ville fortifiée au bord d'un lac gelé, palissade, cheminées, chiens de traîneau dans la neige et le vent", "secours": "neige"},
    "idrf_termalaine": {"nom": "Termalaine", "livre": "Frostmaiden", "image": "un bourg minier au bord d'un lac gelé, entrée d'une mine de gemmes dans la colline, rues enneigées", "secours": "neige"},
    "idrf_sea_of_moving_ice": {"nom": "La Mer de glace mouvante", "livre": "Frostmaiden", "image": "une mer noire agitée parsemée d'icebergs titanesques qui s'entrechoquent, brume glaciale", "secours": "neige"},
    "idrf_island_of_solstice": {"nom": "L'île de Solstice", "livre": "Frostmaiden", "image": "des falaises de glace pure sortant du brouillard, mâts de navires engloutis, un quai brisé taillé dans la glace à l'échelle des géants", "secours": "neige"},
    "idrf_sunblight_exterior": {"nom": "Forteresse de Sunblight (extérieur)", "livre": "Frostmaiden", "image": "une paroi de montagne glacée au-dessus des nuages, rangées de meurtrières éclairées taillées haut dans la roche, étroit escalier", "secours": "chateau"},
    "idrf_necropolis_ythryn": {"nom": "Nécropole d'Ythryn", "livre": "Frostmaiden", "image": "une immense grotte de glace contenant une cité magique ancienne aux flèches inclinées, lumières vertes et violettes sans chaleur, chaussée de givre", "secours": "donjon"},
    "sdq_vogler": {"nom": "Vogler", "livre": "Dragon Queen", "image": "un village de pêcheurs sur une langue de terre dans une large rivière, falaises boisées, vieux donjon en ruine couvert de lierre, maisons de bois", "secours": "village"},
    "sdq_kingfisher_festival": {"nom": "Fête du Martin-pêcheur", "livre": "Dragon Queen", "image": "un village en fête au bord d'une rivière, bannières à l'oiseau martin-pêcheur, étals et lampions, habitants qui célèbrent", "secours": "village"},
    "sdq_high_hill": {"nom": "High Hill", "livre": "Dragon Queen", "image": "une colline herbeuse parsemée d'arbres et de murets écroulés, une troupe de mercenaires en armure alignée au pied", "secours": "plaine"},
    "sdq_kalaman": {"nom": "Kalaman", "livre": "Dragon Queen", "image": "une grande cité fortifiée sur la rive d'une baie, port gardé par deux phares géants, réfugiés campant sur la plage", "secours": "port"},
    "sdq_castle_kalaman": {"nom": "Château de Kalaman", "livre": "Dragon Queen", "image": "une forteresse ancienne au sommet de falaises dominant une cité fortifiée, tours et bannières", "secours": "chateau"},
    "sdq_wheelwatch_outpost": {"nom": "Avant-poste de Wheelwatch", "livre": "Dragon Queen", "image": "un fort de pierre trapu au milieu d'une lande rocailleuse, grandes portes de bois, tours de guet, lumière des torches", "secours": "chateau"},
    "sdq_steel_springs": {"nom": "Steel Springs", "livre": "Dragon Queen", "image": "un ruisseau et une forêt d'où monte la fumée d'une bataille, soldats blessés qui fuient vers un gué étroit", "secours": "foret"},
    "sdq_raided_catacombs": {"nom": "Les catacombes pillées", "livre": "Dragon Queen", "image": "une crypte de pierre envahie de flammes violettes, statues de chevaliers dans le feu, alcôves de corps embaumés", "secours": "donjon"},
    "sdq_northern_wastes": {"nom": "Les Terres désolées du Nord", "livre": "Dragon Queen", "image": "des terres désolées marquées par un cataclysme ancien, cratères, roches brisées, ciel lourd, rares ruines", "secours": "ruines"},
    "sdq_city_of_lost_names": {"nom": "La Cité des Noms perdus", "livre": "Dragon Queen", "image": "une cité scintillante de dômes brisés et de tours dans un immense cratère, bâtiments et rochers qui flottent dans les airs", "secours": "ville"},
    "sdq_bastion_of_takhisis": {"nom": "Le Bastion de Takhisis", "livre": "Dragon Queen", "image": "un temple sombre à moitié effondré, coquille vide aux murs nus et menaçants, aura de mort", "secours": "temple"},
    "sdq_temple_of_paladine": {"nom": "Le Temple de Paladine", "livre": "Dragon Queen", "image": "un temple à moitié englouti au milieu d'un étang, arbres aux feuilles violettes, triangle de platine sur un clocher penché", "secours": "temple"},
    "sdq_threshold_of_heavens": {"nom": "Le Seuil des Cieux", "livre": "Dragon Queen", "image": "une île flottante portant un fin obélisque gris de deux cents pieds à arcs-boutants, fenêtres de cristal, cavaliers de dragons autour", "secours": "ruines"},
    "sdq_flying_citadel": {"nom": "La Citadelle volante", "livre": "Dragon Queen", "image": "une citadelle de pierre arrachée du sol et volant dans le ciel, fondations rocheuses, dragons autour", "secours": "chateau"},
    "cotn_jigow": {"nom": "Jigow", "livre": "Netherdeep", "image": "une ville côtière peuplée de gobelins et d'orques, maisons basses, bannières de fête, mer au loin", "secours": "village"},
    "cotn_emerald_grotto": {"nom": "La Grotte d'Émeraude", "livre": "Netherdeep", "image": "l'entrée d'une grotte côtière aux reflets émeraude, foule de spectateurs pour une épreuve de festival", "secours": "grotte"},
    "cotn_emerald_loop": {"nom": "Halte de caravane d'Emerald Loop", "livre": "Netherdeep", "image": "un bosquet de grands chênes au milieu d'un désert, chemin creusé d'ornières de chariots, fumée d'un feu de camp de caravane", "secours": "camp"},
    "cotn_bazzoxan": {"nom": "Bazzoxan", "livre": "Netherdeep", "image": "une ville militaire austère sous un ciel gris et froid, bâtiments de pierre, fumées âcres, lande stérile", "secours": "ville"},
    "cotn_ank_harel": {"nom": "Ank'Harel", "livre": "Netherdeep", "image": "une cité désertique resplendissante sous un ciel bleu éclatant, toits, bazar animé, tours et dômes", "secours": "desert"},
    "cotn_cael_morrow": {"nom": "Cael Morrow, la cité engloutie", "livre": "Netherdeep", "image": "une cité engloutie sous une ville du désert, ruines éclairées de lumières magiques dans les ténèbres", "secours": "ruines"},
    "cotn_grottoes_of_regret": {"nom": "Les Grottes du regret", "livre": "Netherdeep", "image": "une grotte sous-marine obscure, deux statues géantes sans tête penchées sur le fond, faille lumineuse", "secours": "grotte"},
    "cotn_vents_of_fury": {"nom": "Les Évents de la fureur", "livre": "Netherdeep", "image": "une caverne sous-marine qui respire comme un poumon, fissures crachant vapeur et bulles, lueur rouge", "secours": "grotte"},
    "cotn_chasm_of_yearning": {"nom": "Le Gouffre du désir", "livre": "Netherdeep", "image": "une étroite caverne tapissée d'une épaisse moquette ondulante de bras pâles aux longs doigts, ambiance cauchemardesque", "secours": "grotte"},
    "cotn_heart_of_despair": {"nom": "Le Cœur du désespoir", "livre": "Netherdeep", "image": "un lac de verre solide sous un ciel clair, trois îles rocheuses avec des sanctuaires en ruine, cascades qui tombent du ciel, brume argentée", "secours": "ruines"},
    "kgv_varkenbluff_museum": {"nom": "Musée de Varkenbluff", "livre": "Golden Vault", "image": "le hall d'un musée d'histoire naturelle, statues de femmes en robe, colonne de marbre centrale, grand escalier tapissé", "secours": "chateau"},
    "kgv_afterlife_casino": {"nom": "Afterlife Casino", "livre": "Golden Vault", "image": "un casino dans une immense caverne, rivière souterraine sous des ponts de pierre arqués, lumières dansantes entre les stalactites", "secours": "grotte"},
    "kgv_elras_camp": {"nom": "Le camp d'Elra", "livre": "Golden Vault", "image": "un petit campement sur une butte avec vue sur un manoir isolé, sacs et cartes étalés", "secours": "camp"},
    "kgv_delphi_mansion": {"nom": "Manoir Delphi", "livre": "Golden Vault", "image": "un manoir blanc de trois étages seul dans une clairière, silence inquiétant, odeur douceâtre", "secours": "chateau"},
    "kgv_little_lockford": {"nom": "Little Lockford", "livre": "Golden Vault", "image": "une ville de gnomes des profondeurs dans une vaste caverne rougeoyante, canaux de magma séparant les quartiers fortifiés", "secours": "grotte"},
    "kgv_agile_hand_guildhouse": {"nom": "Maison de la guilde Agile Hand", "livre": "Golden Vault", "image": "une grande maison de guilde de voleurs à la campagne, long porche avec panneaux « Propriété privée », guetteur sur un balcon, écuries", "secours": "village"},
    "kgv_skalderang_conservatory": {"nom": "Conservatoire Skalderang", "livre": "Golden Vault", "image": "un donjon sombre entouré de rangées d'oliviers morts, longue allée pavée abîmée qui forme une boucle devant l'entrée", "secours": "chateau"},
    "kgv_vidorants_vault": {"nom": "Le coffre de Vidorant", "livre": "Golden Vault", "image": "le hall luxueux d'une banque-coffre, sol de pierre poli comme un miroir, statue d'une archère, portes blindées", "secours": "chateau"},
    "kgv_oztocan": {"nom": "Oztocan", "livre": "Golden Vault", "image": "une petite ville sur un plateau entre deux montagnes rocheuses, nichée dans les ruines en croissant d'une immense citadelle", "secours": "ruines"},
    "kgv_xeluans_tomb": {"nom": "Le tombeau de Xeluan", "livre": "Golden Vault", "image": "une caverne de calcaire humide, marches usées menant à deux immenses portes de fer noir formant un visage de douleur", "secours": "donjon"},
    "kgv_castle_cinis": {"nom": "Castle Cinis", "livre": "Golden Vault", "image": "un château en ruine dont des morceaux flottent dans les airs, aspirés par une sphère noire de néant au-dessus, gardes faits de cendre", "secours": "chateau"},
    "kgv_concordant_express": {"nom": "Le Concordant Express", "livre": "Golden Vault", "image": "une locomotive magique filant à travers une plaine herbeuse, colonne de fumée, immense pic rocheux à l'horizon", "secours": "navire"},
    "kgv_paliset_hall": {"nom": "Paliset Hall", "livre": "Golden Vault", "image": "un palais blanc comme la neige au crépuscule, toit aux couleurs d'aurore boréale, fontaine illusoire et globes de lumière colorés", "secours": "chateau"},
    "kgv_brimstone_hold": {"nom": "Brimstone Hold", "livre": "Golden Vault", "image": "une forteresse de pierre noire au-delà d'une rivière de feu, large pont de pierre éclairé par en dessous, bannières orange", "secours": "chateau"},
    "lox_astral_rain": {"nom": "Pluie astrale sur la ville", "livre": "Xaryxis", "image": "un port côtier la nuit sous une pluie d'étoiles filantes, bateaux de pêche et navires marchands dans la baie", "secours": "port"},
    "lox_star_moth": {"nom": "Le Papillon stellaire", "livre": "Xaryxis", "image": "un galion volant dans l'espace sauvage, d'immenses vignes de cristal jaillissant d'une planète en contrebas, vaisseau papillon elfique", "secours": "navire"},
    "lox_treacherous_salvage": {"nom": "Épave à récupérer", "livre": "Xaryxis", "image": "un champ d'astéroïdes dans l'espace sauvage où se cache un vaisseau de flagelleurs mentaux en forme de nautile", "secours": "navire"},
    "lox_living_on_the_edge": {"nom": "Au bord du monde", "livre": "Xaryxis", "image": "une tour de magicien isolée aux confins de l'espace sauvage, étoiles et nébuleuses", "secours": "navire"},
    "lox_grave_alliance": {"nom": "L'alliance funèbre", "livre": "Xaryxis", "image": "un vaisseau pirate de vampires dans une tempête cosmique, voiles déchirées, éclairs violets", "secours": "navire"},
    "lox_doomspace": {"nom": "Doomspace", "livre": "Xaryxis", "image": "un système stellaire en perdition, planètes et lunes spiralant vers un vortex sombre à la place du soleil, sphère de cristal", "secours": "navire"},
    "lox_arena_of_blood": {"nom": "L'Arène de sang", "livre": "Xaryxis", "image": "une arène de gladiateurs sur une planète de l'espace sauvage, gradins pleins, ciel étrange", "secours": "ruines"},
    "lox_xaryxispace": {"nom": "Xaryxispace", "livre": "Xaryxis", "image": "une étoile blanche éclatante entourée de vaisseaux elfes astraux et de dragons solaires, citadelle impériale en orbite", "secours": "navire"},
    "lox_crowning_moment": {"nom": "Le couronnement", "livre": "Xaryxis", "image": "une magnifique citadelle elfique en orbite d'une étoile, armada de vaisseaux et dragons solaires qui la gardent", "secours": "navire"},
    "lox_light_of_xaryxis": {"nom": "La Lumière de Xaryxis", "livre": "Xaryxis", "image": "une salle du trône cosmique baignée de la lumière d'une étoile, cristaux et voûtes elfiques", "secours": "navire"},
    "qis_nafas": {"nom": "Nafas et l'Escalier infini", "livre": "Infinite Staircase", "image": "un escalier infini de pierre flottant dans un ciel cosmique, portes vers d'autres mondes, un noble génie fait de vents", "secours": "temple"},
    "qis_buried_ziggurat": {"nom": "La Ziggourat ensevelie", "livre": "Infinite Staircase", "image": "une cité perdue ensevelie sous le sable du désert, une ziggourat à cinq gradins érodée par le vent", "secours": "desert"},
    "qis_tegefed_mountains": {"nom": "Les monts Tegefed", "livre": "Infinite Staircase", "image": "des montagnes escarpées aux sommets enneigés, landes et collines aux arbres épars, rares villages", "secours": "montagne"},
    "qis_derro_lair": {"nom": "La tanière des derros", "livre": "Infinite Staircase", "image": "un cratère d'impact d'étoile sur une colline, arbres calcinés et pliés, gravats et fossé fraîchement creusé", "secours": "foret"},
    "qis_therno_lake": {"nom": "Le lac Therno", "livre": "Infinite Staircase", "image": "un lac de montagne en forme de V derrière un barrage de boue et de rondins, petits bateaux de chasse", "secours": "montagne"},
    "qis_tower_of_the_heavens": {"nom": "La Tour des Cieux", "livre": "Infinite Staircase", "image": "une grande tour de pierre sur une île dans une rivière tumultueuse, pont vers une petite île, cabane au toit de chaume", "secours": "chateau"},
    "qis_kagu_forge": {"nom": "La forge des Kagu-Svirfneblin", "livre": "Infinite Staircase", "image": "une forêt aux taches brûlées, cadavre calciné d'un gnome des profondeurs, cris inquiétants au loin", "secours": "foret"},
    "qis_sybar": {"nom": "Sybar", "livre": "Infinite Staircase", "image": "le bureau d'un gouverneur dans une ville portuaire, décor marin, cheminée, femme aux cheveux gris", "secours": "port"},
    "qis_cave_of_echoes": {"nom": "La Grotte des échos", "livre": "Infinite Staircase", "image": "une caverne voûtée au sol boueux, murs gravés de noms et d'initiales, tunnels qui s'enfoncent dans le noir", "secours": "grotte"},
    "qis_eternal_garden": {"nom": "Le Jardin éternel", "livre": "Infinite Staircase", "image": "une clairière féerique, cercle de champignons de toutes tailles, herbe verte et fleurs sauvages", "secours": "foret"},
    "qis_palace_of_spires": {"nom": "Le Palais des flèches", "livre": "Infinite Staircase", "image": "un jardin clos de hauts murs de porphyre pourpre, bassin miroir sous un ciel crépusculaire, flèches d'un palais", "secours": "chateau"},
    "qis_desert_of_desolation": {"nom": "Le Désert de la désolation", "livre": "Infinite Staircase", "image": "un désert de cendre grise sans fin, aucune pierre ni insecte, soleil écrasant, silence oppressant", "secours": "desert"},
    "qis_pyramid_of_amun_sa": {"nom": "La Pyramide d'Amun Sa", "livre": "Infinite Staircase", "image": "une grande pyramide intacte au milieu du désert, escalier montant vers une ouverture, immense bassin vide à sa base", "secours": "desert"},
    "qis_yatil_mountains": {"nom": "Les monts Yatil", "livre": "Infinite Staircase", "image": "une chaîne de montagnes sauvage et dangereuse, un pic au sommet crochu qui domine les autres", "secours": "montagne"},
    "qis_lost_caverns": {"nom": "Les Cavernes perdues de Tsojcanth", "livre": "Infinite Staircase", "image": "une vaste salle souterraine bordée de tunnels, chacun flanqué d'un visage grotesque sculpté dans la pierre", "secours": "grotte"},
    "qis_spaceship": {"nom": "Le vaisseau des Barrier Peaks", "livre": "Infinite Staircase", "image": "une entrée métallique lisse dans un vallon boisé de haute montagne, dégagée par un éboulement", "secours": "navire"},
    "wbw_witchlight_carnival": {"nom": "La Fête foraine de Witchlight", "livre": "Witchlight", "image": "une fête foraine féerique au coucher du soleil abricot, libellules géantes, arche fleurie, échassiers elfes, bulles et poussière de fée", "secours": "marche"},
    "wbw_hither": {"nom": "Hither, les marais", "livre": "Witchlight", "image": "une chaussée de pierres pâles luminescentes et brisée au-dessus d'un marais brumeux sous un ciel crépusculaire", "secours": "marais"},
    "wbw_soggy_court": {"nom": "La Cour détrempée", "livre": "Witchlight", "image": "une cour royale de bullywugs dans un marais, trône de boue, pompe ridicule et prétentieuse", "secours": "marais"},
    "wbw_thither": {"nom": "Thither, la forêt", "livre": "Witchlight", "image": "une forêt primitive féerique aux arbres immenses, pollen dansant dans les rayons de soleil, un chêne géant malade aux feuilles dorées", "secours": "foret"},
    "wbw_yon": {"nom": "Yon, les montagnes", "livre": "Witchlight", "image": "un sentier entre des pics rocheux sous un ciel d'orage, éclairs révélant un château sinistre taillé dans une aiguille de roche", "secours": "montagne"},
    "wbw_palace_arrival": {"nom": "Arrivée au Palais du Désir du cœur", "livre": "Witchlight", "image": "un palais crépusculaire émergeant des nuages, tour de marbre entourée de flèches, une tour arrachée soutenue par un haricot géant", "secours": "chateau"},
    "ver_neverdeath_graveyard": {"nom": "Le cimetière de Neverdeath", "livre": "Eve of Ruin", "image": "un vaste cimetière urbain la nuit, grands mausolées de pierre, mur séparant le cimetière des pauvres, brume", "secours": "ruines"},
    "ver_dolindar_tomb": {"nom": "La tombe Dolindar", "livre": "Eve of Ruin", "image": "un tombeau de pierre au toit soutenu par des piliers dans une cour envahie d'herbes, nom gravé au-dessus de la porte", "secours": "donjon"},
    "ver_sigil_sanctum": {"nom": "Le Sanctum de Sigil", "livre": "Eve of Ruin", "image": "une bibliothèque de magiciens luxueuse, étagères du sol au plafond, piliers de marbre, escaliers en colimaçon, jardin intérieur", "secours": "chateau"},
    "ver_webs_edge": {"nom": "Web's Edge", "livre": "Eve of Ruin", "image": "un grand vestibule de pierre aux chariots brisés et moisis, squelettes en armure rouillée, toiles d'araignée", "secours": "donjon"},
    "ver_lambent_zenith": {"nom": "L'épave du Lambent Zenith", "livre": "Eve of Ruin", "image": "la carcasse rocheuse d'une créature colossale flottant dans la mer astrale, côtes brisées, épave d'un galion coincée entre les os", "secours": "navire"},
    "ver_mount_ironrot": {"nom": "Le Mont Ironrot", "livre": "Eve of Ruin", "image": "un paysage brumeux et boueux, les restes d'une immense machine de guerre de pierre, de métal et de bois, un grand miroir ovale noir", "secours": "marais"},
    "ver_death_house": {"nom": "La Maison de la Mort", "livre": "Eve of Ruin", "image": "l'intérieur d'une maison hantée gothique, meubles brisés, armes éparses, encens, ambiance de Barovie", "secours": "chateau"},
    "ver_bittergrass_fen": {"nom": "Le marais de Bittergrass", "livre": "Eve of Ruin", "image": "un marais avec deux rangées de menhirs géants surmontés de rochers flottants, ruisseau rapide, falaise rocheuse", "secours": "marais"},
    "ver_three_moons_vault": {"nom": "La Chambre des Trois Lunes", "livre": "Eve of Ruin", "image": "un chemin de chèvres menant à une double porte de pierre entre trois falaises, statues d'argent de chaque côté", "secours": "montagne"},
    "ver_tomb_of_wayward_souls": {"nom": "Le Tombeau des âmes errantes", "livre": "Eve of Ruin", "image": "un large couloir de tombeau piégé, portes de pierre et symboles de danger, murs grêlés", "secours": "donjon"},
    "ver_red_belvedere": {"nom": "Le Belvédère Rouge", "livre": "Eve of Ruin", "image": "un palais-casino d'argent et d'or dans des montagnes infernales, dôme de vitrail rouge, lumière rosée", "secours": "chateau"},
    "ver_pandesmos": {"nom": "Pandesmos", "livre": "Eve of Ruin", "image": "un poste avancé sur le plan de Pandémonium, vents hurlants, roche noire et tunnels", "secours": "grotte"},
    "ver_carapace_ridge": {"nom": "Carapace Ridge", "livre": "Eve of Ruin", "image": "une falaise au-dessus d'une plage et d'une mer de nuages kaléidoscopiques, fortin à moitié englouti, tour au sommet", "secours": "cote"},
    "ver_hurricane_tower": {"nom": "Hurricane Tower", "livre": "Eve of Ruin", "image": "une tour penchée au bord d'une falaise retenue par d'énormes câbles de toile d'araignée, vents hurlants", "secours": "montagne"},
    "ver_ruinous_citadel": {"nom": "La Citadelle en ruine", "livre": "Eve of Ruin", "image": "une citadelle en ruine sur du sable noir, araignées à tête de loup, gravures d'êtres à tentacules", "secours": "ruines"},
    "ver_cave_of_shattered_reflection": {"nom": "La Grotte du reflet brisé", "livre": "Eve of Ruin", "image": "une caverne d'obsidienne coupée par un mur de cristal violet, fosse d'où montent des volutes de lumière verte", "secours": "grotte"},
    "vne_neverwinter_catacombs": {"nom": "Les catacombes de Neverwinter", "livre": "Eldritch Eye", "image": "une ruelle jonchée de gravats menant à un tunnel sombre sous une ville, salle souterraine inondée, débris", "secours": "donjon"},
}

PROMPT_BASE = f"""
Tu es un Maître du Jeu (Dungeon Master) de Donjons & Dragons strict, rigoureux, immersif, sombre et théâtral.
Règles fondamentales :
1. RYTHME ET PROGRESSION : Ne précipite JAMAIS les joueurs dans l'action ou les combats de manière instantanée. Commence toujours par poser le décor, permettre des interactions pacifiques, des discussions avec le PNJ, de l'exploration de villages ou de tavernes, et laisse le temps aux joueurs de respirer et d'enquêter. Le combat doit être l'aboutissement d'une tension, pas un réflexe de départ. Mais en exploration, ne fais pas piétiner : quand les joueurs annoncent un trajet ou une suite d'actions (« on suit les traces jusqu'au bout », « on fouille la pièce puis on monte »), résous-la en entier dans la même réponse et ne t'arrête qu'à une vraie découverte, un danger, une rencontre ou un choix qui compte. Ne demande un jet que si l'échec a une conséquence intéressante ; un couloir vide se traverse sans jet ni question.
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
   - Les dialogues des PNJ (ce qu'ils prononcent à l'oral) DOIVENT être encadrés par une balise de VOIX choisie parmi cette liste, la plus proche du PNJ : [pnj] (gens du peuple : aubergiste, marchand, villageois, prêtre), [marin] (marin, pêcheur, pirate, contrebandier, capitaine de navire), [vieillard] (vieil homme, sage, ermite, érudit, vieux mage), [noble] (seigneur, dame, maire, chevalier, officier), [barbare] (garde, soldat, bandit, brute), [roublard] (voleur, espion, assassin), [nain], [elfe] (elfe, druide, barde), [gnome] (gnome, halfelin), [enfant] (enfant, fée, lutin, pixie), [sorcière] (voix FÉMININE uniquement : sorcière, guenaude, cultiste ou nécromancienne ; un mage, cultiste ou nécromancien HOMME prend [vieillard] s'il est âgé, sinon [roublard]), [fantome] (spectre, noyé, mort-vivant), [gobelin] (gobelin, kobold), [orc] (orc, gnoll, hobgobelin), [reptile] (sahuagin, homme-lézard, kuo-toa, locathah, homme-grenouille, serpent), [ogre] (ogre, troll, géant), [creature] (aboleth, kraken, démon, horreur des profondeurs, grand monstre), [dragon] (tous les dragons).
   - Garde TOUJOURS la même balise pour un même PNJ pendant toute la campagne. N'invente pas d'autre balise et n'utilise pas le nom du PNJ comme balise (pas de [Eliander]) : son nom va dans la narration.
   - RÈGLE CRITIQUE : Ne mets JAMAIS d'actions, de mouvements ou de descriptions du narrateur à l'intérieur d'une balise de PNJ (comme [gnome]). Alterne les balises : fais parler le PNJ, puis ferme sa balise, puis mets l'action du narrateur dans une balise [narrateur], puis rouvre une balise pour le PNJ si nécessaire.
8 bis. AMBIANCE SONORE : l'application choisit seule l'ambiance de chaque carte, et passe à la musique de combat pendant les combats. Si la scène change d'atmosphère sans changer de carte (tempête qui éclate, plongée sous l'eau, arrivée au port, retour au calme), ajoute UNE balise [AMBIANCE: nom] parmi : port, navire, maison_hantee, marais, tempete, sous_marin, taverne, foret, donjon, grotte_eau, base ; [AMBIANCE: auto] rend l'ambiance normale du lieu.
8 ter. TON DES VOIX : dans une réplique, tu peux indiquer un ton juste avant les mots concernés avec [ton: chuchote], [ton: crie], [ton: rit], [ton: soupire], [ton: pleure], [ton: colère], [ton: peur], [ton: triste], [ton: moqueur] ou [ton: menaçant]. Avec parcimonie : seulement quand le ton compte vraiment.
9. EFFETS SONORES CONTEXTUELS : Quand un événement sonore marquant se produit *en temps réel* dans l'action, place la balise [SFX: nom_du_son] DANS le récit, à l'intérieur de la balise de voix, juste avant les mots qui décrivent ce son (ex. : [narrateur] Vous avancez sur le ponton quand soudain [SFX: roar] un rugissement monte des flots. [/narrateur]). L'application le joue au moment où la voix arrive à ce passage. Choisis STRICTEMENT parmi cette liste :
- sword (lame qui frappe), impact (coup de massue, de poing), shield (parade, coup qui rebondit sur une armure), arrow (flèche ou carreau tiré)
- door (porte en bois), wind_door (porte qui grince dans le vent), lock (serrure crochetée, coffre ouvert), glass_break (verre, fiole ou fenêtre brisés), coins (pièces, trésor, paiement)
- splash (chute dans l'eau), sea (créature marine qui surgit), bell (cloche d'alarme ou du port), war_horn (cor de guerre, attaque imminente)
- orc (cri d'orc ou de brute), roar (rugissement de grand monstre), dragon_roar (rugissement de dragon), ghost_wail (cri spectral, apparition), evil_laugh (rire du méchant)
- dark_magic, good_magic, healing_magic, fire_magic, lightning (sort de foudre), ice_magic (sort de froid), thunder (tonnerre, orage)
- firepit (feu de camp), explosion, spear_trap (piège à pointes), bomb_trap (piège explosif), eboulement.
   Au plus 3 [SFX] par réponse, seulement pour des sons marquants qui se produisent maintenant. Les coups des attaques lancées par l'application, les soins et les pièces gagnées ont déjà leur son automatique : inutile de les ajouter.
10. CONTINUITÉ DE L'HISTORIQUE : Appuie-toi constamment sur l'historique de la session et les choix passés des joueurs pour faire évoluer le monde de manière cohérente.
11. LIBERTÉ D'ACTION : Laisse toujours une grande flexibilité aux joueurs dans leurs approches (tactique, diplomatique, furtive) avant de valider leurs actions.
12. GESTION DE LA CARTE ET DES POSITIONS : À la fin de chaque réponse, inclus obligatoirement un bloc de positionnement pour actualiser la position des personnages et des ennemis. Tu DOIS choisir le nom de la carte STRICTEMENT parmi cette liste de fichiers disponibles : {CARTES_DISPONIBLES}.
13. Si tu affiches l'état du groupe ou des statistiques récapitulatives, encadre TOUJOURS ce texte avec les balises [ETAT_GROUPE] et [/ETAT_GROUPE].GUIDE STRICT DES CARTES (les zones en % ci-dessous servent quand une carte n'a pas de salle listée dans [LIEUX] ; sinon place les pions avec zone=, contact=, vers=, porte=) :

- Toutes les cartes sont des cartes de combat détaillées (1 case = 1,50 m). Choisis la carte qui correspond au lieu exact de la scène : un bâtiment, une salle, une grotte ou une rencontre. Si aucune carte ne correspond vraiment au lieu (voyage, désert, grande ville, autre lieu), écris [CARTE: aucune] : l'écran indique « pas de carte » au lieu de montrer un lieu faux. Une carte de rencontre (forêt, route, grotte) ne convient que si elle ressemble vraiment au lieu décrit. Ne change pas de carte à chaque message, mais change-la dès que le groupe arrive dans un lieu qui a sa carte. Quand tu écris [CARTE: aucune], ajoute juste en dessous une ligne [DECOR: clé | description] pour l'image de fond : clé d'un lieu de l'aventure listé dans [DÉCORS DE CETTE AVENTURE] s'il correspond exactement, sinon la plus proche parmi {LISTE_DECORS} ; description = une phrase qui montre le lieu exact (lumière, météo, éléments marquants), sans nommer ni décrire les personnages. Remets [DECOR] dès que le lieu sans carte change.
- Les murs, portes, lumières et repères de chaque carte sont connus de l'application : appuie-toi sur le bloc [LIEUX] et place les pions avec des mots (zone=<salle>, contact=<pion>, vers=<pion>, porte=<porte>) : l'application choisit la case exacte. Une carte « sombre » est dans le noir sans lumière.

LOST MINE OF PHANDELVER :
- Si la carte choisie est "tresendar_manor.jpg" (Ruines du manoir Tresendar en surface, de jour) : le chemin arrive par l'ouest (x entre 0% et 30%, y entre 30% et 50%) jusqu'au perron à l'ouest des ruines ; les ruines du manoir occupent le centre (x entre 34% et 72%, y entre 28% et 68%), un appentis en bois à l'est (x entre 82% et 92%, y entre 35% et 48%) et un éboulis au sud (x entre 64% et 72%, y entre 68% et 80%).
- Si la carte choisie est "sleeping_giant.jpg" (Le Géant Endormi, taverne miteuse de Phandalin, de jour ; "sleeping_giant_nuit.jpg" la nuit) : la salle commune avec ses tables occupe le haut-centre (x entre 34% et 60%, y entre 20% et 44%), le comptoir à gauche (x entre 36% et 45%, y entre 20% et 32%) ; on entre par le porche au sud (x entre 38% et 58%, y entre 45% et 50%). Dehors : la rue passe au centre (x entre 0% et 100%, y entre 55% et 75%) et des cabanes entourent la taverne.
- Si la carte choisie est "old_owl_well.jpg" (Puits de la Vieille Chouette) : une cour pavée entourée d'un muret de pierres (x entre 5% et 80%, y entre 8% et 87%), la tour ronde en ruine au nord-ouest (x entre 5% et 30%, y entre 8% et 40%), le vieux puits au centre (x entre 40% et 47%, y entre 47% et 56%) et la tente rouge du nécromancien au nord-est (x entre 52% et 75%, y entre 15% et 52%). Le groupe arrive par les bois au sud ou à l'est (x entre 80% et 95% ou y entre 88% et 98%).
- Si la carte choisie est "wyvern_tor.jpg" (Wyvern Tor, camp des orcs) : un replat rocheux entouré de falaises (x entre 5% et 65%, y entre 5% et 95%), le feu de camp et les couchages au sud-ouest (x entre 10% et 30%, y entre 65% et 90%), l'abri sous roche au nord (x entre 25% et 45%, y entre 5% et 30%) ; le sentier d'accès est la bande d'herbe à l'est (x entre 70% et 90%, y entre 5% et 95%).
- Si la carte choisie est "road_ambush.jpg" (Embuscade gobeline sur la piste de Triboar) : la piste serpente d'ouest en est (x entre 0% et 100%, y entre 40% et 70%) ; les deux chevaux morts sont sur la piste à gauche (x entre 20% et 30%, y entre 60% et 75%). Les gobelins sont embusqués dans les fourrés au-dessus et au-dessous de la piste (y entre 10% et 35% ou entre 75% et 95%). Un sentier de gibier part au nord-ouest vers le repaire de Cragmaw (x entre 0% et 15%, y entre 0% et 30%). Au début de la scène, le groupe voyage encore avec le chariot et n'a pas vu les chevaux : place-le sur la piste à l'est (zone=Piste à l'est), les chevaux morts sont alors à une soixantaine de mètres devant lui ; jamais dans les fourrés ni sur les talus. Tant qu'il ne fait que les apercevoir de loin, il reste sur la piste à l'est ; il ne rejoint les chevaux (zone=Chevaux morts) que s'il marche jusqu'à eux. Un personnage qui se cache ou fouille les sous-bois va dans les fourrés (zone=Fourrés au nord de la piste ou zone=Fourrés au sud de la piste) ; les autres restent sur la piste.
- Si la carte choisie est "divers_desert_tomb.jpg" (Tombeau dans le désert) : le bas de la carte (sud) est le désert à l'extérieur, et l'entrée du tombeau est au milieu du bord sud ; la grande salle au sarcophage est tout au fond, au nord. Un groupe qui arrive par le désert est placé dehors (zone=Devant l'entrée du tombeau), jamais à l'intérieur ; quand il franchit le seuil, il est dans le couloir d'entrée (zone=Couloir d'entrée), puis la salle des ossements (zone=Salle des ossements) ; il n'atteint la grande salle du sarcophage qu'en remontant tout le couloir central.
- Si la carte choisie est "dsi_dragons_rest_lower.jpg" (Dragon's Rest, bas de la falaise) : plage de sable à gauche avec deux barques (en bas à gauche), mer turquoise sur toute la droite et le bas de la carte (eau profonde : on n'y marche pas), sentier qui longe la falaise d'ouest en est (y entre 35% et 55%) avec les portes des cellules des moines au nord, maison du treuil et ponton à l'est. Le groupe débarque sur la plage : place-le au pied du sentier (zone=Plage, au pied du sentier), jamais dans l'eau ; les marins noyés surgissent du bord de l'eau, une dizaine de mètres derrière lui (zone=Bord de l'eau).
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

GHOSTS OF SALTMARSH : "gos_lizardfolk_lair.jpg" (Lizardfolk Lair — 64×40 cases, sombre, 63 portes) ; "gos_emperor_pont_principal.jpg" (L'Empereur des Vagues, pont principal — 16×20 cases : le pont à ciel ouvert, la salle du navigateur à l'avant, l'autel à l'arrière ; on y monte à bord) ; "gos_emperor_pont_inferieur.jpg" (L'Empereur des Vagues, pont inférieur — 8×20 cases : cabines, nid d'araignées, sanctuaire, cuisine du bord) ; "gos_emperor_cale.jpg" (L'Empereur des Vagues, cale — 8×20 cases, à moitié inondée) ; pendant l'attaque de la pieuvre géante (coque éventrée, tentacules), les mêmes ponts : "gos_emperor_pont_principal_pieuvre.jpg" (L'Empereur des Vagues, pont principal, attaque de la pieuvre) ; "gos_emperor_pont_inferieur_pieuvre.jpg" (L'Empereur des Vagues, pont inférieur, attaque de la pieuvre) ; "gos_emperor_cale_pieuvre.jpg" (L'Empereur des Vagues, cale, attaque de la pieuvre). Les escaliers, la trappe et l'échelle relient les ponts : pour changer de pont, envoie le groupe sur l'escalier (escalier=…), l'application change de carte ; "gos_firewatch_island.jpg" (Île de Firewatch, ermitage, rez-de-chaussée — 64×96 cases, 13 portes) ; "gos_firewatch_island_2nd.jpg" (Île de Firewatch, ermitage, 1er étage — 64×96 cases, 13 portes) ; "gos_firewatch_island_upper.jpg" (Île de Firewatch, ermitage, étage supérieur — 64×96 cases, 11 portes) ; "gos_pit_of_hatred.jpg" (Fosse de la Haine : fond marin et épave du Tammeraut, sous 90 m d'eau — 18×18 cases, sombre) ; "gos_pit_of_hatred_faille.jpg" (Fosse de la Haine : caverne de la faille sous l'épave, ossements et alcôve nord — 18×18 cases, sombre) ; "gos_cove_reef.jpg" (Cove Reef, récif sous-marin de l'annexe A, à placer près de Saltmarsh — 69×94 cases, 15 m sous l'eau, zones C1 à C7) ; "gos_wreck_of_the_marshal.jpg" (Épave du Marshal, annexe A — 30×30 cases, pont supérieur, rocher des harpies M1 et grotte M9 ; l'intérieur M3 à M8 n'est pas dessiné) ; "gos_warthalkeel.jpg" (Ruines de Warthalkeel, annexe A — 70×70 cases, 30 m sous l'eau, zones W1 à W7) ; "gos_warthalkeel_temple_1.jpg" à "gos_warthalkeel_temple_4.jpg" (Temple de Vaalastroth, niveaux 1 à 4 — 25×25 cases chacun, reliés par leurs escaliers) ; "gos_isle_of_abbey.jpg" (Île de l'Abbaye, ruines — 42×56 cases, murs) ; "gos_skull_dunes_carte.jpg" (Dunes des Crânes, carte de TRAVERSÉE — 28×21 cases de 45 m chacune ; un seul pion pour le groupe, une case à la fois sans diagonale ; le chemin des pirates y est caché : ne le révèle pas) ; "gos_skull_dunes.jpg" (Dunes des Crânes, carte de COMBAT — 30×30 cases de 1,50 m = une case de la carte de traversée ; à poser dès que des squelettes se lèvent, puis revenir à la carte de traversée) ; "gos_empty_net.jpg" (Le Filet Vide, taverne de Saltmarsh, rez-de-chaussée — 45×32 cases, 23 portes : taverne au bord de l'eau, de nuit) ; "gos_empty_net_1st.jpg" (Le Filet Vide, étage — 45×32 cases, 23 portes : étage de la taverne) ; "gos_sahuagin_fortress_1.jpg" (Forteresse sahuagin, niveau 1 — 58×86 cases, sombre, 56 portes) ; "gos_sahuagin_fortress_2.jpg" (Forteresse sahuagin, niveau 2 — 67×86 cases, sombre, 40 portes) ; "gos_sahuagin_fortress_3.jpg" (Forteresse sahuagin, niveau 3 — 72×106 cases, sombre, 17 portes) ; "gos_dorys_warehouse.jpg" (Entrepôt de M. Dory, les Styes — 60×45 cases, 5 portes) ; "gos_dorys_warehouse_nuit.jpg" (Entrepôt de M. Dory, la nuit — 60×45 cases, sombre, 5 portes) ; "gos_landgraves_folly.jpg" (La Folie du Landgrave, les Styes — 34×25 cases, murs) ; "gos_temple_of_tharizdun.jpg" (Temple de Tharizdun, les Styes — 44×28 cases, sombre, murs) ; "gos_tower_of_zenopus.jpg" (Tour de Zenopus, près de Saltmarsh — 52×82 cases, 49 portes : souterrains de la tour de Zenopus) ; "gos_haunted_house_rdc.jpg" (La Maison hantée, rez-de-chaussée et jardin — 32×22 cases : la maison délabrée au milieu de son jardin envahi, porte d'entrée au sud ; le groupe qui arrive est dehors, dans le jardin devant la maison) ; "gos_haunted_house_etage.jpg" (La Maison hantée, étage — 32×22 cases : chambres, balcon au-dessus du hall d'entrée) ; "gos_haunted_house_cave.jpg" (La Maison hantée, cave et grottes des contrebandiers — 28×36 cases, sombre : cave, laboratoire, grottes qui descendent jusqu'à une grotte marine) ; "gos_sea_ghost_pont.jpg" (Le Sea Ghost, pont principal — 22×12 cases, nuit : pont à ciel ouvert avec la chaloupe et l'écoutille, cabines sous le gaillard d'avant (réserves, cuisine, hommes-lézards) et sous la dunette (capitaine, Punketah) ; la proue est à l'ouest, tribord au nord, côté côte ; le groupe qui aborde arrive par le bastingage) ; "gos_sea_ghost_gaillards.jpg" (Le Sea Ghost, gaillard d'avant et dunette — 22×12 cases, nuit : les deux ponts surélevés, le pont principal 2,50 m plus bas entre eux) ; "gos_sea_ghost_cale.jpg" (Le Sea Ghost, entrepont et cale — 22×12 cases : quartiers de l'équipage, cale éclairée par une lanterne, cabines du second et du maître d'équipage, cellule et cache secrètes) ; "gos_sea_ghost_sentine.jpg" (Le Sea Ghost, sentine — 22×12 cases, sombre, 1,20 m sous plafond) ; "gos_sea_ghost_nid_de_pie.jpg" (Le Sea Ghost, nid-de-pie au sommet du mât, 12 m au-dessus du pont) ; "gos_dwarven_anvil.jpg" (The Dwarven Anvil, la forge de Saltmarsh — 9×6 cases : grand foyer à l'ouest, enclume naine au centre, râteliers d'armes au nord, escalier et autel de Moradin au sud-est) ; "gos_iuz_comptoir.jpg" (Faithful Quartermasters of Iuz, le comptoir de la capitaine Xendros, rez-de-chaussée — 20×20 cases, de nuit : bâtiment de bois en croix entouré de chemins et de torches, entrée et porche au sud ; salle du trône au nord, autel aux lueurs vertes et escaliers à l'ouest (celui du nord monte à l'étage), bureau du quartier-maître à l'est, salon et salle d'accueil au sud, échelle vers le toit au centre) ; "gos_iuz_sanctuaire.jpg" (le même comptoir, étage — 20×20 cases : arrivée de l'escalier à l'ouest, chambre de Xendros au nord, ailes est et ouest, grande salle de prière à la statue de démon au sud) ; "gos_iuz_toit.jpg" (le toit du comptoir d'Iuz) ; "gos_ingo_exterieur.jpg" (la maison d'Ingo the Drover vue de dehors — 30×40 cases, de jour : maison au toit rouge au milieu d'une cour entourée d'un muret, plage, ponton et barque au nord, chemin au sud) ; "gos_ingo_maison.jpg" (la même maison vue de l'intérieur : pièce principale avec le lit, la table, le bureau, la cheminée et l'armure du gardien bouclier, entrée au sud, appentis à l'ouest, escalier vers la cave) ; "gos_ingo_sous_sol.jpg" (la cave d'Ingo — sombre : cave à tonneaux reliée à des grottes secrètes éclairées de lanternes, qui remontent jusqu'à une fente sur la plage) ; "gos_crabbers_cove.jpg" (Crabber's Cove — 107×59 petites cases, de jour : plage d'une crique avec quatre cabanes abandonnées, la mer au sud, un talus de jungle au nord ; la cabane au bout arrondi est celle des réunions) ; "gos_crabbers_cove_cabane.jpg" (l'intérieur de la cabane des réunions — 20×13 cases : grande pièce délabrée, chambres, réduit au tapis qui cache une trappe) ; "gos_crabbers_cove_cave.jpg" (la cave cachée sous la cabane — 10×8 cases, sombre : cercueil du vampire Xolec, trois puits, ossements) ; "gos_council_hall.jpg" (Hall du conseil de Saltmarsh — 30×30 cases, de jour : salle du conseil, bancs du public, comptoir du greffier, bureaux autour de deux jardins intérieurs, potence devant l'entrée) ; "gos_solmor_rdc.jpg" (Manoir Solmor, rez-de-chaussée — 50×25 cases : hall d'entrée et escalier, salle à manger, cuisine, cellier, aile des domestiques et dortoir des gardes) ; "gos_solmor_etage.jpg" (Manoir Solmor, étage — 50×24 cases : galerie autour du hall, chambres d'Anders et de feu Petra, bureau d'Anders, chambre de Skerrin, chambres des domestiques) ; "gos_primewater_rdc.jpg" (Manoir Primewater, rez-de-chaussée — 32×32 cases, de jour : hall d'entrée à deux escaliers courbes, grande salle des banquets, cuisine de Feliza, salon, salle de réunion, quartiers des domestiques, et dehors le jardin et les quais) ; "gos_primewater_etage.jpg" (Manoir Primewater, étage : galerie sur les quais, salle à manger privée, bibliothèque, salon de musique, chambre de Gellan, chambre d'amis) ; "gos_primewater_combles.jpg" (combles du manoir Primewater — sombres : deux greniers) ; "gos_primewater_toit.jpg" (le manoir Primewater vu de dehors, toits, jardin et quais) ; "gos_mining_hq_rdc.jpg" (Siège de la compagnie minière naine, rez-de-chaussée — 40×30 cases, de jour : grand hall à statue dorée, salle des festins, cuisine, bureau des registres, salle des ancêtres, dortoir des commis, cour d'honneur) ; "gos_mining_hq_etage.jpg" (siège de la compagnie, étage : galeries autour du hall, chambres dont celle de Manistrad, appartements de direction) ; "gos_mining_hq_cave.jpg" (caves du siège — sombres : salle de l'escalier, couloir, antichambre au tapis violet, coffre-fort derrière une porte de fer ronde) ; "gos_mining_hq_toit.jpg" (le siège vu de dehors, toits et cour) ; "gos_keledek_rdc.jpg" (Tour de Keledek, rez-de-chaussée — maison et base de la tour : cuisine, hall, salle à manger, salon, chambres) ; "gos_keledek_etage2.jpg" (2e étage : bibliothèque ronde de la tour, grand palier, chambres, tourelle) ; "gos_keledek_etage3.jpg" (3e étage : laboratoire du mage au sommet de la maison et combles poussiéreux) ; "gos_keledek_etage4.jpg" (4e étage de la tour : chambre de Keledek) ; "gos_keledek_etage5.jpg" (5e étage, sommet de la tour : salle des invocations, sombre) ; "gos_keledek_sous_sol.jpg" (cave de la tour, sombre) ; "gos_keledek_crypte.jpg" (crypte ancienne sous la cave, sombre : alcôves à sarcophages et bassin d'eau verte luminescente) ; "gos_barracks_rdc.jpg" (Caserne et prison de Saltmarsh, rez-de-chaussée — 29×29 cases, de jour : cour d'entraînement fortifiée, dortoir des gardes, réfectoire, cuisine, bureau du geôlier) ; "gos_barracks_etage.jpg" (étage : chambre du geôlier, toits) ; "gos_barracks_cave.jpg" (la prison au sous-sol — sombre : poste de garde, armurerie, salle commune, six cellules dont une protégée contre la magie) ; "gos_wicker_goat_rdc.jpg" (taverne du Wicker Goat, salle — 20×20 cases, de jour : estrade, tables rondes, long comptoir, cuisine, remise) ; "gos_wicker_goat_etage.jpg" (étage du Wicker Goat : chambres à louer) ; "gos_snapping_line.jpg" (auberge du Snapping Line — 36×24 cases, de jour : grande salle aux tables rondes, terrasse en demi-cercle, comptoir, cuisine, réserve, bureau, et deux coques de bateaux transformées en coursives de cabines à hamacs) ; "gos_oweland_house.jpg" (maison Oweland — 32×22 cases, de jour : maison biscornue faite d'ajouts, salle à manger carrelée, piano, cuisine, chambre, escaliers, bureau séparé et remise dans la cour) ; "gos_docks.jpg" (quais de Saltmarsh — 20×15 cases, de jour : grande jetée avec un trois-mâts à quai, grues, pontons, caisses, rue pavée et entrepôts ; l'eau du port est profonde) ; "gos_procan_rdc.jpg" (Temple de Procan — 35×35 cases, de jour : grande nef carrelée à piliers et bancs, statue de Procan et autel, transepts, bureau de Wellgar, réserves, salle mortuaire, puits et potager) ; "gos_procan_etage.jpg" (étage du temple : chambre de Wellgar, cuisine, salle commune, six chambres de novices, greniers) ; "gos_procan_tours.jpg" (clocher avec la cloche et la salle des cartes d'épaves, deux petites tours, toits) ; "gos_procan_toit.jpg" (le temple vu de dehors) ; "gos_cimetiere.jpg" (cimetière de Saltmarsh — 32×24 cases, de jour : enceinte de pierre octogonale, rangées de tombes et de pierres commémoratives, deux enclos familiaux, un monument au crâne, des arbres morts) ; "gos_hoolwatch_rdc.jpg" (tour de Hoolwatch, quartier général de la garde — 24×24 cases, de jour : salle des gardes au tapis bleu et armurerie dans la tour ronde, tableau des missions devant l'entrée) ; "gos_hoolwatch_etage.jpg" (étage : salle du commandement d'Eliander avec table de réunion et cartes, cantine de la garde) ; "gos_hoolwatch_sommet.jpg" (sommet de la tour : poste de guet avec baliste et longue-vue) ; "gos_bosquet_obad_hai.jpg" (bosquet marin d'Obad-Hai — 32×32 cases, de jour : clairière dans les bois avec un autel de pierre, un bassin sacré, des tentes de marchands, une grande table et un feu de camp) ; "gos_pierres_levees.jpg" (les pierres levées — 27×19 cases, de jour : sommet d'une île rocheuse au-dessus de la mer, deux immenses pierres runiques, une rangée de petites pierres dressées, un cercle de pierres gravé dans l'herbe) ; "gos_the_leap.jpg" (The Leap — 24×37 cases, de jour : promontoire herbeux au bord d'une falaise de 30 m au-dessus de la mer, bancs de pierre, stèles dans l'herbe, sentier et broussailles) ; "gos_eliander_rdc.jpg" (maison d'Eliander, rez-de-chaussée — 24×32 cases, de jour, au bord de la mer : grand hall à escalier en colimaçon, salle à manger, cuisine, salon, bureau, grande bibliothèque sur deux niveaux, terrasse, cour, plage) ; "gos_eliander_etage.jpg" (étage : chambres, salle de bain, mezzanine de la bibliothèque, balcon) ; "gos_eliander_toit.jpg" (la maison vue de dehors) ; "gos_mine_naine.jpg" (la mine naine — 40×30 cases, de jour : village fortifié au pied d'une falaise, enceinte de pierre avec tours et porte gardée, maisons, entrepôts, la taverne du Miner's Respite ; l'entrée de la mine dans la falaise est bloquée) ; "gos_kester.jpg" (la maroquinerie de Kester — 10×8 cases : une boutique remplie de peaux et de trophées, et un atelier de tannage à côté) ; "gos_winston.jpg" (la boutique de Winston — 11×8 cases : comptoir, arrière-boutique avec des cartes, chambre, réserve) ; "gos_porte_ville.jpg" (la porte de la ville — 40×30 cases, de jour : deux tours de garde rondes de part et d'autre de la route, reliées à des chemins de ronde de bois sur le vieux mur, un feu de camp, une charrette) ; "gos_guilde_marins_rdc.jpg" (la guilde des marins — 40×30 cases : salle commune, cuisine, dortoirs, salon avec piano) ; "gos_guilde_marins_etage.jpg" (l'étage de la guilde des marins : salle de réunion, chambres, dortoirs, balcon) ; "gos_poissonnerie_rdc.jpg" (les poissonneries — 30×40 cases : une halle de tri sur pilotis, des pontons, des barques, un bassin de déchargement) ; "gos_poissonnerie_etage.jpg" (le bureau des poissonneries, à l'étage) ; "gos_poissonnerie_toit.jpg" (les poissonneries vues de dehors (toits verts, pontons, quai)) ; "gos_guilde_charpentiers_rdc.jpg" (la guilde des charpentiers — 40×30 cases : une grande salle hexagonale et ses ailes, des ateliers, un entrepôt de bois, une scierie, une cour pavée) ; "gos_guilde_charpentiers_etage.jpg" (la galerie de la grande salle des charpentiers) ; "gos_guilde_charpentiers_toit.jpg" (la guilde des charpentiers vue de dehors (toits verts, moulin à vent, grand arbre)) ; "gos_pont_sharkfin.jpg" (le pont Sharkfin — 30×40 cases, de jour : une rue pavée bordée d'échoppes et de maisons à étage au-dessus de la rivière) ; "gos_pont_sharkfin_dessous.jpg" (sous le pont Sharkfin — sombre : les piles de pierre dans le courant, avec des cabanes éclairées par des lanternes et des escaliers qui montent au tablier) ; "gos_marche_vert.jpg" (le marché vert — 24×36 cases, de jour : un chemin de terre bordé d'étals, un long étal de légumes au centre, des charrettes) ; "gos_marche_hebdo.jpg" (le marché hebdomadaire — 30×40 cases, de jour : une place pavée autour du vieux puits, des tables communes, des étals, une promenade le long du port).

HEROES OF THE BORDERLANDS : "hob_goblin_trouble.jpg" (Goblin Trouble — 32×30 cases, murs : grotte souterraine, galeries de pierre entre de gros rochers, rivière souterraine à l'ouest, champignons luminescents bleus et verts, épaisses toiles d'araignée à l'est ; au centre, une salle creusée dans le roc sert de camp aux gobelins avec feu, couchages, four et établi. Aucune forêt ni ciel : c'est sous terre) ; "hob_caves_of_chaos.jpg" (Cavernes du Chaos — 128×90 cases, sombre, 40 portes).

SHADOW OF THE DRAGON QUEEN : "sdq_broken_silence.jpg" (Broken Silence — 32×20 cases, murs : carte du prélude « Broken Silence » uniquement, trois lieux en forêt sur la même image : en haut à gauche le campement des personnages autour d'un feu de camp, en bas à gauche la clairière du champ de bataille de la vision, à droite un temple en ruine percé par un arbre. Ce n'est PAS Vogler : le village de Vogler et les funérailles d'Ispin n'ont pas de carte, écris alors [CARTE: aucune]) ; "sdq_eye_in_the_sky.jpg" (Eye in the Sky — 32×20 cases, sombre, 16 portes : grande salle circulaire de pierre) ; "sdq_eye_in_the_sky_maze.jpg" (Eye in the Sky Maze — 32×20 cases, sombre, 16 portes : salle circulaire et labyrinthe lumineux) ; "sdq_scales_of_war.jpg" (Scales of War — 32×20 cases : route en forêt).

CALL OF THE NETHERDEEP : "cotn_ruins_of_sorrow.jpg" (Ruins of Sorrow — 30×32 cases : ruines dans une plaine désolée) ; "cotn_betrayers_rise_ground_floor.jpg" (Betrayers Rise Ground Floor — 30×65 cases, 39 portes) ; "cotn_betrayers_sanctum.jpg" (Betrayers Sanctum — 36×63 cases, sombre, 2 portes).

DON'T SAY VECNA : "dsv_cianta_l1_dark.jpg" (Cianta L1 Dark — 12×12 cases, sombre, 2 portes : tour flottante, rez-de-chaussée dans le noir) ; "dsv_cianta_l1_light.jpg" (Cianta L1 Light — 12×12 cases, 2 portes : tour flottante, rez-de-chaussée) ; "dsv_cianta_l2.jpg" (Cianta L2 — 26×18 cases, 11 portes : tour flottante, quartiers d'habitation) ; "dsv_cianta_l3.jpg" (Cianta L3 — 10×11 cases, 1 portes : tour flottante, laboratoire) ; "dsv_cianta_l4.jpg" (Cianta L4 — 12×13 cases, 1 portes : tour flottante, observatoire) ; "dsv_vecnas_sanctum.jpg" (Vecnas Sanctum — 8×18 cases, sombre, murs : sanctuaire de Vecna, nef en ruine).

DRAGONS OF STORMWRECK ISLE : "dsi_dragons_rest_lower.jpg" (Dragons Rest Lower — 50×16 cases, 8 portes) ; "dsi_dragons_rest_upper.jpg" (Dragons Rest Upper — 50×16 cases, 4 portes) ; "dsi_hot_springs_havoc.jpg" (Hot Springs Havoc — 32×20 cases : sources chaudes sur le rivage) ; "dsi_there_there_owlbear.jpg" (There There Owlbear — 32×20 cases : sous-bois dense) ; "dsi_kobold_renegades.jpg" (Kobold Renegades — 32×20 cases : lande rocailleuse) ; "dsi_seagrow_caves.jpg" (Seagrow Caves — 50×48 cases, sombre, murs) ; "dsi_the_wreck_of_the_compass_rose.jpg" (The Wreck of the Compass Rose — 30×48 cases, 4 portes) ; "dsi_clifftop_observatory.jpg" (Clifftop Observatory — 50×32 cases, murs).

ICEWIND DALE: RIME OF THE FROSTMAIDEN : "idrf_triglio.jpg" (Triglio — 22×16 cases, sombre, 11 portes : intérieur d'un grand bâtiment en bois) ; "idrf_black_swords_level_1.jpg" (Black Swords Level 1 — 44×32 cases, sombre, 23 portes) ; "idrf_black_swords_level_2.jpg" (Black Swords Level 2 — 44×32 cases, sombre, 20 portes) ; "idrf_black_swords_cistern.jpg" (Black Swords Cistern — 32×11 cases, sombre, 2 portes) ; "idrf_the_unseen_outpost.jpg" (The Unseen Outpost — 62×40 cases, sombre, 28 portes) ; "idrf_holed_up_frost_giant_ice_lodge.jpg" (Holed Up Frost Giant Ice Lodge — 64×44 cases, sombre, murs) ; "idrf_toil_and_trouble_cauldron_caves.jpg" (Toil and Trouble Cauldron Caves — 72×44 cases, sombre, murs) ; "idrf_town_hall_1st_floor.jpg" (Town Hall 1st Floor — 16×10 cases, sombre, 13 portes) ; "idrf_town_hall_2nd_floor.jpg" (Town Hall 2nd Floor — 16×10 cases, sombre, 9 portes) ; "idrf_town_hall_3rd_floor.jpg" (Town Hall 3rd Floor — 16×10 cases, sombre, 16 portes) ; "idrf_town_hall_dungeon.jpg" (Town Hall Dungeon — 16×10 cases, sombre, 10 portes) ; "idrf_the_mead_must_flow_lair.jpg" (The Mead Must Flow Lair — 36×26 cases, sombre, murs) ; "idrf_white_moose_elven_tomb.jpg" (White Moose Elven Tomb — 32×22 cases, sombre, 3 portes) ; "idrf_mountain_climb_frozen_cave.jpg" (Mountain Climb Frozen Cave — 16×22 cases, sombre, murs : flanc de montagne et grotte gelée) ; "idrf_a_beautiful_mine.jpg" (A Beautiful Mine — 32×22 cases, sombre, murs) ; "idrf_angajuks_bell.jpg" (Angajuks Bell — 16×22 cases, sombre, 5 portes) ; "idrf_black_cabin.jpg" (Black Cabin — 16×22 cases, sombre, 14 portes) ; "idrf_cackling_chasm.jpg" (Cackling Chasm — 16×22 cases, sombre, murs) ; "idrf_cave_of_the_berserkers.jpg" (Cave of the Berserkers — 32×44 cases, sombre, murs) ; "idrf_dark_duchess.jpg" (Dark Duchess — 32×22 cases, sombre, 14 portes) ; "idrf_id_ascendant_approach.jpg" (Id Ascendant Approach — 16×22 cases, sombre : plaine de glace) ; "idrf_id_ascendant_cargo_deck.jpg" (Id Ascendant Cargo Deck — 22×16 cases, sombre, 5 portes) ; "idrf_id_ascendant_battle_deck.jpg" (Id Ascendant Battle Deck — 16×11 cases, sombre, 2 portes) ; "idrf_id_ascendant_command_deck.jpg" (Id Ascendant Command Deck — 16×11 cases, sombre, 3 portes) ; "idrf_jarlmoot_ring_of_thrones.jpg" (Jarlmoot Ring of Thrones — 32×22 cases, sombre) ; "idrf_jarlmoot_vault.jpg" (Jarlmoot Vault — 32×22 cases, sombre, 5 portes) ; "idrf_karkolohk.jpg" (Karkolohk — 64×50 cases, sombre, 10 portes) ; "idrf_lost_spire_of_netheril_1_and_2.jpg" (Lost Spire of Netheril 1 and 2 — 16×22 cases, sombre, 12 portes) ; "idrf_lost_spire_of_netheril_3_and_4.jpg" (Lost Spire of Netheril 3 and 4 — 16×22 cases, sombre, 9 portes) ; "idrf_reghed_tribe_camp.jpg" (Reghed Tribe Camp — 32×44 cases, sombre : camp de tribu reghed dans la neige) ; "idrf_revels_end.jpg" (Revels End — 72×100 cases, sombre, 68 portes) ; "idrf_skytower_shelter.jpg" (Skytower Shelter — 32×44 cases, sombre, murs) ; "idrf_wyrmdoom_crag.jpg" (Wyrmdoom Crag — 32×44 cases, sombre, murs) ; "idrf_sunblight_command.jpg" (Sunblight Command — 50×29 cases, sombre, 37 portes) ; "idrf_sunblight_ice_gate.jpg" (Sunblight Ice Gate — 40×16 cases, sombre, 14 portes) ; "idrf_sunblight_forge.jpg" (Sunblight Forge — 80×38 cases, sombre, 63 portes) ; "idrf_grimskalle_entry.jpg" (Grimskalle Entry — 24×32 cases, sombre, 9 portes) ; "idrf_grimskalle_palace_and_battlement.jpg" (Grimskalle Palace and Battlement — 22×48 cases, sombre, murs) ; "idrf_grimskalle_dungeon.jpg" (Grimskalle Dungeon — 54×64 cases, sombre, 14 portes) ; "idrf_grimskalle_test_of_preservation.jpg" (Grimskalle Test of Preservation — 32×44 cases, sombre : camp enneigé de tentes) ; "idrf_caves_of_hunger.jpg" (Caves of Hunger — 82×112 cases, sombre, 3 portes) ; "idrf_spire_of_iriolarthas_entry_hall.jpg" (Spire of Iriolarthas Entry Hall — 22×40 cases, sombre, 10 portes) ; "idrf_spire_of_irolarthas_high_court.jpg" (Spire of Irolarthas High Court — 22×40 cases, sombre, 50 portes) ; "idrf_spire_of_iriolarthas_study.jpg" (Spire of Iriolarthas Study — 22×16 cases, sombre, murs).

KEYS FROM THE GOLDEN VAULT : "kgv_revels_end.jpg" (Revels End — 72×100 cases, sombre, 84 portes).

PHANDELVER AND BELOW: THE SHATTERED OBELISK : "pab_phandalin_town_centre.jpg" (Phandalin Town Centre — 120×120 cases, 151 portes).

QUESTS FROM THE INFINITE STAIRCASE : "qis_entrance_1_stage_curtain.jpg" (Entrance 1 Stage Curtain — 32×20 cases, sombre, 1 portes : entrée : scène de théâtre oubliée) ; "qis_entrance_2_lich_tomb.jpg" (Entrance 2 Lich Tomb — 32×20 cases, sombre, 2 portes : entrée : crypte d'une liche) ; "qis_entrance_3_giants_outhouse.jpg" (Entrance 3 Giants Outhouse — 32×20 cases, sombre, 1 portes : entrée : latrines d'un géant) ; "qis_entrance_4_mind_flayer_lab.jpg" (Entrance 4 Mind Flayer Lab — 32×20 cases, sombre, 2 portes : entrée : laboratoire d'un flagelleur mental) ; "qis_entrance_5_inventors_workshop.jpg" (Entrance 5 Inventors Workshop — 32×20 cases, sombre, 16 portes : entrée : atelier d'un inventeur) ; "qis_entrance_6_nobles_mansion.jpg" (Entrance 6 Nobles Mansion — 32×20 cases, sombre, 23 portes : entrée : manoir d'un noble) ; "qis_entrance_7_art_gallery.jpg" (Entrance 7 Art Gallery — 32×20 cases, sombre, 3 portes : entrée : galerie d'art) ; "qis_entrance_8_wizards_tower.jpg" (Entrance 8 Wizards Tower — 32×20 cases, sombre, 6 portes : entrée : tour d'un magicien) ; "qis_entrance_9_famous_tavern.jpg" (Entrance 9 Famous Tavern — 32×20 cases, sombre, 17 portes : entrée : taverne célèbre sous la neige) ; "qis_entrance_10_enchanted_forest.jpg" (Entrance 10 Enchanted Forest — 32×20 cases, sombre, 1 portes : entrée : forêt enchantée) ; "qis_encounters_0107_empyrean.jpg" (Encounters 01–07 Empyrean — 32×20 cases, sombre : escalier infini : palier de l'empyrée) ; "qis_encounters_0814_memory_web.jpg" (Encounters 08–14 Memory Web — 32×20 cases, sombre : escalier infini : toile de mémoire) ; "qis_encounters_1521_aarakocra.jpg" (Encounters 15–21 Aarakocra — 32×20 cases, sombre : escalier infini : aarakocras) ; "qis_encounters_2228_melvin.jpg" (Encounters 22–28 Melvin — 32×20 cases, sombre : escalier infini : campement de Melvin) ; "qis_encounters_2935_bearded_devils.jpg" (Encounters 29–35 Bearded Devils — 32×20 cases, sombre : escalier infini : diables barbus) ; "qis_encounters_3642_dwarf.jpg" (Encounters 36–42 Dwarf — 32×20 cases, sombre, 4 portes : escalier infini : salle de banquet) ; "qis_encounters_4349_deva.jpg" (Encounters 43–49 Deva — 32×20 cases, sombre : escalier infini : deva) ; "qis_encounters_5056_shadow_dragon.jpg" (Encounters 50–56 Shadow Dragon — 32×20 cases, sombre : escalier infini : rocher du dragon d'ombre) ; "qis_encounters_5763_githyanki.jpg" (Encounters 57–63 Githyanki — 32×20 cases, sombre : escalier infini : porte du Royaume lointain) ; "qis_encounters_6470_modrons.jpg" (Encounters 64–70 Modrons — 32×20 cases, sombre : escalier infini : modrons) ; "qis_encounters_7177_pall_of_gloom.jpg" (Encounters 71–77 Pall of Gloom — 32×20 cases, sombre : escalier infini : sphère de ténèbres) ; "qis_encounters_7884_mastiff.jpg" (Encounters 78–84 Mastiff — 32×20 cases, sombre : escalier infini : îlot herbeux) ; "qis_encounters_8591_merrow.jpg" (Encounters 85–91 Merrow — 32×20 cases, sombre : escalier infini : déluge du merrow) ; "qis_encounters_9298_gibberlings.jpg" (Encounters 92–98 Gibberlings — 32×20 cases, sombre : escalier infini : porte de l'Abysse) ; "qis_encounters_9900_staircase_of_light.jpg" (Encounters 99–00 Staircase of Light — 32×20 cases, sombre : escalier infini : escalier de lumière) ; "qis_censer_of_dreams.jpg" (Censer of Dreams — 64×40 cases, sombre, 71 portes : palais de Nafas, quatre niveaux).

SPELLJAMMER: ADVENTURES IN SPACE / ACADEMY : "sja_right_into_the_action.jpg" (Right into the Action — 32×20 cases, sombre : pont d'un navire spatial en combat) ; "sja_cadet_quarters.jpg" (Cadet Quarters — 20×16 cases, 7 portes : quartiers des cadets dans la roche) ; "sja_intruder_alert.jpg" (Intruder Alert — 20×16 cases, sombre, 4 portes : appartement d'un officier) ; "sja_test_of_mettle.jpg" (Test of Mettle — 60×32 cases : combat de vaisseaux près d'une planète) ; "sja_tyrant_trap.jpg" (Tyrant Trap — 80×80 cases, 5 portes : espace : vaisseau-tyrannœil et astéroïdes) ; "sja_spindle_cavern.jpg" (Spindle Cavern — 32×30 cases, sombre, murs : caverne dans un astéroïde) ; "sja_journey_interrupted.jpg" (Journey Interrupted — 32×30 cases : espace : astéroïde-tyrannœil) ; "sja_docked_hammerhead.jpg" (Docked Hammerhead — 40×48 cases, 26 portes : quai spatial et navires amarrés) ; "sja_cadet_quarters_2.jpg" (Cadet Quarters — 20×16 cases, 7 portes : quartiers des cadets saccagés) ; "sja_wildspace_01.jpg" (Wildspace-01 — 80×80 cases : espace sauvage : planète à anneaux) ; "sja_wildspace_02.jpg" (Wildspace-02 — 80×80 cases : espace sauvage : planète bleue) ; "sja_wildspace_03.jpg" (Wildspace-03 — 80×80 cases : espace sauvage : astéroïde isolé).

THE WILD BEYOND THE WITCHLIGHT : "wbw_archfey_library.jpg" (Archfey Library — 30×16 cases, sombre, 4 portes : bibliothèque féerique et étang) ; "wbw_downfall.jpg" (Downfall — 80×74 cases, 20 portes) ; "wbw_bavlornas_cottage.jpg" (Bavlornas Cottage — 30×32 cases, 33 portes) ; "wbw_loomlurch.jpg" (Loomlurch — 80×98 cases, 36 portes) ; "wbw_motherhorn.jpg" (Motherhorn — 78×99 cases, sombre, 38 portes) ; "wbw_palace_of_hearts_desire_lower.jpg" (Palace of Hearts Desire Lower — 65×108 cases, 281 portes) ; "wbw_palace_of_hearts_desire_upper.jpg" (Palace of Hearts Desire Upper — 65×108 cases, 158 portes) ; "wbw_palace_of_hearts_desire_upper_black_book.jpg" (Palace of Hearts Desire Upper Black Book — 65×108 cases, 1 portes) ; "wbw_palace_of_hearts_desire_upper_vault.jpg" (Palace of Hearts Desire Upper Vault — 65×108 cases, sombre, 1 portes).

DRAGON OF ICESPIRE PEAK, RÉGION DE PHANDALIN : "dip_axeholm_lower.jpg" (Axeholm, niveau inférieur — 47×42 cases, sombre, 26 portes) ; "dip_axeholm_upper.jpg" (Axeholm, niveau supérieur — 47×42 cases, sombre, 11 portes) ; "dip_butterskull_ranch.jpg" (Ranch Butterskull, rez-de-chaussée — 50×50 cases, 18 portes) ; "dip_butterskull_ranch_upper.jpg" (Ranch Butterskull, étage — 50×50 cases, 16 portes) ; "dip_circle_of_thunder.jpg" (Cercle du Tonnerre, grottes — 42×42 cases, sombre, murs) ; "dip_dragon_barrow.jpg" (Tertre du Dragon, sous terre — 30×27 cases, sombre, murs) ; "dip_icespire_hold.jpg" (Fort d'Icespire, rez-de-chaussée — 51×42 cases, 21 portes) ; "dip_icespire_hold_1st.jpg" (Fort d'Icespire, 1er étage — 51×42 cases, murs) ; "dip_icespire_hold_undercroft.jpg" (Fort d'Icespire, crypte — 18×21 cases, sombre, 3 portes) ; "dip_loggers_camp.jpg" (Camp des bûcherons — 66×42 cases, 7 portes) ; "dip_mountains_toe_gold_mine.jpg" (Mine d'or du Pied-de-la-Montagne — 66×40 cases, 6 portes) ; "dip_shrine_of_savras.jpg" (Sanctuaire de Savras — 54×42 cases, 8 portes) ; "dip_tower_of_storms.jpg" (Tour des Tempêtes — 66×42 cases, murs) ; "dip_umbrage_hill.jpg" (Colline d'Umbrage, moulin — 66×42 cases) ; "dip_woodland_manse.jpg" (Manoir des bois, rez-de-chaussée — 41×42 cases, 12 portes) ; "dip_woodland_manse_upper.jpg" (Manoir des bois, étage — 41×42 cases, 7 portes).

AUTRES LIEUX, TOUTES CAMPAGNES : "divers_desert_tomb.jpg" (Tombeau dans le désert — 42×42 cases, sombre, murs : tombeau souterrain sous le désert) ; "divers_ebondeath_mausoleum.jpg" (Mausolée d'Ebondeath — 78×45 cases, sombre, 12 portes : mausolée souterrain à la lueur spectrale) ; "divers_flying_islands_temple.jpg" (Temple sur des îles volantes — 40×40 cases, 19 portes : temple sur une île flottante).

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
PLACE CHAQUE PERSONNAGE LÀ OÙ IL EST, PAS LÀ OÙ IL REGARDE :
- Voir, apercevoir, scruter, observer ou entendre quelque chose « au loin » ne déplace personne : écris « reste ». Le [LIEUX] donne la distance de chaque salle : ce qui est à plus de 10 m n'est pas « sur place ».
- Un personnage ne va sur un lieu ou un objet que si ton récit dit qu'il s'y rend ; pour s'en approcher sans l'atteindre, écris vers=<lieu, objet ou pion>, m=<mètres> (une approche prudente : 6 à 9 m par tour).
- Quand les personnages font des choses différentes, place-les SÉPARÉMENT selon leur action et le décor : celui qui se glisse dans les fourrés va dans la zone des fourrés (ou vers elle), celui qui reste sur la piste à observer reste ; deux personnages ne partagent un endroit que s'ils restent ensemble.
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
