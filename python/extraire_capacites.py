"""Extrait les capacités de classe du SRD 5.1 en français (PDF officiel de Wizards of the Coast) et produit web/capacites.js.

Utilisation :  pip install pdfplumber
               python python/extraire_capacites.py SRD_CC_v5.1_FR.pdf

Le SRD 5.1 est distribué sous licence Creative Commons Attribution 4.0 International.
Mise en page : classe en Calibri 26, sections en 18, capacités en 14, sous-classe en 14 puis ses capacités en 12,
texte en Cambria, tableaux en Calibri 9 (ignorés).
"""
import sys, os, re, json
import pdfplumber

ICI = os.path.dirname(os.path.abspath(__file__))
pdf = pdfplumber.open(sys.argv[1])
CLASSES = {"Barbare": "barbare", "Barde": "barde", "Clerc": "clerc", "Druide": "druide", "Ensorceleur": "ensorceleur", "Guerrier": "guerrier",
           "Magicien": "magicien", "Moine": "moine", "Occultiste": "occultiste", "Paladin": "paladin", "Rôdeur": "rodeur", "Roublard": "roublard"}
SOUS_CLASSES = {"Voie du berserker", "Collège du Savoir", "Domaine de la Vie", "Cercle de la Terre", "Lignée draconique", "Champion",
                "École de l’Évocation", "Voie de la Paume", "Le Fiélon", "Serment de Dévotion", "Chasseur", "Voleur"}
IGNORER = {"Points de vie", "Maîtrises", "Équipement", "Amélioration de caractéristique", "Sorts"}

def type_mot(m):
    f, t = m["fontname"].split("+")[-1], m["size"]
    if "Calibri" in f and t >= 25: return "classe"
    if "Calibri" in f and t >= 17: return "section"
    if "Calibri" in f and t >= 13.5: return "capacite"
    if "Calibri" in f and t >= 11.5 and "Bold" not in f: return "sous"
    if "Cambria" in f: return "texte"
    return None                                   # tableaux, pieds de page

flux = []
for num in range(8, 59):
    page = pdf.pages[num]
    w = page.width
    for x0, x1 in ((0, w / 2), (w / 2, w)):
        mots = [m for m in page.crop((x0, 0, x1, page.height)).extract_words(extra_attrs=["fontname", "size"], x_tolerance=1.5)
                if m["top"] < 735 and type_mot(m)]
        elements = []
        lignes = []
        for m in sorted(mots, key=lambda m: (round(m["top"]), m["x0"])):
            t = type_mot(m)
            if lignes and abs(lignes[-1][0] - m["top"]) <= 3 and lignes[-1][1] == t: lignes[-1][2].append(m["text"])
            else: lignes.append([m["top"], t, [m["text"]]])
        # titres après le texte de la même hauteur
        for top, t, ms in sorted(lignes, key=lambda l: l[0] + (0.5 if l[1] != "texte" else 0)):
            flux.append((t, " ".join(ms)))

donnees, classe, sous, cour, section = {}, None, None, None, None
for t, x in flux:
    if t == "classe":
        classe = CLASSES.get(x.strip()); sous = None; cour = None; section = None
        if classe: donnees[classe] = {"capacites": [], "sousClasse": None}
        continue
    if not classe: continue
    if t == "section": section = x.strip(); cour = None; continue
    # Titre sur deux lignes : la deuxième ligne complète le titre qui n'a pas encore de texte
    if t in ("capacite", "sous") and cour is not None and not cour["texte"] and cour.get("type") == t:
        cour["nom"] += " " + x.strip(); continue
    if t == "capacite":
        nom = x.strip()
        if nom in SOUS_CLASSES:
            sous = {"nom": nom, "capacites": []}; donnees[classe]["sousClasse"] = sous; cour = None; continue
        if section and section.startswith("Manifestations occultes"): cour = None; continue
        cour = {"nom": nom, "texte": [], "type": t}
        if nom not in IGNORER and not sous: donnees[classe]["capacites"].append(cour)
        continue
    if t == "sous" and sous:
        cour = {"nom": x.strip(), "texte": [], "type": t}; sous["capacites"].append(cour); continue
    if t == "texte" and cour is not None: cour["texte"].append(x)

def recoller(liste):
    """Un texte qui commence en minuscule est la fin de la capacité précédente : on la lui rend"""
    for c in liste: c["t"] = re.sub(r"\s+", " ", re.sub(r"(\w)- (\w)", r"\1\2", " ".join(c["texte"]))).strip()
    for a, b in zip(liste, liste[1:]):
        # Début en minuscule, ou texte précédent coupé au milieu d'une phrase : la première phrase revient au précédent
        if b["t"][:1].islower() or (a["t"] and not re.search(r"[.!?»)]$", a["t"])):
            m = re.match(r"^(.*?[.!?])\s+(?=[A-ZÀ-ÝŒ])", b["t"])
            if m: a["t"] += " " + m.group(1); b["t"] = b["t"][m.end():]
    # Début orphelin du tout premier texte (fin d'une section précédente) : on l'enlève
    if liste and liste[0]["t"][:1].islower():
        m = re.match(r"^(.*?[.!?])\s+(?=[A-ZÀ-ÝŒ])", liste[0]["t"])
        if m: liste[0]["t"] = liste[0]["t"][m.end():]
    return liste
# Niveaux que la première phrase ne donne pas correctement (vérifiés dans le SRD)
NIVEAUX_CORRIGES = {("barde", "Collège bardique"): 3, ("paladin", "Aura de courage"): 10, ("druide", "Sorts de cercle"): 3}
def finir(c):
    texte = c["t"]
    debut = texte[:220]
    m = re.search(r"niveau (\d+)", debut)
    niveau = NIVEAUX_CORRIGES.get((c.get("classe"), c["nom"]), int(m.group(1)) if m else 1)
    return {"nom": c["nom"], "niveau": niveau, "texte": texte}

sortie = {}
for k, d in donnees.items():
    base = recoller([c for c in d["capacites"] if c["texte"]])
    for c in base + (d["sousClasse"]["capacites"] if d["sousClasse"] else []): c["classe"] = k
    sc = recoller([c for c in d["sousClasse"]["capacites"] if c["texte"]]) if d["sousClasse"] else []
    sortie[k] = {"capacites": [finir(c) for c in base],
                 "sousClasse": {"nom": d["sousClasse"]["nom"], "capacites": [finir(c) for c in sc]} if d["sousClasse"] else None}
for k, d in sortie.items():
    print(k, len(d["capacites"]), d["sousClasse"]["nom"] if d["sousClasse"] else "-", len(d["sousClasse"]["capacites"]) if d["sousClasse"] else 0, file=sys.stderr)
js = ("// Capacités de classe du Document de Référence du Système 5.1 (SRD 5.1) en français, par Wizards of the Coast LLC.\n"
      "// Ce travail comprend la documentation tirée du SRD 5.1 par Wizards of the Coast LLC, disponible à l’adresse\n"
      "// https://dnd.wizards.com/fr/resources/systems-reference-document. Le SRD 5.1 est distribué en vertu de la licence\n"
      "// Creative Commons Attribution 4.0 International : https://creativecommons.org/licenses/by/4.0/legalcode.fr\n"
      "// Fichier généré à partir du PDF officiel (python/extraire_capacites.py).\n"
      "const CAPACITES_SRD = " + json.dumps(sortie, ensure_ascii=False, separators=(",", ":")) + ";\n")
open(os.path.join(ICI, "..", "web", "capacites.js"), "w", encoding="utf-8").write(js)
