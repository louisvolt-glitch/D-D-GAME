"""Ajoute à chaque script et feuille de style de index.html un numéro tiré de son contenu
(web/combat.js?v=3fa2c1d0). Quand un fichier change, son numéro change : la TV recharge alors
ce fichier au lieu de garder l'ancien en cache. Les fichiers inchangés gardent leur numéro
et restent en cache (chargement plus rapide).

À relancer après chaque modification d'un fichier du dossier web/ :
    python python/versionner_scripts.py
"""
import hashlib, os, re

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
chemin = os.path.join(RACINE, "index.html")
html = open(chemin, encoding="utf-8").read()


def numero(m):
    attr, fichier = m.group(1), m.group(2)
    local = os.path.join(RACINE, *fichier.split("/"))
    if not os.path.isfile(local):
        return m.group(0)
    v = hashlib.sha256(open(local, "rb").read()).hexdigest()[:8]
    return f'{attr}="{fichier}?v={v}"'


nouveau = re.sub(r'(src|href)="(web/[^"?]+\.(?:js|css))(?:\?v=[0-9a-f]+)?"', numero, html)
if nouveau != html:
    open(chemin, "w", encoding="utf-8", newline="\n").write(nouveau)
    print("index.html : numéros de version des scripts mis à jour.")
else:
    print("index.html : rien à changer.")
