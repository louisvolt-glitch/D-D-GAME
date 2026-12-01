"""
Table de jeu pour Google TV.

Lance ce serveur sur ton PC :   python python/serveur_tv.py  (ou lancer_tv.bat)
Puis, sur la Google TV, ouvre un navigateur à l'adresse affichée
(ex. http://192.168.1.42:5000) et parle avec le micro de la manette.

Commandes vocales reconnues (en plus des actions libres) :
  « nouvelle campagne »                → 3 chapitres proposés
  « option deux » / « choix 2 »        → choisit une option affichée
  « lance un d20 plus 5 », « jet 2d6 » → lance les dés
  « répète »                           → rejoue la dernière narration
  tout le reste                        → action envoyée au MJ (comme !continuer)
"""
import os
import re
import glob
import socket
import threading
import uuid

from flask import Flask, jsonify, request, send_from_directory, abort

import moteur_mj as mj

app = Flask(__name__)
MEDIA_DIR = os.path.join(mj.LOCAL_DIR, "tv_media")
os.makedirs(MEDIA_DIR, exist_ok=True)

ETAT = {
    "etat_combat": "Aucun combat en cours.",
    "options_scenes": {},      # options de la nouvelle campagne en attente
    "dernier": None,           # dernière réponse renvoyée à la TV
}
VERROU = threading.Lock()      # un seul tour de MJ à la fois

NOMBRES = {"un": 1, "une": 1, "deux": 2, "trois": 3, "quatre": 4, "cinq": 5, "six": 6,
           "sept": 7, "huit": 8, "neuf": 9, "dix": 10, "onze": 11, "douze": 12,
           "vingt": 20, "cent": 100}


def normaliser(texte):
    t = texte.lower().strip()
    for mot, val in NOMBRES.items():
        t = re.sub(rf"\b{mot}\b", str(val), t)
    return t


def interpreter_des(t):
    """'lance 2 d6 plus 3' / 'jet 1d20+5' / 'dé 20' → (nb, faces, mod) ou None."""
    if not re.search(r"\b(lance|lancer|jet|jette|roule|dé|dés|d\d)", t):
        return None
    m = re.search(r"(\d*)\s*(?:d|dé|dés|de)\s*(\d+)\s*(?:(\+|plus|-|moins)\s*(\d+))?", t)
    if not m:
        return None
    nb = int(m.group(1)) if m.group(1) else 1
    faces = int(m.group(2))
    mod = int(m.group(4)) if m.group(4) else 0
    if m.group(3) in ("-", "moins"):
        mod = -mod
    if faces not in (4, 6, 8, 10, 12, 20, 100) or not 1 <= nb <= 20:
        return None
    return nb, faces, mod


def interpreter_option(t):
    m = re.search(r"\b(?:option|choix|choisis|choisir|numéro)\s*(?:l'|la |le |n°)?\s*(?:option\s*)?([1-3])\b", t)
    return int(m.group(1)) if m else None


def publier_media(res):
    """Copie l'audio et la carte dans tv_media/ avec un nom unique, renvoie les URL."""
    for vieux in sorted(glob.glob(os.path.join(MEDIA_DIR, "*")), key=os.path.getmtime)[:-20]:
        try: os.remove(vieux)
        except OSError: pass
    jeton = uuid.uuid4().hex[:10]
    audio_url = carte_url = None
    if res.get("audio_path"):
        audio_url = f"/media/{jeton}.mp3"
    if res.get("carte"):
        nom = f"{jeton}.jpg"
        with open(os.path.join(MEDIA_DIR, nom), "wb") as f:
            f.write(res["carte"].getvalue())
        carte_url = f"/media/{nom}"
    return audio_url, carte_url


def tour(prompt, action, auteur="Table"):
    jeton_audio = os.path.join(MEDIA_DIR, f"{uuid.uuid4().hex[:10]}.mp3")
    res = mj.jouer_tour(prompt, action, auteur, "complet", ETAT["etat_combat"], audio_path=jeton_audio)
    ETAT["etat_combat"] = res["etat_combat"]
    _, carte_url = publier_media(res)
    audio_url = f"/media/{os.path.basename(res['audio_path'])}" if res.get("audio_path") else None
    return {
        "type": "narration",
        "segments": [{"role": r, "texte": t} for r, t in mj.segments_voix(res["texte_affiche"])],
        "audio": audio_url, "carte": carte_url,
        "notifications": [re.sub(r"\*", "", n) for n in res["notifications"]],
        "options": [],
    }


def traiter(commande):
    t = normaliser(commande)

    if re.search(r"\b(répète|repete|répéter|encore une fois)\b", t) and ETAT["dernier"]:
        return ETAT["dernier"]

    des = interpreter_des(t)
    if des:
        nb, faces, mod = des
        total, lancers = mj.lancer_des(nb, faces, mod)
        detail = f"Dés : {lancers}" + (f", modificateur {mod:+d}" if mod else "")
        return {"type": "des", "titre": f"{nb}d{faces}{mod:+d}" if mod else f"{nb}d{faces}",
                "total": total, "detail": detail}

    if "nouvelle campagne" in t or "nouvelle aventure" in t:
        texte = mj.demander_ia(mj.prompt_nouvelle_campagne())
        ETAT["options_scenes"] = mj.decouper_options_chapitres(texte)
        return {"type": "choix",
                "segments": [{"role": "narrateur", "texte": "Choisissez votre chapitre : dites « option un », « option deux » ou « option trois »."}],
                "options": [re.sub(r"\[/?[^\]]+\]", "", ETAT["options_scenes"][k]).strip()
                            for k in sorted(ETAT["options_scenes"])],
                "audio": None, "carte": None, "notifications": []}

    num = interpreter_option(t)
    if num and ETAT["options_scenes"]:
        contenu = ETAT["options_scenes"].get(num, f"Option {num}")
        ETAT["options_scenes"] = {}
        prompt = (f"{mj.PROMPT_BASE}\n\nLe groupe a choisi l'Option {num} pour la scène d'introduction :\n{contenu}")
        return tour(prompt, f"Lancement Scène {num}")

    return tour(mj.prompt_continuer(commande), commande)


@app.route("/")
def accueil():
    return send_from_directory(mj.DOSSIER_SCRIPT, "table_tv.html")


@app.route("/media/<nom>")
def media(nom):
    if not re.fullmatch(r"[0-9a-f]{10}\.(mp3|jpg)", nom):
        abort(404)
    return send_from_directory(MEDIA_DIR, nom)


@app.post("/api/commande")
def api_commande():
    texte = (request.get_json(silent=True) or {}).get("texte", "").strip()
    if not texte:
        return jsonify({"type": "erreur", "message": "Je n'ai rien entendu."}), 400
    if not VERROU.acquire(blocking=False):
        return jsonify({"type": "erreur", "message": "Le MJ parle encore, patience…"}), 429
    try:
        rep = traiter(texte)
        if rep.get("type") in ("narration", "choix"):
            ETAT["dernier"] = rep
        rep["entendu"] = texte
        return jsonify(rep)
    except Exception as e:
        print(f"[ERREUR] {e}")
        return jsonify({"type": "erreur", "message": f"Erreur : {e}"}), 500
    finally:
        VERROU.release()


def ip_locale():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    print("\n=== Table D&D prête ===")
    print(f"Sur la Google TV, ouvre le navigateur à : http://{ip_locale()}:{port}\n")
    app.run(host="0.0.0.0", port=port, threaded=True)
