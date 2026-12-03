"""Extrait les sorts du SRD 5.1 en français (PDF officiel de Wizards of the Coast) et produit web/sorts.js.

Utilisation :  pip install pdfplumber
               python python/extraire_sorts.py SRD_CC_v5.1_FR.pdf

Le SRD 5.1 est distribué sous licence Creative Commons Attribution 4.0 International.
Mise en page du PDF : titres en Calibri 12, école en italique, libellés en gras, texte en Cambria.
On lit chaque colonne mot à mot avec sa police pour séparer titres, libellés et texte.
"""
import sys, os, re, json
import pdfplumber

ICI = os.path.dirname(os.path.abspath(__file__))
pdf = pdfplumber.open(sys.argv[1])

# ---------- 1. Flux de lignes typées, colonne par colonne ----------
flux = []          # (type, texte) ; type : titre, ecole, libelle, plushaut, texte
def type_mot(m):
    f = m["fontname"].split("+")[-1]
    if m["size"] >= 11.5 and "Calibri" in f: return "titre"
    if "Cambria-BoldItalic" in f: return "plushaut"
    if "Cambria-Bold" in f: return "libelle"
    if "Italic" in f: return "ecole"
    return "texte"
def regrouper(mots, tolerance=3):
    lignes = []
    for m in sorted(mots, key=lambda m: (round(m["top"]), m["x0"])):
        if lignes and abs(lignes[-1][0] - m["top"]) <= tolerance: lignes[-1][1].append(m)
        else: lignes.append([m["top"], [m]])
    return lignes
for num in range(100, 240):
    page = pdf.pages[num]
    w = page.width
    for x0, x1 in ((0, w / 2), (w / 2, w)):
        mots = [m for m in page.crop((x0, 0, x1, page.height)).extract_words(extra_attrs=["fontname", "size"], x_tolerance=1.5)
                if m["size"] >= 9 and m["top"] < 735]          # sans exposants (« 3e ») ni pied de page
        titres = [m for m in mots if type_mot(m) == "titre"]
        autres = [m for m in mots if type_mot(m) != "titre"]
        elements = []
        # Titres : regroupés entre eux ; un titre sur deux lignes (moins de 16 points d'écart) n'en fait qu'un
        for top, ms in regrouper(titres):
            texte = " ".join(m["text"] for m in sorted(ms, key=lambda m: m["x0"]))
            if elements and elements[-1][1] == "titre" and top - elements[-1][2] <= 16: elements[-1][3] += " " + texte; elements[-1][2] = top
            else: elements.append([top + 0.5, "titre", top, texte])     # après le texte de la même hauteur (fin du sort précédent)
        for top, ms in regrouper(autres):
            ms.sort(key=lambda m: m["x0"])
            groupes = []
            for m in ms:
                t = type_mot(m)
                if t == "plushaut": continue          # « À plus haut niveau. » en gras italique : retrouvé ensuite par sa phrase
                if groupes and groupes[-1][0] == t: groupes[-1][1].append(m["text"])
                else: groupes.append([t, [m["text"]]])
            for t, mots_ in groupes: elements.append([top + 0.01, t, top, " ".join(mots_)])
        for _, t, _, x in sorted(elements, key=lambda e: e[0]): flux.append((t, x))

# ---------- 2. Listes de sorts par classe ----------
listes, classe, niveau = {}, None, None
for t, x in flux:
    m = re.match(r"^Sorts (?:de |d’|d')(barde|clerc|druide|ensorceleur|magicien|occultiste|paladin|rôdeur)$", x)
    if m: classe = m.group(1); listes.setdefault(classe, {}); continue
    if x.startswith("Description des sorts"): break
    if classe and t == "titre":
        n = re.match(r"^(?:Sorts mineurs.*|(\d+)(?:er|e)? ?niveau)$", x)
        if n: niveau = int(n.group(1) or 0); continue
    if classe and niveau is not None and t in ("texte", "titre", "ecole") and not x.startswith("Interdit") and len(x) < 50:
        listes[classe].setdefault(niveau, []).append(x)

# ---------- 3. Description des sorts ----------
debut = next(i for i, (t, x) in enumerate(flux) if x.startswith("Description des sorts"))
sorts, cour = [], None
i = debut + 1
while i < len(flux):
    t, x = flux[i]
    if t == "titre":
        # titre (éventuellement sur deux lignes) suivi de l'école
        nom = x
        while i + 1 < len(flux) and flux[i + 1][0] == "titre": i += 1; nom += " " + flux[i][1]
        if i + 1 < len(flux) and flux[i + 1][0] == "ecole":
            cour = {"nom": nom.strip(), "ecole": flux[i + 1][1].strip(), "valeurs": [], "texte": []}
            sorts.append(cour); i += 2; continue
    if cour is not None:
        if t == "libelle": pass
        elif t == "plushaut" and "plus haut niveau" in x: cour["texte"].append("À plus haut niveau.")
        elif t == "ecole" and not cour["texte"] and len(cour["valeurs"]) < 3: cour["ecole"] += " " + x
        elif len(cour["texte"]) == 0 and not cour.get("fini_valeurs"):
            cour["valeurs"].append(x)
            v = cour["valeurs"]
            # temps, portée, composantes (une ou plusieurs lignes), durée
            if len(v) >= 4 and v[-1] and not v[-2].count("(") > v[-2].count(")") and any(re.match(r"^[VSM](,|\s|$)", x) for x in v[:-1]) and \
               re.match(r"^(instantanée|concentration|jusqu|\d+ |1 |24 |8 |10 |permanente|spéciale|une heure|1 round)", v[-1], re.I):
                cour["fini_valeurs"] = True
        else:
            cour["texte"].append(x)
    i += 1

def nettoyer(s):
    s = re.sub(r"(\w)- (\w)", r"\1\2", s)
    return re.sub(r"\s+", " ", s).strip()

PORTEE = re.compile(r"^(contact|personnelle|soi-même|vue|illimitée|spéciale|\d+(?:,\d+)? ?(?:m|km)\b)", re.I)
sortie = []
for s in sorts:
    v = [x.strip() for x in s["valeurs"] if x.strip()]
    if len(v) < 4: continue
    # temps (parfois sur plusieurs lignes : « 1 réaction, que vous jouez lorsque… »), portée, composantes, durée
    k = 1
    while k < len(v) - 2 and not PORTEE.match(v[k]): k += 1
    temps, portee = " ".join(v[:k]), v[k]
    reste = v[k + 1:]
    duree = reste[-1] if reste else ""
    composantes = " ".join(reste[:-1])
    if not re.match(r"^[VSM]\b", composantes) and re.search(r"\b[VSM](?:, [VSM])*\b", composantes):
        # morceaux de la phrase de réaction mal placés : on les remet dans le temps d'incantation
        m = re.search(r"\b([VSM](?:, [VSM])*(?: \(.*)?)$", composantes)
        temps += " " + composantes[:m.start()].strip(); composantes = m.group(1)
    ecole = nettoyer(s["ecole"])
    m = re.search(r"du (\d+)\s*(?:er|e)?\s*niveau", ecole)
    niveau = int(m.group(1)) if m else 0
    texte = nettoyer(" ".join(x for x in s["texte"] if x != "À plus haut niveau."))
    d = {"nom": s["nom"], "niveau": niveau, "ecole": re.sub(r"\s*du \d.*$|\s*\(rituel\)", "", re.sub(r"^Sort mineur d[’']", "", ecole)).strip().capitalize(),
         "rituel": "rituel" in ecole, "temps": nettoyer(temps), "portee": portee, "composantes": nettoyer(composantes), "duree": duree,
         "concentration": duree.lower().startswith("concentration"), "texte": texte}
    t = texte
    ph = re.search(r"Lorsque vous lancez ce sort (?:à l[’']aide d[’']|par )un emplacement[^.]*\.(?:[^.]*\.)?", t)
    if ph: d["plusHaut"] = ph.group(0)
    a = re.search(r"attaque de sort (au corps à corps|à distance)", t)
    if a: d["attaque"] = "contact" if "corps" in a.group(1) else "distance"
    sv = re.search(r"jet de sauvegarde (?:de |d’)(Force|Dextérité|Constitution|Intelligence|Sagesse|Charisme)", t)
    if sv: d["sauvegarde"] = sv.group(1)
    dg = re.search(r"(\d+d\d+(?:\s*\+\s*\d+)?)\s+dégâts\s+(?:de |d’)?([a-zéèêàçû]+)", t)
    if dg: d["degats"] = {"des": dg.group(1).replace(" ", ""), "type": dg.group(2)}
    if dg and re.search(r"la moitié", t): d["moitie"] = True
    so = re.search(r"récupère[^.]{0,60}?(\d+d\d+)", t)
    if so and "point" in t[so.start():so.start() + 80]: d["soins"] = {"des": so.group(1), "mod": "modificateur" in t[so.start():so.start() + 160]}
    up = ph and re.search(r"(\d+d\d+)[^.]*?(?:pour chaque|par) niveau d[’']emplacement", ph.group(0))
    if up: d["parNiveau"] = up.group(1)
    tm = re.search(r"augmentent de (\d+d\d+) lorsque vous atteignez le niveau 5", t)
    if tm: d["tourDeMagie"] = tm.group(1)
    sortie.append(d)

# Classes qui ont chaque sort
classes_de = {}
for c, nv in listes.items():
    for n, noms in nv.items():
        for x in noms: classes_de.setdefault(x.strip(), []).append(c)
for d in sortie:
    d["classes"] = classes_de.get(d["nom"], [])
sortie = [d for d in sortie if d["classes"]]          # pièges et objets magiques écartés : seuls les sorts ont des classes

print(len(sortie), "sorts ;", {c: sum(len(v) for v in nv.values()) for c, nv in listes.items()}, file=sys.stderr)
js = ("// Sorts du Document de Référence du Système 5.1 (SRD 5.1) en français, par Wizards of the Coast LLC.\n"
      "// Ce travail comprend la documentation tirée du SRD 5.1 par Wizards of the Coast LLC, disponible à l’adresse\n"
      "// https://dnd.wizards.com/fr/resources/systems-reference-document. Le SRD 5.1 est distribué en vertu de la licence\n"
      "// Creative Commons Attribution 4.0 International : https://creativecommons.org/licenses/by/4.0/legalcode.fr\n"
      "// Fichier généré à partir du PDF officiel (python/extraire_sorts.py).\n"
      "const SORTS_SRD = " + json.dumps(sortie, ensure_ascii=False, separators=(",", ":")) + ";\n")
open(os.path.join(ICI, "..", "web", "sorts.js"), "w", encoding="utf-8").write(js)
