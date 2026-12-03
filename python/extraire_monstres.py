"""Extrait les profils de monstres du SRD 5.1 en français (PDF officiel de Wizards of the Coast)
et produit web/monstres.js.

Utilisation :  pip install pdfplumber
               python python/extraire_monstres.py SRD_CC_v5.1_FR.pdf

Le SRD 5.1 est distribué sous licence Creative Commons Attribution 4.0 International.
Les fiches sont en police Calibri, le texte d'ambiance en Cambria : on ne garde que le Calibri,
colonne par colonne, puis on découpe les fiches (nom, « … de taille X », Classe d'armure…).
"""
import sys, os
ICI = os.path.dirname(os.path.abspath(__file__))

import pdfplumber, json, re
pdf = pdfplumber.open(sys.argv[1])
out = []
for i, page in enumerate(pdf.pages):
    w, h = page.width, page.height
    for x0, x1 in ((0, w/2), (w/2, w)):
        t = page.crop((x0, 0, x1, h)).filter(lambda o: o.get("object_type") != "char" or "Cambria" not in o.get("fontname", "")).extract_text(x_tolerance=1.5, y_tolerance=3) or ""
        out.append(f"=====PAGE {i+1} {'G' if x0 == 0 else 'D'}\n{t}")
TEXTE = "\n".join(out)


src = TEXTE.split('\n')
# Nettoyage : marqueurs de page, pieds de page
lignes = []
saut = False
for l in src:
    l = l.rstrip()
    if l.startswith('=====PAGE'): continue
    if l.startswith('Interdit à la revente'): saut = True; continue
    if saut and l.startswith('ce document pour'): saut = False; continue
    saut = False
    if re.match(r'^Document de Référence du Système 5\.1 \d+$', l): continue
    if not l.strip(): continue
    lignes.append(l.replace('’', '’').replace(' term e', ' terme'))

TYPE = re.compile(r'(?i)^((?:Aberration|Bête|Céleste|Artificiel|Dragon|Élémentaire|Fée|Fiélon|Géant|Humanoïde|Monstruosité|Mort-vivant|Plante|Vase|Nuée)\b.*?) de taille (TP|P|M|G|TG|Gig)\b(.*)$')
CHAMPS = ['Classe d’armure', 'Points de vie', 'Vitesse', 'Jets de sauvegarde', 'Compétences', 'Vulnérabilités', 'Résistances',
          'Immunités (dégâts)', 'Immunités (états)', 'Immunités', 'Sens', 'Langues', 'Facteur de puissance']
CARACS = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA']
SECTIONS = {'Actions': 'actions', 'Réactions': 'reactions', 'Actions légendaires': 'legendaires'}

debuts = [i for i in range(len(lignes) - 1) if TYPE.match(lignes[i + 1]) and len(lignes[i]) < 60 and not re.search(r'[.:]', lignes[i]) and lignes[i][:1].isupper() and lignes[i].strip() not in SECTIONS]

def nombre(t):
    t = t.replace('−', '-').replace('–', '-').strip()
    if '/' in t: a, b = t.split('/'); return int(a) / int(b)
    return int(t)

def degats(texte):
    res = []
    for m in re.finditer(r'(\d+)\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)\)\s*dégâts?\s+(?:de\s+|d’)?([a-zéèêàçûô]+)', texte):
        res.append({'moyenne': int(m.group(1)), 'des': m.group(2).replace(' ', '').replace('−', '-').replace('–', '-'), 'type': m.group(3)})
    if not res:
        m = re.search(r'Touché\s*:\s*(\d+)\s*dégâts?\s+(?:de\s+|d’)?([a-zéèêàçûô]+)', texte)
        if m: res.append({'moyenne': int(m.group(1)), 'des': m.group(1), 'type': m.group(2)})
    return res

def entrees(bloc):
    """Découpe en paragraphes « Nom. Texte… »"""
    out = []
    for l in bloc:
        m = re.match(r'^([A-ZÀ-ÝŒ][^.:,]{0,60}?(?:\s\([^)]*\))?)\.\s+(.*)$', l)
        if m and len(m.group(1).split()) <= 8 and (not out or out[-1]['texte'].endswith(('.', ')', '»'))):
            out.append({'nom': m.group(1).strip(), 'texte': m.group(2).strip()})
        elif out:
            t = out[-1]['texte']
            out[-1]['texte'] = (t[:-1] + l) if t.endswith('-') and not t.endswith(' -') else (t + ' ' + l)
        else:
            out.append({'nom': '', 'texte': l})
    for e in out:
        # Nom coupé sur deux lignes : « Attaques multiples (forme humanoïde ou hybride / uniquement). Le loup-garou… »
        if not e['nom']:
            m = re.match(r'^([A-ZÀ-ÝŒ][^.:]{0,80}?\([^)]*\))\.\s+(.*)$', e['texte'])
            if m: e['nom'], e['texte'] = m.group(1).strip(), m.group(2).strip()
        m = re.search(r'Attaque (d’arme|de sort) (au corps à corps ou à distance|au corps à corps|à distance)\s*:\s*\+\s*(\d+) pour toucher', e['texte'])
        if m:
            e['attaque'] = {'type': m.group(2), 'bonus': int(m.group(3)), 'degats': degats(e['texte'])}
    return out

monstres = []
for k, i in enumerate(debuts):
    fin = debuts[k + 1] if k + 1 < len(debuts) else len(lignes)
    # Un titre de groupe (« Golems ») juste avant le monstre suivant n'appartient pas à celui-ci
    if k + 1 < len(debuts) and fin - 1 > i + 2 and not TYPE.match(lignes[fin - 1]) and not re.search(r'[.:,;)]$', lignes[fin - 1]) and len(lignes[fin - 1]) < 40 and not lignes[fin - 1][0].islower():
        fin -= 1
    b = lignes[i:fin]
    if len(b) < 4: continue
    m = {'nom': b[0].strip()}
    j = 1
    typ = b[j]; j += 1
    while j < len(b) and not b[j].startswith('Classe d’armure'):
        typ += ' ' + b[j]; j += 1
    m['type'] = typ
    champs = {}
    courant = None
    while j < len(b):
        l = b[j]
        if l.startswith('FOR DEX CON'):
            vals = re.findall(r'(\d+)\s*\([+−–-]?\d+\)', b[j + 1])
            k2 = j + 2
            while len(vals) < 6 and k2 < len(b):
                vals += re.findall(r'(\d+)\s*\([+−–-]?\d+\)', b[k2]); k2 += 1
            m['caracs'] = dict(zip(CARACS, map(int, vals[:6])))
            j = k2; courant = None; continue
        champ = next((c for c in CHAMPS if l.startswith(c + ' ') or l == c), None)
        if champ:
            courant = champ; champs[champ] = l[len(champ):].strip(); j += 1
            if champ == 'Facteur de puissance':
                # la ligne peut se poursuivre (rare)
                pass
            continue
        if courant and courant != 'Facteur de puissance' and l.strip() not in SECTIONS and not re.match(r'^[A-ZÀ-ÝŒ][^.:,]{0,60}?(?:\s\([^)]*\))?\.\s', l):
            champs[courant] += ' ' + l; j += 1; continue
        break
    reste = b[j:]
    # sections
    parties = {'traits': []}; sec = 'traits'
    for l in reste:
        if l.strip() in SECTIONS: sec = SECTIONS[l.strip()]; parties.setdefault(sec, []); continue
        parties.setdefault(sec, []).append(l)
    ca = champs.get('Classe d’armure', '')
    mca = re.match(r'(\d+)\s*(\((.*)\))?', ca)
    m['ca'] = int(mca.group(1)) if mca else None
    if mca and mca.group(3): m['caDetail'] = mca.group(3)
    pv = champs.get('Points de vie', '')
    mpv = re.match(r'(\d+)\s*\(([^)]*)\)', pv)
    m['pv'] = int(mpv.group(1)) if mpv else (int(re.match(r'\d+', pv).group()) if re.match(r'\d+', pv) else None)
    if mpv: m['pvDes'] = mpv.group(2).replace(' ', '').replace('−', '-')
    m['vitesse'] = champs.get('Vitesse', '')
    fp = champs.get('Facteur de puissance', '')
    mfp = re.match(r'([\d/]+)\s*\(([\d\s  ]+)PX\)', fp)
    if mfp: m['fp'] = mfp.group(1); m['px'] = int(re.sub(r'\D', '', mfp.group(2)))
    for c, cle in [('Jets de sauvegarde', 'sauvegardes'), ('Compétences', 'competences'), ('Vulnérabilités', 'vulnerabilites'), ('Résistances', 'resistances'),
                   ('Immunités (dégâts)', 'immunites'), ('Immunités', 'immunites'), ('Immunités (états)', 'immunitesEtats'), ('Sens', 'sens'), ('Langues', 'langues')]:
        if c in champs: m[cle] = champs[c].strip()
    if 'Résistances' in champs: m['resistances'] = re.sub(r'^\(dégâts\)\s*', '', m['resistances'])
    if 'Vulnérabilités' in champs: m['vulnerabilites'] = re.sub(r'^\(dégâts\)\s*', '', m['vulnerabilites'])
    for sec, ls in parties.items():
        if ls: m[sec] = entrees(ls)
    monstres.append(m)

# Contrôles
ok = [x for x in monstres if x.get('ca') and x.get('pv') and x.get('caracs') and len(x['caracs']) == 6 and x.get('fp')]
mauvais = [x['nom'] for x in monstres if x not in ok]
print(len(monstres), 'blocs,', len(ok), 'complets ; incomplets :', mauvais[:30], file=sys.stderr)


# Nettoyage final et écriture de web/monstres.js
vus, sortie = set(), []
for x in ok:
    if x['nom'] in vus: continue
    vus.add(x['nom'])
    for s_ in ('traits', 'actions', 'reactions', 'legendaires'):
        for e in x.get(s_, []):
            e['texte'] = re.sub(r'\s*Monstres \([A-Z]\)\s*', ' ', re.split(r'\s+Annexe\s', e['texte'])[0]).strip()
    sortie.append(x)
sortie.sort(key=lambda x: x['nom'].lower().replace('é', 'e').replace('É', 'E').replace('â', 'a').replace('Â', 'A'))
js = ('// Monstres du Document de Référence du Système 5.1 (SRD 5.1) en français, par Wizards of the Coast LLC.\n'
      '// Ce travail comprend la documentation tirée du SRD 5.1 par Wizards of the Coast LLC, disponible à l’adresse\n'
      '// https://dnd.wizards.com/fr/resources/systems-reference-document. Le SRD 5.1 est distribué en vertu de la licence\n'
      '// Creative Commons Attribution 4.0 International : https://creativecommons.org/licenses/by/4.0/legalcode.fr\n'
      '// Fichier généré à partir du PDF officiel (python/extraire_monstres.py).\n'
      'const MONSTRES = ' + json.dumps(sortie, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(ICI, '..', 'web', 'monstres.js'), 'w', encoding='utf-8').write(js)
print(len(sortie), 'monstres écrits dans web/monstres.js')
