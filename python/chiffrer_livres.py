"""
Chiffre les livres d'aventure (dossier livres/, jamais publié) pour que l'application les charge toute seule,
sans import sur la TV.
Les bestiaires .csv du même dossier (profils de monstres hors SRD) sont chiffrés de la même façon.

Chaque livre .md est compressé puis chiffré (AES-256-GCM) avec une clé tirée de TA clé Gemini (fichier .env).
Seuls les fichiers chiffrés assets/livres/*.bin et la liste assets/livres/index.json vont sur GitHub :
sans ta clé Gemini, personne ne peut les lire. La TV, qui connaît la même clé Gemini, les déchiffre.

À relancer après avoir ajouté ou retiré un livre, ou changé de clé Gemini :
    python python/chiffrer_livres.py
"""
import gzip, hashlib, json, os, re, sys, unicodedata
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(RACINE, "livres")
SORTIE = os.path.join(RACINE, "assets", "livres")
ITERATIONS = 200_000


def cle_gemini():
    if len(sys.argv) > 1:
        return sys.argv[1]
    try:
        from dotenv import load_dotenv
        load_dotenv(os.path.join(RACINE, ".env"))
    except ImportError:
        pass
    return os.getenv("GEMINI_API_KEY", "")


def nettoyer(v):
    # Même nettoyage que l'application (Reglages.nettoyer) : « CLE = valeur », guillemets, espaces
    v = re.sub(r'^[A-Z_ ]+=\s*', "", v or "")
    return re.sub(r"[\"'\s]", "", v)


def titre_de(nom):
    t = re.sub(r"\.(md|markdown|txt|csv)$", "", nom, flags=re.I)
    t = re.sub(r"^[0-9a-f]{8}-", "", t, flags=re.I)
    return re.sub(r"\s+", " ", t.replace("_", " ")).strip()


def main():
    cle = nettoyer(cle_gemini())
    if not cle:
        sys.exit("Clé Gemini introuvable : mets GEMINI_API_KEY=... dans le fichier .env (ou passe-la en argument).")
    if not os.path.isdir(SOURCE):
        sys.exit(f"Dossier introuvable : {SOURCE}")
    os.makedirs(SORTIE, exist_ok=True)
    index, gardes = [], set()
    for nom in sorted(os.listdir(SOURCE)):
        if not nom.lower().endswith((".md", ".markdown", ".txt", ".csv")):
            continue
        brut = open(os.path.join(SOURCE, nom), "rb").read()
        bestiaire = nom.lower().endswith(".csv")
        titre = ("Bestiaire " if bestiaire else "") + titre_de(nom)
        fichier = re.sub(r"[^a-z0-9]+", "_", unicodedata.normalize("NFKD", titre).encode("ascii", "ignore").decode().lower()).strip("_") + ".bin"
        sel, iv = os.urandom(16), os.urandom(12)
        kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=sel, iterations=ITERATIONS)
        chiffre = AESGCM(kdf.derive(cle.encode())).encrypt(iv, gzip.compress(brut, 9), None)
        open(os.path.join(SORTIE, fichier), "wb").write(b"TDD1" + sel + iv + chiffre)
        index.append({"titre": titre, "fichier": fichier, "version": hashlib.sha256(brut + cle.encode()).hexdigest()[:16], "iterations": ITERATIONS, **({"type": "bestiaire"} if bestiaire else {})})
        gardes.add(fichier)
        print(f"  ✔ {titre} ({len(brut) // 1024} Ko → {len(chiffre) // 1024} Ko chiffrés)")
    for nom in os.listdir(SORTIE):
        if nom.endswith(".bin") and nom not in gardes:
            os.remove(os.path.join(SORTIE, nom))
    with open(os.path.join(SORTIE, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=1)
    print(f"{len(index)} livre(s) et bestiaire(s) chiffré(s) dans assets/livres/. Envoie ce dossier sur GitHub.")


if __name__ == "__main__":
    main()
