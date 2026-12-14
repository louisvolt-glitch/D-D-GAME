"""
Régénère constantes.js (utilisé par la version HTML / GitHub Pages)
à partir des prompts et listes de moteur_mj.py.

À relancer après chaque modification des prompts, cartes, voix ou sons :
    python python/generer_constantes_js.py
"""
import json
import os
import moteur_mj as mj

donnees = {
    "CARTES_DISPONIBLES": mj.CARTES_DISPONIBLES,
    "VOIX_CONFIG": mj.VOIX_CONFIG,
    "VOIX_DEFAUT": mj.VOIX_DEFAUT,
    "AMBIANCES_CONFIG": mj.AMBIANCES_CONFIG,
    "AMBIANCE_DEFAUT": mj.AMBIANCE_DEFAUT,
    "AMBIANCE_COMBAT": mj.AMBIANCE_COMBAT,
    "AMBIANCES_DECORS": mj.AMBIANCES_DECORS,
    "AMBIANCES_MJ": mj.AMBIANCES_MJ,
    "SFX_CONTEXTUELS": mj.SFX_CONTEXTUELS,
    "PROMPT_BASE": mj.PROMPT_BASE,
    "PROMPT_CHAPITRES": mj.PROMPT_CHAPITRES,
    "GEMINI_MODEL_DEFAUT": "gemini-3.6-flash",
    "GEMINI_IMAGE_DEFAUT": "gemini-nano-banana-2.1",
    "DECORS_GENERIQUES": mj.DECORS_GENERIQUES,
    "DECORS_LIEUX": mj.DECORS_LIEUX,
}

lignes = ["// Fichier généré par generer_constantes_js.py — ne pas modifier à la main.", "const MJ = {"]
for cle, val in donnees.items():
    lignes.append(f"  {cle}: {json.dumps(val, ensure_ascii=False)},")
lignes.append("};")

chemin = os.path.join(mj.RACINE, "web", "constantes.js")
with open(chemin, "w", encoding="utf-8") as f:
    f.write("\n".join(lignes) + "\n")
print(f"constantes.js écrit ({os.path.getsize(chemin)} octets)")
