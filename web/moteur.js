// Moteur du Maître du Jeu — version navigateur (GitHub Pages / Google TV).
// Équivalent JavaScript de moteur_mj.py. Les prompts et listes viennent de constantes.js.

// ---------- Réglages (clés) : gardés seulement dans CE navigateur ----------
const Reglages = {
  lire() {
    try { return JSON.parse(localStorage.getItem("dnd_cles") || "{}"); } catch { return {}; }
  },
  ecrire(r) { try { localStorage.setItem("dnd_cles", JSON.stringify(r)); } catch {} },
  // Enlève espaces, guillemets et « CLE = » collés par erreur (ex. ligne copiée depuis .env)
  nettoyer(v) { return (v || "").replace(/^[\s\S]*?=\s*/, m => /^[A-Z_ ]+=\s*$/.test(m) ? "" : m).replace(/["'\s]/g, ""); },
  complets() { const r = this.lire(); return !!(r.gemini && (r.eleven || (r.narration || "elevenlabs") !== "elevenlabs")); },
};

// ---------- Sauvegarde : plusieurs campagnes ----------
// localStorage : "dnd_campagnes" (index), "dnd_campagne_<id>" (données), "dnd_active" (campagne en cours)
const Partie = {
  d: null, id: null,
  vide() {
    const maintenant = new Date().toISOString();
    return { titre: "", creeLe: maintenant, majLe: maintenant,
             historique: "", personnages: "", inventaire: "", etatCombat: "Aucun combat en cours.",
             dernier: null, joueurs: [],
             fiches: [],                                   // fiches structurées (écran 📜, barres de PV)
             carnet: { quetes: [], pnj: [], lieux: [] },   // écran 📓
             chronique: "", chroniqueLignes: 0,            // mémoire longue de la campagne
             tours: 0, precedemment: null, niveauxEnAttente: [],
             sauvegardeAutoTours: 0, exportTours: 0 };
  },
  index() { try { return JSON.parse(localStorage.getItem("dnd_campagnes") || "[]"); } catch { return []; } },
  ecrireIndex(liste) { try { localStorage.setItem("dnd_campagnes", JSON.stringify(liste)); } catch {} },
  lire(id) {
    let d; try { d = Object.assign(this.vide(), JSON.parse(localStorage.getItem("dnd_campagne_" + id) || "null")); } catch { return null; }
    try { if (typeof completerVoie === "function") (d.fiches || []).forEach(f => completerVoie(f)); } catch (e) { console.warn("Fiches :", e); }
    try { if (typeof Grille !== "undefined" && Grille.migrerCartes) Grille.migrerCartes(d); } catch (e) { console.warn("Cartes :", e); }
    return d;
  },
  nouvelId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },

  async charger() {
    if (!this.index().length) await this.migrer();
    this.id = localStorage.getItem("dnd_active");
    const d = this.id && localStorage.getItem("dnd_campagne_" + this.id) ? this.lire(this.id) : null;
    if (d) this.d = d; else { this.id = null; this.d = this.vide(); }
  },
  // Ancienne sauvegarde unique (versions précédentes) ou fichiers du dépôt → campagnes
  async migrer() {
    let ancien = null;
    try { ancien = JSON.parse(localStorage.getItem("dnd_partie") || "null"); } catch {}
    if (!ancien) {
      ancien = this.vide();
      ancien.personnages = await lireFichierDepot("donnees/personnages.txt");
      ancien.inventaire = await lireFichierDepot("donnees/inventaire.txt");
      ancien.historique = await lireFichierDepot("donnees/memoire_campagne.txt");
    }
    if (ancien.archive?.historique?.trim()) {
      const a = Object.assign(this.vide(), { historique: ancien.archive.historique, majLe: ancien.archive.date || new Date().toISOString() });
      a.titre = titreDepuisHistorique(a.historique) || "Campagne précédente";
      this.enregistrer(this.nouvelId(), a);
    }
    if ((ancien.historique || "").trim() || ancien.dernier) {
      const d = Object.assign(this.vide(), ancien);
      delete d.archive; delete d.optionsScenes; delete d.optionsListe; delete d.garderPersonnages;
      d.titre = d.titre || titreDepuisHistorique(d.historique) || "Campagne en cours";
      const id = this.nouvelId();
      this.enregistrer(id, d);
      try { localStorage.setItem("dnd_active", id); } catch {}
    }
    try { localStorage.removeItem("dnd_partie"); } catch {}
  },
  enregistrer(id, d) {
    d.majLe = new Date().toISOString();
    // Un personnage mort et remplacé (🪦) ne fait plus partie du groupe décrit au MJ ni de « Nouvelle aventure »
    if (d.tombes?.length && Array.isArray(d.joueurs)) {
      const n = x => sansAccentsMJ(String(x || "").split(" — ")[0]);
      d.joueurs = d.joueurs.filter(j => !(d.tombes.some(t => n(t.nom) === n(j)) && !(d.fiches || []).some(f => n(f.nom) === n(j))));
    }
    const ecrire = () => localStorage.setItem("dnd_campagne_" + id, JSON.stringify(d));
    try { ecrire(); }
    catch {
      // Stockage plein : on raccourcit l'historique et on réessaie (et on prévient la table)
      this.stockagePlein = true;
      d.historique = d.historique.split("\n").slice(-400).join("\n");
      try { ecrire(); } catch {}
    }
    const liste = this.index().filter(c => c.id !== id);
    liste.unshift({ id, titre: d.titre || "Campagne sans titre", majLe: d.majLe, groupe: nomsGroupe(d), terminee: !!d.trame?.terminee,
                    etape: d.trame && !d.trame.terminee && etapesTrame(d.trame) ? `${Math.min(d.trame.etape, etapesTrame(d.trame))}/${etapesTrame(d.trame)}` : "" });
    this.ecrireIndex(liste);
  },
  sauver() {
    if (!this.id) {
      if (!this.aDuContenu()) return;            // rien à garder pour l'instant
      this.id = this.nouvelId();
      try { localStorage.setItem("dnd_active", this.id); } catch {}
    }
    this.enregistrer(this.id, this.d);
  },
  aDuContenu() { return !!(this.d && (this.d.historique.trim() || this.d.dernier)); },
  // Place occupée dans la mémoire du navigateur (environ 5 Mo au total) : total et par campagne, en octets
  LIMITE_STOCKAGE: 5 * 1024 * 1024,
  tailleStockage() {
    let total = 0; const parCampagne = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i), v = localStorage.getItem(k) || "", o = (k.length + v.length) * 2;
        total += o;
        if (k.startsWith("dnd_campagne_")) parCampagne[k.slice(13)] = o;
      }
    } catch {}
    return { total, parCampagne, part: total / this.LIMITE_STOCKAGE };
  },
  telecharger(json, nom) {
    if (window.AndroidApp?.exporter) { window.AndroidApp.exporter(json, nom); return; }
    const blob = new Blob([json], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nom; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  // Aventures terminées (sauf celle en cours) : exportées dans un seul fichier, puis retirées de l'appareil
  archiverTerminees() {
    const ids = this.index().filter(c => c.terminee && c.id !== this.id).map(c => c.id);
    const campagnes = ids.map(id => this.lire(id)).filter(Boolean);
    if (!campagnes.length) return 0;
    this.telecharger(JSON.stringify({ campagnes }, null, 1), `dnd_aventures_terminees_${new Date().toISOString().slice(0, 10)}.json`);
    for (const id of ids) this.supprimer(id);
    return campagnes.length;
  },
  nouvelle(donnees) {
    this.d = Object.assign(this.vide(), donnees);
    this.id = this.nouvelId();
    try { localStorage.setItem("dnd_active", this.id); } catch {}
    this.enregistrer(this.id, this.d);
  },
  ouvrir(id) {
    const d = this.lire(id);
    if (!d) return false;
    this.d = d; this.id = id;
    try { localStorage.setItem("dnd_active", id); } catch {}
    return true;
  },
  supprimer(id) {
    try { localStorage.removeItem("dnd_campagne_" + id); } catch {}
    this.ecrireIndex(this.index().filter(c => c.id !== id));
    if (id === this.id) { this.id = null; this.d = this.vide(); try { localStorage.removeItem("dnd_active"); } catch {} }
  },
  ajouterHistorique(ligne) { this.d.historique += (this.d.historique && !this.d.historique.endsWith("\n") ? "\n" : "") + ligne + "\n"; },
  historiqueRecent(n = 20) { return this.d.historique.split("\n").filter(Boolean).slice(-n).join("\n"); },
  nomFichier() {
    return (this.d.titre || "campagne").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "_").slice(0, 40);
  },
  // Sauvegarde automatique (application Google TV) : un fichier par campagne, réécrit dans Téléchargements/TableDnD
  sauvegardeAuto() {
    if (!this.id || !window.AndroidApp?.sauvegardeAuto) return false;
    try {
      const ok = window.AndroidApp.sauvegardeAuto(JSON.stringify(this.d), `TableDnD_${this.nomFichier()}.json`);
      if (ok) { this.d.sauvegardeAutoTours = this.d.tours; this.d.sauvegardeAutoLe = new Date().toISOString(); this.enregistrer(this.id, this.d); }
      return !!ok;
    } catch { return false; }
  },
  exporter() {
    this.d.exportTours = this.d.tours; this.sauver();
    // Dans l'application Google TV, c'est l'appli qui enregistre le fichier (dossier Téléchargements)
    this.telecharger(JSON.stringify(this.d, null, 2), `dnd_${this.nomFichier()}_${new Date().toISOString().slice(0, 10)}.json`);
  },
  // Une sauvegarde importée devient une nouvelle campagne (elle n'écrase rien)
  async importer(fichier) {
    const d = JSON.parse(await fichier.text());
    // Archive de plusieurs aventures terminées : elles reviennent dans la liste, sans changer la partie en cours
    if (Array.isArray(d.campagnes)) {
      for (const c of d.campagnes) this.enregistrer(this.nouvelId(), Object.assign(this.vide(), c));
      return d.campagnes.length;
    }
    delete d.archive; delete d.optionsScenes; delete d.optionsListe;
    d.titre = d.titre || titreDepuisHistorique(d.historique || "") || "Campagne importée";
    this.nouvelle(d);
  },
};

function titreDepuisHistorique(h) {
  const m = (h || "").match(/Début de campagne : ([^\n]+)/g);
  return m ? m[m.length - 1].replace("Début de campagne : ", "").trim() : "";
}
// Noms des personnages : fiches (« Nom : … ») sinon descriptions de l'assistant (« Nom — … »)
function nomsGroupe(d) {
  if (d.fiches?.length) return d.fiches.map(f => f.nom).filter(Boolean).join(", ");
  const fiches = [...(d.personnages || "").matchAll(/(?:^|\n)\s*(?:\*\*)?Nom(?:\*\*)?\s*:\s*\**([^\n*]+)/gi)].map(m => m[1].trim());
  if (fiches.length) return fiches.join(", ");
  return (d.joueurs || []).map(j => j.includes(" — ") ? j.split(" — ")[0] : "").filter(Boolean).join(", ");
}

// Préparation d'une nouvelle campagne (groupe et propositions), gardée à part
const Preparation = {
  d: { joueurs: [], garderPersonnages: false, options: [], persos: [] },
  charger() { try { Object.assign(this.d, JSON.parse(localStorage.getItem("dnd_preparation") || "{}")); } catch {} },
  sauver() { try { localStorage.setItem("dnd_preparation", JSON.stringify(this.d)); } catch {} },
};
Preparation.charger();

async function lireFichierDepot(nom) {
  try { const r = await fetch(nom, { cache: "no-store" }); return r.ok ? await r.text() : ""; } catch { return ""; }
}

// ---------- IA : Gemini ----------
const DELAI_GEMINI = 90000;   // au-delà, l'appel est abandonné et refait
async function demanderIA(prompt) {
  const r = Reglages.lire();
  const modele = r.modele || MJ.GEMINI_MODEL_DEFAUT;
  // Gemini surchargé, réseau coupé ou réponse qui n'arrive jamais : deux nouveaux essais, puis un message clair (la partie restait figée sur « Le MJ réfléchit… »)
  let rep, json;
  for (let essai = 1; ; essai++) {
    const ctrl = new AbortController(), minuteur = setTimeout(() => ctrl.abort(), DELAI_GEMINI);
    try {
      rep = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
        method: "POST", signal: ctrl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": r.gemini },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
      });
      if (rep.ok) { json = await rep.json(); if ((json?.candidates?.[0]?.content?.parts || []).some(p => p.text)) break; if (essai >= 2) break; }
      else if (![500, 502, 503, 504].includes(rep.status) || essai >= 3) break;
    } catch (e) {
      if (essai >= (e.name === "AbortError" ? 2 : 3)) throw new Error(e.name === "AbortError" ? "Gemini ne répond pas. Vérifie la connexion, puis renvoie ton action." : "Connexion à Gemini impossible. Vérifie Internet, puis renvoie ton action.");
    } finally { clearTimeout(minuteur); }
    if (typeof statut === "function" && typeof occupe !== "undefined" && occupe) statut("⏳ Gemini tarde à répondre : nouvel essai…");
    await attendre(1500 * essai);
  }
  if (!rep.ok) {
    const detail = (await rep.text()).slice(0, rep.status === 429 ? 3000 : 300);
    if ([400, 401, 403].includes(rep.status) && /key|auth|credential/i.test(detail))
      throw new Error("Clé Gemini refusée. Ouvre les Réglages et vérifie-la (attention aux 0 et aux O).");
    if (rep.status === 404) throw new Error(`Modèle Gemini « ${modele} » introuvable. Vérifie son nom dans les Réglages.`);
    if (rep.status === 429) throw new Error(/spend(ing)? cap/i.test(detail) ? "Le plafond de dépenses mensuel de ta clé Gemini est atteint. Augmente-le sur aistudio.google.com (page « Dépenses »), ou attends le début du mois prochain."
      : /per ?day/i.test(detail) ? "Quota Gemini du jour atteint. Il repart demain, ou augmente-le sur aistudio.google.com." : "Quota Gemini dépassé pour le moment. Réessaie dans une minute.");
    throw new Error(`Gemini ${rep.status} : ${detail.slice(0, 150)}`);
  }
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const texte = parts.map(p => p.text || "").join("");
  if (!texte) throw new Error("Réponse vide de Gemini");
  return texte;
}

// ---------- Voix : ElevenLabs (avec cache pour économiser les crédits) ----------
async function empreinte(texte) {
  try {
    const h = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(texte));
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
  } catch { return null; }
}

const attendre = ms => new Promise(ok => setTimeout(ok, ms));

// Modèle ElevenLabs : v3 (tons : chuchote, crie, rit…) par défaut, v2 si choisi dans les réglages ou si v3 est refusé
let v3Refuse = false;
function modeleVoix() { return v3Refuse || Reglages.lire().modeleVoix === "v2" ? "eleven_multilingual_v2" : "eleven_v3"; }
const TONS_V3 = { chuchote: "whispers", murmure: "whispers", crie: "shouts", hurle: "shouts", rit: "laughs", ricane: "chuckles", soupire: "sighs",
  pleure: "crying", sanglote: "crying", colere: "angry", furieux: "angry", peur: "scared", effraye: "scared", triste: "sad", moqueur: "sarcastic",
  sarcastique: "sarcastic", menacant: "menacing", excite: "excited", joyeux: "happy", fatigue: "tired", essouffle: "panting" };
async function syntheseVocale(texte, voiceId, essai = 0) {
  const modele = modeleVoix();
  // Tons ⟪…⟫ : balises v3 entre crochets ([whispers]…), ou rien en v2
  texte = String(texte).replace(/⟪([^⟫]*)⟫/g, (_, x) => { const tag = TONS_V3[sansAccentsMJ(x).replace(/\s+/g, "")]; return modele === "eleven_v3" && tag ? ` ⟦${tag}⟧ ` : " "; });
  texte = nettoyerPourVoix(texte).replace(/⟦(\w+)⟧/g, "[$1]").replace(/\s{2,}/g, " ").trim();
  const cle = await empreinte(`${voiceId}_${modele}_${texte}`);
  let cache = null;
  if (cle && "caches" in window) {
    try {
      cache = await caches.open("dnd-voix");
      const deja = await cache.match(`https://voix.local/${cle}.mp3`);
      if (deja) return await deja.arrayBuffer();
    } catch { cache = null; }
  }
  const rep = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "xi-api-key": Reglages.lire().eleven, "Accept": "audio/mpeg" },
    body: JSON.stringify({ text: texte, model_id: modele }),
  });
  if (!rep.ok) {
    let detail = {};
    try { const j = await rep.json(); detail = typeof j.detail === "object" ? j.detail : { message: String(j.detail || "") }; } catch {}
    const code = `${detail.status || ""} ${detail.message || ""}`;
    // Modèle v3 indisponible sur ce compte : on repasse en v2 pour toute la session
    if (modele === "eleven_v3" && (rep.status === 400 || rep.status === 403 || rep.status === 422) && /model|v3/i.test(code)) {
      v3Refuse = true; console.warn("ElevenLabs v3 refusé, retour au modèle v2 :", code);
      return syntheseVocale(texte.replace(/\[(\w+)\]/g, ""), voiceId, essai);
    }
    if (rep.status === 429 || /concurrent|rate.?limit|busy/i.test(code)) {
      if (essai < 4) { await attendre(1500 * (essai + 1)); return syntheseVocale(texte, voiceId, essai + 1); }
      throw new Error("ElevenLabs surchargé (trop de demandes)");
    }
    if (/quota|credit|character.?limit/i.test(code)) throw new Error("crédits ElevenLabs épuisés pour ce mois");
    if (rep.status === 404 || /voice.?not.?found|voice_id/i.test(code))
      throw Object.assign(new Error(`voix ${voiceId} introuvable sur ton compte ElevenLabs`), { voixIntrouvable: true });
    if (rep.status === 402 || /payment|subscription|library/i.test(code))
      throw Object.assign(new Error(`voix ${voiceId} réservée aux abonnements payants`), { voixIntrouvable: true });
    if (rep.status === 401) throw new Error(detail.message ? `ElevenLabs : ${detail.message}` : "clé ElevenLabs refusée");
    throw new Error(`ElevenLabs ${rep.status}${detail.message ? " : " + detail.message : ""}`);
  }
  const audio = await rep.arrayBuffer();
  if (cache) { try { await cache.put(`https://voix.local/${cle}.mp3`, new Response(audio.slice(0), { headers: { "Content-Type": "audio/mpeg" } })); } catch {} }
  return audio;
}

// ---------- Son : voix + ambiance en boucle + effet sonore ----------
const MUSIQUE_MENU = "menu_theme.mp3";   // musique des menus et de la préparation (dossier assets/ambiances)
const Son = {
  ctx: null, ambiance: null, ambianceNom: null, sources: [], buffersCache: {}, derniere: null, jeton: 0, minuterie: null,

  contexte() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  async fichier(nom) {
    if (!this.buffersCache[nom]) {
      const r = await fetch(nom);
      if (!r.ok) throw new Error(`Son introuvable : ${nom}`);
      this.buffersCache[nom] = await this.contexte().decodeAudioData(await r.arrayBuffer());
    }
    return this.buffersCache[nom];
  },
  volumeFond: 0.15, enSourdine: false, attenue: false, gVoix: null,
  // Réglages audio (page Réglages > Audio) : volumes en %, narration, musique des menus, atténuation
  audio() {
    const r = Reglages.lire(), v = (x, d) => Math.max(0, Math.min(100, Number.isFinite(+x) ? +x : d)) / 100;
    return { voix: v(r.volVoix, 100), fond: v(r.volFond, 100), effets: v(r.volEffets, 100),
             narration: r.narration || "elevenlabs", menu: r.musiqueMenu !== false, attenuer: r.attenuerMusique !== false };
  },
  sortieVoix() {
    const ctx = this.contexte();
    if (!this.gVoix) { this.gVoix = ctx.createGain(); this.gVoix.connect(ctx.destination); }
    this.gVoix.gain.value = this.audio().voix;
    return this.gVoix;
  },
  niveauFond() { const a = this.audio(); return this.enSourdine ? 0 : this.volumeFond * a.fond * (this.attenue && a.attenuer ? 0.35 : 1); },
  appliquerFond(delai = 0.6) { if (this.ambiance && this.ctx) this.ambiance.gain.gain.setTargetAtTime(this.niveauFond(), this.ctx.currentTime, delai); },
  // Musique baissée pendant que le MJ parle
  attenuer(actif) { if (this.attenue === actif) return; this.attenue = actif; this.appliquerFond(actif ? 0.3 : 1.2); },
  appliquerVolumes() { if (this.gVoix) this.gVoix.gain.value = this.audio().voix; this.appliquerFond(0.3); },
  arreterFond() {
    if (this.ambiance && this.ctx) { const a = this.ambiance; try { a.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5); a.src.stop(this.ctx.currentTime + 2.5); } catch {} }
    this.ambiance = null; this.ambianceNom = null;
  },
  // Boucle de fond (ambiance de la carte en jeu, musique des menus)
  async fond(nom, volume) {
    const ctx = this.contexte();
    this.volumeFond = volume;
    if (nom === this.ambianceNom) { this.appliquerFond(0.6); return; }
    if (this.ambiance) { const a = this.ambiance; try { a.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5); a.src.stop(ctx.currentTime + 2.5); } catch {} }
    this.ambianceNom = nom; this.ambiance = null;
    try {
      const buf = await this.fichier(`assets/ambiances/${nom}`);
      if (this.ambianceNom !== nom) return;      // une autre musique a été demandée entre-temps
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buf; src.loop = true; gain.gain.value = 0;
      gain.gain.setTargetAtTime(this.niveauFond(), ctx.currentTime, 1);
      src.connect(gain).connect(ctx.destination); src.start();
      this.ambiance = { src, gain };
    } catch (e) { console.warn(e); }
  },
  // Ambiance de la scène : musique de combat > ambiance imposée par le MJ > ambiance de la carte > du décor > par défaut
  choisirAmbiance(nomCarte) {
    const d = (typeof Partie !== "undefined" && Partie.d) || {};
    let combat = false; try { combat = typeof enCombat === "function" && enCombat(); } catch {}
    if (combat && MJ.AMBIANCE_COMBAT) return MJ.AMBIANCE_COMBAT;
    if (d.ambianceMJ) return d.ambianceMJ;
    if (MJ.AMBIANCES_CONFIG[nomCarte]) return MJ.AMBIANCES_CONFIG[nomCarte];
    const decor = nomCarte === "aucune" || !nomCarte ? d.decorAmbiance : null;
    return (decor && MJ.AMBIANCES_DECORS?.[decor]) || MJ.AMBIANCE_DEFAUT;
  },
  changerAmbiance(nomCarte) { const f = this.choisirAmbiance(nomCarte); return this.fond(f, f === MJ.AMBIANCE_COMBAT ? 0.2 : 0.15); },
  // Tous les effets sonores chargés d'avance (~2 Mo) : le premier coup d'épée n'arrive pas en retard
  prechargerTout() {
    for (const f of new Set(Object.values(MJ.SFX_CONTEXTUELS || {}))) this.fichier(`assets/sons/${f}`).catch(() => {});
  },
  // Bruit des dés 3D : un par dé (3 au plus), décalés comme les dés
  desLances(n = 1) {
    for (let k = 0; k < Math.min(3, Math.max(1, n)); k++) this.minuteriesDes = setTimeout(() => this.effet("dice_roll"), k * 140);
  },
  musiqueMenu() { if (!this.audio().menu) { this.arreterFond(); return; } return this.fond(MUSIQUE_MENU, 0.4); },
  // Coupe la musique pendant qu'on parle dans la manette
  sourdine(active) {
    this.enSourdine = active;
    this.appliquerFond(active ? 0.08 : 0.8);
  },
  arreterVoix() {
    this.enPreparation = false; this.couper?.();
    if (typeof voileVoix !== "undefined") voileVoix?.tout();   // voix coupée : tout le texte s'affiche
    this.jeton++;                       // annule une scène encore en préparation
    clearTimeout(this.minuterie);
    this.minuteries.forEach(clearTimeout); this.minuteries = [];
    this.sources.forEach(s => { try { s.stop(); } catch {} });
    this.sources = [];
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    this.attenuer(false);
  },
  // Le MJ est-il en train de parler ? (les dés attendent la fin de sa phrase)
  // (la voix en cours de fabrication compte aussi : sinon les dés partaient avant que le MJ ait parlé)
  parleEncore() { return !!this.enPreparation || this.parleVraiment(); },
  parleVraiment() {
    if ("speechSynthesis" in window && (speechSynthesis.speaking || speechSynthesis.pending)) return true;
    return !!(this.sources.length && this.ctx && this.ctx.currentTime < (this.finVoix || 0));
  },
  // segments : [{role, texte}] ; surSegment(i) est appelé quand le segment i commence (-1 à la fin)
  // → { mode: "elevenlabs" | "mixte" | "navigateur" | "annule", erreur? }
  async jouerScene(segments, nomCarte, nomSfx, surSegment = () => {}) {
    this.arreterVoix();
    const jeton = this.jeton, ctx = this.contexte();
    this.changerAmbiance(nomCarte);
    segments = segmentsAvecSfx(segments, nomSfx);
    this.prechargerSfx(segments);
    const aLire = segments.map((s, i) => ({ ...s, i })).filter(s => !["etat_groupe", "conseil_mj"].includes(s.role) && nettoyerPourVoix(s.texte));
    // Réglages > Audio : narration coupée, ou voix de l'appareil au lieu d'ElevenLabs
    const narration = this.audio().narration;
    if (narration === "aucune" || !aLire.length) { this.derniere = { segments: aLire.length ? aLire : segments, nomSfx: null, buffers: null, surSegment, muet: true }; this.sfxSansVoix(this.derniere.segments); surSegment(-1); return { mode: "aucune" }; }
    if (narration === "appareil") {
      this.derniere = { segments: aLire, nomSfx: null, buffers: null, surSegment };
      this.voixNavigateur(aLire, true, surSegment);
      return { mode: "navigateur" };
    }
    this.attenuer(true);
    this.enPreparation = true;
    // Voix coupée pendant sa fabrication : on n'attend plus ElevenLabs, les joueurs reprennent la main tout de suite
    const coupure = new Promise(ok => { this.couper = () => ok({}); });
    // Deux passages fabriqués en même temps : moins de silence entre eux
    const prets = [], fabriquer = k => prets[k] ||= (async () => {
      const texte = aLire[k].voix || nettoyerPourVoix(aLire[k].texte), voix = voixDuRole(aLire[k].role);
      const lire = async v => ({ b: await ctx.decodeAudioData(await syntheseVocale(texte, v)) });
      try { return await lire(voix); }
      catch (e) {
        // voix du personnage indisponible → voix du narrateur
        if (e.voixIntrouvable && voix !== MJ.VOIX_DEFAUT) { try { return await lire(MJ.VOIX_DEFAUT); } catch (e2) { return { erreur: e2 }; } }
        return { erreur: e };
      }
    })();
    const buffers = [];
    let t = ctx.currentTime + 0.1;
    for (let k = 0; k < aLire.length; k++) {
      fabriquer(k); if (k + 1 < aLire.length) fabriquer(k + 1);
      const { b = null, erreur = null } = await Promise.race([prets[k], coupure]);
      if (jeton !== this.jeton) return { mode: "annule" };
      if (erreur) {
        this.enPreparation = false;
        // On finit la scène avec la voix du navigateur, après ce qui est déjà en lecture
        const reste = aLire.slice(k);
        this.minuterie = setTimeout(() => { if (jeton === this.jeton) this.voixNavigateur(reste, false, surSegment); },
                                    Math.max(0, (t - ctx.currentTime) * 1000));
        this.derniere = { segments: aLire, nomSfx: null, buffers: null, surSegment };
        return { mode: buffers.length ? "mixte" : "navigateur", erreur: erreur.message };
      }
      buffers.push({ b, i: aLire[k].i, sfx: aLire[k].sfx });
      t = Math.max(t, ctx.currentTime + 0.05);
      t = this.planifier(b, aLire[k].i, t, surSegment, k === aLire.length - 1, aLire[k].sfx);
    }
    this.enPreparation = false;
    this.derniere = { segments: aLire, nomSfx: null, buffers, surSegment };
    return { mode: "elevenlabs" };
  },
  // Programme un extrait à l'instant t et prévient l'affichage quand il commence ; renvoie l'instant suivant
  planifier(b, indice, t, surSegment, dernier, sfx) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = b; src.connect(this.sortieVoix()); src.start(t);
    this.sources.push(src); this.finVoix = t + b.duration;
    // Effets sonores placés dans le texte : joués quand la voix arrive à ce passage
    for (const x of sfx || []) this.effet(x.nom, t + Math.min(1, Math.max(0, x.frac)) * b.duration);
    this.minuteries.push(setTimeout(() => surSegment(indice), Math.max(0, (t - ctx.currentTime) * 1000)));
    if (dernier) this.minuteries.push(setTimeout(() => { this.attenuer(false); surSegment(-1); }, Math.max(0, (t + b.duration - ctx.currentTime) * 1000)));
    return t + b.duration + 0.25;
  },
  minuteries: [],
  lireBuffers(buffers, surSegment = () => {}) {
    const ctx = this.contexte();
    let t = ctx.currentTime + 0.1;
    buffers.forEach((x, k) => { t = this.planifier(x.b, x.i, t, surSegment, k === buffers.length - 1, x.sfx); });
  },
  // Joue un effet sonore (nom tolérant : « rugissement », « wood_door »…), tout de suite ou à l'instant « quand » de l'horloge audio
  async effet(nomSfx, quand = 0) {
    const cle = cleSfx(nomSfx), fichier = cle && MJ.SFX_CONTEXTUELS[cle], niveau = this.audio().effets;
    if (!fichier || !niveau) return;
    const jeton = this.jeton;
    try {
      const ctx = this.contexte(), buf = await this.fichier(`assets/sons/${fichier}`);
      if (quand && jeton !== this.jeton) return;          // scène interrompue entre-temps
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buf; gain.gain.value = 0.6 * niveau; src.connect(gain).connect(ctx.destination);
      src.start(quand > ctx.currentTime ? quand : 0);
      this.sources.push(src);
    } catch (e) { console.warn(e); }
  },
  prechargerSfx(segments) {
    for (const s of segments || []) for (const x of s.sfx || []) { const f = MJ.SFX_CONTEXTUELS[cleSfx(x.nom)]; if (f) this.fichier(`assets/sons/${f}`).catch(() => {}); }
  },
  // Narration coupée : les effets s'enchaînent quand même, espacés
  sfxSansVoix(segments) {
    const tous = (segments || []).flatMap(s => s.sfx || []);
    tous.forEach((x, k) => this.minuteries.push(setTimeout(() => this.effet(x.nom), k * 1200)));
  },
  voixNavigateur(segments, annulerAvant = true, surSegment = () => {}) {
    if (!("speechSynthesis" in window)) { surSegment(-1); return; }
    if (annulerAvant) speechSynthesis.cancel();
    if (!segments.length) return;
    this.attenuer(true);
    const volume = this.audio().voix;
    segments.forEach((s, k) => {
      const u = new SpeechSynthesisUtterance(nettoyerPourVoix(s.texte));
      u.volume = volume;
      u.lang = "fr-FR"; u.pitch = s.role === "narrateur" ? 0.9 : 1.1;
      u.onstart = () => {
        surSegment(s.i ?? k);
        // Effets placés dans le texte : au mot près si l'appareil le signale, sinon d'après la longueur du texte
        const n = (u.text || "").length || 1, faits = new Set();
        (s.sfx || []).forEach((x, m) => {
          const jouer = () => { if (!faits.has(m)) { faits.add(m); this.effet(x.nom); } };
          this.minuteries.push(setTimeout(jouer, x.frac * n / 14 * 1000));
          u.addEventListener("boundary", ev => { if (ev.charIndex >= x.frac * n) jouer(); });
        });
      };
      u.onerror = () => { surSegment(s.i ?? k); if (k === segments.length - 1) { this.attenuer(false); surSegment(-1); } };
      if (k === segments.length - 1) u.onend = () => { this.attenuer(false); surSegment(-1); };
      speechSynthesis.speak(u);
    });
  },
  rejouer(surSegment) {
    if (!this.derniere) return;
    this.arreterVoix();
    const cb = surSegment || this.derniere.surSegment || (() => {});
    if (this.audio().narration === "aucune") { cb(-1); this.sfxSansVoix(this.derniere.segments); return; }
    if (this.derniere.buffers && this.audio().narration === "elevenlabs") { this.attenuer(true); this.lireBuffers(this.derniere.buffers, cb); } else this.voixNavigateur(this.derniere.segments, true, cb);
  },
};

// ---------- Effets sonores : noms tolérants, placement dans le récit, sons déclenchés par le jeu ----------
const SYNONYMES_SFX = {
  sword: "epee epees lame lames sabre dague hache cimeterre rapiere glaive trident lance tranchant tranchante slash blade clash sword_hit sword_clash coupe estoc",
  impact: "impact coup coups poing massue gourdin marteau masse hit punch thud contondant choc frappe slam",
  shield: "bouclier parade parry block clang armure ricochet",
  arrow: "fleche fleches arc arbalete carreau carreaux tir arrow arrows bow crossbow javeline dard",
  door: "porte portes door wooden_door wood_door",
  wind_door: "grincement grince vent wind creak",
  lock: "serrure verrou crochetage crochete coffre lock unlock chest cle",
  glass_break: "verre vitre fiole bouteille glass break shatter brise",
  coins: "pieces piece or tresor bourse gold coin coins butin monnaie",
  splash: "eau plouf eclaboussure plongeon splash water noyade",
  sea: "mer kraken tentacule tentacules sea ocean",
  bell: "cloche cloches tocsin bell carillon",
  war_horn: "cor trompe horn corne",
  orc: "orc grognement cri_de_guerre grunt",
  roar: "rugissement rugit grondement roar growl monstre bete",
  dragon_roar: "dragon",
  ghost_wail: "fantome spectre gemissement hurlement ghost wail scream plainte",
  evil_laugh: "rire ricanement laugh",
  dark_magic: "tenebres necrotique malediction sombre dark curse shadow",
  good_magic: "divin sacre lumiere radiant holy light benediction",
  healing_magic: "soin soins guerison heal healing",
  fire_magic: "feu flamme flammes boule_de_feu fire flame fireball",
  lightning: "eclair eclairs foudre lightning electricite",
  ice_magic: "glace froid givre gel ice frost cold",
  thunder: "tonnerre orage thunder storm",
  explosion: "explosion boom detonation",
  firepit: "feu_de_camp campfire braises foyer",
  spear_trap: "piege pointes trap piques",
  bomb_trap: "piege_explosif bomb",
  eboulement: "eboulement effondrement eboulis rockfall collapse avalanche",
};
let indexSfx = null;
function cleSfx(nom) {
  const L = MJ.SFX_CONTEXTUELS || {};
  if (!nom) return null;
  if (L[nom]) return nom;
  const n = sansAccentsMJ(nom).replace(/[\s-]+/g, "_").replace(/^_|_$/g, "");
  if (L[n]) return n;
  const parFichier = Object.keys(L).find(k => L[k] === `${n}.mp3`);
  if (parFichier) return parFichier;
  if (!indexSfx) {
    indexSfx = {};
    for (const [k, mots] of Object.entries(SYNONYMES_SFX)) if (L[k]) for (const m of mots.split(" ")) if (!indexSfx[m]) indexSfx[m] = k;
  }
  if (indexSfx[n]) return indexSfx[n];
  for (const m of n.split("_")) { if (indexSfx[m]) return indexSfx[m]; if (m.endsWith("s") && indexSfx[m.slice(0, -1)]) return indexSfx[m.slice(0, -1)]; }
  return null;
}
// Son d'une attaque d'après l'arme : flèche, lame ou coup ; « shield » si elle rate
function sfxArme(nomArme, touche = true) {
  if (!touche) return "shield";
  const a = sansAccentsMJ(nomArme);
  if (/\b(arc|arbalete|fleche|carreau|javeline|fronde|dard|bow|crossbow|dart|sling|javelin)/.test(a)) return "arrow";
  if (/\b(massue|gourdin|marteau|masse|poing|coup|morgenstern|fleau|baton|slam|tentacule|queue|pseudopode|club|mace|hammer|fist|tail|bourrade)/.test(a)) return "impact";
  return "sword";
}
// Son d'un type de dégâts magique (null pour les dégâts physiques)
function sfxTypeDegats(type) {
  const t = sansAccentsMJ(type);
  return /feu|fire/.test(t) ? "fire_magic" : /foudre|lightning/.test(t) ? "lightning" : /froid|cold/.test(t) ? "ice_magic"
    : /tonnerre|thunder/.test(t) ? "thunder" : /necrot|psych|poison|acide/.test(t) ? "dark_magic" : /radiant|force/.test(t) ? "good_magic" : null;
}
// Compatibilité : ancienne scène avec un seul son (« sfx ») et sans son placé → au début de la scène
function segmentsAvecSfx(segments, nomSfx) {
  segments = (segments || []).map(s => ({ ...s, sfx: [...(s.sfx || [])] }));
  if (nomSfx && !segments.some(s => s.sfx.length) && segments.length) segments[0].sfx.push({ nom: nomSfx, frac: 0 });
  return segments;
}
const MAX_SFX = 3;
// Sons certains (résultats calculés par le jeu) : placés au premier mot du récit qui en parle, sinon au début
function placerSfxAuto(segments, autos) {
  const parles = segments.filter(s => !["etat_groupe", "conseil_mj"].includes(s.role));
  let total = segments.reduce((n, s) => n + (s.sfx?.length || 0), 0);
  for (const a of autos) {
    if (total >= MAX_SFX || !parles.length) break;
    if (segments.some(s => (s.sfx || []).some(x => cleSfx(x.nom) === a.nom))) continue;
    let cible = parles[0], frac = 0;
    trouve: for (const s of parles) {
      const t = sansAccentsMJ(s.texte);
      for (const m of a.mots || []) {
        const i = m && m.length >= 3 ? t.indexOf(sansAccentsMJ(m)) : -1;
        if (i >= 0) { cible = s; frac = i / Math.max(1, t.length); break trouve; }
      }
    }
    (cible.sfx ||= []).push({ nom: a.nom, frac });
    total++;
  }
  return segments;
}
// Résultats lancés par l'application (attaques des monstres, sorts) → sons pour la narration qui les raconte
function sfxDesResultats(lignes) {
  const autos = [];
  for (const l of lignes || []) {
    const att = l.replace(/^ATTAQUE D'OPPORTUNITÉ — /, "").match(/^(.+?) attaque (.+?) \((.+?)\) :.*→ (COUP CRITIQUE|TOUCHÉ|1 naturel, RATÉ|RATÉ)/);
    if (att) {
      const touche = !/RATÉ/.test(att[4]);
      autos.push({ nom: sfxArme(att[3], touche), mots: [att[3], touche ? "touche" : "rate", touche ? "frappe" : "manque", att[2], att[1]] });
      continue;
    }
    const sort = sfxTypeDegats((l.match(/dégâts \S+ (\S+)/) || [])[1] || "");
    if (sort && /sort|lance/i.test(l)) autos.push({ nom: sort, mots: ["sort", "lance", "incant"] });
  }
  return autos.slice(0, 2);
}

setTimeout(() => { try { Son.prechargerTout(); } catch {} }, 5000);

// Balise de voix du MJ → voix ElevenLabs. Tolérante : accents, majuscules, « capitaine_xendros », « Eliander »…
// 1) nom exact de la liste ; 2) un mot de la balise dans la liste ou ses synonymes ; 3) un PNJ nommé garde la même voix
// toute la campagne (choisie au hasard une fois parmi les voix humaines, puis retenue).
const SYNONYMES_VOIX = {
  marin: "marin marins matelot matelots pirate pirates pecheur pecheuse batelier passeur docker contrebandier contrebandiers bosco timonier corsaire navigateur armateur",
  vieillard: "vieillard vieil vieux vieille ancien ancienne sage ermite erudit erudite archimage grand-pere savant alchimiste magicien mage",
  dragon: "dragon dragons dragonne wyrm wyverne drake",
  reptile: "reptile sahuagin sahuagins saurial sauriaux lezard homme-lezard lizardfolk kuo-toa kuo toa locathah koalinth merrow skum bullywug grenouille homme-grenouille serpent naga yuan-ti crocodile",
  creature: "creature monstre aboleth kraken demon diable horreur abomination tentacule cthuul chuul behemoth hydre liche",
  pnj: "aubergiste tavernier taverniere serveuse serveur villageois villageoise marchand marchande commercant commercante fermiere paysanne habitant habitante citoyen citadin artisan artisane meunier boulanger cuisinier cuisiniere pretre pretresse moine clerc acolyte guide",
  noble: "seigneur dame duc duchesse comte comtesse baronne roi reine prince princesse conseiller conseillere maire mairesse magistrat juge capitaine commandant general chevalier lord lady noble aristocrate gouverneur ambassadeur officier",
  barbare: "garde gardes soldat soldate guerrier guerriere mercenaire brute bandit bandits sergent chasseur chasseresse berserker gladiateur veteran malfrat chef brigand",
  ogre: "ogre troll geant geante golem minotaure",
  orc: "orc orque gnoll hobgobelin gobelours bugbear bete loup",
  gobelin: "gobelin goblin kobold diablotin imp esclave",
  enfant: "enfant enfants gamin gamine fillette garcon petit petite fee fees pixie sprite lutin farfadet esprit-follet",
  gnome: "gnome halfelin",
  sorciere: "sorciere sorcier guenaude necromancien necromancienne cultiste sectateur sectatrice harpie meduse lamie banshee magicienne",
  fantome: "fantome spectre esprit ame revenant noye noyee zombi zombie squelette vampire ombre mort morte",
  roublard: "roublard voleur voleuse espion espionne assassin escroc informateur informatrice mendiant mendiante filou receleur",
  nain: "nain naine mineur",
  elfe: "elfe druide druidesse rodeur rodeuse barde dryade",
};
let indexVoix = null;
function voixDuRole(role) {
  const V = MJ.VOIX_CONFIG;
  if (!indexVoix) {
    indexVoix = {};
    for (const [k, id] of Object.entries(V)) indexVoix[sansAccentsMJ(k)] = id;
    for (const [k, mots] of Object.entries(SYNONYMES_VOIX)) {
      const id = indexVoix[k];
      if (id) for (const m of mots.split(" ")) if (!indexVoix[m]) indexVoix[m] = id;
    }
  }
  const r = sansAccentsMJ(role).replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!r || r === "narrateur") return MJ.VOIX_DEFAUT;
  if (indexVoix[r]) return indexVoix[r];
  for (const mot of r.split(" ")) {
    if (indexVoix[mot]) return indexVoix[mot];
    if (mot.endsWith("s") && indexVoix[mot.slice(0, -1)]) return indexVoix[mot.slice(0, -1)];
  }
  // PNJ nommé inconnu : une voix humaine tirée une fois, puis retenue pour toute la campagne
  const d = (typeof Partie !== "undefined" && Partie.d) || null, memo = d ? (d.voixPnj = d.voixPnj || {}) : {};
  if (memo[r]) return memo[r];
  const humaines = [...new Set(["pnj", "marin", "vieillard", "noble", "roublard", "barbare", "elfe", "nain", "sorciere"].map(k => indexVoix[k]).filter(Boolean))];
  let h = 0; for (const c of r) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const id = humaines.length ? humaines[h % humaines.length] : MJ.VOIX_DEFAUT;
  memo[r] = id;
  return id;
}

// (« 7 po » se dit « 7 pièces d'or »)
function nettoyerPourVoix(t) {
  return t.replace(/\[\/?[^\]]+\]|[*_«»"]/g, "").replace(/(\d+)[ \u00a0\u202f](pp|po|pa|pc)(?![\wÀ-ÿ'’])/g, (m, n, p) => `${n} pièce${+n > 1 ? "s" : ""} ${{ pp: "de platine", po: "d'or", pa: "d'argent", pc: "de cuivre" }[p]}`).trim();
}

// ---------- Décors de scène (lieux sans carte) ----------
// Image générique assets/decors/<clé>.jpg (gratuite), ou image créée par Gemini à partir de la description du MJ
// (option payante), gardée dans le cache du navigateur : un même lieu n'est payé qu'une fois.
const Decors = {
  memoire: {}, enCours: {},
  liste() { return { ...(MJ.DECORS_GENERIQUES || {}), ...(MJ.DECORS_LIEUX || {}) }; },
  // Lieux de l'aventure officielle en cours (ceux qui n'ont pas de carte) : proposés au MJ pour [DECOR]
  lieuxAventure() {
    const livre = Partie.d?.trame?.livre, cle = t => (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!livre) return [];
    return Object.entries(MJ.DECORS_LIEUX || {}).filter(([, l]) => cle(livre).includes(cle(l.livre)));
  },
  contexte() {
    const l = this.lieuxAventure();
    return l.length ? `[DÉCORS DE CETTE AVENTURE — lieux sans carte, pour [DECOR: clé | description]] ${l.map(([k, v]) => `${k} = ${v.nom}`).join(" ; ")}` : "";
  },
  nom(d) { return this.liste()[d?.cle]?.nom || ""; },
  geminiActif() { return Reglages.lire().imagesGemini === true && !!Reglages.lire().gemini; },
  charger(url) {
    return new Promise((ok, ko) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => ko(new Error(url)); img.src = url; });
  },
  image(d) {
    if (!d?.cle && !d?.description) return Promise.resolve(null);
    const k = this.geminiActif() && d.description ? `g:${d.cle}:${d.description}` : `f:${d.cle}`;
    if (this.memoire[k]) return Promise.resolve(this.memoire[k]);
    return this.enCours[k] ||= (async () => {
      let img = null;
      if (k.startsWith("g:")) {
        try { img = await this.charger(await this.generer(d)); }
        catch (e) { console.warn("Décor Gemini :", e); if (typeof statut === "function") statut(`🎨 Image de décor indisponible (${e.message}) : décor générique à la place.`); }
      }
      // Image du lieu, puis son décor générique de secours : .jpg, .png ou .webp, comme on l'a enregistrée depuis Gemini
      const fiche = this.liste()[d.cle];
      for (const nom of fiche ? [d.cle, fiche.secours].filter(Boolean) : [])
        for (const ext of ["jpg", "jpeg", "png", "webp"]) if (!img) img = await this.charger(`assets/decors/${nom}.${ext}`).catch(() => null);
      if (img) this.memoire[k] = img;
      delete this.enCours[k];
      return img;
    })();
  },
  // Image créée par Gemini (modèle d'images réglable), en 16:9, mise en cache par description
  async generer(d) {
    const modele = Reglages.lire().modeleImage || MJ.GEMINI_IMAGE_DEFAUT;
    const fiche = this.liste()[d.cle];
    const consigne = `Illustration de décor pour une partie de Donjons & Dragons : ${d.description}${fiche ? ` (lieu : ${fiche.nom}${fiche.livre ? ` — ${fiche.image}` : ""})` : ""}. ` +
      "Peinture numérique de fantasy médiévale, plan large au format paysage 16:9, lumière dramatique, couleurs riches. " +
      "Aucun texte, aucune lettre, aucune interface, aucun personnage au premier plan.";
    const cle = await empreinte(`${modele}_${consigne}`);
    let cache = null;
    if (cle && "caches" in window) {
      try { cache = await caches.open("dnd-decors"); const deja = await cache.match(`https://decors.local/${cle}`); if (deja) return URL.createObjectURL(await deja.blob()); }
      catch { cache = null; }
    }
    const rep = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": Reglages.lire().gemini },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: consigne }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } } }),
    });
    if (!rep.ok) {
      const detail = (await rep.text()).slice(0, 300);
      if (rep.status === 404) throw new Error(`modèle d'images « ${modele} » introuvable`);
      if (rep.status === 429) throw new Error("quota Gemini dépassé");
      if (/billing|paid|free.?tier|FAILED_PRECONDITION/i.test(detail)) throw new Error("la génération d'images demande une clé Gemini avec facturation");
      throw new Error(`Gemini ${rep.status}`);
    }
    const json = await rep.json();
    const part = (json?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data || p.inline_data?.data);
    if (!part) throw new Error("aucune image reçue");
    const donnees = part.inlineData || part.inline_data;
    const octets = Uint8Array.from(atob(donnees.data), ch => ch.charCodeAt(0));
    const blob = new Blob([octets], { type: donnees.mimeType || donnees.mime_type || "image/png" });
    if (cache) try { await cache.put(`https://decors.local/${cle}`, new Response(blob)); } catch {}
    return URL.createObjectURL(blob);
  },
  // Dès que le MJ annonce un décor, on lance l'image pendant la narration
  preparer(d) { if (d) this.image(d); },
};

// ---------- Portraits des personnages, peints par Gemini à la création ----------
// Le physique choisi par le joueur + les traits de son peuple + une tenue de sa classe ; pose, expression,
// tenue, lumière et fond tirés au hasard à chaque fois pour que deux portraits ne se ressemblent jamais.
// L'image (JPEG 640×960) est gardée sur l'appareil (Cache Storage, sinon localStorage) ; la fiche n'en garde que l'identifiant.
const Portraits = {
  memoire: {}, enCours: {}, erreur: "",
  PHYSIQUE: {
    genre: [["homme", "Homme"], ["femme", "Femme"]],
    age: [["jeune", "Jeune adulte"], ["adulte", "Adulte"], ["mur", "D'âge mûr"], ["vieux", "Âgé"]],
    carrure: [["mince", "Mince et élancée", "silhouette mince et élancée"], ["athletique", "Athlétique", "carrure athlétique"],
      ["costaud", "Costaude", "carrure costaude, larges épaules"], ["massif", "Massive et imposante", "corps massif et imposant"],
      ["menu", "Petite et menue", "silhouette petite et menue"], ["rond", "Ronde et solide", "silhouette ronde et solide"]],
    cheveux: [["noirs", "Noirs", "noire"], ["bruns", "Bruns", "brune"], ["chatains", "Châtains", "châtain"], ["roux", "Roux", "rousse"],
      ["blonds", "Blonds", "blonde"], ["blancs", "Blancs ou gris", "blanche"], ["chauve", "Chauve ou crâne rasé", ""]],
    coiffure: [["courts", "Courts", "coupés courts"], ["longs", "Longs et libres", "longs et libres"], ["tresses", "Tressés", "tressés"],
      ["attaches", "Attachés (queue, chignon)", "attachés en queue ou en chignon"], ["rases", "Rasés sur les côtés", "rasés sur les côtés"], ["hirsutes", "En bataille", "en bataille"]],
    signe: ["Une cicatrice au visage", "Des tatouages", "Des taches de rousseur", "Des bijoux et piercings", "Des yeux de deux couleurs", "Aucun"],
  },
  PEUPLES: {
    humain: "", "haut-elfe": "silhouette élancée, oreilles pointues, traits fins et altiers", "elfe-bois": "peau hâlée, oreilles pointues, feuilles mêlées aux cheveux",
    drow: "peau gris-violet sombre, yeux rouges, oreilles pointues", "nain-collines": "corps petit et trapu, teint buriné", "nain-montagnes": "corps petit, massif et très musclé",
    "pied-leger": "toute petite taille (un halfelin), visage jovial et vif", robuste: "toute petite taille (un halfelin), silhouette trapue, joues rondes",
    "gnome-forets": "taille minuscule (un gnome), nez pointu, yeux pétillants", "gnome-roches": "taille minuscule (un gnome), grand nez, lunettes de bricoleur sur le front",
    "demi-elfe": "oreilles légèrement pointues, traits mêlant humain et elfe", "demi-orc": "peau gris-vert, mâchoire forte, petites défenses",
    drakeide: "tête de dragon sans ailes, museau écailleux, pas de cheveux", tieffelin: "peau rouge, cornes recourbées, longue queue, yeux dorés sans pupille",
  },
  ECAILLES: { noir: "noires", bleu: "bleues", airain: "couleur laiton", bronze: "couleur bronze", cuivre: "cuivrées", or: "dorées", rouge: "rouges", argent: "argentées", blanc: "blanches", vert: "vertes" },
  TENUES: {
    barbare: ["peintures de guerre bleues, fourrures d'ours sur les épaules, colliers de crocs", "cicatrices et tatouages tribaux, cape de peau de loup", "perles d'os dans les cheveux, brassards de cuir clouté, peintures rouges sur le visage", "manteau de fourrure blanche des terres gelées, givre sur les épaules"],
    barde: ["pourpoint coloré et cape élégante, chapeau à plume", "tenue de voyageur en cuir patiné, foulard de soie, bijoux dépareillés", "habit de scène en velours brodé d'or, collerette", "manteau de conteur à capuche, notes de musique lumineuses qui flottent autour"],
    clerc: ["cotte de mailles et tabard frappé d'un soleil, symbole sacré qui rayonne", "robe blanche brodée d'argent, chapelet au poignet, halo de lumière", "armure lourde gravée de prières, symbole sacré en pendentif", "robe de pèlerin usée, bandages, symbole sacré en bois serré contre le cœur"],
    druide: ["robe de cuir et de feuilles, capuche ornée de bois de cerf", "manteau de mousse et d'écorce, fleurs sauvages dans les cheveux", "peaux de bêtes et plumes de corbeau, peintures d'argile sur le visage", "tunique verte simple, lierre qui pousse le long des bras"],
    ensorceleur: ["tenue sombre et ajustée, flammes magiques autour des mains", "longue robe aux reflets changeants, éclairs qui crépitent", "habits nobles déchirés, fines écailles qui brillent sur les joues", "tenue de voyage simple, givre magique qui flotte autour des doigts"],
    guerrier: ["armure de plates usée et cabossée, cape rouge", "cotte de mailles sous un tabard de mercenaire", "armure de cuir renforcé, épaulière unique, foulard de soldat", "armure lamellaire laquée, cheveux attachés haut"],
    magicien: ["robe bleu nuit brodée d'étoiles, grimoire qui flotte devant lui", "robe d'érudit pourpre, lunettes, plume derrière l'oreille, parchemins", "manteau gris de voyage, runes lumineuses qui tournent dans l'air", "robe noire à col haut, pendentif en crâne de corbeau, lueur violette"],
    moine: ["tenue de toile safran serrée par une ceinture", "kimono sombre de combattant, bandages aux poignets", "robe grise de monastère de montagne, chapelet de bois", "tenue légère, tatouages de méditation, aura d'énergie bleue autour des poings"],
    occultiste: ["manteau à col haut, pendentif à œil étrange, énergie violette", "tenue de noble décadent, yeux entièrement noirs, ombres vivantes", "robe verte de pacte féerique, couronne de ronces", "haillons marqués de symboles infernaux, flammes vertes dans la main"],
    paladin: ["armure étincelante ornée d'or, aura de lumière dorée", "armure noire et argent, tabard blasonné", "armure de mailles légère, cape blanche, couronne de feuilles", "armure ancienne de famille, symbole divin sur la poitrine"],
    rodeur: ["cape verte à capuche et armure de cuir", "manteau de fourrure de chasseur, trophées de griffes", "tenue de cuir couleur sable, foulard contre le vent", "cape grise de pisteur couverte de feuilles, peinture de camouflage"],
    roublard: ["cuir noir ajusté et capuchon, foulard sur le bas du visage", "tenue de citadin élégant, gilet brodé, bagues à tous les doigts", "habits de docker rapiécés, casquette", "cape sombre, crochets de serrurier à la ceinture, masque de bal"],
  },
  POSES: ["en vue de trois quarts, regard droit vers le spectateur", "de profil, le corps tourné vers la gauche, regard au loin", "de face, bras croisés", "le buste penché en avant, prêt à agir",
    "regardant par-dessus l'épaule", "une main levée près du visage", "de trois quarts dos, se retournant vers le spectateur", "le dos appuyé contre un mur, détendu"],
  EXPRESSIONS: ["regard farouche", "sourire confiant", "air pensif et grave", "rire franc", "regard méfiant", "calme serein", "air fatigué mais déterminé", "sourire en coin malicieux"],
  FONDS: ["une forêt brumeuse", "une taverne chaleureuse éclairée aux bougies", "des ruines de pierre au crépuscule", "un ciel d'orage", "une caverne éclairée par une torche",
    "un port au lever du soleil", "une bibliothèque ancienne", "des montagnes enneigées", "un marais nocturne sous la lune", "un temple aux vitraux colorés"],
  LUMIERES: ["clair-obscur dramatique venant du haut", "lumière dorée de fin de journée", "lumière froide et bleutée", "lueur chaude d'un feu de camp", "contre-jour qui dessine la silhouette"],
  hasard: t => t[Math.floor(Math.random() * t.length)],

  // Choix du joueur (au hasard si « peu importe ») → texte d'apparence, gardé sur la fiche et donné au MJ
  apparence(c) {
    const P = this.PHYSIQUE, h = this.hasard, pris = (cle, liste) => (c[cle] && c[cle] !== "hasard" ? liste.find(x => x[0] === c[cle]) : null) || h(liste);
    const genre = pris("genre", P.genre)[0], age = pris("age", P.age)[0];
    const qui = { homme: { jeune: "un jeune homme", adulte: "un homme", mur: "un homme d'âge mûr", vieux: "un vieil homme" },
      femme: { jeune: "une jeune femme", adulte: "une femme", mur: "une femme d'âge mûr", vieux: "une vieille femme" } }[genre][age];
    const carrure = pris("carrure", P.carrure)[2];
    const ch = pris("cheveux", P.cheveux), co = pris("coiffure", P.coiffure);
    const drak = c.peuple === "drakeide";
    let cheveux = drak ? "" : ch[0] === "chauve" ? "crâne chauve" : `cheveux ${ch[1].toLowerCase().replace(" ou gris", "")} ${co[2]}`;
    if (!drak && genre === "homme" && /^nain/.test(c.sousRace || c.peuple) && age !== "jeune") cheveux += `${cheveux ? ", " : ""}barbe ${ch[2] || "grise"} fournie`;
    const signe = c.signe && !/^(aucun|hasard)$/i.test(c.signe) ? c.signe.charAt(0).toLowerCase() + c.signe.slice(1) : "";
    return { genre, texte: [qui, carrure, cheveux, signe].filter(Boolean).join(", ") };
  },
  consigne(c, apparence) {
    const peuple = trouver(REGLES.peuples, c.peuple), sr = trouver(peuple?.sousRaces, c.sousRace);
    const classe = trouver(REGLES.classes, c.classe), h = this.hasard;
    const traits = this.PEUPLES[sr && peuple.id !== "humain" && peuple.id !== "drakeide" ? sr.id : peuple?.id] ?? "";
    const ecailles = peuple?.id === "drakeide" && sr ? `, écailles ${this.ECAILLES[sr.id] || sr.nom.toLowerCase()}` : "";
    const nomPeuple = sr && peuple.id !== "humain" ? (peuple.id === "drakeide" ? `drakéide (${sr.nom.toLowerCase()})` : sr.nom.toLowerCase()) : (peuple?.nom || "").toLowerCase();
    const tenue = h(this.TENUES[classe?.id] || ["tenue d'aventurier usée par les voyages"]);
    return "Portrait peint réaliste pour un jeu de Donjons & Dragons, comme une illustration officielle de livre de jeu de rôle — pas une figurine, pas un jouet. " +
      `Le personnage : ${apparence}, de peuple ${nomPeuple}${traits ? ` (${traits}${ecailles})` : ecailles ? ` (${ecailles.slice(2)})` : ""}, ` +
      `${(classe?.nom || "aventurier").toLowerCase()} : ${tenue}. ${c.trait ? `Son caractère : ${c.trait}. ` : ""}` +
      `Pose : ${h(this.POSES)}. Expression : ${h(this.EXPRESSIONS)}. Sans arme visible. ` +
      `Cadrage en plan taille (de la tête à la taille). Éclairage : ${h(this.LUMIERES)}. Fond flou et sombre évoquant ${h(this.FONDS)}, qui se fond dans le noir sur les bords. ` +
      "Textures crédibles, couleurs riches, composition originale. Format portrait vertical 2:3. Aucun texte, aucune lettre, aucun cadre, aucune interface.";
  },
  // Lance (ou relance avec « nouveau ») le portrait du personnage c ; renvoie une promesse de l'identifiant
  lancer(c, nouveau = false) {
    const sig = JSON.stringify(["genre", "age", "carrure", "cheveux", "coiffure", "signe", "peuple", "sousRace", "classe"].map(k => c[k] || ""));
    if (!nouveau && c.portrait && c.portraitSig === sig) return Promise.resolve(c.portrait);
    if (!nouveau && this.enCours[sig]) return this.enCours[sig];
    const p = (async () => {
      const app = this.apparence(c);
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      await this.enregistrer(id, await this.generer(this.consigne(c, app.texte)));
      c.portrait = id; c.portraitSig = sig; c.apparence = app.texte; this.erreur = "";
      try { Preparation.sauver(); } catch {}
      return id;
    })();
    this.enCours[sig] = p;
    p.catch(e => { this.erreur = e.message; console.warn("Portrait Gemini :", e); }).finally(() => { if (this.enCours[sig] === p) delete this.enCours[sig]; });
    return p;
  },
  async generer(consigne) {
    const modele = Reglages.lire().modeleImage || MJ.GEMINI_IMAGE_DEFAUT;
    const rep = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": Reglages.lire().gemini },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: consigne }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "2:3" } } }),
    });
    if (!rep.ok) {
      const detail = (await rep.text()).slice(0, 300);
      if (rep.status === 404) throw new Error(`modèle d'images « ${modele} » introuvable`);
      if (rep.status === 429) throw new Error("quota Gemini dépassé");
      if (/billing|paid|free.?tier|FAILED_PRECONDITION/i.test(detail)) throw new Error("la génération d'images demande une clé Gemini avec facturation");
      throw new Error(`Gemini ${rep.status}`);
    }
    const json = await rep.json();
    const part = (json?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data || p.inline_data?.data);
    if (!part) throw new Error("aucune image reçue");
    const d = part.inlineData || part.inline_data;
    // Réduite en JPEG 640×960 : ~100 Ko au lieu de plusieurs Mo
    const img = await Decors.charger(`data:${d.mimeType || d.mime_type || "image/png"};base64,${d.data}`);
    const cv = document.createElement("canvas"); cv.width = 640; cv.height = 960;
    const x = cv.getContext("2d"), r = Math.max(640 / img.width, 960 / img.height);
    x.drawImage(img, (640 - img.width * r) / 2, (960 - img.height * r) / 2, img.width * r, img.height * r);
    return await new Promise(ok => cv.toBlob(ok, "image/jpeg", 0.85));
  },
  async enregistrer(id, blob) {
    this.memoire[id] = URL.createObjectURL(blob);
    try { const cache = await caches.open("dnd-portraits"); await cache.put(`https://portraits.local/${id}`, new Response(blob)); return; } catch {}
    try { localStorage.setItem("dnd_portrait_" + id, await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); })); } catch {}
  },
  // Adresse affichable du portrait, ou null s'il n'est pas sur cet appareil
  async url(id) {
    if (!id) return null;
    if (this.memoire[id]) return this.memoire[id];
    try { const cache = await caches.open("dnd-portraits"); const r = await cache.match(`https://portraits.local/${id}`); if (r) return (this.memoire[id] = URL.createObjectURL(await r.blob())); } catch {}
    try { const d = localStorage.getItem("dnd_portrait_" + id); if (d) return (this.memoire[id] = d); } catch {}
    return null;
  },
};

// ---------- Carte tactique ----------
const Carte = {
  images: {},
  charger(nom) {
    if (!this.images[nom]) {
      this.images[nom] = new Promise((ok, ko) => {
        const img = new Image();
        img.onload = () => ok(img); img.onerror = () => ko(new Error(`Carte introuvable : ${nom}`));
        img.src = `assets/cartes/${nom}?v=${(typeof ECHELLES_CARTES !== "undefined" && ECHELLES_CARTES[nom] || []).slice(0, 2).join("x")}`; // la version change avec la taille de l'image : une ancienne image du même nom n'est pas reprise du cache
      });
    }
    return this.images[nom];
  },
  // Lieu sans carte : l'image de décor (générique ou créée par Gemini), sinon un fond sombre avec un message
  sansCarte(canvas, decor = Partie.d?.dernier?.nomCarte === "aucune" ? Partie.d.dernier.decor : null) {
    canvas.width = 1600; canvas.height = 900;
    const c = canvas.getContext("2d"), g = c.createRadialGradient(800, 450, 50, 800, 450, 900);
    g.addColorStop(0, "#2a2117"); g.addColorStop(1, "#0b0907");
    c.fillStyle = g; c.fillRect(0, 0, 1600, 900);
    c.fillStyle = "#a89a85"; c.textAlign = "center"; c.textBaseline = "middle";
    const jeton = canvas._decor = Symbol();
    if (!decor) {
      c.font = "56px Georgia, serif"; c.fillText("Pas de carte pour ce lieu", 800, 420);
      c.font = "italic 36px Georgia, serif"; c.fillText("Écoute le récit du Maître du jeu", 800, 500);
      return;
    }
    c.font = "italic 40px Georgia, serif"; c.fillText(Decors.nom(decor) || "Le décor se dessine…", 800, 430);
    if (Decors.geminiActif() && decor.description) { c.font = "28px Georgia, serif"; c.fillText("🎨 Gemini peint le décor…", 800, 500); }
    Decors.image(decor).then(img => {
      if (!img || canvas._decor !== jeton) return;            // une autre scène a été dessinée entre-temps
      // Image « couvrante » (recadrée au centre), avec un léger vignettage pour rester dans l'ambiance
      const k = Math.max(1600 / img.naturalWidth, 900 / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      c.drawImage(img, (1600 - w) / 2, (900 - h) / 2, w, h);
      const v = c.createRadialGradient(800, 450, 420, 800, 450, 1000);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)");
      c.fillStyle = v; c.fillRect(0, 0, 1600, 900);
    });
  },
  async dessiner(canvas, nom, positions, fiches = [...(Partie.d?.fiches || []), ...(Partie.d?.ennemis || [])]) {
    if (!nom || nom === "aucune") { this.sansCarte(canvas); return; }
    let img;
    try { img = await this.charger(nom); }
    catch { delete this.images[nom]; img = await this.charger(MJ.CARTES_DISPONIBLES[0]); }
    const largeur = Math.min(img.naturalWidth, 1920);
    const ratio = largeur / img.naturalWidth;
    canvas.width = largeur; canvas.height = Math.round(img.naturalHeight * ratio);
    const c = canvas.getContext("2d");
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (!positions.length) positions = [{ nom: "Groupe", x: 50, y: 50, type: "pj" }];
    const pas = typeof Grille !== "undefined" ? Grille.dessiner(c, canvas, nom) : null;
    const vis = typeof Grille !== "undefined" ? Grille.dessinerLieux(c, canvas, nom, positions) : null;
    if (vis) positions = positions.filter(p => Grille.pionVisible(nom, p, vis));
    if (typeof Grille !== "undefined" && Grille.dessinerTour) Grille.dessinerTour(c, canvas, nom, positions, vis);
    const r = pas ? Math.max(8, Math.min(canvas.width / 90, pas * 0.4)) : Math.max(10, canvas.width / 90), police = Math.max(16, canvas.width / 60);
    c.font = `bold ${police}px Georgia, serif`; c.textBaseline = "middle";
    for (const p of positions) {
      const x = (p.x / 100) * canvas.width, y = (p.y / 100) * canvas.height;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = p.type === "pj" ? "rgba(0,120,255,.88)" : p.type === "ennemi" ? "rgba(255,50,50,.88)" : "rgba(50,200,50,.88)";
      c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke();
      c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.8)"; c.strokeText(p.nom, x + r + 6, y);
      c.fillStyle = "#fff"; c.fillText(p.nom, x + r + 6, y);
      // Barre de points de vie sous les personnages joueurs
      const f = p.type === "pj" && ficheParNom(fiches, p.nom);
      if (f && f.pvMax > 0) {
        const l = r * 3.2, h = Math.max(5, r * 0.45), bx = x - l / 2, by = y + r + 4, ratio = Math.max(0, Math.min(1, f.pv / f.pvMax));
        c.fillStyle = "rgba(0,0,0,.75)"; c.fillRect(bx - 2, by - 2, l + 4, h + 4);
        c.fillStyle = couleurPV(ratio); c.fillRect(bx, by, l * ratio, h);
      }
    }
  },
};

const sansAccentsMJ = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
// Retrouve une fiche par nom (« Lorien » correspond à « Lorien Ventelune »)
function ficheParNom(fiches, nom) {
  const n = sansAccentsMJ(nom);
  if (!n) return null;
  return (fiches || []).find(f => sansAccentsMJ(f.nom) === n) ||
         (fiches || []).find(f => { const m = sansAccentsMJ(f.nom); return m && (m.startsWith(n) || n.startsWith(m) || m.split(" ")[0] === n.split(" ")[0]); }) || null;
}
const couleurPV = ratio => ratio <= 0 ? "#6b1d1d" : ratio <= 1 / 3 ? "#e0453a" : ratio <= 2 / 3 ? "#e0a93a" : "#4caf50";

// ---------- Analyse de la réponse du MJ ----------
// « Pepin » pour « Pipin » : une seule lettre changée au milieu du nom d'un personnage joueur (jamais le nom d'un PNJ ou d'un monstre connu)
function corrigerNomsPJ(texte) {
  const noms = (Partie.d?.fiches || []).map(f => String(f.nom || "")).filter(n => /^\p{Lu}\p{L}{4,}$/u.test(n)); if (!noms.length) return texte;
  let connus = null;
  return texte.replace(/(?<![\p{L}-])\p{Lu}\p{L}{4,}(?![\p{L}-])/gu, m => {
    const n = noms.find(n => n !== m && n.length === m.length && n[0] === m[0] && n.at(-1) === m.at(-1) && [...n].filter((c, i) => c !== m[i]).length === 1); if (!n || noms.includes(m)) return m;
    if (!connus) { let livre = []; try { const l = livreDeTrame(); livre = l ? Livre.nomsPropres(l, Partie.d.trame?.chapitre || "").pnj : []; } catch { } connus = new Set([...(Partie.d.carnet?.pnj || []).map(p => p.nom), ...livre, ...(Partie.d.ennemis || []).map(e => e.nom), ...(Partie.d.allies || []).map(a => a.nom)].flatMap(x => String(x || "").split(/\s+/))); }
    return connus.has(m) ? m : n;
  });
}
function decouperSegments(texte) {
  const segments = [], re = /\[([\p{L}_]+)\]([\s\S]*?)\[\/\1\]/gu;
  let dernier = 0, m, enAttente = [], orphelins = [];
  // « …quand soudain ⟦roar⟧ un rugissement… » → texte sans marqueur + { nom, frac } (position dans le texte, de 0 à 1)
  const ajouter = (role, brut, fin = false, nom = "") => {
    const sfx = [];
    let propre = "", der = 0, k;
    const r = /⟦([^⟧]*)⟧/g;
    while ((k = r.exec(brut))) { propre += brut.slice(der, k.index); sfx.push({ nom: k[1].trim(), pos: propre.replace(/⟪[^⟫]*⟫/g, "").replace(/^\s+/, "").length }); der = r.lastIndex; }
    propre = (propre + brut.slice(der)).replace(/[ \t]{2,}/g, " ").trim();
    const voix = /⟪/.test(propre) ? propre : null;     // tons pour ElevenLabs v3
    // (un son retiré laisse parfois « torche , » : pas d'espace avant une virgule ou un point)
    propre = propre.replace(/⟪[^⟫]*⟫\s*/g, "").replace(/[ \t]{2,}/g, " ").replace(/[ \t]+([,.…])/g, "$1").trim();
    if (!propre) { (fin ? orphelins : enAttente).push(...sfx.map(x => ({ nom: x.nom, frac: 0 }))); return; }
    const n = Math.max(1, propre.length);
    segments.push({ role, ...(nom ? { nom } : {}), texte: propre, ...(voix ? { voix } : {}), sfx: [...enAttente, ...sfx.map(x => ({ nom: x.nom, frac: Math.min(1, x.pos / n) }))] });
    enAttente = [];
  };
  const libre = (t, fin) => ajouter("narrateur", t.replace(/\[\/?[^\]]+\]/g, ""), fin);
  while ((m = re.exec(texte))) {
    libre(texte.slice(dernier, m.index));
    const nom = (m[2].match(/\[nom\s*:\s*([^\]|]{2,40})\]/i) || [])[1]?.trim() || "";
    ajouter(m[1].toLowerCase(), m[2].replace(/\[\/?[^\]]+\]/g, ""), false, nom);
    dernier = re.lastIndex;
  }
  libre(texte.slice(dernier), true);
  // Au plus 3 sons par réponse (ceux placés dans le récit d'abord), noms inconnus retirés
  let n = 0;
  for (const s of segments) s.sfx = s.sfx.filter(x => cleSfx(x.nom) && n++ < MAX_SFX);
  // Son mis tout à la fin du message (ancienne habitude) : au début de la scène, s'il reste de la place
  const reste = [...orphelins, ...enAttente].filter(x => cleSfx(x.nom)).slice(0, Math.max(0, MAX_SFX - n));
  if (reste.length && segments.length) segments[0].sfx.unshift(...reste);
  return segments;
}

// Durée d'un sort en minutes (« concentration, jusqu'à 10 minutes », « 8 heures », « 1 round ») ; null si instantané ou permanent
function dureeSortMinutes(duree) {
  const m = sansAccentsMJ(duree || "").match(/(\d+)\s*(round|minute|heure|jour)/);
  return m ? +m[1] * { round: 0.1, minute: 1, heure: 60, jour: 1440 }[m[2]] : null;
}
// Un repos (1 h ou 8 h) a fait passer le temps : la concentration et les sorts notés « (8 heures) »… plus courts prennent fin
function finSortsExpires(f, minutes, notifications) {
  if (typeof Combat === "undefined") return;
  f.etats = (f.etats || []).filter(e => {
    const conc = e.match(/^concentration\s*:\s*(.+)$/i);
    const s = Combat.sort(conc ? conc[1] : e.replace(/\s*\(.*$/, ""));
    const note = e.match(/\((\d+\s*(?:round|minute|heure|jour)s?)\)/i);
    // État écrit par le MJ avec sa durée (« Désavantage aux tests de caractéristique (1 heure) ») : il expire aussi
    if (!s && note) {
      const d = dureeSortMinutes(note[1]);
      if (d == null || d > minutes) return true;
      notifications.push(`⏳ ${f.nom} : ${e.replace(/\s*\(.*$/, "")} prend fin (durée écoulée)`);
      return false;
    }
    // Inspiration bardique non utilisée : elle se perd au bout de 10 minutes
    if (/^inspiration bardique/i.test(e) && minutes >= 10) return false;
    if (!s) return true;
    const d = dureeSortMinutes(note ? note[1] : s.duree);
    if (d == null || d > minutes) return true;
    notifications.push(`⏳ ${f.nom} : ${s.nom} prend fin (durée écoulée)`);
    return false;
  });
}
// Restauration arcanique (magicien, une fois par jour, au repos court) : récupère des emplacements
// dont la somme des niveaux ne dépasse pas la moitié du niveau de magicien (arrondie au supérieur), aucun de niveau 6+
function restaurationArcanique(f, notifications) {
  const r = Object.entries(f.ressources || {}).find(([k]) => /restauration arcanique/i.test(k))?.[1];
  if (!r || !(r.reste > 0) || typeof Combat === "undefined") return;
  const niv = classesDeFiche(f).find(x => x.id === "magicien")?.niveau || f.niveau || 1;
  const e = Combat.lireEmplacements(f);
  let budget = Math.ceil(niv / 2); const rendus = [];
  for (const n of Object.keys(e.niveaux).map(Number).filter(n => n < 6).sort((a, b) => b - a))
    while (n <= budget && e.niveaux[n].reste < e.niveaux[n].max) { e.niveaux[n].reste++; budget -= n; rendus.push(n); }
  if (!rendus.length) return;
  r.reste--;
  Combat.ecrireEmplacements(f, e);
  notifications.push(`📘 ${f.nom} : Restauration arcanique, emplacement${rendus.length > 1 ? "s" : ""} de niveau ${rendus.join(", ")} récupéré${rendus.length > 1 ? "s" : ""} (${f.emplacements})`);
}

// ---------- Idées d'actions : seulement celles du personnage qui a la parole ----------
const IDEES_COMPETENCES = { "Acrobaties": "🤸 Passer par un chemin acrobatique", "Arcanes": "🔮 Chercher des traces de magie", "Athlétisme": "💪 Grimper, pousser ou forcer un obstacle", "Discrétion": "🤫 Avancer sans me faire voir",
  "Dressage": "🐾 Calmer ou observer un animal", "Escamotage": "🖐️ Prendre un objet discrètement", "Histoire": "📜 Me rappeler l'histoire du lieu", "Intimidation": "😠 Impressionner quelqu'un", "Intuition": "👁️ Deviner si on me ment",
  "Investigation": "🔍 Fouiller les lieux en détail", "Médecine": "🩹 Examiner un blessé ou un corps", "Nature": "🌿 Étudier les plantes et le terrain", "Perception": "👂 Écouter et observer autour de moi", "Persuasion": "💬 Convaincre avec de bons arguments",
  "Religion": "🙏 Reconnaître un symbole sacré", "Représentation": "🎵 Attirer l'attention avec un numéro", "Survie": "👣 Chercher des traces au sol", "Tromperie": "🎭 Raconter un mensonge crédible" };
// Une idée sans nom convient-elle à ce personnage ? (pas le sort, l'arme ou l'action d'un autre)
function ideeConvient(texte, f) {
  const t = sansAccentsMJ(texte).replace(/^[^a-z]+/, ""), autres = (Partie.d.fiches || []).filter(x => x !== f);
  const prenom = x => sansAccentsMJ(x.nom).split(" ")[0];
  if (autres.some(x => t.startsWith(prenom(x) + " ") || new RegExp(`\\b(demander? a|dire a|laisser?|faire|aider?|envoyer) ${prenom(x)}\\b`).test(t))) return false;
  if (new RegExp(`\\b(a|laisser?|faire|aider?|envoyer) ${prenom(f)}\\b`).test(t)) return false;   // idée destinée aux autres
  const sorts = x => [...(x.sorts || []), ...(x.sortsPrepares || [])].map(s => sansAccentsMJ(nomSort(s)));
  const siens = sorts(f);
  if (autres.some(x => sorts(x).some(s => s.length > 3 && t.includes(s) && !siens.includes(s)))) return false;
  const arme = typeof armeDans === "function" && armeDans(texte);
  if (arme && !(f.inventaire || []).some(o => armeDans(o)?.nom === arme.nom || sansAccentsMJ(o).includes(sansAccentsMJ(arme.nom).split(" ")[0]))) return false;
  const id = classesDeFiche(f).map(c => c.id), RESERVE = { barbare: /\brage\b/, roublard: /sournoise/, paladin: /chatiment|imposition des mains|sens divin/, barde: /inspiration bardique/, moine: /deluge de coups|\bki\b/, druide: /forme animale|forme sauvage/, clerc: /canalisation|renvoi des morts/ };
  if (Object.entries(RESERVE).some(([c, re]) => re.test(t) && !id.includes(c))) return false;
  return true;
}
// Idées calculées d'après la fiche, quand le MJ n'en a pas donné assez pour ce personnage
function ideesPropres(f) {
  const res = [], ennemis = Combat.vivants();
  if (ennemis.length) {
    const dist = e => Grille.entre(f.nom, e.nom) ?? 999, vus = ennemis.filter(e => Grille.ligneDeVue(f.nom, e.nom)?.vue !== false);
    const e = (vus.length ? vus : ennemis).slice().sort((a, b) => dist(a) - dist(b))[0];
    const blesse = (Partie.d.fiches || []).find(x => x !== f && (x.pv ?? 1) <= 0 && !(x.etats || []).some(s => /^mort$/i.test(s)));
    const soin = (f.sorts || []).map(nomSort).find(s => /^(soins|mot de guerison)/.test(sansAccentsMJ(s)));
    const place = typeof Combat.lireEmplacements === "function" ? Object.values(Combat.lireEmplacements(f).niveaux || {}).some(n => n.reste > 0) : true;
    if (blesse && soin && place) res.push(`💚 Lancer ${soin} sur ${blesse.nom}`);
    const armes = attaquesFiche(f).filter(a => a.nom !== "Mains nues").sort((a, b) => b.attaque - a.attaque), tour = (f.sorts || []).map(s => Combat.sort(nomSort(s))).find(s => s && s.niveau === 0 && s.degats);
    if (tour) res.push(`✨ Lancer ${tour.nom} sur ${e.nom}`);
    if (armes[0]) res.push(`⚔️ Attaquer ${e.nom} (${armes[0].nom.toLowerCase()})`);
    if ((f.pv ?? 1) <= (f.pvMax || 1) / 3 && (f.inventaire || []).some(o => /potion de (soin|guerison)/.test(sansAccentsMJ(o)))) res.unshift("🧪 Boire une potion de soins");
    res.push("🛡️ Esquiver pour me protéger");
  } else {
    const comps = (f.competences || []).map(c => Object.keys(IDEES_COMPETENCES).find(k => sansAccentsMJ(c).startsWith(sansAccentsMJ(k)))).filter(Boolean);
    const k = (Partie.d.tours || 0) % Math.max(1, comps.length);
    [...comps.slice(k), ...comps.slice(0, k)].slice(0, 3).forEach(c => res.push(IDEES_COMPETENCES[c]));
    if (res.length < 3) res.push("👀 Observer attentivement les lieux");
  }
  return res;
}
function suggestionsPour(aides, nom) {
  const liste = aides?.suggestions || [], fiches = Partie.d.fiches || [], f = nom && ficheParNom(fiches, nom);
  if (!f) return liste.slice(0, 3);
  if ((f.etats || []).some(e => /^(mort|inconscient|stable)$/i.test(e))) return [];
  const meme = x => sansAccentsMJ(x) === sansAccentsMJ(f.nom), tourAutre = ficheParNom(fiches, aides?.tour || "§") && !meme(ficheParNom(fiches, aides.tour).nom);
  let res = [];
  for (const s of liste) {
    const m = String(s).match(/^[^\p{L}]*([^:]{1,30}?)\s*:\s*(.+)$/u), pour = m && ficheParNom(fiches, m[1].trim());
    if (pour) { if (meme(pour.nom)) res.push(m[2].trim()); }
    else if (!tourAutre && ideeConvient(s, f)) res.push(s);
  }
  res = suggestionsPossibles(res, f.nom).slice(0, 3);
  for (const x of suggestionsPossibles(ideesPropres(f), f.nom)) if (res.length < 2 && !res.includes(x)) res.push(x);
  // Groupe séparé : rejoindre un compagnon d'un autre étage
  if (!Combat.vivants().length && Grille.groupeSepare()) {
    const ou = n => Grille.pion(n, Grille.carte().positions || []) ? Grille.carte().nom : Grille.carteDe(n);
    const la = fiches.find(x => x !== f && ou(x.nom) && ou(f.nom) && ou(x.nom) !== ou(f.nom));
    if (la) res = [...res.slice(0, 3), `🪜 Rejoindre ${la.nom}`];
  }
  return res;
}
// Suggestions du MJ : on retire un sort de niveau 1+ que le personnage dont c'est le tour ne peut plus lancer (plus d'emplacement)
function suggestionsPossibles(sugg, tour) {
  try {
    const f = tour && ficheParNom(Partie.d.fiches || [], tour);
    if (!f || !sugg?.length || typeof Combat === "undefined" || !Combat.lireEmplacements) return sugg;
    const e = Combat.lireEmplacements(f);
    // Sorts impossibles maintenant (pas préparés, sans emplacement, hors de portée, action déjà prise) : on ne les propose pas
    const sorts = [...new Set([...(f.sorts || []), ...(f.sortsPrepares || [])].map(x => Combat.sort(nomSort(x))).filter(Boolean))].filter(x => Combat.motifSort(f, x.nom));
    if (!sorts.length) return sugg;
    const garde = sugg.filter(t => {
      const n = sansAccentsMJ(t);
      return !sorts.some(x => n.includes(sansAccentsMJ(x.nom)) && !(x.rituel && /rituel/.test(n)) && !(/approch|avanc|rejoin/.test(n) && Combat.motifSort(f, x.nom) === "hors de portée"));
    });
    return garde.length ? garde : sugg;
  } catch { return sugg; }
}

// Blocs d'aide de jeu : [SUGGESTIONS], [TOUR], [INITIATIVE], [JET] (affichés à l'écran, jamais lus)
function extraireAides(texte) {
  const aides = { suggestions: [], tour: "", initiative: [], jets: [] };
  const bloc = nom => new RegExp(`\\[${nom}\\]([\\s\\S]*?)\\[\\/${nom}\\]`, "gi");
  texte = texte.replace(bloc("SUGGESTIONS"), (_, c) => {
    aides.suggestions = c.split("\n").map(l => l.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, "").replace(/\*\*/g, "").trim()).filter(Boolean).slice(0, 24);
    return "";
  });
  texte = texte.replace(bloc("TOUR"), (_, c) => { aides.tour = c.replace(/\*\*/g, "").trim(); return ""; });
  texte = texte.replace(bloc("INITIATIVE"), (_, c) => { aides.initiative = c.split(/[,;\n>›]+/).map(x => x.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean); return ""; });
  texte = texte.replace(bloc("JET"), (_, c) => {
    const [perso, nom, expr, ...autres] = c.split("|").map(x => (x || "").replace(/\*\*/g, "").trim());
    // 4e champ : la cible d'une attaque, ou le DD du test (« DD 15 ») fixé avant le jet et caché aux joueurs
    const ddTxt = autres.find(x => /^DD\s*\d+/i.test(x)), cible = autres.find(x => x && !/^DD\s*\d+/i.test(x));
    if (nom) aides.jets.push({ perso: perso || "Groupe", nom, expr: expr || "+0", ...(cible ? { cible } : {}), ...(ddTxt ? { dd: parseInt(ddTxt.replace(/\D/g, ""), 10) } : {}) });
    return "";
  });
  return { texte, aides };
}

// Lance un jet demandé par le MJ : « +3 » = d20 + 3 ; « 1d8+3 » = dégâts ; avantage / désavantage dans le nom
// doubler : coup critique, on lance deux fois les dés de dégâts (le modificateur ne compte qu'une fois)
// avEtats : avantage (1) ou désavantage (−1) venant des états ; il s'annule avec la source contraire
// Dés physiques : valeurs lues sur les vrais dés de la table (d20 : le ou les dés ; dégâts : total des dés, sans le bonus)
let DES_IMPOSES = null;
function lancerJetMJ(jet, doubler = false, avEtats = 0) {
  const expr = jet.expr.replace(/\s+/g, "").replace(/^\(|\)$/g, "").toLowerCase().replace(/dé/g, "d");
  const avNom = /d[ée]savantage/i.test(jet.nom) && !/sans d[ée]savantage/i.test(jet.nom) ? -1
    : /avantage/i.test(jet.nom) && !/sans avantage/i.test(jet.nom) ? 1 : 0;
  const sources = [avNom, avEtats].filter(Boolean);
  const avantage = sources.includes(1) && sources.includes(-1) ? 0 : (sources[0] || 0);
  const de = (n, f) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * f));
  // « 1d8+2d6+3 » → termes ; un seul d20 = test, attaque ou sauvegarde ; sinon jet de dégâts ou de soins
  const termes = (expr.match(/[+-]?[^+-]+/g) || []).map(t => {
    const d = t.match(/^([+-]?)(\d*)d(\d+)$/);
    return d ? { signe: d[1] === "-" ? -1 : 1, n: +d[2] || 1, f: +d[3] } : { valeur: +t || 0 };
  });
  const des = termes.filter(t => t.f);
  // Dégâts ou soins fixes, sans dé (coup à mains nues « 1 + Force », « 2 ») : c'est la valeur, pas un d20
  if (!des.length && /d[eé]g[aâ]ts|soins?\b|gu[eé]ri|regagne/i.test(jet.nom || "")) {
    const v = termes.reduce((a, t) => a + t.valeur, 0);
    return { total: Math.max(0, v), naturel: null, doubler, desLances: [], detail: `${v} (valeur fixe${doubler ? ", pas de dé à doubler" : ""})` };
  }
  if (des.length && !(des.length === 1 && des[0].f === 20 && des[0].n === 1)) {
    let total = 0; const morceaux = [];
    if (DES_IMPOSES?.length) {
      const mod = termes.filter(t => !t.f).reduce((a, t) => a + t.valeur, 0), lu = DES_IMPOSES[0];
      const desTxt = des.map(t => `${t.signe < 0 ? "−" : ""}${doubler ? t.n * 2 : t.n}d${t.f}`).join(" + ");
      return { total: Math.max(0, lu + mod), naturel: null, doubler, physique: true,
        detail: `${desTxt} [dés de la table : ${lu}]${mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : ""}${doubler ? " (coup critique : dés doublés)" : ""}` };
    }
    const desLances = [];
    termes.forEach(t => {
      if (!t.f) { total += t.valeur; return; }
      const n = doubler ? t.n * 2 : t.n, tirage = de(n, t.f);
      tirage.forEach(v => desLances.push({ f: t.f, v }));
      total += t.signe * tirage.reduce((a, b) => a + b, 0);
      morceaux.push(`${t.signe < 0 ? "−" : ""}${n}d${t.f} [${tirage.join(", ")}]`);
    });
    const mod = termes.filter(t => !t.f).reduce((a, t) => a + t.valeur, 0);
    return { total: Math.max(0, total), naturel: null, doubler, desLances,
      detail: `${morceaux.join(" + ")}${mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : ""}${doubler ? " (coup critique : dés doublés)" : ""}` };
  }
  const mod = termes.filter(t => !t.f).reduce((a, t) => a + t.valeur, 0);
  const tirages = DES_IMPOSES?.length ? DES_IMPOSES.slice(0, avantage ? 2 : 1) : de(avantage ? 2 : 1, 20);
  const d20 = avantage > 0 ? Math.max(...tirages) : avantage < 0 ? Math.min(...tirages) : tirages[0];
  const total = d20 + mod;
  const detail = `d20${avantage ? ` (${tirages.join(" et ")}, ${avantage > 0 ? "avantage" : "désavantage"})` : ""} = ${d20}, ${mod >= 0 ? "+" : ""}${mod}`;
  return { total, detail, naturel: d20 === 20 ? 20 : d20 === 1 ? 1 : null, desLances: DES_IMPOSES?.length ? [] : tirages.map(v => ({ f: 20, v })) };
}

function lireJSON(texte) {
  const t = (texte || "").replace(/```(?:json)?/gi, "");
  const debut = Math.min(...["[", "{"].map(c => t.indexOf(c)).filter(i => i >= 0));
  const fin = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (!isFinite(debut) || fin < debut) return null;
  try { return JSON.parse(t.slice(debut, fin + 1)); } catch { return null; }
}

// Met à jour fiches, PV, montées de niveau et carnet à partir des blocs cachés du MJ
// ---------- Objets d'une fiche ----------
// Une ligne d'inventaire peut contenir plusieurs objets (« une épée longue et un bouclier », « deux dagues ») : donner le bouclier ne fait pas perdre l'épée
const NOMBRES_OBJET = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
function lireObjet(x) {
  const t = sansAccentsMJ(x).replace(/’/g, "'").replace(/\s*\([^)]*\)/g, "").trim(), m = t.match(/^(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+(.*)$/);
  const nom = (m ? m[2] : t).replace(/^(?:les?|la|l'|des|du|ses?|sa|son|mon|ma|mes)\s*(?=\S{3})/, "").split(/\s+/).map(w => w.length > 3 ? w.replace(/[sx]$/, "") : w).join(" ");
  return { n: m ? NOMBRES_OBJET[m[1]] || +m[1] : 1, compte: !!m, nom };
}
// Retire un objet et rend { ligne } (ce qui a été enlevé), ou null si le personnage ne l'a pas
function retirerObjet(f, objet, essai) {
  const inv = f.inventaire || [], cle = sansAccentsMJ(objet), voulu = lireObjet(objet), fin = r => ({ ligne: r });
  let i = inv.findIndex(o => sansAccentsMJ(o) === cle);
  if (i >= 0) { const r = inv[i]; if (!essai) inv.splice(i, 1); return fin(r); }
  const parts = o => /\(/.test(o) ? [String(o)] : String(o).split(/,\s*|\s+et\s+(?=(?:une?|des|deux|trois|quatre|cinq|six|dix|\d+)\s)/).map(x => x.trim()).filter(Boolean);
  for (const exact of [true, false]) for (i = 0; i < inv.length; i++) {
    const l = parts(inv[i]), k = l.findIndex(p => { const a = lireObjet(p).nom; return exact ? a === voulu.nom : voulu.nom.length > 3 && ` ${a} `.includes(` ${voulu.nom} `); });
    if (k < 0) continue;
    if (essai) return fin(l[k]);
    const a = lireObjet(l[k]), reste = a.compte && a.n > voulu.n ? a.n - voulu.n : 0;
    if (reste) l[k] = l[k].replace(/^\S+/, String(reste)).replace(/^1 (\S{3,}?)s(?=\s|$)/, "1 $1"); else l.splice(k, 1);
    if (!reste && !l.length) inv.splice(i, 1); else inv[i] = l.join(", ");
    return fin(objet);
  }
  i = inv.findIndex(o => sansAccentsMJ(o).includes(cle) || cle.includes(sansAccentsMJ(o)));
  if (i >= 0) { const r = inv[i]; if (!essai) inv.splice(i, 1); return fin(r); }
  // Faute de frappe du MJ (« deux épépies courtes ») : le seul objet au nom presque identique
  if (voulu.nom.length >= 10 && !/\d/.test(voulu.nom)) {
    const ecart = (a, b) => { let l = Array.from({ length: b.length + 1 }, (_, j) => j); for (let x = 1; x <= a.length; x++) { const n = [x]; for (let y = 1; y <= b.length; y++) n[y] = Math.min(l[y] + 1, n[y - 1] + 1, l[y - 1] + (a[x - 1] !== b[y - 1])); l = n; } return l[b.length]; };
    const c = inv.flatMap(o => parts(o)).filter(p => { const n = lireObjet(p).nom; return !/\d/.test(n) && Math.abs(n.length - voulu.nom.length) <= 2 && ecart(n, voulu.nom) <= 2; });
    if (c.length === 1) return retirerObjet(f, `${voulu.compte ? voulu.n : ""} ${lireObjet(c[0]).nom}`.trim(), essai);
  }
  // Rangé dans un sac d'équipement (« corde » du sac d'exploration) : sorti une seule fois
  const premier = voulu.nom.split(" ")[0], sac = premier.length > 3 && typeof sacDe === "function" && inv.find(o => { const s = sacDe(String(o)); return s && new RegExp(`\\b${premier.replace(/[^a-z-]/g, "")}`).test(sansAccentsMJ(s[2])); });
  if (sac && !(f.sortiDuSac || []).includes(premier)) { if (!essai) (f.sortiDuSac ||= []).push(premier); return fin(objet); }
  return null;
}
// ---------- Argent : f.po = pièces d'or avec deux décimales (12,53 = 12 po, 5 pa, 3 pc) ----------
const cuivreDe = f => Math.round((+f?.po || 0) * 100);
function texteSomme(pc) {
  const n = Math.round(Math.abs(pc)), l = [[Math.floor(n / 100), "po"], [Math.floor(n % 100 / 10), "pa"], [n % 10, "pc"]].filter(x => x[0]);
  return l.length ? l.map(x => x.join(" ")).join(", ") : "0 po";
}
const surPlace = o => { const p = prixObjet(o); return !!p?.s && !/pain|fromage|bouteille|vin fin|pichet/.test(p.n); };
const texteOr = f => texteSomme(cuivreDe(f));
// « -5 pa », « +2 po 5 pa », « -1,5 », « 3 pp », « 1 500 » → pièces de cuivre (null si illisible)
function lireSomme(x) {
  const t = sansAccentsMJ(String(x ?? "")).toLowerCase().replace(/[−–]/g, "-").replace(/[\u00a0\u202f]/g, " ").replace(/pieces? (?:d'|de )/g, "p:").trim(), signe = /^-/.test(t) ? -1 : 1; let n = 0, vu = false;
  for (const m of t.matchAll(/(\d{1,3}(?:[ .,]\d{3})+(?!\d)|\d+(?:[.,]\d{1,2})?)\s*(p:platine|p:electrum|p:or|p:argent|p:cuivre|pp|pe|po|pa|pc)?/g)) {
    const v = /^\d{1,3}(?:[ .,]\d{3})+$/.test(m[1]) ? +m[1].replace(/\D/g, "") : +m[1].replace(",", "."); vu = true;
    n += v * ({ pp: 1000, "p:platine": 1000, pe: 50, "p:electrum": 50, pa: 10, "p:argent": 10, pc: 1, "p:cuivre": 1 }[m[2]] || 100);
  }
  return vu ? signe * Math.round(n) : null;
}
// Le joueur achète, vend, paie ou demande un prix
const COMMERCE = /\b(achet\w*|acquier\w*|vends?|vendre|vendu\w*|revend\w*|marchand\w*|prix|tarif\w*|combien|coute\w*|pai[ex]\w*|paye\w*|commande\w*|loue\w*|troc|troque\w*|echange\w*|boutique|magasin|echoppe|negoci\w*|rembours\w*|tournee|pieces? (?:d'or|d'argent|de cuivre)|mendiant\w*|\d+ p[oac])\b/;
const ACHAT = /\b(achet\w*|acquier\w*|pai[ex]\w*|paye\w*|commande\w*|loue|louer|offre une tournee|prends)\b/, VENTE = /\b(vends|vendre|revends|revendre|cede|echange\w*|troque\w*)\b/;
const actionDe = () => { const m = String(messageCourant || "").match(/^([^:[\]]{1,40}?)\s*:\s*([\s\S]*)$/), f = m && ficheParNom(Partie.d.fiches || [], m[1].trim()); return f ? { f, brut: m[2], t: sansAccentsMJ(m[2]).toLowerCase().replace(/[’`]/g, "'") } : null; };
// Le même morceau de phrase, avec ses accents (pour l'écrire sur une fiche)
const avecAccents = (brut, net, bout) => { const k = net.indexOf(bout); return k >= 0 && brut.length === net.length ? brut.slice(k, k + bout.length) : bout; };
// Pour le MJ : prix officiels de ce dont on parle, et ce que chacun a dans sa bourse
function contextePrix(action) {
  const t = sansAccentsMJ(action || "").toLowerCase().replace(/[’`]/g, "'"); if (Combat.vivants().length || !COMMERCE.test(t)) return "";
  const a = acteurDe(action), cites = prixCites(t).slice(0, 12), noms = new Set(cites.map(x => x.n)), vente = VENTE.test(t), dit = x => `${x.n}${x.lot > 1 ? ` (les ${x.lot})` : ""} ${texteSomme(x.p)}${vente && !x.s ? ` (rachat : ${texteSomme(Math.floor(x.p / 2))})` : ""}`;
  const usuels = ["potion de soin", "epee longue", "arc long", "bouclier", "cotte de maille", "corde", "torche", "ration", "biere", "repa", "chambre", "cheval de selle"].filter(n => !noms.has(n)).map(n => PRIX.find(x => x.n === n)).filter(Boolean);
  return `\n[COMMERCE — prix officiels de D&D] ${cites.length ? `Demandé : ${cites.map(dit).join(" ; ")}. ` : ""}Repères : ${usuels.map(x => `${x.n} ${texteSomme(x.p)}`).join(" ; ")}. Un marchand rachète une arme, une armure ou du matériel en bon état à la MOITIÉ du prix, une gemme ou un objet d'art à son prix entier ; un objet magique se vend rarement et cher (commun 50 à 100 po, peu commun 101 à 500 po, rare 501 à 5 000 po). Pars de ces prix (un marchandage réussi change le prix de 10 à 20 %).
Bourses : ${(Partie.d.fiches || []).map(f => `${f.nom} ${texteOr(f)}`).join(" ; ")}. 1 pp = 10 po ; 1 po = 10 pa = 100 pc. Écris la somme EXACTE dans [PO], sans l'arrondir : [PO] ${a?.f.nom || "Nom"} | -5 pa 1 pc [/PO], [PO] ${a?.f.nom || "Nom"} | +2 po 5 pa [/PO]. Vente ou achat conclu : toujours les deux blocs, [OBJET] ET [PO]. Le joueur demande seulement un prix : aucun bloc.`;
}
// Vente ou achat payé dont le MJ a oublié l'objet : l'application complète la fiche
function venteOubliee(texte) {
  const a = actionDe(); if (!a || /\[(OBJET|JET)\]/i.test(texte) || Combat.vivants().length) return texte;
  const somme = [...texte.matchAll(/\[PO\]([\s\S]*?)\[\/PO\]/gi)].flatMap(m => m[1].split(/[;\n]+/)).map(l => l.split("|")).filter(l => ficheParNom([a.f], (l[0] || "").trim())).reduce((n, l) => n + (lireSomme(l[1]) || 0), 0);
  const q = a.t.match(somme > 0 ? /^(?:je |j')?(?:vends|revends|cede)\s+(?:(?:mon|ma|mes|le|la|les|l')\s*)?(.{3,50}?)(?:\s+(?:au|a la|a l'|a|pour|contre)\s.*)?[ .!]*$/ : /^(?:je |j')?(?:achete|prends|acquiers)\s+(.{3,50}?)(?:\s+(?:au|a la|a l'|a|pour|avec|et je paie)\s.*)?[ .!]*$/); if (!q || !somme) return texte;
  if (somme > 0) return retirerObjet(a.f, q[1], true) ? `${texte}\n[OBJET] ${a.f.nom} | - ${q[1]} [/OBJET]` : texte;
  const p = prixObjet(q[1]); return p && !p.s ? `${texte}\n[OBJET] ${a.f.nom} | + ${avecAccents(a.brut, a.t, q[1])} [/OBJET]` : texte;
}
// « Je donne mon bouclier à Mira » : le MJ raconte le don sans [OBJET], l'objet restait sur la fiche de départ → l'application écrit le bloc
function donOublie(texte) {
  const m = !/\[(OBJET|JET)\]/i.test(texte) && String(messageCourant || "").match(/^([^:]{1,40}?)\s*:\s*([\s\S]*)$/), d = Partie.d; if (!m) return texte;
  const f = ficheParNom(d.fiches || [], m[1].trim()), q = f && sansAccentsMJ(m[2]).toLowerCase().replace(/[’`]/g, "'").match(/^(?:je |j')?(?:lui |te )?(?:donne|passe|tends|remets|confie|prete|offre)\s+(?:(?:mon|ma|mes|le|la|les|l')\s*)?(.{3,50}?)\s+a\s+([^,.;!?]{2,30}?)[ .!]*$/); if (!q) return texte;
  const b = ficheParNom(d.fiches || [], q[2].trim()); if (!b || b === f || !retirerObjet(f, q[1], true)) return texte;
  const recit = sansAccentsMJ((texte.match(/\[narrateur\][\s\S]*?\[\/narrateur\]/gi) || []).join(" ")).toLowerCase(), o = lireObjet(q[1]).nom.split(" ")[0];
  if (!recit.includes(o) || !recit.includes(sansAccentsMJ(b.nom).toLowerCase()) || /\b(refuse|hors de portee|trop loin|impossible|ne peut pas|decline|repousse)\b/.test(recit)) return texte;
  const o2 = avecAccents(m[2], sansAccentsMJ(m[2]).toLowerCase().replace(/[’`]/g, "'"), q[1]);
  return `${texte}\n[OBJET] ${f.nom} | - ${o2} ; ${b.nom} | + ${o2} [/OBJET]`;
}
let resultatsCombat = [], jetsCombat = [], fougueCeTour = new Set();
function extraireSuivi(texte, notifications) {
  const d = Partie.d;
  const bloc = nom => new RegExp(`\\[${nom}\\]([\\s\\S]*?)\\[\\/${nom}\\]`, "gi");
  texte = texte.replace(bloc("FICHES"), (_, c) => {
    let liste = lireJSON(c);
    if (liste && !Array.isArray(liste)) liste = [liste];
    if (Array.isArray(liste) && liste.length) {
      // PV, niveau, ressources, jets contre la mort… : l'application les tient elle-même (blocs [DEGATS], [SOINS], [RESSOURCE]…)
      const PROTEGES = [...(/\[PO\]/i.test(texte) ? ["po"] : []), "pv", "pvMax", "pvTemp", "jetsMort", "ressources", "desVie", "epuisement", "niveau", "xp", "classes", "ca", "initiative", "emplacements", "sortsPrepares"];
      const recues = liste.filter(f => f && f.nom).map(f => {
        const ancienne = ficheParNom(d.fiches, f.nom);
        const nouvelle = { ...f };
        if (ancienne) PROTEGES.forEach(k => { if (k in ancienne) delete nouvelle[k]; });
        // Seules les règles tuent un personnage : un « Mort » écrit par le MJ sur la fiche est ignoré, et à 0 PV il reste inconscient
        if (ancienne && Array.isArray(nouvelle.etats)) {
          const avait = re => (ancienne.etats || []).filter(e => re.test(e));
          nouvelle.etats = nouvelle.etats.map(String).filter(e => !/^mort$/i.test(e) || avait(/^mort$/i).length);
          if ((ancienne.pv ?? 1) <= 0) nouvelle.etats = [...new Set([...nouvelle.etats, ...avait(/^(inconscient|stable|mort)$/i)])];
        }
        return Object.assign({}, ancienne || {}, nouvelle);
      });
      // Un personnage oublié dans la mise à jour garde sa fiche précédente
      d.fiches = [...recues, ...d.fiches.filter(a => !ficheParNom(recues, a.nom))];
      notifications.push("📜 Fiches des personnages mises à jour");
    }
    return "";
  });
  // Achat trop cher : le personnage n'a pas la somme → rien n'est payé, rien n'est reçu (il recevait l'objet et sa bourse tombait à 0)
  texte = venteOubliee(donOublie(texte));
  const tropCher = {};
  const comptes = {}, ventesNulles = {}, achatsNon = new Set(), estGroupe = n => /^(groupe|tous|le groupe)$/i.test(n || ""), act = actionDe(), achete = !!act && ACHAT.test(act.t) && !Combat.vivants().length;
  for (const m of texte.matchAll(bloc("PO"))) for (const l of m[1].split(/[;\n]+/)) { const [nom, val] = l.split("|").map(x => (x || "").trim()), f = !estGroupe(nom) && ficheParNom(d.fiches, nom || ""), n = lireSomme(val), k = estGroupe(nom) ? "groupe" : f?.nom; if (k && n) comptes[k] = (comptes[k] || 0) + n; }
  for (const [nom, n] of Object.entries(comptes)) { const reste = nom === "groupe" ? d.fiches.reduce((s, f) => s + cuivreDe(f), 0) : cuivreDe(ficheParNom(d.fiches, nom)); if (n < 0 && reste + n < 0) tropCher[nom] = -n; }
  // Celui dont l'achat est refusé pour ce personnage : lui-même, le groupe, ou le compagnon qui payait pour lui
  const payeurSec = f => tropCher[f.nom] ? f.nom : tropCher.groupe ? "groupe" : comptes[f.nom] == null && Object.keys(tropCher)[0] || "";
  const refusAchat = qui => {
    const x = qui !== "groupe" && ficheParNom(d.fiches, qui), msg = `${x ? `${x.nom} n'a que ${texteOr(x)}, il ne peut pas payer` : `Le groupe n'a que ${texteSomme(d.fiches.reduce((s, f) => s + cuivreDe(f), 0))} en tout, il ne peut pas payer`} ${texteSomme(tropCher[qui])} : achat REFUSÉ, aucune pièce dépensée et aucun objet reçu. Dis-le simplement`;
    if (!resultatsCombat.includes(msg)) resultatsCombat.push(msg); achatsNon.add(qui);
  };
  // [OBJET] Nom | + objet gagné ; - objet perdu [/OBJET]
  texte = potionAncienne(texte, bloc).replace(bloc("POTION"), (_, c) => {
    for (const l of c.split(/[;\n]+/).filter(x => x.trim())) { const r = Combat.potion(l); if (r.texte) (r.refus ? resultatsCombat : notifications).push(r.refus ? r.texte : `🧪 ${r.texte}`); if (r.jet) jetsCombat.push(r.jet); }
    return "";
  });
  texte = texte.replace(bloc("OBJET"), (_, c) => {
    // Plusieurs personnages dans un même bloc : « Borin | - hache ; - hachettes ; Sylvaë | - arc long »
    let f = null;
    const elements = [];
    for (const morceau of c.split(/[;\n]/).map(x => x.trim()).filter(Boolean)) {
      const m = morceau.match(/^([^|]+?)\s*\|\s*(.*)$/);
      // (« Groupe | + poney » : l'achat commun va à celui qui agit ; il disparaissait)
      if (m) { f = ficheParNom(d.fiches, m[1].trim()) || (estGroupe(m[1].trim()) ? act?.f || d.fiches.find(x => (x.pv ?? 1) > 0) || d.fiches[0] : null); if (f && m[2].trim()) elements.push([f, m[2].trim()]); }
      else if (f) elements.push([f, morceau]);
    }
    // Un personnage « donne » un objet qu'il n'a pas : rien n'est donné (l'objet apparaissait de nulle part sur l'autre fiche)
    const signeDe = b => /^[-−–]/.test(b) ? -1 : 1, nu = b => b.replace(/^[+\-−–]\s*/, "").trim(), refuses = new Set();
    for (const [a, x] of elements) if (signeDe(x) < 0) {
      const o = lireObjet(nu(x)), dons = elements.filter(([b, y]) => b !== a && signeDe(y) > 0 && lireObjet(nu(y)).nom === o.nom); if (!dons.length || retirerObjet(a, nu(x), true)) continue;
      // (nom un peu différent de celui de la fiche — « hache naine » pour « une hache » : on laisse faire)
      const mot = o.nom.split(/[^a-z]+/).find(w => w.length > 3); if (!mot || sansAccentsMJ((a.inventaire || []).join(" ")).includes(mot)) continue;
      dons.forEach(e => refuses.add(e));
      const msg = `${a.nom} n'a pas « ${nu(x)} » dans ses affaires${(a.sortiDuSac || []).some(w => o.nom.startsWith(w)) ? " (il l'a déjà donné)" : ""} : ${dons.map(e => e[0].nom).join(", ")} ne reçoit rien. Dis-le simplement`; if (!resultatsCombat.includes(msg)) resultatsCombat.push(msg);
    }
    // Vente d'un objet que le personnage n'a pas : pas d'argent non plus
    if (act && VENTE.test(act.t)) for (const [a, x] of elements) if (signeDe(x) < 0 && a === act.f && comptes[a.nom] > 0 && !retirerObjet(a, nu(x), true)) {
      const mot = lireObjet(nu(x)).nom.split(/[^a-z]+/).find(w => w.length > 3); if (!mot || sansAccentsMJ((a.inventaire || []).join(" ")).includes(mot)) continue;
      ventesNulles[a.nom] = true; const msg = `${a.nom} n'a pas « ${nu(x)} » dans ses affaires : vente REFUSÉE, aucune pièce reçue. Dis-le simplement`; if (!resultatsCombat.includes(msg)) resultatsCombat.push(msg);
    }
    for (const element of elements) {
      const [f, brut] = element; if (refuses.has(element)) continue;
      if (signeDe(brut) > 0 && payeurSec(f)) { refusAchat(payeurSec(f)); continue; }
      f.inventaire ||= [];
      const signe = /^[-−–]/.test(brut) ? -1 : 1, objet = brut.replace(/^[+\-−–]\s*/, "").trim();
      if (!objet) continue;
      // Bu, mangé ou loué sur place (chope, repas, chambre) : payé, mais rien dans le sac
      if (surPlace(objet)) continue;
      if (signe > 0) {
        f.inventaire.push(objet); notifications.push(`🎒 ${f.nom} : + ${objet}`);
        const ca = sansAccentsMJ(objet);
        if (d.objetsRetires) d.objetsRetires = d.objetsRetires.filter(x => !(x.nom === f.nom && (sansAccentsMJ(x.objet) === ca || ca.includes(sansAccentsMJ(x.objet)) || sansAccentsMJ(x.objet).includes(ca))));
        continue;
      }
      const cle = sansAccentsMJ(objet), enleve = retirerObjet(f, objet);
      if (enleve) {
        const retire = enleve.ligne; notifications.push(`🎒 ${f.nom} : − ${objet}`);
        // Objet durable retiré (confisqué, volé, laissé) : on s'en souvient pour le jour où le récit le rend
        // (vendu, ou donné à un compagnon dans le même message : ce n'est pas une confiscation, le MJ le « rendait » plus tard en double)
        if (!(comptes[f.nom] > 0) && !(act && act.f === f && VENTE.test(act.t)) && !elements.some(([g, y]) => g !== f && signeDe(y) > 0 && lireObjet(nu(y)).nom === lireObjet(objet).nom) && !/potion|fiole|parchemin|ration|antitoxine|torche|flasque|huile|baie|herbe|piece|munition|bougie|craie|eau benite/.test(cle))
          d.objetsRetires = [...(d.objetsRetires || []).filter(x => !(x.nom === f.nom && x.objet === retire)), { nom: f.nom, objet: retire, tour: d.tours || 0 }].slice(-30);
      }
    }
    return "";
  });
  // [PO] Nom | +12 [/PO] ou [PO] Groupe | +30 [/PO] (partagé à parts égales)
  texte = texte.replace(bloc("PO"), (_, c) => {
   for (const ligne of c.split(/[;\n]+/).filter(x => x.includes("|"))) {
    const [nom, val] = ligne.split("|").map(x => (x || "").trim()), n = lireSomme(val);   // n en pièces de cuivre
    if (!n) continue;
    const cibles = /^(groupe|tous|le groupe)$/i.test(nom) ? d.fiches : [ficheParNom(d.fiches, nom)].filter(Boolean);
    if (!cibles.length || (n > 0 && ventesNulles[cibles[0].nom])) continue;
    // Pas assez d'argent pour un achat ou un service : rien n'est payé (une amende ou un vol, lui, vide la bourse)
    const qui = cibles.length > 1 ? "groupe" : cibles[0].nom;
    if (n < 0 && tropCher[qui]) { if (achete) refusAchat(qui); if (achatsNon.has(qui)) continue; }
    // Même récompense déjà versée au groupe il y a peu (le MJ re-raconte la remise de la bourse) : pas de doublon
    const cle = `${cibles.length > 1 ? "groupe" : sansAccentsMJ(cibles[0].nom)}:${n}`, dejaPO = d.dernieresPO || [];
    // (deux ventes au même prix de suite sont permises)
    if (n >= 2000 && !(act && VENTE.test(act.t)) && dejaPO.some(x => x.cle === cle && (d.tours || 0) - x.tour <= 6)) {
      resultatsCombat.push(`[PO] ${nom} | ${val} ignoré : cette somme a déjà été versée il y a peu (ne la redonne pas)`);
      continue;
    }
    d.dernieresPO = [...dejaPO.filter(x => (d.tours || 0) - x.tour <= 6), { cle, tour: d.tours || 0 }];
    // Le reste d'un partage va une pièce à la fois à chacun (« Groupe | -2 » faisait tout payer au premier), et une dépense commune est complétée par ceux qui ont encore de l'or
    if (cibles.length > 1) {
      // En pièces entières de la plus grosse sorte possible, puis en petite monnaie pour ce qui reste
      const u = n % 100 === 0 ? 100 : n % 10 === 0 ? 10 : 1, b = new Map(cibles.map(f => [f, cuivreDe(f)]));
      if (n > 0) { const N = n / u, p = Math.floor(N / cibles.length); cibles.forEach((f, i) => b.set(f, b.get(f) + u * (p + (i < N - p * cibles.length ? 1 : 0)))); }
      else { let reste = -n; for (const v of new Set([u, 1])) while (reste >= v) { const l = cibles.filter(f => b.get(f) >= v).sort((x, y) => b.get(y) - b.get(x)); if (!l.length) break; const q = v * Math.max(1, Math.min(Math.floor(reste / v / l.length), Math.floor(b.get(l[l.length - 1]) / v))); for (const f of l) if (reste >= v) { b.set(f, b.get(f) - q); reste -= q; } } }
      b.forEach((v, f) => { f.po = v / 100; });
    } else cibles[0].po = Math.max(0, cuivreDe(cibles[0]) + n) / 100;
    notifications.push(`💰 ${cibles.length > 1 ? "Groupe" : cibles[0].nom} : ${n > 0 ? "+" : "−"}${texteSomme(n)}${cibles.length > 1 ? ` (${n % (100 * cibles.length) ? "partagé" : `${n > 0 ? "+" : "−"}${texteSomme(n / cibles.length)} chacun`})` : ""}`);
   }
    return "";
  });
  texte = texte.replace(bloc("PV"), (_, c) => {
    for (const m of c.matchAll(/([^;,\n|]+?)\s*[:=]?\s*(-?\d+)\s*\/\s*(\d+)/g)) {
      const nom = m[1].trim();
      let f = ficheParNom(d.fiches, nom);
      if (!f) { f = { nom }; d.fiches.push(f); }
      const avantPV = f.pv;
      f.pv = Math.max(0, +m[2]); f.pvMax = +m[3];
      if (f.pv === 0 && avantPV > 0 && !(f.etats || []).some(e => /^mort$/i.test(e))) { f.etats = [...new Set([...(f.etats || []), "Inconscient"])]; f.jetsMort = { succes: 0, echecs: 0 }; }
    }
    return "";
  });
  texte = texte.replace(bloc("NIVEAU"), (_, c) => {
    const [nom, niv] = c.split("|").map(x => x.trim());
    const n = parseInt(niv, 10);
    if (nom && n > 1 && !d.niveauxEnAttente.some(x => sansAccentsMJ(x.nom) === sansAccentsMJ(nom) && x.niveau === n)) {
      d.niveauxEnAttente.push({ nom, niveau: n });
      notifications.push(`⭐ ${nom} passe au niveau ${n} !`);
    }
    return "";
  });
  texte = texte.replace(bloc("XP"), (_, c) => {
    for (const ligne of c.split(/[;\n]/)) {
      const [qui, nb] = ligne.split("|").map(x => (x || "").trim());
      const n = parseInt((nb || "").replace(/[^\d-]/g, ""), 10);
      if (!qui || !n) continue;
      const cibles = /^(groupe|tous|le groupe)$/i.test(qui) ? d.fiches : [ficheParNom(d.fiches, qui)].filter(Boolean);
      const part = Math.floor(n / Math.max(1, cibles.length));
      cibles.forEach(f => f.xp = (+f.xp || 0) + part);
      if (cibles.length) notifications.push(`✨ ${cibles.length > 1 ? "Chacun gagne" : `${cibles[0].nom} gagne`} ${part} PX`);
    }
    return "";
  });
  texte = texte.replace(bloc("REPOS"), (_, c) => {
    verifierFiches();
    const long = /long/i.test(c);
    for (const f of d.fiches) {
      // Les capacités « par repos court » reviennent aux deux repos ; « par repos long », seulement au repos long
      Object.values(f.ressources || {}).forEach(x => { if (long || x.recharge === "court") x.reste = x.max; });
      f.etats = (f.etats || []).filter(e => !/^rage$/i.test(e));
      finSortsExpires(f, long ? 8 * 60 : 60, notifications);
      if (!long) { restaurationArcanique(f, notifications); notifications.push(...Combat.recuperer(f, false).map(x => `🌙 ${x}`)); }
      if (!long) { if (classesDeFiche(f).some(x => x.id === "occultiste")) { const p = f.emplacements; f.emplacements = String(p || "").replace(/pacte[^·]*$/i, ""); normaliserEmplacements(f); } continue; }
      // Repos long : il faut au moins 1 PV au début du repos
      if ((f.pv ?? 0) <= 0) { notifications.push(`🌙 ${f.nom} n'avait pas 1 PV : pas de bénéfice du repos long`); continue; }
      notifications.push(...Combat.recuperer(f, true).map(x => `🌙 ${x}`));
      if (f.forme) notifications.push(`🐾 ${Combat.finForme(f)}`);
      f.pv = f.pvMax; f.pvTemp = 0;
      const dv = String(f.desVie || "").match(/(\d+)\s*\/\s*(\d+)/);
      if (dv) f.desVie = f.desVie.replace(/^(\s*)\d+/, `$1${Math.min(+dv[2], +dv[1] + Math.max(1, Math.floor(+dv[2] / 2)))}`);
      if (f.epuisement > 0) f.epuisement--;
      normaliserEmplacements(f, true);
    }
    try { Combat.nettoyer(); } catch { }
    if (long) {
      // Les ennemis survivants se reposent aussi ; les effets temporaires sont terminés
      d.survivants = {}; d.effets = [];
      for (const a of d.allies || []) if (!a.mort) { a.pv = a.pvMax; a.etats = []; }
      d.preparationsEnAttente = d.fiches.filter(f => infoPreparation(f) && (f.pv ?? 0) > 0).map(f => f.nom);
      notifications.push("🌙 Repos long : PV, dés de vie (moitié), emplacements et capacités récupérés ; épuisement −1");
    } else notifications.push("☕ Repos court : capacités « par repos court » récupérées ; dépensez des dés de vie pour vous soigner");
    return "";
  });
  // Combat : apparition des ennemis, dégâts, sauvegardes, attaques, fin du combat
  texte = texte.replace(bloc("ENNEMIS"), (_, c) => {
    // Nouveau combat sans [FIN_COMBAT] au précédent (le MJ l'oublie souvent) : on repart du round 1 et on retire les ennemis morts
    if (!Combat.vivants().length) {
      d.round = 0; d.reactions = {}; d.mouvements = {}; d.tourPJ = null; d.toursRound = null; d.combatNo = (d.combatNo || 0) + 1;
      d.ennemis = (d.ennemis || []).filter(e => e.pv > 0);
    }
    const inconnus = Combat.ajouter(c, notifications);
    if (inconnus.length) {
      // Pas de renvoi immédiat : la remarque part avec le prochain message au MJ
      d.listeMonstres = true;
      d.noteMJ = `Créatures sans profil connu, non ajoutées : ${inconnus.join(", ")}. Utilise le nom exact d'un monstre du SRD (français) ou d'un profil officiel (nom anglais, voir [MONSTRES OFFICIELS]) ; sinon, le profil le plus proche, sous la forme [ENNEMIS] Nom (Profil) [/ENNEMIS].`;
      notifications.push(`⚠️ Profil inconnu : ${inconnus.join(", ")} (le MJ va choisir un profil proche)`);
    }
    return "";
  });
  // Surprise (règles 2024) : les créatures prises au dépourvu lancent l'initiative avec désavantage
  texte = texte.replace(bloc("SURPRIS"), (_, c) => {
    const noms = c.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
    const tous = noms.some(n => /^(tous|toutes|ennemis|tout le monde)$/i.test(n));
    const cibles = Combat.vivants().filter(e => tous || noms.some(n => Combat.trouver(n) === e));
    // Personnages surpris : retenus pour l'attaque surprise (gobelours, doppelganger) et l'embuscade
    const pjs = noms.map(n => ficheParNom(d.fiches, n)).filter(Boolean);
    if (/^\s*(groupe|le groupe)\s*$/i.test(c)) pjs.push(...(d.fiches || []));
    if (pjs.length) { d.surpris = { combat: d.combatNo || 0, noms: pjs.map(f => f.nom) }; notifications.push(`😲 Surpris : ${d.surpris.noms.join(", ")}`); }
    for (const e of cibles) {
      const a = Combat.lancerInitiative(e), b = Combat.lancerInitiative(e);
      e.initiative = Math.min(a.total, b.total);
    }
    if (cibles.length) notifications.push(`😲 Surpris (initiative avec désavantage) : ${cibles.map(e => e.nom).join(", ")}`);
    return "";
  });
  // [ALLIE] Ned (Espion) [/ALLIE] : un PNJ accompagne le groupe ; [ALLIE] Ned | part (ou mort) [/ALLIE]
  texte = texte.replace(bloc("ALLIE"), (_, c) => {
    for (const l of c.split(/[;\n]+/).map(x => x.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean)) {
      const [q, etat] = l.split("|").map(x => (x || "").trim()), m = q.match(/^(.*?)\s*\((.*)\)\s*$/), nom = (m ? m[1] : q).trim(), a = Combat.allie(nom);
      if (/\b(part|parti|quitte|fin|retire)/i.test(sansAccentsMJ(etat || ""))) { if (a) { d.allies = d.allies.filter(x => x !== a); notifications.push(`👋 ${a.nom} quitte le groupe`); } continue; }
      if (/\b(mort|morte|tue|tuee)\b/i.test(sansAccentsMJ(etat || ""))) { if (a && !a.mort) { a.mort = true; a.pv = 0; notifications.push(`🪦 ${a.nom} est mort`); } continue; }
      if (Combat.trouver(nom)?.pv > 0) continue;
      Combat.ajouterAllie(nom, m ? m[2] : etat || "", notifications);
    }
    return "";
  });
  texte = texte.replace(bloc("DEGATS"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, n, type, magie] = ligne.split("|").map(x => (x || "").trim());
      if (!qui) continue;
      const pj = ficheParNom(d.fiches, qui);
      if (pj) {
        notifications.push(`💥 ${Combat.degatsPJ(pj, parseInt(n, 10) || 0, type, /critique/i.test(magie || ""))}`);
        const jc = Combat.jetConcentration(pj, parseInt(n, 10) || 0); if (jc) jetsCombat.push(jc);
        continue;
      }
      const alD = !Combat.trouver(qui) && Combat.allieOuCree(qui);
      if (alD) { notifications.push(`💥 ${Combat.degatsAllie(alD, parseInt(n, 10) || 0, type, /magique/i.test(magie || ""))}`); continue; }
      const r = Combat.degats(qui, parseInt(n, 10) || 0, type, /magique/i.test(magie || ""));
      if (r) notifications.push(`💥 ${r.texte}`);
    }
    return "";
  });
  // [SOINS] Borin | 20 puis [RESSOURCE] Imposition des mains | 20 | Borin : c'est le même soin, compté une seule fois
  const soinsFaits = [];
  texte = texte.replace(bloc("SOINS"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, n] = ligne.split("|").map(x => (x || "").trim());
      if (qui) soinsFaits.push(`${sansAccentsMJ(qui)}|${parseInt(n, 10) || 0}`);
      const pj = ficheParNom(d.fiches, qui || ""), e = !pj && Combat.trouver(qui || "");
      // 20 naturel au jet contre la mort : l'application a déjà rendu 1 PV ; le [SOINS] 1 du MJ qui raconte ce réveil ne compte pas deux fois
      if (pj && d.releves?.[pj.nom] && (parseInt(n, 10) || 0) <= 1) { delete d.releves[pj.nom]; continue; }
      if (pj) notifications.push(`💚 ${Combat.soinsPJ(pj, parseInt(n, 10) || 0)}`);
      else if (e) { e.pv = Math.min(e.pvMax, e.pv + (parseInt(n, 10) || 0)); notifications.push(`💚 ${e.nom} se soigne`); }
      else if (qui && Combat.allieOuCree(qui)) notifications.push(`💚 ${Combat.soinsAllie(Combat.allieOuCree(qui), parseInt(n, 10) || 0)}`);
    }
    return "";
  });
  texte = texte.replace(bloc("PVTEMP"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, n] = ligne.split("|").map(x => (x || "").trim());
      const pj = ficheParNom(d.fiches, qui || "");
      if (pj) notifications.push(`🛡️ ${Combat.pvTemp(pj, parseInt(n, 10) || 0)}`);
    }
    return "";
  });
  // [ETAT] Varga | +À terre ; Gobelin 1 | -Aveuglé [/ETAT]
  texte = texte.replace(bloc("ETAT"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, ...changements] = ligne.split("|").map(x => (x || "").trim());
      const cible = ficheParNom(d.fiches, qui || "") || Combat.trouver(qui || "") || Combat.allie(qui || "");
      if (!cible) continue;
      for (let ch of changements.join(",").replace(/\s\+(?=\p{L})/gu, ", +").split(",").map(x => x.trim()).filter(Boolean)) {
        const retirer = ch.startsWith("-") || /^(fin|plus)\b/i.test(ch);
        ch = ch.replace(/^[+-]\s*/, "").replace(/^(fin|plus)\s+(de\s+)?/i, "");
        if (/^en rage$/i.test(ch)) ch = "Rage";   // « En rage » du MJ = la Rage déjà posée par l'application
        const cle = sansAccentsMJ(ch).split(" (")[0];
        // Déjà posé par l'application avec sa durée (Invisibilité, Motif hypnotique…) : le MJ qui le répète effaçait la durée et la concentration
        if (!retirer && (Partie.d.effets || []).some(ef => ef.sort && sansAccentsMJ(ef.cible) === sansAccentsMJ(cible.nom) && sansAccentsMJ(ef.etat).split(" (")[0] === cle) && (cible.etats || []).some(e => sansAccentsMJ(e).split(" (")[0] === cle)) continue;
        // Un personnage joueur ne meurt que par les règles (trois échecs, ou coup massif), jamais parce que le MJ l'écrit
        if (!retirer && /^(mort|morte|decede|decedee)$/.test(cle) && d.fiches.includes(cible)) {
          if (!(cible.etats || []).some(e => /^mort$/i.test(e))) d.noteMJ = [d.noteMJ, `${cible.nom} n'est PAS mort (${(cible.pv ?? 1) > 0 ? `${cible.pv} PV` : "0 PV, inconscient"}) : seule l'application annonce la mort d'un personnage joueur, après ses jets contre la mort. Corrige le récit.`].filter(Boolean).join(" ");
          continue;
        }
        cible.etats = (cible.etats || []).filter(e => sansAccentsMJ(e).split(" (")[0] !== cle);
        Partie.d.effets = (Partie.d.effets || []).filter(ef => !(sansAccentsMJ(ef.cible) === sansAccentsMJ(cible.nom) && sansAccentsMJ(ef.etat).split(" (")[0] === cle));
        // Durée : « Effrayé (fin du prochain tour de Gobelin 1) », « Paralysé (sauvegarde Sagesse DD 13) », « Empoisonné (1 minute) »
        const duree = !retirer && Combat.dureeEtat(cible, ch);
        if (duree) ch = duree;
        // Charmé : par qui (on ne peut pas attaquer celui qui nous charme) ; chant de harpie et effets semblables :
        // la cible charmée est aussi neutralisée (ni action ni réaction) tant que dure le charme
        if (/^charm/.test(cle)) {
          cible.etats = cible.etats.filter(e => !/^neutralise \(charme/.test(sansAccentsMJ(e)));
          if (!retirer) {
            const neutralise = Combat.vivants().find(e => /charme[e]?s?[^"]{0,400}neutralise/.test(sansAccentsMJ(JSON.stringify(Combat.modele?.(e.modele) || ""))));
            const nomme = (ch.match(/\((?:par |de )?([^)]+)\)/i) || [])[1];
            const auteur = nomme && Combat.trouver(nomme.trim()) ? Combat.trouver(nomme.trim()).nom : neutralise?.nom;
            if (auteur && !/\(/.test(ch)) ch = `${ch} (par ${auteur})`;
            if (neutralise && ficheParNom(d.fiches, cible.nom)) cible.etats.push(`Neutralisé (charmé par ${auteur || neutralise.nom})`);
          }
        }
        if (!retirer && Combat.immuniseEtat(cible, ch)) { d.noteMJ = [d.noteMJ, `${cible.nom} est immunisé contre l'état « ${ch} » : il ne l'a pas.`].filter(Boolean).join(" "); continue; }
        if (!retirer) cible.etats.push(ch.charAt(0).toUpperCase() + ch.slice(1));
        // Un sort ou un effet (« Armure du mage », « Bénédiction ») n'est pas un adjectif : « est sous l'effet de… »
        const effet = typeof Combat !== "undefined" && Combat.sort(ch.split(" (")[0]);
        notifications.push(effet
          ? `${retirer ? "✅" : "✨"} ${cible.nom} : ${retirer ? "n'est plus sous l'effet de" : "sous l'effet de"} ${ch}`
          : /^(à terre|a terre|invisible|stable|mort|inconscient\w*|\S+(é|ée|és|ées|i|ie|is|ies|u|ue|ant|ante))(\s|\(|$)/i.test(ch)
            ? `${retirer ? "✅" : "⚠️"} ${cible.nom} : ${retirer ? "n'est plus" : "est"} ${ch.toLowerCase()}`
            : `${retirer ? "✅" : "⚠️"} ${cible.nom} : ${retirer ? "fin de" : ""} ${ch.charAt(0).toLowerCase() + ch.slice(1)}`.replace(/ : {2}/, " : "));
      }
    }
    return "";
  });
  d.releves = {};   // le réveil sur un 20 naturel ne protège que la réponse qui le raconte
  // Le charme d'une créature vaincue (harpie tuée…) prend fin, et la neutralisation qui va avec
  for (const f of d.fiches || []) {
    const auteur = (f.etats || []).map(e => (String(e).match(/^charm\S*\s*\((?:par |de )?([^)]+)\)/i) || [])[1]).find(Boolean);
    const e = auteur && Combat.trouver(auteur.trim());
    if (auteur && Combat.vivants().length + (d.ennemis || []).length && (!e || (e.pv ?? 1) <= 0)) {
      f.etats = f.etats.filter(x => !/^charm|^neutralise \(charme/.test(sansAccentsMJ(x)));
      notifications.push(`✅ ${f.nom} n'est plus charmé (${auteur} est hors de combat)`);
    }
  }
  // « Stable » n'a de sens qu'à 0 PV : un personnage soigné dans la même réponse ([SOINS] lu avant [ETAT]) ne l'est plus
  for (const f of d.fiches || []) if ((f.pv ?? 0) > 0 && (f.etats || []).some(e => /^stable$/i.test(e))) f.etats = f.etats.filter(e => !/^stable$/i.test(e));
  // [RESSOURCE] Varga | Rage [| 1] [/RESSOURCE] ; nombre négatif = récupérer
  texte = texte.replace(bloc("RESSOURCE"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, nom, n, cible] = ligne.split("|").map(x => (x || "").trim());
      const pj = ficheParNom(d.fiches, qui || "");
      if (!pj || !nom) continue;
      verifierFiches();
      // « | Varga » sans nombre : la cible est dans le 3e champ
      const nombre = n && /^-?\d+$/.test(n) ? parseInt(n, 10) : 1, qui2 = n && !/^-?\d+$/.test(n) ? n : cible;
      // Restauration arcanique : l'application rend elle-même les emplacements (déjà fait au repos court s'il en manquait)
      if (/restauration arcanique|arcane recovery/i.test(nom)) {
        const avant = notifications.length;
        restaurationArcanique(pj, notifications);
        if (notifications.length === avant) notifications.push(`📘 ${pj.nom} : Restauration arcanique déjà utilisée aujourd'hui ou aucun emplacement à récupérer (${pj.emplacements || "aucun"})`);
        continue;
      }
      const dejaSoigne = /imposition des mains/i.test(nom) && qui2 ? soinsFaits.indexOf(`${sansAccentsMJ(qui2)}|${nombre}`) : -1;
      const soigne = dejaSoigne >= 0 ? (ficheParNom(d.fiches, qui2) || Combat.trouver(qui2)) : null, pvAvant = soigne?.pv;
      const r = Combat.utiliserRessource(pj, nom, nombre, qui2);
      if (r.ok && soigne) { soigne.pv = pvAvant; soinsFaits.splice(dejaSoigne, 1); r.texte = r.texte.replace(/ ; [^;]*$/, ` ; soin déjà compté par [SOINS] (${soigne.nom} : ${soigne.pv} PV)`); }
      if (r.ok && /fougue/i.test(nom)) { fougueCeTour.add(sansAccentsMJ(pj.nom)); const tp = Combat.tourEnCours(pj.nom); if (tp) tp.actionsMax = 2; }
      if (r.ok && /\bki\b/i.test(nom)) {
        Combat.ki = pj.nom;
        // Déluge de coups : deux attaques à mains nues en action bonus (la quatrième attaque du tour était refusée)
        const tk = Combat.tourEnCours(pj.nom);
        if (tk && /deluge/.test(sansAccentsMJ(`${Partie.d.derniereAction || ""} ${texte}`))) { tk.bonus = true; tk.deluge = true; }
      }
      // Métamagie « Sort accéléré » : le sort prend l'action bonus, pas l'action
      if (r.ok && /sorcellerie/i.test(nom) && /acceler/.test(sansAccentsMJ(`${Partie.d.derniereAction || ""} ${texte}`))) Combat.accelere = pj.nom;
      if (r.ok && /forme (sauvage|animale)/i.test(nom)) { if (pj.forme) Combat.utiliserAction(pj.nom, Combat.aCapacite(pj, /cercle de la lune|combat sauvage/) ? "bonus" : "action"); resultatsCombat.push(r.texte); }
      if (r.ok && /second souffle|^rage|ruse|inspiration bardique/i.test(sansAccentsMJ(nom))) Combat.utiliserAction(pj.nom, "bonus");
      // Souffle draconique : c'est l'action du tour, et le MJ doit raconter les sauvegardes et les dégâts calculés
      if (r.ok && /souffle draconique/i.test(nom)) { Combat.utiliserAction(pj.nom, "action"); resultatsCombat.push(r.texte); }
      // Imposition des mains, Conduit divin : ils prennent l'action du tour (pas d'attaque ensuite)
      else if (r.ok && /imposition des mains|canalisation divine|conduit divin/i.test(nom)) { Combat.utiliserAction(pj.nom, "action"); if (!/imposition/i.test(nom)) Combat.canalisation = pj.nom; }
      if (r.ok) notifications.push(`🔋 ${r.texte}`); else resultatsCombat.push(r.texte + ". Raconte que ce n'est pas possible et laisse le joueur choisir une autre action.");
    }
    return "";
  });
  // [EQUIPER] Varga | Cotte de mailles | bouclier [/EQUIPER] ; « aucune armure », « sans bouclier »
  texte = texte.replace(bloc("EQUIPER"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, ...parts] = ligne.split("|").map(x => (x || "").trim());
      const pj = ficheParNom(d.fiches, qui || "");
      if (!pj) continue;
      for (const p of parts) {
        const t = sansAccentsMJ(p);
        if (/sans bouclier|range (son )?bouclier|enleve (son )?bouclier/.test(t)) pj.bouclier = false;
        else if (/aucune armure|sans armure|enleve|retire/.test(t)) pj.armurePortee = "";
        else if (/bouclier/.test(t) && !armureNommee(p)) pj.bouclier = true;
        else { const a = armureNommee(p); if (a) pj.armurePortee = a.nom; }
      }
      delete pj.alerteArmures;
      const a = armurePortee(pj), b = bouclierPorte(pj);
      notifications.push(`🛡️ ${pj.nom} porte : ${a ? a.nom : "aucune armure"}${b ? " et un bouclier" : ""} (CA ${caDepuisFiche(pj)})`);
    }
    return "";
  });
  texte = texte.replace(/\[(PORTE|DECOUVERTE|LUMIERE|DESAMORCE|BRECHE)\][\s\S]*?\[\/\1\]/gi, "");   // déjà lus par la grille
  // [MILIEU] sous l'eau [/MILIEU] / [MILIEU] hors de l'eau [/MILIEU] : règles du combat sous-marin
  texte = texte.replace(/\[MILIEU\]([\s\S]*?)\[\/MILIEU\]/gi, (_, c) => {
    const x = sansAccentsMJ(c);
    const sous = /sous l.eau|immerg|sous-marin|subaquatique/.test(x) && !/hors de l.eau|emerg|a l.air|surface/.test(x);
    if (sous !== !!d.sousLEau) notifications.push(sous ? "🌊 Sous l'eau : feu réduit de moitié, armes inadaptées désavantagées" : "🌬️ Hors de l'eau");
    d.sousLEau = sous;
    return "";
  });
  texte = texte.replace(bloc("EPUISEMENT"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, n] = ligne.split("|").map(x => (x || "").trim());
      const pj = ficheParNom(d.fiches, qui || "");
      if (!pj) continue;
      pj.epuisement = Math.max(0, Math.min(6, (pj.epuisement || 0) + (parseInt(n, 10) || 1)));
      notifications.push(`😩 ${pj.nom} : épuisement niveau ${pj.epuisement}${pj.epuisement ? ` (${EFFETS_EPUISEMENT.slice(1, pj.epuisement + 1).join(", ")})` : ""}`);
    }
    return "";
  });

  texte = texte.replace(/\[(JS|ATTAQUE|CAPACITE|SORT|BOUSCULER|ACTION)\]([\s\S]*?)\[\/\1\]/gi, (_, quoi, c) => Grille.surSonEtage((n => ficheParNom(d.fiches, n)?.nom || Combat.trouver(n)?.nom || Combat.allie(n)?.nom)(c.split("|")[0].trim()), () => {
    const q = quoi.toUpperCase();
    if (q === "ACTION") { for (const l of c.split(/[;\n]+/).filter(x => x.trim())) { const r = Combat.actionSpeciale(l); if (r.texte) resultatsCombat.push(r.texte); (r.jets || []).forEach(j => jetsCombat.push(j)); } return ""; }
    if (q === "BOUSCULER") { const r = Combat.bousculer(c); resultatsCombat.push(r.texte); (r.jets || []).forEach(j => jetsCombat.push(j)); return ""; }
    if (q === "SORT") { const r = Combat.lancerSort(c); resultatsCombat.push(r.texte); (r.jets || []).forEach(j => jetsCombat.push(j)); return ""; }
    if (q === "JS") { Combat.sauvegardes(c).forEach(x => resultatsCombat.push(x.texte)); return ""; }
    if (q === "ATTAQUE" && !Options.monstresAuto()) return "";
    const r = q === "ATTAQUE" ? Combat.attaque(c) : Combat.capacite(c);
    resultatsCombat.push(r.texte); (r.jets || []).forEach(j => jetsCombat.push(j));
    return "";
  }));
  texte = texte.replace(bloc("FIN_COMBAT"), () => {
    if (typeof Journal !== "undefined") Journal.finCombat(Combat.ennemis());
    const vaincus = Combat.ennemis().filter(e => e.pv <= 0);
    if (Options.xp() && vaincus.length && d.fiches.length) {
      const px = vaincus.reduce((a, e) => a + (Combat.modele(e.modele)?.px || 0), 0), part = Math.floor(px / d.fiches.length);
      d.fiches.forEach(f => f.xp = (+f.xp || 0) + part);
      if (part) notifications.push(`✨ Ennemis vaincus : chacun gagne ${part} PX`);
    }
    finEtatsCombat(d, notifications); Combat.releverAllies(notifications);
    // Sorts de concentration d'une minute ou moins (Bénédiction, Bouclier…) : le combat terminé, ils ont expiré
    for (const f of d.fiches || []) {
      const c = (f.etats || []).find(e => /^concentration\s*:/i.test(e));
      const s = c && Combat.sort(c.replace(/^concentration\s*:\s*/i, ""));
      if (s && /(^|\D)(1 minute|\d+ rounds?)\b/i.test(s.duree || "")) {
        f.etats = f.etats.filter(e => e !== c);
        notifications.push(`⏳ ${f.nom} : ${s.nom} prend fin (durée écoulée)`);
      }
    }
    try { Combat.nettoyer(); } catch { }
    for (const f of d.fiches || []) f.etats = (f.etats || []).filter(e => !/contrecoup de Hâte/.test(e));   // plus de tour à perdre : le combat est fini
    Combat.memoriserSurvivants();
    d.ennemis = [];
    // Le prochain combat repart du round 1 (réactions et déplacements remis à zéro)
    d.round = 0; d.reactions = {}; d.mouvements = {}; d.tourPJ = null; d.toursRound = null; d.combatNo = (d.combatNo || 0) + 1;
    return "";
  });
  // Combat fini sans [FIN_COMBAT] (tous les ennemis à terre) : les états de combat prennent fin quand même
  // (une seule fois par combat : une Bénédiction lancée ensuite, avant d'ouvrir une porte, reste active)
  if (!Combat.vivants().length && d.round > 0 && d.etatsCombatFinis !== (d.combatNo || 0)) { finEtatsCombat(d, notifications); Combat.releverAllies(notifications); d.etatsCombatFinis = d.combatNo || 0; }
  verifierFiches(notifications);
  const fusion = (liste, nom, donnees) => {
    const ex = liste.find(x => sansAccentsMJ(x.nom) === sansAccentsMJ(nom));
    if (ex) { Object.assign(ex, donnees); return false; }
    liste.push({ nom, ...donnees }); return true;
  };
  texte = texte.replace(bloc("QUETE"), (_, c) => {
    const [nom, etat, details] = c.split("|").map(x => (x || "").trim());
    if (nom && fusion(d.carnet.quetes, nom, { etat: etat || "en cours", details: details || "" })) notifications.push(`📓 Nouvel objectif : ${nom}`);
    else if (nom && /accompli/i.test(etat)) notifications.push(`📓 Objectif accompli : ${nom}`);
    return "";
  });
  texte = texte.replace(bloc("ETAPE"), (_, c) => {
    const n = parseInt(c, 10);
    if (d.trame && !d.trame.terminee && n > 0 && n !== d.trame.etape) {
      d.trame.etape = n; d.trame.toursEtape = 0;
      const total = etapesTrame(d.trame);
      notifications.push(`📜 L'histoire avance… (étape ${Math.min(n, total || n)} sur ${total || "?"})`);
      // Montée par jalons : niveau prévu pour cette étape (plan ou palier du livre), appliqué par l'application
      if (d.trame.livre && !Options.xp()) {
        try { appliquerNiveauLivre(niveauPrevuEtape(d.trame, n), `étape ${n}`, notifications); } catch { }
        const niv = Math.min(...(d.fiches || []).map(f => +f.niveau || 1));
        Partie.d.noteMJ = [Partie.d.noteMJ, `NOUVELLE ÉTAPE : vérifie les jalons de niveau du livre ([PROGRESSION DU LIVRE]) ; les personnages sont niveau ${niv}.`].filter(Boolean).join(" ");
      }
    }
    return "";
  });
  // Fin de l'aventure : le but final est atteint, le MJ a raconté l'épilogue
  texte = texte.replace(bloc("FIN_AVENTURE"), (_, c) => {
    if (d.trame && !d.trame.terminee) {
      d.trame.terminee = true;
      d.finAventure = { resume: c.trim(), le: new Date().toISOString(), livre: d.trame.livre || "", chapitre: d.trame.chapitre || "" };
      notifications.push("🏁 Aventure terminée !");
      // Niveau atteint à la fin de l'aventure selon le livre (ou niveau de départ de l'aventure suivante)
      try { const p = progressionLivre(d.trame); if (p?.fin) appliquerNiveauLivre(p.fin, "fin de l'aventure", notifications); } catch { }
    }
    return "";
  });
  // Carnet : « [PNJ] Nom | description [/PNJ] » (avec « | ») ; « [pnj] réplique [/pnj] » est une réplique à lire, pas le carnet
  texte = texte.replace(/\[PNJ\]([^\[\n]*\|[^\[]*?)\[\/PNJ\]/gi, (_, c) => { const [nom0, desc] = c.split("|").map(x => (x || "").trim()); const nom = nomPNJDuLivre(nom0); if (nom) fusion(d.carnet.pnj, nom, { desc: desc || "" }); return ""; });
  texte = texte.replace(bloc("LIEU"), (_, c) => { const [nom, desc] = c.split("|").map(x => (x || "").trim()); if (nom) fusion(d.carnet.lieux, nom, { desc: desc || "" }); return ""; });
  return texte;
}

// Bloc [CARTE: nom.jpg] suivi des positions, une ligne par pion :
// « - Nom: x=20, y=80, type=pj » ou, de préférence, par des mots que l'application convertit en case :
// « - Nom: zone=A14 » · « contact=Gobelin 2 » · « vers=Gobelin 2, m=6 » · « porte=Porte 3 » · « escalier=… » · « objet=… » · « reste »
function lirePositions(texte) {
  // « [CARTE: nom.jpg] », « [CARTE] aucune », ou « CARTE: nom.jpg » en début de ligne — jamais un mot du récit (« s'écarte de… », « la carte du trésor »)
  const bloc = texte.match(/\[CARTE\]?\s*[:\s]\s*([a-zA-Z0-9_.-]+)\]?([\s\S]*)/i) || texte.match(/(?:^|\n)[ \t]*CARTE\s*:\s*([a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)|aucune)\]?([\s\S]*)/i);
  const positions = [];
  // « [CARTE] aucune » : le lieu n'a pas de carte, l'écran l'indique au lieu de montrer un lieu faux
  if (!bloc) return { bloc: false, nomCarte: Partie.d?.dernier?.nomCarte || "aucune", positions, index: texte.length };
  let nomCarte = bloc[1].trim();
  if (/^aucune/i.test(nomCarte)) return { bloc: true, nomCarte: "aucune", positions, index: bloc.index };
  if (!MJ.CARTES_DISPONIBLES.includes(nomCarte)) nomCarte = MJ.CARTES_DISPONIBLES.includes(Partie.d?.dernier?.nomCarte) ? Partie.d.dernier.nomCarte : "aucune";
  const CLES = ["zone", "salle", "contact", "vers", "loin", "m", "porte", "escalier", "passage", "objet"];
  // Un second bloc [CARTE: autre.jpg] (pion resté à un autre étage) : ses lignes ne concernent pas cette carte ;
  // ces pions restent où ils sont (sinon un personnage tombé à l'étage du dessous réapparaissait ici)
  const fin = bloc[2].search(/\[CARTE\]?\s*[:\s]|\n[ \t]*CARTE\s*:/i);
  for (const ligne of (fin >= 0 ? bloc[2].slice(0, fin) : bloc[2]).split("\n")) {
    const l = /^\s*[-•*]\s*([^:\n=]+?)\s*:\s*(.+?)\s*$/.exec(ligne);
    if (!l) continue;
    const p = { nom: l[1].trim().replace(/\*+/g, "") }, ordre = {};
    for (const morceau of l[2].split(/[,;]/)) {
      const kv = /^\s*([a-zA-Zàâéèêïîôûç]+)\s*[=:]\s*(.+?)\s*$/.exec(morceau);
      if (!kv) {
        if (/^\s*(reste|ne bouge pas|immobile|sur place)\s*$/i.test(morceau)) ordre.reste = true;
        else if (/^\s*\d+(?:[.,]\d+)?\s*m\s*$/i.test(morceau) && (ordre.vers || ordre.contact)) ordre.m = morceau;
        continue;
      }
      const k = sansAccentsMJ(kv[1]), v = kv[2].replace(/\*+/g, "").trim();
      if (k === "x" || k === "y") p[k] = parseFloat(v.replace(",", "."));
      else if (k === "type") p.type = v.toLowerCase();
      else if (k === "reste") ordre.reste = true;
      else if (CLES.includes(k)) ordre[k] = v;
    }
    // « vers=Gobelin 2 (6 m) » : la distance entre parenthèses
    if (ordre.vers && /\(([\d.,]+)\s*m\)/.test(ordre.vers)) { ordre.m = ordre.vers.match(/\(([\d.,]+)\s*m\)/)[1]; ordre.vers = ordre.vers.replace(/\(.*?\)/, "").trim(); }
    const aXY = Number.isFinite(p.x) && Number.isFinite(p.y);
    if (!aXY) { delete p.x; delete p.y; }
    if (Object.keys(ordre).length) p.ordre = ordre;
    else if (!aXY) continue;
    positions.push(p);
  }
  return { bloc: true, nomCarte, positions, index: bloc.index };
}

let suiteApplication = false, joueurAgit = true, messageCourant = "";   // messageCourant : ce à quoi le MJ répond (jets réussis…)
// Le récit dit que le groupe prend des objets ou de l'or, mais sans bloc [OBJET] / [PO] : on le rappelle au MJ pour sa réponse suivante
function rappelButin(brute) {
  if (/\[(OBJET|PO|FICHES)\]/i.test(brute)) return;
  const recit = sansAccentsMJ(brute.replace(/\[[A-Z_]+\][\s\S]*?\[\/[A-Z_]+\]/g, " "));
  const verbe = /(recupere|ramasse|empoche|s.empare|met la main sur|glisse dans (son|sa|ses) (sac|poche|besace)|trouve|decouvre|devoilant|revelant)/;
  const objet = /\b(fioles?|potions?|bourses?|cles?|parchemins?|cartes marines|anneaux?|amulettes?|gemmes?|bijoux|pieces d.or|pieces d.argent|antitoxine|missives?|lettres?|grimoires?|baguettes?|bagues?|dagues?|epees?|armures?|boucliers?|coffrets?)\b/;
  const phrases = recit.split(/[.!?\n]+/).filter(p => verbe.test(p) && objet.test(p));
  if (phrases.length) Partie.d.noteMJ = [Partie.d.noteMJ, "BUTIN : ta dernière réponse décrit des objets ou de l'or récupérés par le groupe sans bloc [OBJET] ni [PO]. Si les personnages les ont bien pris, ajoute maintenant les blocs [OBJET] Nom | + objet [/OBJET] et [PO] Nom | +n [/PO] (une seule fois)."].filter(Boolean).join(" ");
}
// Le récit rend au groupe son équipement confisqué, mais les fiches ne l'ont pas récupéré : on liste au MJ ce qui manque encore
function rappelConfisques(brute) {
  const d = Partie.d;
  const manquants = (d.objetsRetires || []).filter(x => { const f = ficheParNom(d.fiches, x.nom); return f && f.pv > 0 && !(f.inventaire || []).some(o => sansAccentsMJ(o) === sansAccentsMJ(x.objet)); });
  if (!manquants.length) return;
  const recit = sansAccentsMJ(brute.replace(/\[[A-Z_]+\][\s\S]*?\[\/[A-Z_]+\]/g, " "));
  const verbe = /(recuper|retrouv|reprend|repren|empoign|rendu|rend |restitu|recouvr|remet la main|s.equip)/;
  const objet = /\b(armes?|equipements?|affaires|effets|acier|haches?|hachettes?|arcs?|epees?|armures?|sacs?|boucliers?|batons?|dagues?|marteaux?|masses?|lances?|arbaletes?|carquois|cimeterres?|rapieres?|focaliseurs?|grimoires?|symboles? sacres?)\b/;
  if (!recit.split(/[.!?\n]+/).some(p => verbe.test(p) && objet.test(p))) return;
  const parNom = {};
  for (const x of manquants) (parNom[x.nom] ||= []).push(x.objet);
  const liste = Object.entries(parNom).map(([n, o]) => `${n} (${o.join(", ")})`).join(" ; ");
  const exemple = Object.entries(parNom).map(([n, o]) => `${n} | ${o.map(x => "+ " + x).join(" ; ")}`).join(" ; ");
  d.noteMJ = [d.noteMJ, `ÉQUIPEMENT CONFISQUÉ : ta dernière réponse dit que le groupe récupère ses affaires, mais ces objets retirés plus tôt ne sont pas revenus sur les fiches : ${liste}. Pour ceux que les personnages ont vraiment repris, écris maintenant [OBJET] ${exemple} [/OBJET] (une seule fois, sans redire le récit).`].filter(Boolean).join(" ");
}
// Le récit fait passer une nuit ou des jours (voyage, attente) sans [REPOS] : les personnages se reposent normalement en chemin
function rappelRepos(brute) {
  if (/\[REPOS\]/i.test(brute) || Combat.vivants().length) return;
  const recit = sansAccentsMJ(brute.replace(/\[[A-Z_]+\][\s\S]*?\[\/[A-Z_]+\]/g, " "));
  const jours = /\b(deux|trois|quatre|cinq|six|sept|plusieurs|quelques) (jours|journees|nuits)\b|\b(le lendemain|au petit matin|apres une nuit|a l.aube suivante|nuit de sommeil|nuit de repos|au reveil|bivouac|campement pour la nuit)\b/;
  if (jours.test(recit)) Partie.d.noteMJ = [Partie.d.noteMJ, "REPOS : ta dernière réponse fait passer au moins une nuit (voyage, attente) sans bloc [REPOS]. Si les personnages ont dormi au moins 8 heures sans être dérangés, écris maintenant [REPOS] long [/REPOS] (PV, emplacements et capacités récupérés) ; sinon, dis ce qui les en a empêchés."].filter(Boolean).join(" ");
}
// Voyage loin du lieu de la carte (« vous quittez la colonie et remontez la rivière sur douze milles ») sans changer
// de carte : les pions restaient dans le repaire et le combat suivant s'y jouait
function rappelCarte(brute) {
  const actuelle = Partie.d.carteCombat?.nom || Partie.d.dernier?.nomCarte;
  if (!actuelle || /aucune/i.test(actuelle)) return;
  const nouvelle = (brute.match(/\[CARTE\]?\s*[:\s]\s*([a-zA-Z0-9_.-]+)/i) || [])[1];
  if (nouvelle && nouvelle !== actuelle) return;
  const recit = sansAccentsMJ(brute.replace(/\[[A-Z_]+\][\s\S]*?\[\/[A-Z_]+\]/g, " ").replace(/\[CARTE[\s\S]*$/i, ""));
  const voyage = /\b(\d+|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quinze|vingt|plusieurs) (milles|kilometres|km|lieues)\b|\b(\d+|une|deux|trois|quatre|cinq|six|sept|huit|plusieurs) heures? (d.une |de |a )?(longue |rude |penible |eprouvante )?(marche|route|navigation|voyage|trajet|remonter|ramer|pagayer|chevauchee)\b|\b(journee|journees|jours?) de (marche|voyage|navigation|route)\b/;
  const depart = /\b(vous quittez|quittez|quittent|laissez derriere vous|ressortez|sortez du (repaire|complexe|donjon|manoir|temple)|mettez les voiles|prenez la route|remontez|redescendez|retournez a)\b/;
  if (voyage.test(recit) && depart.test(recit))
    Partie.d.noteMJ = [Partie.d.noteMJ, `CARTE : ta dernière réponse fait voyager le groupe loin du lieu de la carte affichée (${actuelle}), mais la carte n'a pas changé. Dans cette réponse, écris le bloc [CARTE: <carte du nouveau lieu>] avec les positions, ou « [CARTE] aucune » si ce lieu n'a pas de carte.`].filter(Boolean).join(" ");
}
// Décor générique d'un lieu sans carte, d'après les mots du récit (le mot le plus présent l'emporte)
function decorDevine(texte) {
  const t = sansAccentsMJ(String(texte || "").replace(/\[[^\]]*\]/g, " "));
  const MOTS = { taverne: /\b(taverne|auberge|comptoir|chopes?|tavernier)\b/g, chateau: /\b(manoir|chateau|demeure|salon|grand hall|salle du conseil|conseil|palais|bureau)\b/g,
    temple: /\b(temple|sanctuaire|chapelle|autel|pretre|pretresse)\b/g, port: /\b(port|quais?|docks?|embarcadere|jetee)\b/g,
    navire: /\b(navire|bateau|pont du|cale|mat|voiles?|equipage|traversee)\b/g, marche: /\b(marche|etals?|marchands?)\b/g,
    ville: /\b(rues?|ruelles?|ville|cite|place)\b/g, village: /\b(village|hameau|chaumieres?)\b/g, foret: /\b(foret|bois|sous-bois|clairiere)\b/g,
    marais: /\b(marais|marecages?|tourbieres?)\b/g, riviere: /\b(riviere|fleuve|rive|berges?)\b/g, cote: /\b(plage|cote|falaises?|greve|rivage)\b/g,
    montagne: /\b(montagnes?|col|sommet|pics?)\b/g, grotte: /\b(grotte|caverne)\b/g, route: /\b(route|chemin|sentier)\b/g,
    camp: /\b(campement|bivouac|feu de camp|tentes?)\b/g, ruines: /\b(ruines?|vestiges)\b/g, souterrain: /\b(souterrain|tunnels?|galeries?)\b/g,
    donjon: /\b(donjon|crypte|cachots?|caveau)\b/g, desert: /\b(desert|dunes?)\b/g, neige: /\b(neige|glace|toundra)\b/g, plaine: /\b(plaines?|collines?|champs?|prairies?)\b/g };
  let meilleur = null, max = 0;
  for (const [cle, re] of Object.entries(MOTS)) { const n = (t.match(re) || []).length; if (n > max && (MJ.DECORS_GENERIQUES || {})[cle]) { max = n; meilleur = cle; } }
  return meilleur ? { cle: meilleur, description: "" } : null;
}
// ---------- Ordre d'initiative : à qui est vraiment le tour ? ----------
// Le MJ écrit souvent [TOUR] Brokk alors que trois gobelins devaient encore jouer. Le croire sur parole décalait tout :
// round, fins de tour, et le message suivant annonçait le mauvais personnage. Le tour reste donc au dernier ennemi qui a agi.
const peutJouer = n => {
  const horsJeu = t => /inconscient|paralys|etourdi|neutralis|petrifi|endormi|rendu|surpris|stable|mort|prisonnier|renvoye/i.test(sansAccentsMJ(t));
  const c = Combat.trouver(n) || ficheParNom(Partie.d.fiches || [], n);
  return !!c && (c.pv ?? 1) > 0 && !(c.etats || []).some(horsJeu);
};
function arbitrerTour(brute, ordre, tourDe) {
  const ancien = Partie.d.dernier?.aides?.tour || "", net = sansAccentsMJ;
  // L'initiative vient d'être lancée : l'ordre se lit depuis le premier. (Celui qui explorait avant le combat servait de repère :
  // le premier de l'initiative perdait son tour, et le dernier jouait à sa place)
  const debut = !!ordre && !!tourDe && /(?:^|[:;]\s)[^;:]{1,40} — Initiative\b/.test(messageCourant) && (Partie.d.round || 0) <= 1 && !Partie.d.tourPJ?.attaques && !Partie.d.tourPJ?.autres;
  if (!ordre || !tourDe || (!debut && (!ancien || net(tourDe) === net(ancien)))) return null;
  // Le personnage qui joue a encore une attaque et un ennemi à sa portée : son tour n'est pas fini, même si le MJ passe au suivant
  const tp = Partie.d.tourPJ;
  if (!debut && tp && !tp.fini && net(tp.nom) === net(ancien) && peutJouer(tp.nom)) {
    const siens = [...brute.matchAll(/\[(JET|BOUSCULER|ACTION)\]([\s\S]*?)\[\/\1\]/gi)].filter(m => net(m[2].split("|")[0].trim()) === net(tp.nom) && (m[1] === "BOUSCULER" || /empoign/.test(net(m[2])) || m[1] === "JET" && /attaque/.test(net(m[2])) && !/opportunit/.test(net(m[2])))).length;
    const par = Combat.parAction(tp.nom), n = (tp.attaques || 0) + siens, reste = n % par ? par - n % par : 0;
    const proche = Math.min(99, ...Combat.vivants().map(e => Grille.entre(tp.nom, e.nom) ?? 1.5));
    if (reste && !tp.autres && proche <= 1.6 + (Grille.resteDeplacement(tp.nom) || 0)) return { garde: true, tour: ancien, demande: tourDe, reste };
    // Son dé d'attaque est demandé dans ce même message : son tour continue au moins jusqu'au résultat (l'attaque était perdue)
    if (siens) return { garde: true, tour: ancien, demande: tourDe, reste: -1 };
    // Son attaque vient d'être refusée (trop loin) : il a encore son action, le MJ passait au suivant
    if (Partie.d.refusAttaque && Partie.d.refusAttaque === `${Partie.d.combatNo || 0}.${Partie.d.round || 0}.${net(tp.nom)}` && !siens && !tp.autres && !tp.attaques && !/\b(fini\w*|passe|termine\w*)\b/.test(Partie.d.derniereAction || "")) {
      Partie.d.refusAttaque = null; return { garde: true, tour: ancien, demande: tourDe, reste: 0 };
    }
    // Il a prévenu qu'il voulait bouger après son action : son tour continue jusqu'à « Finir mon tour »
    if (Telephones.bougeApres?.(tp.nom) && !/\b(fini\w*|passe|termine\w*)\b/.test(Partie.d.derniereAction || "")) return { garde: true, tour: ancien, demande: tourDe, reste: 0, bouger: true };
    // Moine : après son action Attaquer, il a toujours un coup à mains nues en action bonus ; le MJ passait souvent au suivant (une seule fois par tour)
    const cleB = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}.${net(tp.nom)}`;
    if (n >= par && !tp.bonus && !tp.autres && proche <= 1.6 && Partie.d.gardeBonus !== cleB && /moine/.test(net(ficheParNom(Partie.d.fiches || [], tp.nom)?.classe || "")) && !/\b(fini\w*|passe|termine\w*)\b/.test(Partie.d.derniereAction || "")) {
      Partie.d.gardeBonus = cleB; return { garde: true, tour: ancien, demande: tourDe, reste: 0, bonus: true };
    }
    // Il n'a utilisé que son action bonus (Rage, Second souffle, inspiration, sort bonus…) : il lui reste son action
    const blocsDe = type => [...brute.matchAll(new RegExp(`\\[${type}\\]([\\s\\S]*?)\\[\\/${type}\\]`, "gi"))].map(m => m[1].split("|").map(x => x.trim())).filter(b => net(b[0] || "") === net(tp.nom));
    // Ce que le MJ vient d'écrire pour lui sera refusé par l'application (potion absente, sort inconnu, cible cachée…) : rien n'est dépensé, il garde son tour.
    // (le MJ passait au suivant, puis « rendait » le tour : le personnage et son voisin étaient sautés)
    const essais = [...blocsDe("POTION").map(b => ["POTION", b]), ...blocsDe("SORT").map(b => ["SORT", b])];
    if (essais.length && !siens && !tp.autres && !(tp.attaques || 0) && !blocsDe("ACTION").length && !/\b(fini\w*|passe|termine\w*)\b/.test(Partie.d.derniereAction || "") && essais.every(([t, b]) => Combat.blocRefuse(t, b, tp.nom))) return { garde: true, tour: ancien, demande: tourDe, reste: 0 };
    const sorts = blocsDe("SORT"), acts = blocsDe("ACTION"), res = blocsDe("RESSOURCE");
    const bonusSeul = !siens && !tp.autres && !(tp.attaques || 0) && !blocsDe("JET").length && !/\b(fini\w*|passe|termine\w*)\b/.test(Partie.d.derniereAction || "")
      && sorts.every(b => /bonus/.test(net(Combat.sort(b[1])?.temps || ""))) && acts.every(b => /forme/.test(net(b[1] || "")))
      && (sorts.length || acts.length || res.some(b => /^rage|second souffle|inspiration/.test(net(b[1] || ""))))
      && res.every(b => /^rage|second souffle|inspiration/.test(net(b[1] || "")));
    if (bonusSeul) return { garde: true, tour: ancien, demande: tourDe, reste: 0 };
  }
  const noms = ordre.map(x => x.nom), i = debut ? noms.length - 1 : noms.findIndex(n => net(n) === net(ancien)), j = noms.findIndex(n => net(n) === net(tourDe));
  if (i < 0 || j < 0) return null;
  const passes = []; for (let k = (i + 1) % noms.length; k !== j; k = (k + 1) % noms.length) passes.push(noms[k]);
  const ontAgi = new Set([...brute.matchAll(/\[(ATTAQUE|CAPACITE|SORT|BOUSCULER|ACTION)\]([\s\S]*?)\[\/\1\]/gi)].map(m => net(m[2].split("|")[0].trim())));
  // (il a pu jouer dans le message précédent de la même phase : on le redemandait, puis ses attaques étaient refusées)
  const agi = n => { const e = Combat.trouver(n); return !!e && (ontAgi.has(net(n)) || (e.dernierTour != null && e.tourActe === (Partie.d.tourActe || 0))); };
  const manquants = passes.filter(n => !agi(n) && peutJouer(n)); if (!manquants.length) return null;
  // Chaque ennemi n'est réclamé qu'une fois par round : le MJ peut avoir une raison (entravé, hors de portée) ; un joueur, toujours
  const marque = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}`, R = Partie.d.reclames?.m === marque ? Partie.d.reclames : (Partie.d.reclames = { m: marque, n: [] });
  // Ennemi en fuite ou qui s'est rendu : on ne le réclame qu'UNE fois par combat (sinon deux appels au MJ à chaque round pour rien)
  const F = Partie.d.fuyards?.combat === (Partie.d.combatNo || 0) ? Partie.d.fuyards : (Partie.d.fuyards = { combat: Partie.d.combatNo || 0, n: [] });
  const fuit = n => (Combat.trouver(n)?.etats || []).some(x => /^en fuite/i.test(x));
  const sautes = manquants.filter(n => !Combat.trouver(n) || (!R.n.includes(n) && !(fuit(n) && F.n.includes(n))));
  F.n.push(...sautes.filter(n => fuit(n)));
  if (!sautes.length) return null;
  R.n.push(...sautes.filter(n => Combat.trouver(n)));
  // Déjà signalé et le MJ insiste : on le laisse faire plutôt que de tourner en rond
  const cle = `${Partie.d.round || 0}|${sautes.join(",")}`; if (Partie.d.dernierSaut === cle) return null;
  const dernier = passes.slice(0, passes.indexOf(sautes[0])).filter(agi).pop();
  return { sautes, noms, demande: tourDe, cle, tour: dernier || (!debut && Combat.trouver(ancien) ? noms[i] : sautes[0]) };
}
function consigneSaut(sautes, saut) {
  const s = sautes.length > 1, p = sautes.findIndex(n => !Combat.trouver(n)), ennemis = p < 0 ? sautes : sautes.slice(0, p), suivant = p < 0 ? saut.demande : sautes[p];
  return `INITIATIVE : ${sautes.join(", ")} ${s ? "n'ont" : "n'a"} pas encore joué ce round (ordre d'initiative : ${saut.noms.join(", ")}). Fais-${s ? "les" : "le"} jouer maintenant, dans cet ordre : ${
    ennemis.length ? `dans ta prochaine réponse, ${ennemis.join(", ")} ${ennemis.length > 1 ? "jouent TOUS à la suite (déplacement et [ATTAQUE] pour chacun)" : "joue (déplacement, [ATTAQUE]…)"}${(l => l.length ? ` ; ${l.join(", ")} ${l.length > 1 ? "sont entravés et peuvent" : "est entravé et peut"} utiliser [ACTION] Nom | Se libérer [/ACTION]` : "")(ennemis.filter(n => (Combat.trouver(n)?.etats || []).some(x => /entrav|agripp/i.test(x))))}, puis écris [TOUR] ${suivant} [/TOUR]` : `donne [TOUR] à ${suivant} et attends son action`}`;
}
// Le MJ écrit encore « [OBJET] - potion de soins » et « [SOINS] 7 » : on remplace son chiffre par la potion lancée par l'application
function potionAncienne(texte, bloc) {
  if (/\[POTION\]/i.test(texte) || /\[(SORT|RESSOURCE)\]/i.test(texte)) return texte;
  const objets = (texte.match(bloc("OBJET")) || []).join(" "), soins = [...texte.matchAll(bloc("SOINS"))];
  const m = objets.match(/(?:^|[\];])\s*([^|;\[\]]+?)\s*\|\s*[-−–]\s*((?:une? |1 )?(?:grande |excellente )?potions? (?:de|d')\s*(?:soins?|gu[ée]rison)[^;\[|]*)/i);
  if (!m || soins.length !== 1 || /\+\s*(?:une? |1 )?(?:grande )?potions? de/i.test(objets)) return texte;
  const qui = soins[0][1].split("|")[0].trim();
  if (soins[0][1].split(/[;\n]/).filter(x => x.trim()).length !== 1 || !ficheParNom(Partie.d.fiches || [], qui) || !ficheParNom(Partie.d.fiches || [], m[1].trim())) return texte;
  return texte.replace(soins[0][0], `[POTION] ${m[1].trim()} | ${qui} | ${m[2]} [/POTION]`).replace(bloc("OBJET"), b => b.replace(m[2], "").replace(/\|\s*[-−–]\s*(?=;|\[|$)/, "| "));
}
// Un ennemi frappe au milieu du tour d'un personnage (le MJ l'invente « en réaction ») : ce n'est pas son tour, le coup est retiré.
// Les vraies réactions (attaque d'opportunité, Bouclier, Contresort) sont lancées par l'application.
// (groupe d'un seul personnage debout : les ennemis jouent bien entre deux de ses tours)
function retirerCoupsHorsTour(brute, tour, notifications) {
  const d = Partie.d, t0 = d.dernier?.aides?.tour, debout = (d.fiches || []).filter(f => (f.pv ?? 1) > 0 && !(f.etats || []).some(x => /inconscient|^mort/i.test(x)));
  if (!joueurAgit || debout.length < 2 || !t0 || !tour || !memeNom(t0, tour) || !memeNom(d.tourPJ?.nom || "", t0) || !ficheParNom(d.fiches, t0) || !Combat.vivants().length || /\b(fini\w*|termine\w*|passe)\b/.test(d.derniereAction || "")) return brute;
  return brute.replace(/\[(ATTAQUE|CAPACITE)\]([\s\S]*?)\[\/\1\]/gi, (tout, q, c) => {
    const e = Combat.trouver(c.split("|")[0].trim()); if (!e || /l[ée]gendaire/i.test(c) || (Combat.modele(e.modele)?.legendaires || []).length || (/r[ée]action/i.test(c) && (Combat.modele(e.modele)?.reactions || []).length)) return tout;
    notifications.push(`⏳ ${e.nom} attend son tour`);
    d.noteMJ = [d.noteMJ, `${e.nom} n'a PAS attaqué : c'est encore le tour de ${t0}. Un ennemi agit seulement à son tour ; ses réactions (attaque d'opportunité…) sont lancées par l'application. Ne raconte pas ce coup.`].filter(Boolean).join(" ");
    return "";
  });
}
// Enlève les dernières phrases du récit qui donnent la parole à ce personnage (« Nyx, c'est à toi d'agir ! Que fais-tu ? »)
function sansAppelDuSuivant(brute, nom) {
  const n = sansAccentsMJ(nom).toLowerCase(), blocs = [...brute.matchAll(/\[narrateur\]([\s\S]*?)\[\/narrateur\]/gi)], b = blocs[blocs.length - 1]; if (!b) return brute;
  const ph = b[1].trim().split(/(?<=[.!?…])\s+/); let k = ph.length;
  const appel = p => { const t = sansAccentsMJ(p).toLowerCase().replace(/[’`]/g, "'"); return /\b(a toi|a ton tour|ton tour|que (fais|decides|choisis)-tu|que vas-tu faire)\b/.test(t) || t.startsWith(`${n},`); };
  while (k > 1 && appel(ph[k - 1])) k--;
  if (k === ph.length || !ph.slice(k).some(p => sansAccentsMJ(p).toLowerCase().includes(n))) return brute;
  return brute.slice(0, b.index) + `[narrateur] ${ph.slice(0, k).join(" ")} [/narrateur]` + brute.slice(b.index + b[0].length);
}
function analyserReponse(brute) {
  // [FIN_COMBAT] écrit seul, sans [/FIN_COMBAT] (le modèle l'oublie) : le combat se termine quand même
  brute = brute.replace(/\[FIN_COMBAT\](?!\s*\[\/FIN_COMBAT\])/gi, "[FIN_COMBAT] [/FIN_COMBAT]");
  const notifications = [];
  // [SECRET] Lila | … : seulement sur le téléphone de ce joueur, jamais dans le récit de la TV
  brute = brute.replace(/\[SECRET\]([\s\S]*?)\[\/SECRET\]/gi, (_, c) => { const [n, ...t] = c.split("|"), x = Telephones.secret(n.trim(), t.join("|").trim()); if (x) notifications.push(x); return ""; }).replace(/\[SECRET\][^\n]*/gi, "");
  rappelButin(brute); rappelConfisques(brute); rappelRepos(brute); rappelCarte(brute);
  const orAvant = (Partie.d.fiches || []).reduce((n, f) => n + (Number(f.po) || 0), 0);
  const prepareesAvant = (Partie.d.fiches || []).filter(f => (f.etats || []).some(e => /^action pr[ée]par/i.test(e))).map(f => f.nom);
  Combat.canalisation = null; Combat.ki = null; Combat.accelere = null; resultatsCombat = []; jetsCombat = []; fougueCeTour = new Set(); if (typeof Combat.viderCoups === "function") Combat.viderCoups();
  // Grille : positions en mètres, déplacements limités à la vitesse, attaques d'opportunité (avant les attaques de cette réponse)
  let tourDe = (brute.match(/\[TOUR\]([\s\S]*?)\[\/TOUR\]/i) || [])[1]?.trim() || "";
  brute = retirerCoupsHorsTour(brute, tourDe, notifications);
  const ordre = Combat.ordreInitiative(); let saut = arbitrerTour(brute, ordre, tourDe);
  // Ennemis restés seuls à un étage que le groupe vient de quitter : à leur tour, ils le suivent
  {
    const r = Grille.poursuites(brute, ordre, tourDe, saut, notifications); brute = r.brute;
    if (saut?.sautes && r.finis.size) { saut.sautes = saut.sautes.filter(n => !r.finis.has(sansAccentsMJ(Combat.trouver(n)?.nom || n))); if (!saut.sautes.length) saut = null; }
  }
  if (saut) { tourDe = saut.tour; brute = brute.replace(/\[TOUR\][\s\S]*?\[\/TOUR\]/i, `[TOUR] ${tourDe} [/TOUR]`); }
  // Tour gardé : le récit ne doit pas appeler déjà le suivant (« Nyx, c'est à toi ! » alors que Brokk peut encore bouger)
  if (saut?.garde && ficheParNom(Partie.d.fiches || [], saut.demande) && !memeNom(saut.demande, tourDe)) brute = sansAppelDuSuivant(brute, ficheParNom(Partie.d.fiches, saut.demande).nom);
  // Tour gardé pour un déplacement : les ennemis que le MJ faisait déjà attaquer attendent
  if (saut?.bouger) brute = brute.replace(/\[(ATTAQUE|CAPACITE)\]([\s\S]*?)\[\/\1\]/gi, (tout, q, c) => {
    const e = Combat.trouver(c.split("|")[0].trim()); if (!e || /l[ée]gendaire|r[ée]action/i.test(c)) return tout;
    Partie.d.noteMJ = [Partie.d.noteMJ, `${e.nom} n'a PAS attaqué : c'est encore le tour de ${tourDe}. Refais-le agir à son tour.`].filter(Boolean).join(" "); return "";
  });
  // Premier personnage de l'initiative qui joue vraiment (un personnage mort, stable ou inconscient est sauté par le MJ)
  const horsJeu = f => (f?.etats || []).some(e => /^(mort|stable|inconscient)$/i.test(e));
  const pjsOrdre = (ordre || []).filter(x => ficheParNom(Partie.d.fiches || [], x.nom));
  const premierPJ = (pjsOrdre.find(x => !horsJeu(ficheParNom(Partie.d.fiches || [], x.nom))) || pjsOrdre[0])?.nom;
  // Même personnage qu'avant : nouveau tour s'il a dit avoir fini, ou si des ennemis ont agi entre-temps (groupe d'un seul personnage)
  // (tour d'un personnage resté d'un combat précédent : on l'oublie, son action n'a rien à voir avec ce combat)
  if (Partie.d.tourPJ && (Partie.d.tourPJ.combat ?? 0) !== (Partie.d.combatNo || 0)) Partie.d.tourPJ = null;
  if (Partie.d.toursRound && (Partie.d.toursRound.combat ?? 0) !== (Partie.d.combatNo || 0)) Partie.d.toursRound = null;
  const tpAvant = Partie.d.tourPJ, memePJ = !!(tpAvant && tourDe && sansAccentsMJ(tpAvant.nom) === sansAccentsMJ(tourDe));
  const ennemisOntAgi = [...brute.matchAll(/\[(ATTAQUE|CAPACITE)\]([\s\S]*?)\[\/\1\]/gi)].some(m => { const qui = m[2].split("|")[0].trim(); return Combat.trouver(qui) && !/reaction|opportunit|parade/.test(sansAccentsMJ(m[2])); });
  // (pas dans une suite automatique : le MJ y raconte à nouveau les actions des ennemis déjà comptées, avec le même [TOUR])
  // Un personnage vient de jouer : les ennemis pourront avoir un nouveau tour (Combat.debutTour)
  if (joueurAgit && (!tpAvant || tpAvant.acte == null || Partie.d.ennemisSansTour)) {
    Partie.d.tourActe = (Partie.d.tourActe || 0) + 1;
    if (tpAvant) tpAvant.acte = Partie.d.tourActe;
  }
  // Ennemis qui ont joué dans un message sans [TOUR], puis [TOUR] rendu au même personnage dans la suite : c'est bien son nouveau tour
  const ennemisAvant = !!Partie.d.ennemisSansTour && !joueurAgit;
  Partie.d.ennemisSansTour = !tourDe && (ennemisOntAgi || ennemisAvant);
  const nouveauTourMemePJ = memePJ && (tpAvant.fini || (ennemisOntAgi && !suiteApplication) || (ennemisAvant && tpAvant.acte != null));
  if (ennemisOntAgi) Partie.d.actionsEnnemis = (Partie.d.actionsEnnemis || 0) + 1;   // repère pour « un jet contre la mort par tour »
  // (round 1 déjà ouvert pendant les jets d'initiative, sans qu'aucun personnage ait encore joué : c'est toujours le round 1)
  const round1EnAttente = Partie.d.round === 1 && !Partie.d.tourPJ;
  const roundAvant = Partie.d.round || 0;   // round du tour qui vient de finir (avant un éventuel nouveau round)
  if (premierPJ && tourDe && ficheParNom([{ nom: premierPJ }], tourDe) && (!ficheParNom([{ nom: premierPJ }], Partie.d.dernier?.aides?.tour || "") || nouveauTourMemePJ) && !round1EnAttente) Grille.nouveauRound();
  else if (ordre && Combat.vivants().length && !(Partie.d.round > 0)) Grille.nouveauRound();   // début du combat : round 1
  const lu = lirePositions(brute), notesGrille = [];
  Grille.blocsLieux(brute, lu.bloc ? lu.nomCarte : Partie.d.dernier?.nomCarte, notifications);
  const etages = [];
  // Le déplacement d'un personnage ne repart de zéro qu'au DÉBUT de son tour (pas à chaque message d'un tour joué en plusieurs fois)
  // Personnage qui a déjà joué une partie de son tour CE round (le MJ a donné la main à un autre pour une action préparée,
  // une réaction…, puis la lui rend) : il reprend son tour là où il en était, sans nouvelle action ni nouveau déplacement
  const cleTour = n => sansAccentsMJ(n || "");
  if (tpAvant && !memePJ) {
    // (sauvé sous le round où il a été joué : sinon le dernier personnage de l'initiative retrouverait au round suivant
    //  son action et son action bonus « déjà utilisées »)
    if (roundAvant === (Partie.d.round || 0)) {
      const tr = Partie.d.toursRound?.round === roundAvant ? Partie.d.toursRound : (Partie.d.toursRound = { round: roundAvant, combat: Partie.d.combatNo || 0, economies: {} });
      tr.economies[cleTour(tpAvant.nom)] = tpAvant;
    }
  }
  const reprise = tourDe && !memePJ && Partie.d.toursRound?.round === (Partie.d.round || 0) ? Partie.d.toursRound.economies?.[cleTour(tourDe)] || null : null;
  const debutTourPJ = tourDe && ficheParNom(Partie.d.fiches || [], tourDe) && (!memePJ || nouveauTourMemePJ) && !reprise ? tourDe : "";
  // Lieu sans carte : l'ancienne carte n'est plus celle du groupe. Sinon ses pions, ses distances et les notes du livre
  // de ce lieu restent envoyés au MJ, qui ramène la scène là-bas (ex. combat des catacombes raconté dans la cuisine de l'abbaye)
  if (lu.bloc && lu.nomCarte === "aucune" && Partie.d.carteCombat) Partie.d.carteCombat = null;
  // « Je me relève » : l'application enlève « À terre » et compte la moitié du déplacement
  if (joueurAgit && Combat.vivants().length && /\b(me releve|me remets? (debout|sur (mes )?pieds))\b/.test(Partie.d.derniereAction || "")) {
    const fr = (Partie.d.fiches || []).find(f => (Partie.d.derniereAction || "").startsWith(sansAccentsMJ(f.nom) + " :")), c = fr && Grille.relever(fr.nom);
    if (c) notifications.push(`🧍 ${fr.nom} se relève (${metresTexte(c)} de son déplacement)`);
  }
  // Ennemis qui agissent dans ce message, et ceux dont le tour passe entre l'ancien [TOUR] et le nouveau (voir Grille.ordresRepetes)
  {
    const agissent = new Set([...brute.matchAll(/\[(ATTAQUE|CAPACITE|BOUSCULER|ACTION|SORT)\]([\s\S]*?)\[\/\1\]/gi)].map(m => sansAccentsMJ(Combat.trouver(m[2].split("|")[0].trim())?.nom || "")));
    const ini = (Combat.ordreInitiative() || []).map(x => sansAccentsMJ(Combat.trouver(x.nom)?.nom || ficheParNom(Partie.d.fiches || [], x.nom)?.nom || x.nom)), ou = n => ini.indexOf(sansAccentsMJ(ficheParNom(Partie.d.fiches || [], n)?.nom || Combat.trouver(n)?.nom || n || ""));
    const vieux = tpAvant?.nom || Partie.d.dernier?.aides?.tour || "", i = ou(vieux), j = ou(tourDe), passes = new Set();
    if (i >= 0 && j >= 0 && (i !== j || nouveauTourMemePJ)) { let k = i; do { k = (k + 1) % ini.length; passes.add(ini[k]); } while (k !== j); }
    Grille._tourMJ = { connu: i >= 0 && j >= 0, agissent, passes };
  }
  const grille = lu.bloc && lu.nomCarte !== "aucune" ? Grille.deplacer(lu.nomCarte, lu.positions, brute.slice(0, lu.index), debutTourPJ, notesGrille, etages) : null;
  for (const n of etages) notifications.push(`🪜 ${n.replace(/ \(carte [\w.-]+\)/g, "")}`);
  if (joueurAgit) Grille.trappeDite(notifications);
  // Groupe sur plusieurs étages : l'écran montre l'étage du personnage dont c'est le tour
  const horsCombat = !Combat.vivants().length, acteur = Partie.d.voyage?.acteur;
  const aSuivre = horsCombat && acteur && (!tourDe || /^(groupe|tous|table)$/i.test(tourDe)) && Grille.groupeSepare()
    && !(Partie.d.carteCombat?.positions || []).some(p => sansAccentsMJ(p.nom) === sansAccentsMJ(acteur)) ? acteur : tourDe;
  // (carte déjà passée à l'étage de celui qui parle, et le MJ n'a pas redonné de bloc [CARTE] : l'écran doit suivre aussi)
  const bascule = Grille.suivreTour(aSuivre, notifications) || (!lu.bloc && Grille.groupeSepare() && Grille.carte().nom !== Partie.d.dernier?.nomCarte);
  if (grille) {
    resultatsCombat.push(...grille.attaques); jetsCombat.push(...grille.jets);
    // Même remarque qu'au message précédent (le MJ replace le pion au même endroit) : on ne la répète pas à l'écran
    const dejaVues = new Set(Partie.d.notesGrillePrec || []);
    // Les corrections techniques destinées au MJ (coordonnées, noms de zone, consignes « utilise… ») ne s'affichent pas aux joueurs
    const pourMJ = n => /utilise |zone=|coordonn|inconnue sur cette carte|n'existe pas sur cette carte|noms? exacts?|l'application a pris|écris |introuvable|pion laissé|emmené de force|sur un autre étage : pour changer/i.test(n);
    // « Porte 41 » est un repère du plan, pas un nom : « Rhogar ouvre 3 portes »
    const portes = {}; for (const n of notesGrille) { const m = n.match(/^(.+?) ouvre Porte \d+[A-Za-z]?$/); if (m && !dejaVues.has(n)) portes[m[1]] = (portes[m[1]] || 0) + 1; }
    for (const [q, n] of Object.entries(portes)) notifications.push(`📏 ${q} ouvre ${n > 1 ? `${n} portes` : "une porte"}`);
    for (const n of notesGrille) if (!dejaVues.has(n) && !pourMJ(n) && !/ ouvre Porte \d+[A-Za-z]?$/.test(n)) notifications.push(`📏 ${n.replace(/«?\s?\bPorte \d+[A-Za-z]?\b\s?»?/g, "une porte")}`);
    Partie.d.notesGrillePrec = notesGrille.slice();
    if (notesGrille.length) Partie.d.noteMJ = [Partie.d.noteMJ, ...notesGrille.map(n => n + " (l'application a corrigé sa position sur la carte)")].filter(Boolean).join(" ");
  }
  Grille.placerOublies(brute);
  const ennemisAvantMsg = new Set(Combat.vivants().map(e => e.nom)), { texte: sansAides, aides } = extraireAides(extraireSuivi(brute, notifications));
  if (!ennemisAvantMsg.size && Combat.vivants().length && lu.bloc) {
    const venus = Grille.rapprocherEnnemis(Combat.vivants().map(e => e.nom), (brute.match(/\[narrateur\][\s\S]*?\[\/narrateur\]/gi) || []).join(" "));
    if (venus) { notifications.push(`👣 ${venus}`); Partie.d.noteMJ = [Partie.d.noteMJ, venus + ". Tiens-en compte dans ton récit."].filter(Boolean).join(" "); }
  }
  Grille.placerOublies(brute);
  // (les idées sont triées par personnage à l'affichage : suggestionsPour)
  // Un combattant de l'initiative qui n'est ni un personnage ni un ennemi déclaré (PNJ du livre sans profil, nom inconnu) :
  // il ne pourrait ni attaquer ni être blessé ; on le redemande au MJ tant qu'il n'est pas déclaré avec un profil
  {
    const sansProfil = (aides.initiative || []).map(n => String(n).trim()).filter(n => n && !/^groupe$/i.test(n)
      && !ficheParNom(Partie.d.fiches || [], n) && !Combat.trouver(n) && !Combat.trouver(n.replace(/\s+\d+$/, "")) && !Combat.allie(n)
      // un PNJ allié placé sur la carte (type=pnj) n'est pas un ennemi à déclarer
      && !(Partie.d.carteCombat?.positions || Partie.d.dernier?.positions || []).some(p => p.type === "pnj" && sansAccentsMJ(p.nom) === sansAccentsMJ(n))
      && !new RegExp(`- ${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*:[^\\n]*type=pnj`, "i").test(brute));
    if (sansProfil.length) {
      const liste = [...new Set(sansProfil.map(n => n.replace(/\s+\d+$/, "")))];
      Partie.d.listeMonstres = true;
      Partie.d.noteMJ = [Partie.d.noteMJ, `COMBATTANTS SANS PROFIL : ${liste.join(", ")} ${liste.length > 1 ? "sont" : "est"} dans l'initiative mais pas dans la liste des ennemis : l'application ne peut ni ${liste.length > 1 ? "les" : "le"} faire attaquer ni ${liste.length > 1 ? "les" : "le"} blesser. Déclare-${liste.length > 1 ? "les" : "le"} maintenant avec le profil le plus proche, de puissance comparable à ce que dit le livre : [ENNEMIS] ${liste.map(n => `${n} (Profil)`).join(" ; ")} [/ENNEMIS] (Profil = nom exact d'un monstre du SRD en français, ou d'un profil officiel en anglais).`].filter(Boolean).join(" ");
    }
  }
  // Attaque supplémentaire : pas plus d'attaques qu'autorisé (+1 pour une attaque d'action bonus ; Fougue double l'action)
  const parPerso = {};
  aides.jets = aides.jets.filter(j => {
    // Personnage neutralisé (paralysé, étourdi, inconscient, pétrifié…) : ni attaque ni sort, ni réaction
    const fn = ficheParNom(Partie.d.fiches || [], j.perso);
    const bloque = fn && (fn.etats || []).find(e => /paralys|etourdi|inconscient|petrifi|neutralis|endormi/i.test(sansAccentsMJ(e)));
    if (bloque && /attaque|sort|degats|opportunit/i.test(sansAccentsMJ(j.nom)) && !/sauvegarde|mort/i.test(sansAccentsMJ(j.nom))) {
      const etat = bloque.charAt(0).toLowerCase() + bloque.slice(1);
      const msg = `${fn.nom} est ${etat} : il ne peut ni attaquer ni lancer de sort (« ${j.nom} » annulé)`;
      if (!resultatsCombat.some(x => x.startsWith(`${fn.nom} est ${etat}`))) resultatsCombat.push(msg);
      return false;
    }
    // Attaque d'un personnage dont ce n'est pas le tour (le MJ passe la main à un autre et redemande l'attaque du précédent) :
    // hors réaction (attaque d'opportunité…), elle est refusée
    const tourNom = String(aides.tour || "").trim();
    if (fn && Combat.vivants().length && tourNom && !/^(groupe|tous|table)$/i.test(tourNom) && typeJet(j.nom) === "attaque"
      && !/opportunit|reaction|sauvegarde/.test(sansAccentsMJ(j.nom)) && sansAccentsMJ(tourNom) !== sansAccentsMJ(fn.nom)
      && (ficheParNom(Partie.d.fiches || [], tourNom) || Combat.trouver(tourNom))) {
      Partie.d.noteMJ = [Partie.d.noteMJ, `${fn.nom} n'agit pas maintenant : c'est le tour de ${tourNom}. « ${j.nom} » retiré (son tour est passé ; une attaque hors de son tour n'est possible qu'en réaction).`].filter(Boolean).join(" ");
      return false;
    }
    // Charmé : on ne peut pas attaquer celui qui nous charme (ni le viser d'un sort offensif)
    const charme = fn && (fn.etats || []).map(e => (String(e).match(/^charm\S*\s*\((?:par |de )?([^)]+)\)/i) || [])[1]).find(Boolean);
    if (charme && j.cible && /attaque|sort|degats|opportunit/i.test(sansAccentsMJ(j.nom)) && sansAccentsMJ(j.cible) === sansAccentsMJ(charme)) {
      const msg = `${fn.nom} est charmé par ${charme} : il ne peut pas l'attaquer (« ${j.nom} » annulé)`;
      if (!resultatsCombat.includes(msg)) resultatsCombat.push(msg);
      return false;
    }
    // Réaction d'un personnage (attaque d'opportunité…) : une seule par round
    if (/opportunit|reaction/.test(sansAccentsMJ(j.nom))) {
      const fr = ficheParNom(Partie.d.fiches || [], j.perso);
      if (fr && Combat.reactionUtilisee(fr.nom)) { Partie.d.noteMJ = `${fr.nom} a déjà utilisé sa réaction ce round : « ${j.nom} » retiré.`; return false; }
      if (fr) Combat.utiliserReaction(fr.nom);
    }
    if (typeJet(j.nom) !== "attaque" || /sort/i.test(j.nom)) return true;
    const f = ficheParNom(Partie.d.fiches || [], j.perso); if (!f) return true;
    // Cible hors de portée, même en s'approchant : on le dit AVANT de lancer le dé (le joueur lançait pour rien, parfois deux fois de suite)
    const cibleJ = !/opportunit|reaction/.test(sansAccentsMJ(j.nom)) && j.cible && Combat.trouver(j.cible);
    if (cibleJ && cibleJ.pv > 0 && Combat.tourEnCours(f.nom)) {
      const calc = calculerAttaque(f, j.nom), arme = calc?.arme || j.nom;
      const loinJ = (calc?.distance ?? /\b(arc|arbalete|fronde|flechette|distance|lance|jette|trait|rayon|decharge|projectile)\b/.test(sansAccentsMJ(j.nom))) || Grille.doitLancer(f.nom, cibleJ.nom, arme);
      const po = Grille.porteeArme(f.nom, cibleJ.nom, arme, loinJ), reste = Grille.resteDeplacement(f.nom) || 0;
      if (po?.impossible && (loinJ || !Grille.approcher(f.nom, cibleJ.nom, true))) {
        const msg = `${f.nom} ne peut pas attaquer ${cibleJ.nom} : ${po.texte}. Son action n'est pas dépensée${reste >= 1.5 ? `, il lui reste ${metresTexte(reste)} de déplacement` : ", mais il n'a plus de déplacement"} : ${reste >= 1.5 && Telephones.bougeSeul?.(f.nom) ? "il doit d'abord toucher une case de la carte de son téléphone ; " : ""}rends-lui la main et demande-lui ce qu'il fait`;
        if (!resultatsCombat.includes(msg)) { resultatsCombat.push(msg); Telephones.evenement?.(f.nom, "refus", `${po.texte[0].toUpperCase() + po.texte.slice(1)}.`); }
        Partie.d.refusAttaque = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}.${sansAccentsMJ(f.nom)}`;
        return false;
      }
    }
    const k = sansAccentsMJ(f.nom), max = attaquesParAction(f) * (fougueCeTour.has(k) ? 2 : 1) + 1;
    parPerso[k] = (parPerso[k] || 0) + 1;
    if (parPerso[k] > max) { Partie.d.noteMJ = `${f.nom} ne peut faire que ${attaquesParAction(f)} attaque(s) par action Attaquer (+1 avec une action bonus) : jets d'attaque en trop retirés.`; return false; }
    // Tour joué en plusieurs messages : les attaques déjà faites ce tour comptent aussi
    const tp = Combat.tourEnCours(f.nom);
    if (tp) {
      if (fougueCeTour.has(k)) tp.actionsMax = 2;
      if ((tp.attaques || 0) + 1 > Combat.attaquesPermises(f.nom)) { Partie.d.noteMJ = `${f.nom} a déjà utilisé son action (et son action bonus) ce tour : « ${j.nom} » retiré. Il peut encore se déplacer ou finir son tour.`; return false; }
      // « … en action bonus » (coup de pied du moine, seconde arme) alors qu'il lui reste une attaque de son action : c'est l'action bonus qui est prise
      if (!tp.bonus && tp.attaques && (tp.attaques || 0) % Combat.parAction(f.nom) && Combat.attaqueBonusPossible(f.nom) && ((joueurAgit && (Partie.d.derniereAction || "").startsWith(k + " :") && /action bonus/.test(Partie.d.derniereAction)) || /bonus/.test(sansAccentsMJ(j.nom)))) { tp.bonus = true; return true; }
      tp.attaques = (tp.attaques || 0) + 1;
      if (tp.attaques > Combat.parAction(f.nom) * Math.max(0, (tp.actionsMax || 1) - (tp.autres || 0))) tp.bonus = true;   // attaque de l'action bonus (seconde arme…)
    }
    return true;
  });
  // « Je l'attaque deux fois » : le MJ ne demande souvent qu'un seul dé. L'application enchaîne les autres attaques permises sur la même cible.
  if (joueurAgit && Partie.d.derniereAction) {
    const m = Partie.d.derniereAction.match(/\b(deux|trois|quatre|2|3|4) (?:fois|attaques|coups)\b/), v = m && ({ deux: 2, trois: 3, quatre: 4 }[m[1]] || +m[1]);
    const att = v ? aides.jets.filter(j => typeJet(j.nom) === "attaque" && !/sort|opportunit/i.test(j.nom)) : [], f1 = att.length === 1 && ficheParNom(Partie.d.fiches || [], att[0].perso), t1 = f1 && Combat.tourEnCours(f1.nom);
    if (t1 && Partie.d.derniereAction.startsWith(sansAccentsMJ(f1.nom).toLowerCase())) { const n = Math.min(v - 1, Combat.attaquesPermises(f1.nom) - (t1.attaques || 0) - (t1.bonus || !Combat.attaqueBonusPossible(f1.nom) ? 0 : 1)); if (n > 0) att[0].encore = n; }
  }
  // Tours écoulés depuis la dernière réponse : sauvegardes répétées, états qui expirent, concentration rompue
  const ancienTour = Partie.d.dernier?.aides?.tour || "", ordreFin = Combat.ordreInitiative();
  if (ordreFin && tourDe && ancienTour && sansAccentsMJ(tourDe) !== sansAccentsMJ(ancienTour)) {
    const ft = Combat.finsDeTour(ordreFin.map(x => x.nom), ancienTour, tourDe);
    resultatsCombat.push(...ft.textes); jetsCombat.push(...ft.jets);
  }
  // Ennemi arrivé en cours de combat, absent de la liste [INITIATIVE] du MJ : il n'agissait jamais. L'ordre complet de l'application le remplace.
  if (ordreFin && aides.initiative?.length) {
    const manquants = ordreFin.filter(x => Combat.trouver(x.nom) && !aides.initiative.some(n => sansAccentsMJ(n) === sansAccentsMJ(x.nom)));
    if (manquants.length) {
      // Liste remplacée seulement si l'ordre de l'application contient tous ceux du MJ (personnages compris)
      if (aides.initiative.every(n => ordreFin.some(x => sansAccentsMJ(x.nom) === sansAccentsMJ(n)))) aides.initiative = ordreFin.map(x => x.nom);
      Partie.d.noteMJ = [Partie.d.noteMJ, `Ordre d'initiative complet, calculé par l'application : ${ordreFin.map(x => `${x.nom} (${x.init})`).join(", ")}. ${manquants.map(x => x.nom).join(", ")} manquai${manquants.length > 1 ? "ent" : "t"} dans ta liste [INITIATIVE] : reprends cet ordre et fais-${manquants.length > 1 ? "les" : "le"} agir à ${manquants.length > 1 ? "leur" : "son"} tour.`].filter(Boolean).join(" ");
    }
  }
  // Tours sautés (voir arbitrerTour) : on demande au MJ de les faire jouer, dans l'ordre. Ceux que ce message a mis hors de combat ne comptent plus.
  if (saut?.garde && saut.reste < 0) { /* attend simplement le dé */ }
  else if (saut?.garde) {
    notifications.push(saut.bouger ? `📱 ${tourDe} peut encore se déplacer sur sa carte (sinon : « Finir mon tour »)` : saut.bonus ? `👊 ${tourDe} peut encore donner un coup à mains nues en action bonus (sinon : « Finir mon tour »)` : saut.reste ? `⚔️ ${tourDe} peut encore faire ${saut.reste} attaque${saut.reste > 1 ? "s" : ""} (sinon : « Finir mon tour »)` : `⚔️ ${tourDe} a encore son action (sinon : « Finir mon tour »)`);
    Partie.d.noteMJ = [Partie.d.noteMJ, `${tourDe} avait encore ${saut.bouger ? "du déplacement, qu'il fait lui-même sur son téléphone" : saut.bonus ? "son action bonus (un coup à mains nues)" : saut.reste ? `${saut.reste} attaque(s)` : "son action"} : l'application lui a laissé son tour. Attends sa décision.`].filter(Boolean).join(" ");
  } else if (saut) {
    const reste = saut.sautes.filter(peutJouer);
    if (!reste.length) { tourDe = saut.demande; aides.tour = tourDe; }
    else if (ordreFin) { Partie.d.dernierSaut = saut.cle; resultatsCombat.push(consigneSaut(reste, saut)); }
  }
  // Début du combat : le MJ écrit [TOUR] avant de connaître l'initiative des ennemis (lancée par l'application).
  // Des ennemis plus rapides que le personnage nommé jouent d'abord : on demande au MJ de les faire agir.
  if (!ordre && ordreFin && tourDe && ficheParNom(Partie.d.fiches || [], tourDe)) {
    const iT = ordreFin.findIndex(x => sansAccentsMJ(x.nom) === sansAccentsMJ(tourDe));
    const avant = iT > 0 ? ordreFin.slice(0, iT).filter(x => { const e = Combat.trouver(x.nom); return e && e.pv > 0 && !(e.etats || []).some(t => /surpris|inconscient|paralys|etourdi|neutralis|endormi/i.test(sansAccentsMJ(t))); }) : [];
    if (avant.length) {
      const pt = ficheParNom(Partie.d.fiches || [], tourDe), it = ordreFin[iT].init;
      resultatsCombat.push(`INITIATIVE : ${avant.map(x => `${x.nom} (${x.init})`).join(", ")} ${avant.length > 1 ? "sont plus rapides" : "est plus rapide"} que ${pt.nom} (${it}) : ${avant.length > 1 ? "ils agissent" : "il agit"} avant ${pt.nom}. Fais-${avant.length > 1 ? "les" : "le"} agir maintenant (déplacement, [ATTAQUE]…), dans l'ordre d'initiative, puis donne [TOUR] au personnage suivant`);
    }
  }
  // Le tour d'un personnage commence quand [TOUR] le nomme (ou le renomme après son tour fini) ; il dure jusqu'au suivant
  const fTour = ordreFin && tourDe && ficheParNom(Partie.d.fiches || [], tourDe);
  if (!ordreFin) Partie.d.tourPJ = null;
  // (reprise lue avant les blocs : si ce message a ouvert un nouveau combat, elle appartient à l'ancien)
  else if (fTour && reprise && (reprise.combat ?? 0) === (Partie.d.combatNo || 0) && Partie.d.round > 0) Partie.d.tourPJ = reprise;
  else if (fTour && (!memePJ || nouveauTourMemePJ || (Partie.d.tourPJ?.combat ?? 0) !== (Partie.d.combatNo || 0) || reprise)) { Partie.d.tourPJ = { nom: fTour.nom, attaques: 0, autres: 0, bonus: false, actionsMax: 1, combat: Partie.d.combatNo || 0 }; Partie.d.touchesEnAttente = {}; }
  // Sauvegardes créées par l'application (souffle, poison, mise à terre…) : boutons 🎲 pour les joueurs
  {
    const p = Combat.vivants().length ? Combat.declencherPreparees(prepareesAvant) : { jets: [], notes: [] };
    jetsCombat.push(...p.jets); resultatsCombat.push(...p.notes);
  }
  aides.jets.push(...jetsCombat);
  // Le MJ a oublié de dire à qui c'est le tour : c'est toujours celui du personnage qui jouait
  if (Combat.vivants().length && !aides.tour && Partie.d.tourPJ) aides.tour = Partie.d.tourPJ.nom;
  // Jets contre la mort : un bouton par personnage à terre, une fois par round, même si le MJ les oublie ou en demande trop
  {
    const dus = Combat.jetsMortDus();
    aides.jets = aides.jets.filter(j => !/contre la mort/i.test(j.nom) || dus.some(f => ficheParNom([f], j.perso)));
    if (!resultatsCombat.length) for (const f of dus) if (!aides.jets.some(j => /contre la mort/i.test(j.nom) && ficheParNom([f], j.perso)))
      aides.jets.push({ perso: f.nom, nom: "Jet de sauvegarde contre la mort", expr: "+0" });
  }
  // Effets sonores : marqueurs gardés à leur place dans le récit, joués au bon moment
  let texte = sansAides.replace(/\[SFX\s*:\s*([^\]]*)\]/gi, (_, n) => `⟦${n.trim()}⟧`).replace(/\[(?:ton|emotion|émotion)\s*:\s*([^\]]*)\]/gi, (_, n) => `⟪${n.trim()}⟫`).trim();
  // [AMBIANCE: tempete] : ambiance imposée par le MJ jusqu'au prochain changement de lieu ([AMBIANCE: auto] l'annule)
  const ambTag = texte.match(/\[AMBIANCE\s*:\s*([^\]]*)\]/i);
  texte = texte.replace(/\[AMBIANCE\s*:[^\]]*\]/gi, "").trim();

  const majFiche = texte.match(/\[MAJ_FICHE\]([\s\S]*?)\[\/MAJ_FICHE\]/i);
  if (majFiche && Partie.d.fiches?.length) { texte = texte.replace(majFiche[0], "").trim(); }
  else if (majFiche) { Partie.d.personnages = majFiche[1].trim() + "\n"; notifications.push("📈 Fiches de personnages mises à jour"); texte = texte.replace(majFiche[0], "").trim(); }
  const majInv = texte.match(/\[MAJ_INVENTAIRE\]([\s\S]*?)\[\/MAJ_INVENTAIRE\]/i);
  if (majInv && Partie.d.fiches?.length) { texte = texte.replace(majInv[0], "").trim(); }
  else if (majInv) { Partie.d.inventaire = majInv[1].trim() + "\n"; notifications.push("🎒 Inventaire actualisé"); texte = texte.replace(majInv[0], "").trim(); }

  const etat = texte.match(/ETAT_COMBAT\s*:\s*([\s\S]*?)(?=\[|$)/i);
  if (etat) { Partie.d.etatCombat = etat[1].trim(); texte = texte.replace(etat[0], "").trim(); }

  // Décor de scène pour un lieu sans carte : [DECOR: clé | description]
  let decor = null;
  const decorTag = texte.match(/\[DECOR\s*:\s*([^\]|]*?)\s*(?:\|\s*([^\]]*))?\]/i);
  if (decorTag) {
    decor = { cle: sansAccentsMJ(decorTag[1] || "").replace(/[^a-z_]/g, ""), description: (decorTag[2] || "").trim() };
    texte = texte.replace(decorTag[0], "").trim();
  }
  const carteLue = lirePositions(texte);
  // Sans bloc [CARTE], la carte et les pions restent où ils étaient
  const nomCarte = bascule ? Grille.carte().nom : grille?.nomCarte || (carteLue.bloc ? carteLue.nomCarte : Partie.d.dernier?.nomCarte || carteLue.nomCarte);
  const positions = bascule ? Grille.carte().positions : grille ? grille.positions : carteLue.bloc ? carteLue.positions : (Partie.d.dernier?.positions || []);
  if (carteLue.bloc) texte = texte.slice(0, carteLue.index).trim() + (texte.slice(carteLue.index).match(/⟦[^⟧]*⟧/g) || []).join("");
  // Sans nouveau [DECOR], le lieu sans carte garde son décor ; une vraie carte l'efface
  if (nomCarte !== "aucune") decor = null;
  else if (!decor) decor = Partie.d.dernier?.nomCarte === "aucune" ? Partie.d.dernier.decor || null : null;
  // Lieu sans carte et le MJ n'a pas donné de [DECOR] : décor générique deviné d'après le récit (jamais un écran vide)
  if (nomCarte === "aucune" && !decor) decor = decorDevine(texte);
  // Ambiance : un nouveau lieu efface l'ambiance imposée ; le décor du lieu sans carte choisit la sienne
  if (nomCarte !== Partie.d.dernier?.nomCarte || (decor?.cle || null) !== (Partie.d.decorAmbiance || null)) Partie.d.ambianceMJ = null;
  Partie.d.decorAmbiance = nomCarte === "aucune" ? decor?.cle || null : null;
  if (ambTag) {
    const a = sansAccentsMJ(ambTag[1]).replace(/[\s-]+/g, "_").replace(/^ambiance_|\.mp3$/g, "");
    Partie.d.ambianceMJ = (MJ.AMBIANCES_MJ || []).includes(a) ? `ambiance_${a}.mp3` : null;
  }
  // Sons certains : résultats lancés par le jeu à la réponse précédente (racontés maintenant), soins, dégâts magiques, or gagné
  const segments = decouperSegments(corrigerNomsPJ(texte));
  const autos = [...(Partie.d.sfxAuto || [])];
  for (const n of notifications) {
    if (/^💚/.test(n)) autos.push({ nom: "healing_magic", mots: ["soign", "guéri", "soin", "plaie", "referm"] });
    else if (/^💥/.test(n)) { const e = sfxTypeDegats(n); if (e) autos.push({ nom: e, mots: ["sort", "flamme", "éclair", "glace", "froid", "foudre", "brûl"] }); }
  }
  const orApres = (Partie.d.fiches || []).reduce((k, f) => k + (Number(f.po) || 0), 0);
  if (orApres > orAvant) autos.push({ nom: "coins", mots: ["pièce", "bourse", "trésor", "or ", "argent", "paie", "récompense"] });
  if (Options.monstresAuto() && resultatsCombat.length) { const s = [...retirerIssuesInventees(segments, resultatsCombat)]; segments.length = 0; segments.push(...s); }
  placerSfxAuto(segments, autos);
  Partie.d.sfxAuto = sfxDesResultats(resultatsCombat);
  const sfx = segments.flatMap(s => s.sfx || [])[0]?.nom || null;
  return { segments, nomCarte, positions, decor, sfx, notifications, aides, resultatsCombat: resultatsCombat.slice(), attendJets: aides.jets.length > 0 };
}

// ---------- Prompts ----------
// Plan secret de la campagne (choisi avec l'option) : le MJ sait vers où va l'histoire, sans jamais forcer les joueurs
// Nombre d'étapes du plan (lignes « 1. … », « 2. … »)
// ---------- Progression et noms propres du livre ----------
function livreDeTrame(t = Partie.d.trame) {
  return t?.livre && typeof Livre !== "undefined" ? Livre.livres.find(l => l.titre === t.livre) || null : null;
}
// Ce que le livre prévoit pour les niveaux : phrases du livre, niveau de fin (ou niveau de départ de l'aventure suivante)
function progressionLivre(t = Partie.d.trame) {
  const livre = livreDeTrame(t);
  if (!livre) return null;
  const av = Livre.avancement(livre, t.chapitre || "");
  const liste = t.chapitre ? Livre.aventures(livre) : null, i = liste ? liste.findIndex(a => a.titre === t.chapitre) : -1;
  return { ...av, fin: av.fin || (i >= 0 && liste[i + 1] ? liste[i + 1].niveau : null), livre };
}
// Ligne du plan pour une étape (« 3. … — livre : The Sea Ghost — niveau : 2 »)
function ligneEtape(t, n) { return (planEtapes(t).split("\n").find(l => new RegExp(`^\\s*${n}[.)]\\s`).test(l)) || "").trim(); }
// Niveau que le groupe doit avoir en arrivant à cette étape : annoncé par le plan (« niveau : 2 ») ou palier du livre
function niveauPrevuEtape(t, n) {
  const ligne = ligneEtape(t, n), duPlan = +((ligne.match(/niveau\s*:\s*(\d{1,2})/i) || [])[1] || 0);
  const livre = livreDeTrame(t), ref = (ligne.match(/livre\s*:\s*([^—\n]+)/i) || [])[1]?.trim();
  let duLivre = 0;
  if (livre && ref) {
    const sec = Livre.trouver(`${t.livre} :: ${ref}`) || (t.chapitre ? Livre.approx(livre, ref, t.chapitre) : Livre.approx(livre, ref));
    duLivre = Livre.niveauPourSection(livre, t.chapitre || "", sec);
  }
  return Math.max(duPlan, duLivre);
}
// Monte tout le groupe au niveau prévu par le livre (progression par étapes seulement), avec une notification
function appliquerNiveauLivre(niveau, raison, notifications) {
  if (!niveau || Options.xp()) return;
  const min = Math.min(...(Partie.d.fiches || []).map(f => +f.niveau || 1));
  const attente = Math.min(...(Partie.d.fiches || []).map(f => Math.max(+f.niveau || 1, ...(Partie.d.niveauxEnAttente || []).filter(x => sansAccentsMJ(x.nom) === sansAccentsMJ(f.nom)).map(x => x.niveau))));
  if (attente >= niveau) return;
  monterAuNiveau(niveau);
  notifications.push(`⭐ Progression du livre : le groupe passe au niveau ${niveau} (${raison})`);
  if (min < niveau) Partie.d.noteMJ = [Partie.d.noteMJ, `L'application vient de faire monter le groupe au niveau ${niveau} comme le prévoit le livre (${raison}) : félicite les personnages en une phrase, sans bloc [NIVEAU].`].filter(Boolean).join(" ");
}
// Bloc pour le MJ : progression prévue par le livre et noms propres à garder tels quels
function blocLivreMJ(t = Partie.d.trame) {
  const livre = livreDeTrame(t);
  if (!livre || t.terminee) return "";
  let txt = "";
  if (!Options.xp()) {
    const p = progressionLivre(t), niv = Math.min(...(Partie.d.fiches || []).map(f => +f.niveau || 1));
    if (p && (p.lignes.length || p.fin || p.parties.length)) txt += `\n[PROGRESSION DU LIVRE — niveaux par jalons] Les personnages sont niveau ${niv}.${p.parties.length ? ` Paliers par partie (appliqués par l'application) : ${p.parties.map(x => `« ${x.partie} » → niveau ${x.niveau}`).join(" ; ")}.` : ""}${p.fin ? ` Niveau à la fin de cette aventure : ${p.fin} (appliqué par l'application à la fin).` : ""}${p.lignes.length ? `\nCe que dit le livre (en anglais) :\n${p.lignes.slice(0, 12).map(l => "- " + l.slice(0, 260)).join("\n")}` : ""}\nQuand l'un de ces jalons vient d'être atteint dans l'histoire, accorde-le tout de suite à chaque personnage avec [NIVEAU] Nom | niveau [/NIVEAU], une seule fois.`;
  }
  const noms = Livre.nomsPropres(livre, t.chapitre || "");
  if (noms.pnj.length || noms.lieux.length) txt += `\n[NOMS DU LIVRE — écris-les EXACTEMENT ainsi : ne les traduis pas, ne change pas un nom de famille, n'invente pas d'autre nom pour ces personnes et ces lieux]${noms.pnj.length ? `\nPersonnages : ${noms.pnj.slice(0, 45).join(", ")}` : ""}${noms.lieux.length ? `\nLieux : ${noms.lieux.slice(0, 40).join(", ")}` : ""}`;
  return txt;
}
// Nom de PNJ corrigé d'après le livre (« Eliander Mason » → « Eliander Fireborn ») ; sinon inchangé
function nomPNJDuLivre(nom) {
  const livre = livreDeTrame();
  if (!livre || !nom) return nom;
  const pnj = Livre.nomsPropres(livre, Partie.d.trame.chapitre || "").pnj, prenom = sansAccentsMJ(nom.split(/\s+/)[0]);
  const officiel = pnj.find(p => sansAccentsMJ(p.split(/\s+/)[0]) === prenom && p.split(/\s+/).length > 1);
  return officiel && nom.split(/\s+/).length > 1 && sansAccentsMJ(officiel) !== sansAccentsMJ(nom) ? officiel : nom;
}
// (Gemini numérote parfois aussi les Secrets et les Rebondissements : « étape 2 sur 10 » au lieu de 5, et la dernière étape n'était jamais reconnue)
const planEtapes = t => (t?.plan || "").split(/\n\s*(?:Secrets?|Rebondissements?)\s*:/i)[0];
function etapesTrame(t) { return planEtapes(t).split("\n").filter(l => /^\s*\d+[.)]\s/.test(l)).length; }
function trameTexte() {
  const t = Partie.d.trame;
  if (!t?.plan) return "";
  if (t.terminee) return `
[AVENTURE TERMINÉE]${t.livre ? ` (« ${t.chapitre || t.livre} »)` : ""} Le but final est atteint et l'épilogue a été raconté. Le groupe continue librement : réponds à ce qu'il fait, sans relancer de grande intrigue ni de nouveau méchant, sauf si les joueurs en cherchent un. N'utilise plus [ETAPE] ni [FIN_AVENTURE].
`;
  const total = etapesTrame(t), derniere = total && t.etape >= total, tE = t.toursEtape || 0, enRetard = tE >= 11;
  // Retour en douceur vers l'histoire : un indice discret, puis quelqu'un qui en parle, puis un événement (avant : rien pendant 12 tours)
  const doux = enRetard || !total ? "" : tE >= 8 ? `\nCela fait ${tE} tours sur cette étape : dans cette réponse, le monde fait un pas vers le groupe (un PNJ vient lui parler de l'étape en cours, une trace mène au bon endroit, le temps presse), sans interrompre brutalement ce qu'il fait. Une des [SUGGESTIONS] y mène directement.`
    : tE >= 4 ? `\nCela fait ${tE} tours sur cette étape : réponds d'abord à l'action des joueurs, puis glisse UN détail naturel qui rappelle l'étape en cours (une phrase d'un PNJ, un bruit, un objet, une rumeur). Une des [SUGGESTIONS] y mène.` : "";
  const longue = !derniere && tE >= 16 ? `\nCette étape dure depuis ${tE} tours, c'est trop long : si le groupe est en train de la jouer, CONCLUS-la dans cette réponse (la menace se retire, l'aube se lève, l'indice est trouvé, la personne parle), sans nouveau combat du même genre, écris [ETAPE] ${t.etape + 1} [/ETAPE] et montre clairement où aller ensuite. S'il est ailleurs, quelqu'un vient lui proposer d'y aller tout de suite.` : "";
  const suite = !derniere && tE >= 3 ? `\nVérifie à chaque réponse : si le but de l'étape ${t.etape} est déjà atteint, ou si le groupe est déjà dans le lieu de l'étape ${t.etape + 1}, écris [ETAPE] ${t.etape + 1} [/ETAPE] maintenant.` : "";
  const etape = (t.plan.split("\n").find(l => new RegExp(`^\\s*${t.etape}[.)]\\s`).test(l)) || "").trim();
  const livre = t.livre && typeof Livre !== "undefined" ? Livre.contexteEtape(t) : "";
  return `
[TRAME SECRÈTE DE LA CAMPAGNE — ne la révèle JAMAIS aux joueurs]${t.livre ? `\nAventure officielle : « ${t.livre} »` : ""}
${t.plan}
Étape en cours : ${t.etape}${total ? ` sur ${total}` : ""}${etape ? ` — ${etape.replace(/^\s*\d+[.)]\s*/, "")}` : ""}${derniere ? "\nC'est la DERNIÈRE étape : la confrontation finale. Mène l'histoire vers elle." : ""}${enRetard ? `\nL'histoire piétine : le groupe est sur cette étape depuis ${t.toursEtape} tours. Dans cette réponse, fais arriver un événement qui relance l'intrigue vers l'étape en cours (une menace du méchant, un messager, un indice, un rebondissement), sans forcer les joueurs.` : ""}${doux}${suite}${longue}
Comment t'en servir :
- Les joueurs restent libres. Ne les force jamais : fais avancer l'histoire vers l'étape en cours à travers le monde (PNJ, rumeurs, indices, événements, menaces du méchant), en réagissant à ce qu'ils font.
- S'ils s'écartent de l'intrigue, joue le jeu, puis ramène-la doucement vers eux (un messager, une trace, une conséquence des actions du méchant).
- Tu peux adapter les étapes à leurs choix (ordre, lieux, alliés, façon de réussir), mais garde le but final, le méchant et ses motivations.
- Dévoile les secrets et rebondissements seulement quand les joueurs les découvrent ou au moment prévu.
- Quand le groupe termine l'étape en cours, ajoute [ETAPE] numéro de l'étape suivante [/ETAPE] (bloc invisible). Ne saute JAMAIS une étape de toi-même (lieux, rencontres, indices, trésors) : fais-la jouer, même brièvement ; on ne la passe que si les joueurs choisissent clairement d'aller ailleurs (raconte alors ce qu'ils laissent derrière eux). Quand il arrive dans le lieu d'une étape, utilise la carte indiquée si elle convient.
${t.livre ? "- MONTÉE DE NIVEAU PAR JALONS : quand le livre indique que les personnages gagnent un niveau (souvent à la fin d'un chapitre ou d'une étape), applique-le pour chaque personnage avec [NIVEAU] Nom | nouveau niveau [/NIVEAU], même si l'XP ne suffit pas.\n" : ""}- FIN DE L'AVENTURE : quand le but final est atteint (le méchant vaincu, chassé ou mis hors d'état de nuire, l'objectif accompli), ne laisse pas l'histoire continuer sans fin. Raconte un ÉPILOGUE : ce que deviennent les lieux et les PNJ, la reconnaissance et les récompenses (or, objets, faveurs), donne l'XP de fin d'aventure avec [XP], puis ajoute à la toute fin [FIN_AVENTURE] résumé de l'aventure en 2 ou 3 phrases [/FIN_AVENTURE]. Ce bloc n'apparaît qu'UNE fois, à la vraie fin ; si le groupe échoue ou abandonne, raconte aussi une fin et utilise ce bloc.
${livre ? livre + "\n" : ""}${blocLivreMJ(t)}
`;
}

// Aventures déjà vécues par ce groupe (gardées quand on lance le même groupe dans une nouvelle aventure)
function souvenirsTexte(d = Partie.d) {
  const s = d?.souvenirs || [];
  if (!s.length) return "";
  return `[AVENTURES PRÉCÉDENTES DE CE GROUPE — les personnages et les PNJ s'en souviennent ; fais-y référence quand c'est naturel]
${s.map(a => `- « ${a.titre} »${a.livre ? ` (d'après ${a.livre})` : ""}${a.terminee ? "" : " (inachevée)"} : ${a.resume || ""}${a.chronique ? `\n  ${a.chronique.replace(/\n+/g, "\n  ")}` : ""}`).join("\n")}

`;
}

// Monte tout le groupe au niveau conseillé (montée par jalons) : chaque niveau manquant est mis en attente,
// et chaque joueur fait ses choix dans l'écran de montée de niveau habituel
function monterAuNiveau(niveau, d = Partie.d) {
  const notes = [];
  for (const f of d.fiches || []) {
    const actuel = +f.niveau || 1, attente = d.niveauxEnAttente ||= [];
    const deja = Math.max(actuel, ...attente.filter(x => sansAccentsMJ(x.nom) === sansAccentsMJ(f.nom)).map(x => x.niveau));
    for (let n = deja + 1; n <= niveau; n++) attente.push({ nom: f.nom, niveau: n });
    if (typeof SEUILS_XP !== "undefined" && f.xp != null && +f.xp < SEUILS_XP[niveau - 1]) f.xp = SEUILS_XP[niveau - 1];
    if (deja < niveau) notes.push(`${f.nom} : niveau ${actuel} → ${niveau}`);
  }
  if (notes.length) { Partie.ajouterHistorique(`Table: montée du groupe au niveau ${niveau} (${notes.join(", ")}).`); Partie.sauver(); }
  return notes;
}

// Fin de l'aventure demandée par la table : le MJ raconte l'épilogue et la déclare terminée
function terminerAventureDemandee() {
  return jouerTour(`${contexteJeu("fin de l'aventure")}

[DEMANDE DE LA TABLE] Les joueurs déclarent l'aventure terminée maintenant. Raconte l'ÉPILOGUE à partir de la situation actuelle : ce qu'ont accompli les personnages (ou ce qui reste en suspens), ce que deviennent les lieux et les PNJ, les récompenses méritées ; donne l'XP de fin d'aventure avec [XP] si elle est méritée, puis termine par [FIN_AVENTURE] résumé de l'aventure en 2 ou 3 phrases [/FIN_AVENTURE].`, "L'aventure est terminée");
}
// « Ce n'est pas fini » : l'aventure reprend là où elle en était
function annulerFinAventure() {
  const t = Partie.d.trame;
  if (!t?.terminee) return false;
  t.terminee = false; t.toursEtape = 0; Partie.d.finAventure = null;
  Partie.ajouterHistorique("Table: l'aventure n'est pas terminée, elle reprend.");
  Partie.sauver();
  return true;
}

function carnetTexte() {
  const c = Partie.d.carnet || {};
  const l = (titre, liste, f) => liste?.length ? `${titre} :\n${liste.map(f).join("\n")}\n` : "";
  return l("Objectifs", c.quetes, q => `- ${q.nom} (${q.etat})${q.details ? " : " + q.details : ""}`) +
         l("Personnages rencontrés", c.pnj, x => `- ${x.nom} : ${x.desc}`) +
         l("Lieux", c.lieux, x => `- ${x.nom} : ${x.desc}`) || "(vide)";
}

// Les règles 3 et 4 des consignes d'origine (bot Python) faisaient monter de niveau au repos et
// réécrire fiches et inventaire dans d'anciens formats : on les remplace par le système actuel.
const NOUVELLES_REGLES_3_4 = `3. NIVEAUX : on monte de niveau grâce à l'expérience ou à une étape importante de l'histoire (objectif majeur atteint, donjon vaincu), JAMAIS grâce à un repos. Annonce-le uniquement avec le bloc [NIVEAU] décrit plus bas ; l'application guide le joueur. Ne réécris jamais toi-même une fiche pour une montée de niveau.
4. FICHES ET INVENTAIRE : chaque personnage a sa fiche en JSON (inventaire et pièces d'or compris). Mets-les à jour UNIQUEMENT avec les blocs décrits plus bas : [OBJET] et [PO] pour l'inventaire et l'or, [DEGATS]/[SOINS] pour les PV, [FICHES] pour le reste. N'utilise jamais d'autre format (pas de [MAJ_FICHE] ni de [MAJ_INVENTAIRE]).
`;
// Consignes de base du MJ, SANS la liste ni le guide des 186 cartes : ceux-ci sont envoyés selon la campagne (cartesTexte)
const GUIDE_CARTES = (() => {
  const base = MJ.PROMPT_BASE, i = base.indexOf("GUIDE STRICT"), j = base.indexOf("Format exact");
  const guide = i >= 0 && j > i ? base.slice(i, j) : "";
  const parCarte = {};
  // Lignes détaillées : « - Si la carte choisie est "x.jpg" (…) : … »
  for (const l of guide.split("\n")) {
    const m = l.match(/^- Si la carte choisie est "([^"]+)"/);
    if (m) parCarte[m[1]] = l.trim();
  }
  // Listes par campagne : « CAMPAGNE : "a.jpg" (titre — taille…) ; "b.jpg" (…) »
  for (const l of guide.split("\n")) {
    const camp = (l.match(/^([^"a-z]{6,}?) : "/) || [])[1];
    if (!camp) continue;
    for (const m of l.matchAll(/"([^"]+\.jpg)" \(([^)]*)\)/g)) parCarte[m[1]] ||= `- "${m[1]}" (${camp.trim()} — ${m[2]})`;
  }
  // Cartes de rencontres de Lost Mine of Phandelver (décrites ensemble)
  const ligneRencontres = guide.split("\n").find(l => l.includes('"rencontre_stirges.jpg"')) || "";
  for (const m of ligneRencontres.matchAll(/"(rencontre_[a-z_]+\.jpg)" \(([^)]*)\)/g)) parCarte[m[1]] ||= `- "${m[1]}" (rencontre en pleine nature — ${m[2]})`;
  // Versions de nuit décrites avec la carte de jour
  for (const n of MJ.CARTES_DISPONIBLES) if (!parCarte[n] && /_nuit\.jpg$/.test(n) && parCarte[n.replace("_nuit", "")]) parCarte[n] = parCarte[n.replace("_nuit", "")];
  const general = guide.split("\n").filter(l => /^- (Toutes les cartes|Les murs, portes)/.test(l)).join("\n");
  return { parCarte, general };
})();
const PROMPT_MJ = (() => {
  const re = /3\. GESTION DES NIVEAUX[\s\S]*?(?=5\. TESTS)/;
  if (!re.test(MJ.PROMPT_BASE)) console.warn("Consignes d'origine : règles 3 et 4 introuvables");
  let t = MJ.PROMPT_BASE.replace(re, NOUVELLES_REGLES_3_4);
  const i = t.indexOf("GUIDE STRICT"), j = t.indexOf("Format exact");
  if (i >= 0 && j > i) t = t.slice(0, i) + "\n" + t.slice(j);
  return t.replace(/STRICTEMENT parmi cette liste de fichiers disponibles : \[[^\]]*\]\.?/, "STRICTEMENT parmi les cartes du bloc [CARTES DE LA CAMPAGNE] (noms exacts, avec .jpg).");
})();

// Cartes envoyées au MJ : celles de l'aventure du livre (avec leur guide), sinon la liste courte de toutes les cartes,
// plus le guide détaillé de la carte où se trouve le groupe
function cartesTexte() {
  const cle = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const livre = Partie.d?.trame?.livre;
  const duLivre = livre ? MJ.CARTES_DISPONIBLES.filter(n => {
    const ref = (typeof TERRAINS_CARTES !== "undefined" && TERRAINS_CARTES[n]?.livre) || "";
    const pre = ref.includes("::") ? ref.split("::")[0] : "";
    return pre && (cle(livre).includes(cle(pre)) || cle(pre).includes(cle(livre)));
  }) : [];
  const actuelle = Partie.d?.dernier?.nomCarte;
  let corps;
  if (duLivre.length) {
    corps = `Cartes de l'aventure « ${livre} » :\n` + duLivre.map(n => GUIDE_CARTES.parCarte[n] || `- "${n}"`).join("\n") +
      `\nAutres cartes (seulement si le groupe quitte l'aventure) : ${MJ.CARTES_DISPONIBLES.filter(n => !duLivre.includes(n)).map(n => n.replace(/\.jpg$/, "")).join(", ")}`;
  } else {
    const groupes = {};
    for (const n of MJ.CARTES_DISPONIBLES) { const pre = /^(idrf|qis|sja|wbw|dsi|dsv|sdq|cotn|gos|hob|kgv|pab|dip|divers)_/.exec(n)?.[1] || "lmop"; (groupes[pre] ||= []).push(n.replace(/\.jpg$/, "")); }
    const noms = { lmop: "Phandalin et ses environs (Lost Mine of Phandelver)", idrf: "Icewind Dale (grand froid)", qis: "Escalier infini et ses portes", sja: "Spelljammer (espace, vaisseaux)", wbw: "Féerie (Witchlight)", dsi: "Île de Stormwreck", dsv: "Tour de Cientia et sanctuaire de Vecna", sdq: "Dragonlance (guerre)", cotn: "Netherdeep (désert, temple)", gos: "Saltmarsh (côte, marais)", hob: "Borderlands", kgv: "Cambriolages (Golden Vault)", pab: "Village de Phandalin entier", dip: "Dragon of Icespire Peak (région de Phandalin)", divers: "Autres lieux (désert, mausolée, îles volantes)" };
    corps = "Noms des cartes (ajoute .jpg), par région :\n" + Object.entries(groupes).map(([k, v]) => `- ${noms[k] || k} : ${v.join(", ")}`).join("\n");
  }
  const detail = actuelle && !duLivre.includes(actuelle) && GUIDE_CARTES.parCarte[actuelle] ? `\nCarte actuelle :\n${GUIDE_CARTES.parCarte[actuelle]}` : "";
  return `[CARTES DE LA CAMPAGNE — x et y en % de 0 à 100]\n${GUIDE_CARTES.general}\n${corps}${detail}`;
}

// Règles optionnelles choisies dans les réglages
const Options = {
  dons: () => Reglages.lire().dons === true,
  humainVariante: () => Reglages.lire().humainVariante === true,
  multiclasse: () => Reglages.lire().multiclasse === true,
  xp: () => Reglages.lire().progression === "xp",
  monstresAuto: () => Reglages.lire().monstresAuto !== false,
};

// Consignes sur les monstres du SRD 5.1, suivis et joués par l'application
// Règles de combat : la base (blocs utiles aussi hors combat) toujours ; le détail et la liste des monstres
// seulement quand un combat est en cours ou que le MJ vient d'utiliser une créature inconnue
function enCombat() { return Combat.vivants().length > 0 || !!Partie.d?.listeMonstres; }
function consignesCombat() {
  return `[MONSTRES ET COMBAT — profils officiels du SRD 5.1, appliqués par l'application]
- N'utilise QUE des créatures du SRD 5.1, avec leur nom français du Manuel des monstres (la liste [MONSTRES DISPONIBLES] t'est donnée pendant les combats ; si un nom est inconnu, l'application te la renvoie). Pour un PNJ ou un chef nommé, prends le profil le plus proche entre parenthèses : « Klarg (Gobelours) ». Pour une créature absente de la liste, choisis le profil le plus proche ; n'invente jamais de statistiques.
- Dès que des ennemis entrent en scène, et au plus tard au début du combat : [ENNEMIS] Gobelin ×3 ; Klarg (Gobelours) [/ENNEMIS]. L'application leur donne leurs PV et CA officiels et les numérote (Gobelin 1, Gobelin 2…) : utilise ces noms partout (initiative, carte, blocs).
- RÉCIT EN FRANÇAIS : raconte toujours en français, avec les noms des ennemis tels que l'application les affiche dans [ENNEMIS EN JEU] (« Champion sahuagin 1 », jamais « Sahuagin Champion ») ; traduis aussi leurs attaques et leurs sorts dans le récit (« sa lance », pas « Spear »). Les noms anglais ne servent que dans les blocs techniques.
- CAPACITÉS LIMITÉES : les capacités « (N/Day) » ou « (N/jour) » et les sorts des monstres sont comptés par l'application. Pour un sort de monstre : [CAPACITE] Prêtresse sahuagin 1 | Hold Person | Varga [/CAPACITE] (nom du sort tel que dans son profil, ou en français) ; l'application refuse un sort épuisé ou inconnu, décompte ses emplacements et applique elle-même l'effet des sorts du SRD (sauvegardes des personnages ciblés, attaque de sort, état, concentration) : mets toujours les cibles en 3e champ. Pour un sort hors du SRD, applique l'effet toi-même ([JS], [DEGATS], [ETAT]).
- RÉACTIONS : chaque créature n'a qu'UNE réaction par round (attaque d'opportunité, Bouclier, Contresort, Parade…). L'application la décompte pour les personnages et les monstres et refuse une seconde réaction.
- BOUSCULER : pour jeter une créature à terre ou la repousser de 1,5 m, n'invente pas le résultat : [BOUSCULER] Attaquant | Cible | à terre (ou repousser) [/BOUSCULER]. L'application fait l'opposition Athlétisme contre Athlétisme ou Acrobaties et applique le résultat (un personnage qui bouscule lance son dé).
- SE DÉSENGAGER, FONCER : [ACTION] Varga | Se désengager [/ACTION], [ACTION] Varga | Foncer [/ACTION] (l'application prend l'action bonus pour la Ruse d'un roublard). SE CACHER : [JET] Varga | Discrétion | +bonus | DD [/JET], puis, si c'est réussi, [ETAT] Varga | +Caché [/ETAT] (avantage à sa prochaine attaque ; l'application retire l'état après). ACTION PRÉPARÉE (« j'attends que l'ogre approche et je le frappe », « dès qu'il bouge, je tire ») : [ACTION] Varga | Préparer | frapper l'ogre s'il approche [/ACTION], aucun jet tout de suite, puis passe au combattant suivant ; quand cela arrive, il agit avec sa réaction.
- EMPOIGNER, ESQUIVER, AIDER, SE LIBÉRER : [ACTION] Varga | Esquiver [/ACTION] ; [ACTION] Varga | Aider | Lorien [/ACTION] ; [ACTION] Varga | Empoigner | Gobelin 1 [/ACTION] ; [ACTION] Varga | Se libérer [/ACTION] (les monstres aussi). L'application fait les oppositions, applique Esquive (désavantage aux attaques contre lui, avantage aux sauvegardes de Dextérité, jusqu'au début de son prochain tour), Aidé (avantage à la prochaine attaque) et Agrippé (vitesse 0, prend fin si celui qui agrippe est neutralisé).
- DURÉES ET CONCENTRATION : l'application suit la concentration des personnages ET des monstres (sauvegarde de Constitution quand ils sont blessés), met fin aux effets d'un sort quand la concentration est rompue, et lance les sauvegardes répétées « à la fin de chacun de ses tours » (boutons 🎲 pour les personnages). Pour un état qui dure, écris sa durée entre parenthèses, sans virgule : [ETAT] Varga | +Effrayé (fin du prochain tour de Gobelin 1) [/ETAT], +Paralysé (sauvegarde Sagesse DD 13), +Empoisonné (1 minute). Ne retire pas toi-même ces états : regarde [EFFETS EN COURS].
- OBSCURITÉ : dans une zone sombre de la carte, au-delà de la lumière du groupe (12 m autour des personnages), une créature n'est visible que dans le rayon de vision dans le noir de celui qui regarde ; l'application en tire le désavantage (cible dans le noir) ou l'avantage (attaquant caché dans le noir).
- RÈGLES 2014 ET 2025 : les personnages suivent les règles du SRD 5.1 (2014). Certains profils de monstres viennent du Monster Manual 2025 : « Bloodied » veut dire en sang (à la moitié de ses PV ou moins, indiqué dans [ENNEMIS EN JEU]) ; leurs actions bonus et réactions sont marquées. N'applique jamais aux personnages les règles de 2024 (épuisement à −2 par niveau, inspiration héroïque, bottes d'armes) : seules leurs fiches font foi.
- Autres dégâts (sort à sauvegarde, chute, piège…), aux ennemis comme aux personnages joueurs : [DEGATS] Gobelin 1 | 8 | feu ; Varga | 5 | contondants [/DEGATS]. Soins : [SOINS] Lorien | 7 [/SOINS]. PV temporaires : [PVTEMP] Varga | 8 [/PVTEMP]. N'utilise plus [PV] que pour corriger une erreur : l'application gère les PV temporaires, les résistances, l'inconscience et les jets contre la mort.
- États (à terre, aveuglé, empoisonné, entravé, paralysé, étourdi, inconscient, invisible, effrayé, agrippé, charmé…) : [ETAT] Varga | +À terre ; Gobelin 2 | -Aveuglé [/ETAT]. L'application en tire l'avantage, le désavantage, les échecs automatiques et les coups critiques automatiques : n'écris pas toi-même « avec avantage » quand il vient d'un état.
- Ressources de classe (Rage, Second souffle, Fougue, points de ki, Imposition des mains, Inspiration bardique, Canalisation divine, Forme sauvage, points de sorcellerie, Souffle draconique…) : à chaque utilisation, [RESSOURCE] Varga | Rage [/RESSOURCE] (avec « | 5 » pour 5 points). L'application refuse si la ressource est épuisée ; les restants sont dans "ressources" des fiches.
- KI du moine : Défense patiente = [RESSOURCE] Shen | Points de ki [/RESSOURCE] puis [ACTION] Shen | Esquiver [/ACTION] ; Pas du vent = la même chose avec Se désengager ou Foncer (action bonus : il garde son action). Déluge de coups (après l'action Attaquer) = [RESSOURCE] Shen | Points de ki [/RESSOURCE] puis deux [JET] Shen | Attaque à mains nues (déluge de coups) | +bonus | cible [/JET].
- FRAPPE ÉTOURDISSANTE du moine : seulement après un coup qui a touché, [RESSOURCE] Shen | Points de ki [/RESSOURCE] puis [JS] cible | Constitution | DD [/JS] ; l'application calcule le DD et pose l'état Étourdi.
- FIOLES LANCÉES (feu grégeois, acide, eau bénite) : [OBJET] Nom | - fiole [/OBJET] puis [JET] Nom | Attaque : Feu grégeois | +Dextérité | cible [/JET]. L'application ajoute les dégâts et met la cible EN FEU (dégâts à chacun de ses tours). Éteindre un feu : [ACTION] Nom | Éteindre le feu [/ACTION].
- EFFETS DE MONSTRES suivis par l'application : Force réduite par les ombres, maximum de PV réduit (spectres, vampires…), feu, sang bu par une strige, entraves. Raconte-les, n'écris ni [ETAT] ni [DEGATS] pour eux.
- ALLIÉS : quand un PNJ se joint au groupe et le suit (prisonnier libéré, garde, guide, marin…), déclare-le une fois avec le profil le plus proche : [ALLIE] Nom (Espion) [/ALLIE] ; quand il quitte le groupe : [ALLIE] Nom | part [/ALLIE] ; s'il meurt : [ALLIE] Nom | mort [/ALLIE] ; s'il trahit et se bat contre le groupe : [ENNEMIS] Nom (Profil) [/ENNEMIS], et s'il fuit : [ALLIE] Nom | part [/ALLIE]. L'application suit ses PV et lance ses dés, et son pion suit le groupe. Un simple passant ou un marchand n'est pas un allié.
- POTION DE SOINS bue ou versée dans la bouche d'un allié : [POTION] Alma [/POTION] pour elle-même, [POTION] Alma | Brokk [/POTION] pour un autre (ajoute « | grande », « | excellente » ou « | suprême » en dernier si c'en est une). L'application vérifie le sac, retire la potion, lance les dés (2d4 + 2…) et rend les PV : n'écris NI [OBJET] NI [SOINS] pour elle et ne donne aucun chiffre.
- FORME SAUVAGE du druide : [RESSOURCE] Fane | Forme sauvage | Loup [/RESSOURCE] avec le nom de la bête. L'application vérifie la bête, tient ses PV à part (les dégâts et les soins la touchent d'abord), sa classe d'armure, sa vitesse et ses attaques : demande ensuite [JET] Fane | Attaque : Morsure | +4 | cible [/JET]. Pas de sort sous cette forme. Fin volontaire (action bonus) : [ACTION] Fane | Reprendre sa forme [/ACTION].
- Épuisement : [EPUISEMENT] Varga | 1 [/EPUISEMENT] (−1 pour en retirer).
- LIEUX (cartes dont l'application connaît la disposition) : le bloc [LIEUX] te dit ce que le groupe voit (portes, objets, terrain) et ce qui est CACHÉ. Les murs, les portes verrouillées, le vide et les dénivelés bloquent les déplacements ; l'application fait contourner les obstacles, compte le terrain difficile double, ouvre les portes non verrouillées au passage, déclenche les pièges et applique les chutes. Une porte change d'état avec [PORTE] Porte 2 | ouverte [/PORTE] (ou fermée, verrouillée ; écris-le AVANT de déplacer le pion qui passe). Les joueurs ne voient sur la carte que ce que ton récit leur fait découvrir : quand un personnage trouve ou remarque un objet de la carte (coffre, trésor, piège repéré par un test réussi, porte ou trappe secrète), même s'il n'était pas caché, écris [DECOUVERTE] Coffre piégé [/DECOUVERTE] avec son nom exact ; sinon il n'apparaît pas. Une porte qu'un personnage essaie et trouve verrouillée : [PORTE] Porte 2 | verrouillée [/PORTE]. Étages en combat : prendre un escalier coûte 3 m de déplacement et une échelle ou une trappe 6 m (en plus du trajet) ; ce n'est pas une action, le tour continue ; s'il manque des mètres, l'application fait finir la montée au tour suivant (ne le raconte pas arrivé avant). Un ennemi resté seul à un étage que le groupe a quitté le poursuit à son tour : l'application déplace son pion et te le dit ; s'il a une raison de rester, dis-le dans le récit (« l'ogre reste en bas »). Une trappe se ferme (gratuit) avec [PORTE] Trappe… | fermée [/PORTE], se bloque (une action) avec | verrouillée : il faut alors la forcer (Force DD 15), puis | brisée si elle cède. Un piège désamorcé : [DESAMORCE] Fosse [/DESAMORCE]. Mur défoncé : si un personnage veut percer un mur ou une cloison, laisse son pion où il est et demande d'abord un [JET] (Athlétisme ou attaque : bois ou plâtre DD 13 à 15, brique DD 20 ; la pierre épaisse et la roche ne cèdent pas à une arme : il faut du temps avec une pioche, des explosifs ou un sort) ; SEULEMENT si le jet est réussi et que le mur s'ouvre, écris [BRECHE] Nom du personnage | direction (nord, sud, est, ouest) ou salle derrière le mur [/BRECHE] : l'application ouvre un passage de 1,5 m sur la carte. Pour la nuit ou une torche éteinte : [LUMIERE] sombre [/LUMIERE] (ou jour ; « soleil » si la scène est dehors en plein soleil : l'application gêne alors les créatures sensibles). Quand le groupe se retrouve entièrement sous l'eau (plongée, salle inondée), écris [MILIEU] sous l'eau [/MILIEU], et [MILIEU] hors de l'eau [/MILIEU] quand il en ressort : l'application applique alors les règles du combat sous-marin (feu réduit de moitié, armes inadaptées désavantagées ; sans respiration aquatique, compte le souffle). Un combattant hors de vue du groupe n'est pas visible : ne le décris pas. Les attaques et les sorts exigent une ligne de vue ; un obstacle bas entre l'attaquant et la cible donne un demi-abri (+2 CA).
- CAPACITÉS DE CLASSE appliquées par l'application : Second souffle ([RESSOURCE] Varga | Second souffle) soigne 1d10 + niveau ; Imposition des mains ([RESSOURCE] Lorien | Imposition des mains | 5 | Varga) soigne la cible ; Inspiration bardique ([RESSOURCE] Lorien | Inspiration bardique | Varga) donne le dé à la cible, ajouté à son prochain jet raté ; Fougue ([RESSOURCE] Varga | Fougue) permet une action de plus ; Souffle draconique ([RESSOURCE] Vyrra | Souffle draconique | Cible 1, Cible 2) : l'application fait les sauvegardes des cibles et applique les dégâts, ne demande AUCUN jet. "attaquesParAction" (Attaque supplémentaire) limite les jets d'attaque d'une action Attaquer. Attaque sournoise : ajoutée automatiquement aux dégâts quand le roublard avait l'avantage ; si c'est grâce à un allié au contact de la cible, écris « sournoise » dans le nom du jet de dégâts. Châtiment divin : écris « + châtiment divin niv. 2 » dans le nom du jet de dégâts du paladin ; l'application dépense l'emplacement et ajoute les dés radiants. Critique amélioré du Champion, Critique brutal du barbare, arts martiaux du moine et style Arme à deux mains sont aussi appliqués.
- Les bonus d'attaque et les dés de dégâts d'armes sont recalculés par l'application d'après la fiche : nomme l'arme dans le jet (« Attaque à la hache à deux mains »).
- ARMURE PORTÉE : la CA vient de "armurePortee" et "bouclier" de la fiche, pas de tout l'inventaire. Quand un personnage enfile, retire ou change d'armure (1 à 10 minutes selon l'armure, pas en combat) ou prend / range son bouclier (une action) : [EQUIPER] Varga | Cotte de mailles | bouclier [/EQUIPER], ou « aucune armure », « sans bouclier ». Une armure non maîtrisée donne le désavantage aux attaques et aux jets de Force et de Dextérité, et empêche de lancer des sorts ; une armure lourde sans la Force requise réduit la vitesse de 3 m.
- Dans la fiche : "sens" (vision dans le noir…), "resistances", "pvTemp", "jetsMort", "epuisement". Mets « (harmonisé) » après un objet magique harmonisé ; 3 au maximum. Respecte la vision dans le noir et la lumière, la portée des armes et la capacité de charge (Force × 7,5 kg).
- GRILLE (règles du Manuel, appliquées par l'application) : sur les cartes de combat, l'application convertit x et y en mètres (1 case = 1,50 m, une diagonale = une case) et te donne les distances dans [GRILLE]. Un personnage ou un monstre ne se déplace pas plus que sa vitesse par tour (le double s'il fonce : écris « Varga fonce ») ; sinon l'application l'arrête en chemin. Une attaque au corps à corps exige d'être à portée d'allonge (1,50 m, 3 m avec une arme à allonge) ; au-delà de la portée normale d'une arme à distance, désavantage ; au-delà de la portée longue, impossible ; même chose pour la portée des sorts. Quand un combattant quitte l'allonge d'un ennemi sans se désengager (écris « se désengage »), l'application résout l'attaque d'opportunité du monstre ou crée le bouton de celle du joueur. Déplace donc les pions AVANT de faire attaquer.
- Hors combat, ces règles suffisent ; le détail des règles de combat et la liste des monstres te sont envoyés dès que des ennemis sont en jeu.`;
}
function consignesCombatDetail() {
  if (!enCombat()) return "";
  return `[COMBAT EN COURS — règles détaillées]
- Ne change JAMAIS toi-même les PV des ennemis et ne donne pas leurs PV en chiffres aux joueurs ; décris seulement s'ils semblent en forme, blessés ou mal en point. Leur état est dans [ENNEMIS EN JEU].
- Attaque d'un personnage joueur contre un ennemi : mets la cible en 4e champ du jet : [JET] Varga | Attaque à la hache | +5 | Gobelin 2 [/JET]. L'application compare à la CA et dit si ça touche. Puis, si ça touche : [JET] Varga | Dégâts de la hache | 1d12+3 | Gobelin 2 [/JET] ; l'application retire les PV (immunités et résistances comprises). Ajoute « magique » dans le nom du jet si l'arme est magique.
- Capacités d'un ennemi sans jet d'attaque (souffle, regard, cri, sort…) : [CAPACITE] Dragon rouge adulte | Souffle de feu | Varga, Lorien [/CAPACITE], puis ARRÊTE-TOI. L'application vérifie la recharge, lance les dégâts une seule fois et crée les boutons de sauvegarde des joueurs ; elle applique dégâts et états selon leurs résultats.
- Actions légendaires : ajoute « | légendaire » en 4e champ d'[ATTAQUE] ou de [CAPACITE] ; l'application les compte. La Résistance légendaire est utilisée automatiquement par l'application lors des sauvegardes des monstres.
- Initiative : l'application lance celle des ennemis à leur arrivée (voir [ENNEMIS EN JEU]) ; demande seulement celle des personnages joueurs. Elle te donne ensuite l'ordre complet : reprends-le dans [INITIATIVE].
- Jets de sauvegarde des ennemis : [JS] Gobelin 1, Gobelin 2 | Dextérité | 13 [/JS], puis ARRÊTE-TOI : l'application les lance et t'envoie les résultats.
${Options.monstresAuto()
    ? `- Tour d'un ennemi : choisis son action d'après son profil (et la tactique d'une créature de ce genre). Pour CHAQUE attaque (Attaques multiples = plusieurs blocs) : [ATTAQUE] Gobelin 1 | Cimeterre | Varga [/ATTAQUE], avec « | avantage » ou « | désavantage » en 4e champ si c'est le cas. Annonce l'action en une phrase SANS son issue (jamais « le touche », « le blesse », « il esquive » : les dés ne sont pas encore lancés), puis ARRÊTE-TOI : l'application lance les dés contre la CA du personnage, applique les dégâts à sa fiche et t'envoie les résultats ; raconte-les ensuite sans les changer et passe au tour suivant. Pour une capacité sans jet d'attaque (souffle, sort à sauvegarde) : demande les sauvegardes aux joueurs avec [JET] et applique les dégâts avec [PV].`
    : `- Tour d'un ennemi : lance toi-même ses dés en suivant EXACTEMENT son profil, et applique les dégâts avec [PV].`}
- Quand plusieurs ennemis se suivent dans l'ordre d'initiative, fais-les jouer TOUS dans la même réponse (une phrase et ses blocs [ATTAQUE] pour chacun), puis écris [TOUR] avec le personnage suivant. N'écris jamais [TOUR] avec un personnage si des ennemis doivent encore jouer avant lui.
- Un monstre qui a fait toutes ses attaques ce tour-ci (Attaques multiples) ne peut plus attaquer : l'application refuse les attaques en trop et les capacités non rechargées.
- MORAL (règle du Guide du maître, appliquée par l'application) : un monstre seul tombé à la moitié de ses PV, ou un groupe qui a perdu la moitié des siens, fait un jet de Sagesse DD 10 ; s'il le rate (état « En fuite (ou se rend) »), il fuit ou se rend selon sa nature. Les morts-vivants et les artificiels ne fuient jamais. Respecte ce résultat.
- DIFFICULTÉ : l'application calcule la difficulté de la rencontre (barèmes du Guide du maître) ; elle est indiquée dans [ENNEMIS EN JEU]. Évite les rencontres mortelles sans issue possible.
- Un ennemi à 0 PV est hors de combat (mort, assommé ou en fuite selon la situation). Quand le combat est terminé : [FIN_COMBAT] [/FIN_COMBAT].${Options.xp() ? " L'application donne alors aux personnages les PX des ennemis vaincus : n'ajoute pas toi-même de PX pour eux." : ""}

[MONSTRES DISPONIBLES (SRD 5.1) — nom (facteur de puissance)]
${Combat.listeNoms()}`;
}

// Contrôles de l'application après chaque réponse du MJ : CA, emplacements de sorts, niveaux par l'expérience
function verifierFiches(notifications = []) {
  for (const f of Partie.d.fiches || []) {
    f.attaquesParAction = attaquesParAction(f);
    // Ressources de classe : maximums de la table, restants conservés
    const max = ressourcesMax(f), avant = f.ressources || {};
    f.ressources = Object.fromEntries(Object.entries(max).map(([k, v]) => [k, { reste: Math.min(v.max, avant[k]?.reste ?? v.max), max: v.max, recharge: v.recharge }]));
    if (!f.sens) f.sens = sensDePeuple(f.peuple);
    if (!f.resistances) f.resistances = resistancesDePeuple(f.peuple);
    // Épuisement 4 : maximum de PV divisé par deux ; 6 : mort
    if (f.epuisement >= 4 && f.pv > Math.floor((f.pvMax || 0) / 2)) f.pv = Math.floor(f.pvMax / 2);
    if (f.epuisement >= 6 && !(f.etats || []).includes("Mort")) { f.etats = [...(f.etats || []), "Mort"]; f.pv = 0; notifications.push(`💀 ${f.nom} meurt d'épuisement`); }
    // Harmonisation : 3 objets magiques au maximum
    const harmonises = (f.inventaire || []).filter(o => /harmonis/i.test(o));
    if (harmonises.length > 3 && !f.alerteHarmonisation) { f.alerteHarmonisation = true; Partie.d.noteMJ = `${f.nom} est harmonisé avec ${harmonises.length} objets : 3 au maximum. Demande-lui lequel il abandonne.`; notifications.push(`⚠️ ${f.nom} : plus de 3 objets harmonisés`); }
    if (harmonises.length <= 3) delete f.alerteHarmonisation;
    // Plusieurs armures transportées sur une ancienne fiche : on demande au MJ laquelle est portée
    if (!("armurePortee" in f) && (f.inventaire || []).filter(o => armureNommee(o)).length > 1 && !f.alerteArmures) {
      f.alerteArmures = true;
      Partie.d.noteMJ = `${f.nom} transporte plusieurs armures (${f.inventaire.filter(o => armureNommee(o)).join(", ")}). Indique celle qu'il porte avec [EQUIPER] ${f.nom} | nom de l'armure [/EQUIPER].`;
    }
    const ca = caDepuisFiche(f);
    if (ca) f.ca = ca;
    normaliserEmplacements(f);
    if (Options.xp() && f.xp != null) {
      const vise = niveauPourXP(+f.xp || 0), attente = Partie.d.niveauxEnAttente;
      for (let n = (f.niveau || 1) + 1; n <= vise; n++) {
        if (!attente.some(x => sansAccentsMJ(x.nom) === sansAccentsMJ(f.nom) && x.niveau === n)) {
          attente.push({ nom: f.nom, niveau: n });
          notifications.push(`⭐ ${f.nom} a assez d'expérience pour passer au niveau ${n} !`);
        }
      }
    }
  }
}

function consignesRegles() {
  const maison = Reglages.lire().critiquesPartout === true;
  return `[RÈGLES DE D&D 5e À APPLIQUER — Manuel des joueurs]
- ATTAQUES EN DEUX TEMPS : demande d'abord le jet d'attaque SEUL, puis ARRÊTE-TOI. Compare le total à la classe d'armure de la cible (sans la dire). Si l'attaque touche, demande ENSUITE le jet de dégâts avec les dés NORMAUX de l'arme ou du sort (ex. 1d8+3) : sur un coup critique, l'application double elle-même les dés, ne les double jamais toi-même. Pour une ARME, l'application demande elle-même les dégâts quand l'attaque touche : tu reçois alors l'attaque ET ses dégâts dans le même message (« Dégâts — Épée longue »), déjà retirés des PV ; ne redemande pas ces dégâts, raconte le coup. Si l'attaque rate, raconte le raté sans demander de dégâts. Même chose pour un sort à jet d'attaque.
- 20 ET 1 NATURELS : sur un jet d'attaque, 20 naturel = coup critique (touche toujours), 1 naturel = raté automatique. ${maison
    ? "RÈGLE MAISON DE CETTE TABLE : sur les tests de caractéristique et les jets de sauvegarde aussi, un 20 naturel est une réussite remarquable et un 1 naturel un échec, quel que soit le total."
    : "Sur les tests de caractéristique et les jets de sauvegarde, il n'y a NI réussite NI échec automatique : seul le total compte face au DD (un 20 peut rater une tâche impossible ; tu peux juste rendre le moment plus spectaculaire)."}
- INITIATIVE : au début d'un combat, demande un jet d'initiative à CHAQUE personnage joueur, un bloc par personnage : [JET] Nom | Initiative | +modificateur de Dextérité [/JET], puis ARRÊTE-TOI. Tu lances toi-même l'initiative des monstres. SURPRISE : si les ennemis ne se doutaient de rien (embuscade réussie, porte enfoncée sur des gens occupés, Discrétion du groupe meilleure que leur Perception passive), ajoute [SURPRIS] Nom 1, Nom 2 (ou « tous ») [/SURPRIS] juste après [ENNEMIS] : l'application lance leur initiative avec désavantage. Si c'est le groupe (ou certains personnages) qui est surpris, écris « Initiative avec désavantage » dans le type de leur [JET] d'initiative et ajoute [SURPRIS] Aelar, Brokk [/SURPRIS] avec leurs noms. Avec les résultats, donne l'ordre complet dans [INITIATIVE] (du plus haut au plus bas) et commence le premier tour.
- 0 POINT DE VIE : l'application gère l'inconscience, la mort sur le coup (dégâts restants ≥ PV maximum) et le compte des jets contre la mort (champ "jetsMort"). L'application crée elle-même, une fois par round, le bouton du jet contre la mort de chaque personnage inconscient : ne le demande pas ; raconte ce qu'elle annonce (stable, mort, ou relevé avec 1 PV). Les ennemis n'achèvent pas un personnage à terre : ils passent à une autre cible. Un allié peut le stabiliser (Médecine DD 10) ou le soigner : rappelle-le. Ne tue jamais un personnage joueur toi-même et n'écris jamais qu'il est mort avant que l'application l'annonce.
- REPOS COURT (au moins 1 heure de calme) : termine-le par [REPOS] court [/REPOS]. Chaque personnage peut dépenser des dés de vie ("desVie", ex. "2/3 d10") : demande combien, puis un bloc [JET] Nom | Dé de vie | 1d10+modificateur de Constitution [/JET] par dé ; l'application ajoute les PV et retire les dés. L'occultiste récupère ses emplacements de pacte ; le magicien utilise d'office sa Restauration arcanique (l'application rend les emplacements). Le repos fait passer le temps : la concentration et les sorts plus courts que le repos prennent fin.
- REPOS LONG (8 heures, un seul par 24 heures ; interrompu par plus d'une heure de combat ou d'effort) : termine-le par [REPOS] long [/REPOS] ; l'application rend tous les PV, la moitié des dés de vie, les emplacements et les capacités, et retire un niveau d'épuisement (il faut au moins 1 PV au début du repos). Un repos ne fait JAMAIS monter de niveau.
- SORTS DES PERSONNAGES JOUEURS : quand un personnage lance un sort, écris [SORT] Lorien | Boule de feu | 3 | Gobelin 1, Gobelin 2 [/SORT] (nom exact, niveau d'emplacement voulu, cibles), avec « | rituel » en 5e champ pour un rituel, puis ARRÊTE-TOI. L'application vérifie qu'il connaît ou a préparé le sort, dépense l'emplacement, gère la concentration, fait les jets d'attaque de sort ou les sauvegardes (DD de ses sorts), lance les dégâts ou les soins (niveau supérieur et tours de magie compris) et les applique ; elle t'envoie le résultat à raconter. Ne décompte jamais toi-même les emplacements. Un sort absent du SRD passe aussi par [SORT] (avec son niveau) : l'application dépense l'emplacement et tu décris son effet. Les tours de magie aussi, même sans dégâts (Stabilisation, Assistance, Lumière…) : [SORT] Hilda | Stabilisation | 0 | Aldric [/SORT] ; sans ce bloc, l'effet n'est pas appliqué.
- CONCENTRATION : un lanceur de sorts ne maintient qu'UN SEUL sort de concentration à la fois ; en lancer un autre met fin au premier. Note « Concentration : nom du sort » dans ses états. Quand il subit des dégâts, demande [JET] Nom | Sauvegarde de Constitution (concentration) | +X [/JET] ; le DD est 10 ou la moitié des dégâts si c'est plus. S'il rate, tombe inconscient ou est neutralisé, le sort prend fin.
- RÉACTIONS : chaque créature a UNE réaction par round. Pendant le tour d'un monstre, dès qu'un personnage joueur peut réagir (attaque d'opportunité quand un ennemi sort de son allonge sans se désengager, Feuille morte quand il tombe…), ARRÊTE le tour du monstre à ce moment précis : décris la situation, demande au joueur s'il réagit, mets son nom dans [TOUR], puis reprends le tour du monstre après sa réponse. EXCEPTION : pour les attaques et les sorts des monstres lancés par l'application ([ATTAQUE], [CAPACITE]), c'est l'application qui propose elle-même aux joueurs les réactions (Contresort contre un sort de monstre, Bouclier, Esquive instinctive, Parade de projectiles, Représailles infernales, et le style de combat Protection d'un allié voisin, décidé avant de révéler le dé) et qui t'envoie le résultat corrigé (« RÉACTION — … ») : ne les redemande pas, raconte simplement ce résultat. Un monstre lanceur de sorts réagit aussi tout seul : l'application joue son Bouclier (attaque qui touche de justesse) et son Contresort (sort de niveau 3 ou plus d'un personnage à 18 m). Les monstres ont aussi leurs attaques d'opportunité contre les personnages.
- SURPRISE : quand un combat commence par une embuscade ou une attaque discrète, compare la Discrétion de ceux qui se cachent (demande [JET] Nom | Discrétion | +X aux personnages joueurs) à la Perception passive des autres (champ "perceptionPassive" des fiches, ou 10 + Sagesse pour les monstres). Une créature surprise ne peut ni agir ni réagir pendant son premier tour ; dis-le clairement aux joueurs concernés.
- INSPIRATION : quand un joueur joue particulièrement bien son trait de caractère, son passé ou son alignement, donne-lui l'inspiration ("inspiration": true dans sa fiche ; une seule à la fois) et annonce-le. S'il dit qu'il l'utilise, son prochain jet a l'avantage (écris « avec avantage » dans le [JET]) et "inspiration" repasse à false.
- PERCEPTION PASSIVE : pour un danger caché que personne ne cherche, compare son DD à la "perceptionPassive" de chaque personnage sans demander de jet.
- EMPLACEMENTS DE SORTS : chaque sort de niveau 1 ou plus consomme un emplacement. Le champ "emplacements" s'écrit « niv. 1 : restants/maximum · niv. 2 : … » (occultiste : « pacte (niv. X) : restants/maximum ») ; mets à jour seulement les restants, l'application fixe les maximums. Les tours de magie sont illimités. Sans emplacement restant, le sort est impossible.
- SORTS PRÉPARÉS : "sortsPrepares" (clerc, druide, magicien, paladin) liste les sorts que le personnage peut lancer aujourd'hui ; il ne peut lancer que ceux-là (et ses tours de magie et sorts « toujours préparés »). Il les change après un repos long grâce à l'application.
- CLASSE D'ARMURE : l'application la calcule d'après l'armure et le bouclier de l'inventaire, les caractéristiques, la classe et les états (Armure du mage, Bouclier de la foi). Pour un autre bonus (objet magique, sort), ajoute dans ses états « CA +X : raison ».
- REPOS : à la fin d'un repos, ajoute [REPOS] long [/REPOS] ou [REPOS] court [/REPOS]. Après un repos long, l'application remet les emplacements au maximum et propose aux joueurs de changer leurs sorts préparés.${Options.dons() ? "" : "\n- DONS : la règle optionnelle des dons n'est pas utilisée à cette table."}${Options.multiclasse() ? "\n- MULTICLASSAGE autorisé : un personnage peut prendre un niveau dans une autre classe (13 dans les caractéristiques demandées) ; le champ \"classes\" de la fiche donne le niveau dans chaque classe." : "\n- MULTICLASSAGE : non utilisé à cette table."}`;
}

function contexteJeu(texteRecent = "") {
  const fiches = Partie.d.fiches?.length
    ? `[FICHES DES PERSONNAGES — JSON À JOUR]\n${JSON.stringify(Partie.d.fiches)}`
    : `[FICHES DES PERSONNAGES]\n${Partie.d.personnages || "(aucune fiche)"}\n\n[INVENTAIRE ACTUEL]\n${Partie.d.inventaire || "(vide)"}`;
  const detailCombat = consignesCombatDetail();
  delete Partie.d.listeMonstres;   // la liste des monstres n'est renvoyée qu'une fois après une créature inconnue
  const livre = typeof Livre !== "undefined" && typeof Grille !== "undefined" ? Livre.contexte(Grille.carte().nom, Grille.zonesDuGroupe(), `${texteRecent}\n${Partie.historiqueRecent(3)}`) : "";
  // Monstres officiels hors SRD cités dans le passage du livre ou les derniers échanges : le MJ peut les mettre en jeu par leur nom anglais
  const officiels = typeof Bestiaire !== "undefined" && Bestiaire.index.size
    ? Bestiaire.citesDans(`${livre}\n${texteRecent}\n${Partie.historiqueRecent(3)}`).filter(m => !INDEX_MONSTRES.has(sansAccentsC(m.nom))) : [];
  const blocOfficiels = typeof Bestiaire !== "undefined" && Bestiaire.index.size
    ? `\n[MONSTRES OFFICIELS — ${Bestiaire.index.size} profils hors SRD (Monster Manual, Mordenkainen, livres d'aventure)]\nPour une créature absente du SRD, écris son nom ANGLAIS exact dans [ENNEMIS] (ex. [ENNEMIS] Nothic ; Kobold Warrior ×3 [/ENNEMIS]) : l'application utilise alors son vrai profil et l'affiche sous son nom français (ex. Sahuagin Champion → « Champion sahuagin 1 ») : ensuite, utilise partout le nom donné dans [ENNEMIS EN JEU]. Si l'application n'a pas de nom français pour ce profil, écris-le toi-même : [ENNEMIS] Champion sahuagin ×2 (Sahuagin Champion) [/ENNEMIS].${officiels.length ? `\nCités dans le passage en cours : ${officiels.map(m => `${m.nom} (FP ${m.fp})`).join(", ")}` : ""}\n` : "";
  // 1. Parties FIXES (identiques à chaque message) : Gemini les garde en mémoire, elles coûtent moins et vont plus vite
  // 2. Parties propres à la campagne (cartes, trame) ; 3. ce qui change à chaque tour
  return `${PROMPT_MJ}

${CONSIGNES_MENEUR}

${consignesRegles()}

${consignesCombat()}

${CONSIGNES_AIDES}

${Options.xp() ? CONSIGNES_SUIVI.replace(/- Montée de niveau :[^\n]*\n/, CONSIGNE_XP) : CONSIGNES_SUIVI}

${cartesTexte()}
${trameTexte()}
${descriptionGroupe()}

${fiches}

${souvenirsTexte()}[CHRONIQUE DE LA CAMPAGNE — tout ce qui s'est passé avant les derniers échanges]
${Partie.d.chronique || "(la campagne commence)"}

[CARNET DE QUÊTE]
${carnetTexte()}
${detailCombat ? `\n${detailCombat}\n` : ""}${blocOfficiels}
${Combat.contexte()}${Combat.contexteTour() ? `\n${Combat.contexteTour()}` : ""}${typeof Grille !== "undefined" && Grille.contexte() ? `\n${Grille.contexte()}` : ""}${typeof Grille !== "undefined" && Grille.contexteLieux() ? `\n${Grille.contexteLieux()}` : ""}${typeof Decors !== "undefined" && Decors.contexte() ? `\n${Decors.contexte()}` : ""}${livre ? `\n${livre}` : ""}${Partie.d.noteMJ ? `\n[REMARQUE DE L'APPLICATION] ${Partie.d.noteMJ}` : ""}

[HISTORIQUE RÉCENT DE LA PARTIE]
${Partie.historiqueRecent(40)}

[À TOI] Réponds à la dernière action en suivant toutes les règles ci-dessus (voix, blocs, [TOUR], [CARTE] avec un nom exact de [CARTES DE LA CAMPAGNE]).`;
}

const CONSIGNES_MENEUR = `[RÈGLES DE MENEUR — TRÈS IMPORTANT, elles passent avant toute autre consigne de style]
- Les personnages joueurs (PJ) appartiennent à leurs joueurs. Ne décide JAMAIS de leurs actions, de leurs paroles, de leurs pensées, de leurs émotions ni de leurs déplacements, et ne les fais jamais agir de ta propre initiative. Toi, tu décris le monde, tu joues les PNJ et les monstres, et tu arbitres.
- Chaque message du joueur indique qui agit (« Action de Lorien : … »). Raconte UNIQUEMENT le résultat de cette action et la réaction du monde. Les autres PJ ne font rien tant que leur joueur n'a rien annoncé.
- Sois bref : 3 à 6 phrases au total (environ 120 mots au maximum, dialogues des PNJ compris). Seule la toute première scène d'une campagne, ou l'arrivée dans un lieu important, peut être plus longue.
- Termine TOUJOURS en rendant la main : pose une question à un PJ précis (« Varga, que fais-tu ? ») ou au groupe (« Que faites-vous ? »), et mets ce nom (ou « Groupe ») dans le bloc [TOUR].
- Hors combat, donne la parole à tour de rôle : si un PJ ne s'est pas exprimé depuis un moment, adresse-toi à lui.
- En combat : le tour d'un PJ comprend son DÉPLACEMENT, son ACTION, peut-être une ACTION BONUS et une petite interaction (dégainer, ouvrir une porte, parler), dans l'ordre qu'il veut, et il peut le jouer en PLUSIEURS messages (« je m'approche du gobelin », puis « je l'attaque », puis « je recule »). Résous ce qu'il annonce ; s'il lui reste son action (voir [TOUR EN COURS]), GARDE [TOUR] sur lui et rappelle-lui en une phrase ce qui lui reste (« Il te reste ton action et 4,5 m de déplacement. ») avec des [SUGGESTIONS] adaptées. Son tour se termine quand il a utilisé son action et n'annonce plus rien d'autre (rien après, pas de « puis… », « ensuite… »), ou quand il dit qu'il a fini (« je finis mon tour », « c'est tout ») : NE LUI DEMANDE PAS s'il veut encore bouger ou finir son tour (cela fait perdre un échange à chaque tour ; il annonce lui-même déplacement et action bonus dans son message), enchaîne directement. Alors seulement, fais agir les monstres et PNJ qui suivent dans l'ordre d'initiative, puis ARRÊTE-TOI dès qu'arrive le tour d'un PJ ; mets son nom dans [TOUR] et l'ordre complet dans [INITIATIVE]. Ne refuse jamais un déplacement parce qu'il n'a pas encore agi, ni une action parce qu'il s'est déjà déplacé.
- Si tu reçois « [TOUR DE TABLE] » avec les actions de plusieurs PJ, résous-les toutes dans un ordre logique en racontant brièvement ce qui arrive à chacun (6 à 10 phrases au total), puis rends la main au groupe ou au PJ concerné.`;

const CONSIGNES_SUIVI = `[SUIVI DES PERSONNAGES ET DU CARNET — OBLIGATOIRE, blocs jamais lus à voix haute]
- Points de vie : utilise [DEGATS], [SOINS] et [PVTEMP] (voir les règles de combat) ; l'application tient les PV. [PV] Nom actuel/maximum [/PV] sert seulement à corriger une erreur.
- Objets : [OBJET] Nom | + objet gagné ; - objet perdu ou utilisé [/OBJET] (plusieurs objets séparés par « ; »). Argent : [PO] Nom | +12 [/PO] ou [PO] Nom | -3 [/PO] (en pièces d'or) ; pièces d'argent et de cuivre : [PO] Nom | -5 pa [/PO], [PO] Nom | -2 po 4 pc [/PO] ("po" sur la fiche : 12.53 = 12 po 5 pa 3 pc) ; [PO] Groupe | +30 [/PO] partage à parts égales. N'envoie PAS [FICHES] pour un objet ou des pièces.
- Fiches : seulement pour un autre changement durable (capacité ou langue gagnée, sort appris, correction d'une erreur), ajoute le bloc [FICHES] avec le JSON COMPLET de TOUS les personnages joueurs (garde les champs existants), sur ce modèle :
[FICHES][{"nom":"Lorien","peuple":"Demi-elfe","classe":"Paladin","niveau":1,"historique":"Noble","alignement":"Loyal bon","pv":12,"pvMax":12,"desVie":"1/1 d10","ca":18,"caracs":{"FOR":16,"DEX":10,"CON":14,"INT":8,"SAG":12,"CHA":16},"sauvegardes":["Sagesse +3","Charisme +5"],"competences":["Athlétisme +5","Persuasion +5"],"capacites":["Sens divin : …","Imposition des mains : 5 PV de soins par jour"],"sorts":[],"emplacements":"","inventaire":["Cotte de mailles","Épée longue","Bouclier"],"po":25,"etats":[],"sousClasse":"","langues":["Commun","Elfique"],"perceptionPassive":11,"inspiration":false,"sens":"vision dans le noir 18 m","resistances":[]}][/FICHES] (pv, pvMax, pvTemp, niveau, ca, ressources, jetsMort et epuisement sont tenus par l'application : ne les change pas dans ce bloc)
- Montée de niveau : quand l'histoire le justifie (fin d'une étape importante), annonce-le et ajoute [NIVEAU] Nom | nouveau niveau [/NIVEAU]. L'application guide alors le joueur puis t'envoie ses choix : ne modifie pas la fiche toi-même avant.
- Carnet : quand un objectif apparaît ou change d'état : [QUETE] Objectif | en cours, accomplie ou échouée | précision courte [/QUETE]. Quand le groupe rencontre un personnage important : [PNJ] Nom | qui il est et ce qu'on sait de lui ; situation actuelle ; voix : rôle [/PNJ]. Mets cette ligne à jour dès que sa situation change (ligoté, prisonnier, en fuite, mort, parti) et relis le carnet avant de le faire agir, pour ne jamais te contredire (un prisonnier ligoté ne tient pas d'arme). Un même PNJ garde TOUJOURS le même rôle de voix toute la partie (celui noté dans le carnet). Quand il découvre un lieu : [LIEU] Nom | description courte [/LIEU].`;

const CONSIGNE_XP = `- Expérience (règle de cette table) : on monte de niveau avec les points d'expérience (PX), jamais avec le bloc [NIVEAU]. Quand le groupe vainc des ennemis (PX du Manuel des monstres selon leur facteur de puissance), réussit un objectif ou surmonte une épreuve, ajoute [XP] Groupe | total [/XP] (partagé à parts égales) ou [XP] Nom | nombre [/XP] pour un seul personnage. L'application compte les PX ("xp" dans la fiche) et lance la montée de niveau au bon moment.
`;
const CONSIGNES_AIDES = `[AIDES DE JEU AFFICHÉES À L'ÉCRAN — OBLIGATOIRE]
À la toute fin de CHAQUE réponse, ajoute ces blocs. Ils s'affichent à l'écran et ne sont jamais lus à voix haute : ne les mets pas dans les balises de personnages.
[SUGGESTIONS]
1. Nom du personnage : (une action possible, 3 à 8 mots, qui commence par un emoji)
2. Nom du personnage : (une autre action, d'un genre différent : parler, observer, agir, fuir, utiliser un objet ou un sort…)
[/SUGGESTIONS]
SUGGESTIONS PAR PERSONNAGE : chaque ligne commence par le nom du personnage joueur à qui elle s'adresse. [TOUR] nomme un personnage → 3 idées pour LUI seul. [TOUR] Groupe → 2 idées différentes pour CHAQUE personnage conscient. Chaque idée est une action que ce personnage fait LUI-MÊME, avec SES compétences, SES sorts et SON équipement (vérifie sa fiche), là où il se trouve ; jamais ce qu'un autre personnage devrait faire, ni une idée qui dépend de la réponse d'un autre joueur.
[TOUR] (le nom du personnage joueur qui doit agir maintenant, ou « Groupe » si tout le monde peut agir) [/TOUR]
En combat seulement : [INITIATIVE] l'ordre de tour complet, noms séparés par des virgules [/INITIATIVE]
Les suggestions doivent coller à la scène et aux capacités des personnages ; les joueurs restent libres de faire autre chose.
JETS DE DÉS : ne lance JAMAIS toi-même un dé pour un personnage joueur. Quand une action en exige un, demande-le dans le récit, ajoute un bloc par jet, puis ARRÊTE-TOI et attends le résultat avant de raconter la suite :
[JET] Nom du personnage | Type de jet | bonus [/JET]
Exemples : [JET] Lorien | Perception | +3 [/JET]   [JET] Varga | Attaque à la hache à deux mains | +5 [/JET] (puis, au message suivant et seulement si elle touche : [JET] Varga | Dégâts de la hache à deux mains | 1d12+3 [/JET])   [JET] Lorien | Sauvegarde de Dextérité avec désavantage | +0 [/JET]
Plusieurs blocs dans la même réponse seulement pour des jets indépendants (initiative de chaque personnage, sauvegarde de tout le groupe contre la même boule de feu…), jamais une attaque et ses dégâts.
Calcule le bonus d'après la fiche (modificateur de caractéristique + bonus de maîtrise s'il s'applique). Écris « avec avantage » ou « avec désavantage » dans le type quand c'est le cas.
DD FIXÉ AVANT LE JET : pour chaque test de caractéristique ou jet de sauvegarde demandé aux joueurs, choisis le DD AVANT le jet, d'après la difficulté de la tâche (très facile 5, facile 10, moyenne 15, difficile 20, très difficile 25, presque impossible 30), et mets-le en 4e champ : [JET] Varga | Athlétisme | +5 | DD 15 [/JET]. Il reste caché aux joueurs ; l'application compare et annonce RÉUSSI ou RATÉ : respecte ce résultat, ne le change jamais après coup. Pour une attaque contre un ennemi, le 4e champ est la cible (la CA sert de DD). Seule exception : un test en opposition (lutte, Discrétion contre Perception d'un PNJ) ; donne alors le total à battre comme DD. Les jets des monstres et des personnages non joueurs, c'est toi qui les fais.`;

function avecEtat(prompt) {
  // État réel du combat (l'ancien champ « etatCombat » n'était plus jamais mis à jour et disait « Aucun combat » en plein combat)
  const vivants = Combat.vivants();
  const etat = vivants.length
    ? `COMBAT EN COURS — round ${Partie.d.round || 1}${Partie.d.tourPJ ? `, tour de ${Partie.d.tourPJ.nom}` : ""} ; ennemis encore debout : ${vivants.map(e => e.nom).join(", ")} (PV, états et règles : voir les blocs de combat plus haut).`
    : "Aucun combat en cours.";
  // Tout le groupe à 0 PV : pas de jets contre la mort à la chaîne, le MJ décide de la suite (capture le plus souvent)
  const fiches = Partie.d.fiches || [];
  const groupeATerre = vivants.length && fiches.length && fiches.every(f => (f.pv ?? 1) <= 0);
  const defaite = groupeATerre ? `\n[GROUPE HORS DE COMBAT] Tous les personnages sont à 0 PV, INCONSCIENTS MAIS VIVANTS : n'écris jamais qu'ils sont morts. L'application fait lancer aux joueurs leurs jets contre la mort (ne les demande pas) ; tant que personne n'a encore lancé le sien, raconte seulement la chute en deux phrases et attends. Après ces premiers jets, décide ce que font les ennemis, selon leur caractère : le plus souvent ils les désarment, les ligotent et les gardent prisonniers (pour une rançon, un interrogatoire, les vendre…), parfois ils les abandonnent pour morts. Stabilise les personnages capturés ([ETAT] Nom | Stable [/ETAT]) ; s'ils sont désarmés ou détroussés, retire de leur fiche ce qui est confisqué ([OBJET] Nom | - Épée longue ; - Bourse… [/OBJET], [PO] Nom | -n [/PO]) ; termine le combat par [FIN_COMBAT] [/FIN_COMBAT], puis raconte leur réveil à 1 PV ([SOINS] Nom | 1 [/SOINS] pour chacun, après quelques heures) et la situation : la partie continue (évasion, sauvetage, négociation).` : "";
  // Qui est mort, qui est vivant : le MJ ne doit pas laisser planer le doute (« ils ont disparu »)
  const morts = fiches.filter(f => (f.etats || []).some(e => /^mort$/i.test(e))), vivantsPJ = fiches.filter(f => !morts.includes(f));
  const vie = morts.length ? `\n[PERSONNAGES MORTS — établi par l'application, définitif] ${morts.map(f => f.nom).join(", ")} : ${morts.length > 1 ? "ils sont morts" : "il est mort"}. Dis-le clairement dans le récit (jamais « disparu » ou « introuvable ») ; ${morts.length > 1 ? "ils n'agissent" : "il n'agit"} plus et ne parle${morts.length > 1 ? "nt" : ""} plus. Seule une magie de résurrection peut changer cela.${vivantsPJ.length ? ` Tous les autres personnages sont VIVANTS : ${vivantsPJ.map(f => `${f.nom} (${(f.pv ?? 0) > 0 ? `${f.pv} PV` : "0 PV, inconscient, pas mort"})`).join(", ")}.` : ""}` : "";
  const aTerre = fiches.filter(f => (f.pv ?? 1) <= 0 && !morts.includes(f));
  const v = Partie.d.voyage, fixes = !vivants.length && v && !v.tous && Grille.aDesEtages() ? fiches.filter(f => !(v.noms || []).some(n => sansAccentsMJ(n) === sansAccentsMJ(f.nom))).map(f => f.nom) : [];
  const etages = fixes.length ? `\n[DÉPLACEMENTS] ${fixes.join(", ")} ${fixes.length > 1 ? "n'ont" : "n'a"} pas demandé à bouger : si ${(v.noms || []).join(", ") || "un autre"} change d'étage, ${fixes.length > 1 ? "ils restent" : "il reste"} sur place (ne raconte pas qu'${fixes.length > 1 ? "ils suivent" : "il suit"}).` : "";
  const seuls = vivants.length && typeof Telephones !== "undefined" ? fiches.map(f => f.nom).filter(n => Telephones.bougeSeul?.(n)) : [];
  const garde = Partie.d.tourPJ && Telephones.bougeApres?.(Partie.d.tourPJ.nom) ? ` ${Partie.d.tourPJ.nom} veut encore se déplacer APRÈS son action : garde [TOUR] ${Partie.d.tourPJ.nom} [/TOUR] et ne fais agir aucun ennemi tant qu'il n'a pas dit que son tour est fini.` : "";
  const depSeul = seuls.length ? `\n[DÉPLACEMENTS EN COMBAT : AU DOIGT] ${seuls.join(", ")} : ces joueurs déplacent eux-mêmes leur pion en touchant la carte de leur téléphone. Leur position ci-dessus est toujours la bonne. Dans [CARTE], écris toujours « reste » pour eux. Ne raconte jamais qu'ils avancent, reculent ou s'approchent, et ne propose pas de déplacement dans [SUGGESTIONS] : raconte leur action depuis l'endroit où ils sont. Seules exceptions : quand une force les déplace (repoussés, projetés, téléportés), et quand le joueur dit qu'il prend un escalier, une échelle ou une trappe (escalier=<nom>).${garde}` : "";
  const dt = Partie.d.depTel, depTel = vivants.length && dt && dt.round === (Partie.d.round || 0) && dt.combat === (Partie.d.combatNo || 0) && dt.m > 0
    ? `\n[DÉPLACEMENT DÉJÀ FAIT PAR LE JOUEUR] ${dt.nom} s'est déplacé lui-même sur la carte de ${metresTexte(dt.m)} ce tour-ci : sa position ci-dessus est la bonne. Écris « reste » pour ce pion dans [CARTE]${seuls.includes(dt.nom) ? "" : " ; ne le déplace que si le joueur le demande ensuite avec des mots"}.` : "";
  const aTel = typeof Telephones !== "undefined" ? fiches.map(f => f.nom).filter(n => Telephones.connecte(n)) : [];
  const secretsMJ = aTel.length ? `\n[MESSAGES SECRETS] ${aTel.join(", ")} ${aTel.length > 1 ? "ont chacun leur téléphone" : "a son téléphone"}. Quand UN SEUL personnage remarque, devine, ressent ou apprend quelque chose que les autres ignorent, écris-le ainsi, et ne le mets pas dans le récit : [SECRET] ${aTel[0]} | Toi seul remarques que le marchand cache sa main gauche. [/SECRET]. Deux phrases au plus, à la deuxième personne. N'en abuse pas : seulement quand c'est utile à l'histoire. Le récit est affiché sur la TV, devant tout le monde : il ne doit rien laisser deviner du secret (ni allusion, ni résumé) ; décris seulement ce que tous peuvent voir. Ne révèle jamais ensuite un secret aux autres à la place du joueur.` : "";
  const zt = Partie.d.zoneTel, zoneTel = zt && zt.round === (Partie.d.round || 0) && zt.combat === (Partie.d.combatNo || 0)
    ? `\n[ZONE PLACÉE PAR LE JOUEUR] ${zt.nom} a placé la zone de ${zt.sort} sur la carte. Elle touche exactement : ${zt.cibles.join(", ") || "personne"}. Écris [SORT] ${zt.nom} | ${zt.sort} | niveau de l'emplacement | ${zt.cibles.join(", ")} [/SORT], alliés compris s'il y en a.` : "";
  const chute = aTerre.length && !groupeATerre ? `\n[À TERRE MAIS VIVANTS] ${aTerre.map(f => `${f.nom} (0 PV, ${(f.etats || []).some(e => /stable/i.test(e)) ? "stable" : `inconscient, ${f.jetsMort?.succes || 0} succès et ${f.jetsMort?.echecs || 0} échecs contre la mort`})`).join(", ")} : pas mort. L'application s'occupe des jets contre la mort.` : "";
  // Rappel en toute fin de prompt (là où il pèse le plus) : le livre est en anglais et des mots anglais se glissaient dans le récit
  const milieu = Partie.d.sousLEau ? "\nMILIEU : le groupe est SOUS L'EAU (règles du combat sous-marin appliquées par l'application). Écris [MILIEU] hors de l'eau [/MILIEU] dès qu'il en sort." : "";
  return `${prompt}\n[ETAT TECHNIQUE COURANT EN ARRIERE-PLAN] :\n${etat}${milieu}${defaite}${vie}${chute}${etages}${depSeul}${depTel}${zoneTel}${sortImpossible()}${contextePrix(Partie.d.derniereAction || "")}${Combat.rappelAllies()}${secretsMJ}\n[CE QUE DIT UN JOUEUR] Le joueur décide ce que son personnage TENTE, jamais ce qui existe ni ce qui est déjà arrivé. S'il affirme un fait que l'histoire n'a pas établi (« on repart avec le coffre » alors que personne ne l'a trouvé, « le bateau coule », « le chef est mort »), ne le valide pas : raconte ce qui est vraiment là, puis demande-lui ce qu'il fait. Un objet important reste à l'endroit prévu par le livre et ne s'obtient qu'en y allant.\n[LANGUE] Récit et répliques 100 % en français correct : aucun mot anglais, même isolé (pas de « swallowed », « reinforced », « scrawlé », ni « weave » : dis « la Trame »), même si le livre est en anglais.\n`;
}

// ---------- Relecture : mots anglais glissés dans le récit ----------
// Le livre est en anglais et le modèle laisse parfois passer un mot (« swallowed », « shoulder »). On repère les mots
// anglais courants ; s'il y en a, une relecture rapide corrige seulement ces passages (sinon aucun délai ajouté).
const MOTS_ANGLAIS = new Set(("the and with his her she they them their your yours from into this that these those was were been have has had " +
  "would could should will what which who whom when where while there then than just only very also back down over after before because " +
  "eldritch submerged through without against upon shoulder swallowed reinforced scrawled hallway deck stairs sword shield goblin wizard captain ship crew " +
  "guard guards room door doors chest window floor wall walls dagger blade knife spell spells smuggler smugglers ghost haunted " +
  "house cellar sea boat lantern tower however though although maybe yes yeah").split(" "));
const MOTS_FRANCAIS_EN_W = /^(wagon|wagons|week-end|week-ends|kiwi|kiwis|whisky|western|westerns|watt|watts|wapiti|clown|clowns|show|shows|sandwich|sandwichs|tramway|interview|bowling|cow-boy|cow-boys|squaw|crawl|swing|ouest|wyverne|wyvernes|kobold)$/;
const MOTS_FRANCAIS_EN_ING = /^(parking|camping|meeting|smoking|pressing|shampooing|brushing|marketing|ring|sterling|pudding|lifting)$/;
function anglaisSuspects(texte) {
  // Mots en minuscules seulement : un nom propre (« Bloody Bjorn », « Sea Ghost ») n'est pas une faute
  const mots = (texte || "").match(/(?<![A-Za-zÀ-ÿ])[a-zà-ÿ]+(?:-[a-zà-ÿ]+)*/g) || [];
  return [...new Set(mots.filter(m => MOTS_ANGLAIS.has(m)
    || (/^[a-z]{3,}ing$/.test(m) && !MOTS_FRANCAIS_EN_ING.test(m))
    || /^[a-z]{4,}ly$/.test(m)
    || (/w/.test(m) && !MOTS_FRANCAIS_EN_W.test(m))))];
}
async function relireFrancais(segments, aides) {
  const r = Reglages.lire(), toujours = r.relectureToujours !== false;
  // Le récit et les suggestions (boutons) : chaque élément sait où remettre son texte corrigé
  const elements = [
    ...(segments || []).map(g => ({ t: g.texte || "", mettre: v => { g.texte = v; } })),
    ...(aides?.suggestions || []).map((t, k) => ({ t: String(t || ""), mettre: v => { aides.suggestions[k] = v; } })),
  ];
  const aRelire = elements.filter(x => x.t.trim().length > 3 && (toujours || anglaisSuspects(x.t).length));
  if (!aRelire.length || !r.gemini) return;
  const consigne = `Tu relis le texte d'un jeu de rôle en français. Pour chaque passage du tableau JSON ci-dessous, remplace les mots anglais par leur équivalent français naturel, remplace les mots qui n'existent pas en français par le mot juste, et corrige les fautes d'orthographe, de grammaire et d'accord. Ne change RIEN d'autre (ni le sens, ni le style, ni la ponctuation, ni les noms propres comme « Bloody Bjorn » ou « Sea Ghost », ni les mots rares mais corrects du vocabulaire médiéval et du jeu de rôle : harnois, haubert, cimeterre, coutelas, drakéide, halfelin…). Réponds uniquement par un tableau JSON de chaînes, de même longueur et dans le même ordre.\n${JSON.stringify(aRelire.map(x => x.t))}`;
  try {
    const ctrl = new AbortController(), minuteur = setTimeout(() => ctrl.abort(), 6000);
    // Réflexion minimale (≈ 1 s au lieu de 7 à 10 s) ; un modèle qui ne connaît pas ce réglage est rappelé sans lui
    const appel = config => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(r.modele || MJ.GEMINI_MODEL_DEFAUT)}:generateContent`, {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": r.gemini },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: consigne }] }], generationConfig: { responseMimeType: "application/json", ...config } }),
    });
    let rep = await appel({ thinkingConfig: { thinkingLevel: "minimal" } });
    if (rep.status === 400) rep = await appel({});
    clearTimeout(minuteur);
    if (!rep.ok) return;
    const j = await rep.json();
    const corr = JSON.parse(j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "[]");
    if (!Array.isArray(corr) || corr.length !== aRelire.length) return;
    aRelire.forEach((x, k) => {
      const t = String(corr[k] || "").trim();
      // Garde-fou : une « correction » trop différente (texte réécrit ou tronqué) est ignorée
      if (t && Math.abs(t.length - x.t.length) < Math.max(40, x.t.length * 0.25)) x.mettre(t);
    });
  } catch { /* hors ligne, délai dépassé ou réponse illisible : on garde le texte tel quel */ }
}

// États de combat qui ne durent qu'une minute ou un round (Rage, Esquiver, Béni…) : finis avec le combat
function finEtatsCombat(d, notifications) {
  for (const f of d.fiches || []) {
    const finis = (f.etats || []).filter(e => /^(rage|esquive|esquiver|beni|benie|benediction|sanctuaire|protection contre les armes|lenteur|flou|hate|coup au but|heroisme)\b/i.test(sansAccentsMJ(e)));
    if (finis.length) { f.etats = f.etats.filter(e => !finis.includes(e)); notifications.push(`⏳ ${f.nom} : ${finis.join(", ")} prend fin avec le combat`); }
  }
}

// ---------- Contrôle de la réponse du MJ en combat ----------
// Le modèle oublie parfois le jet d'une attaque ou d'un sort annoncé, ou fait agir un autre personnage que celui
// qui vient de parler. L'application le repère avant d'appliquer la réponse : elle redemande une fois au MJ en
// expliquant l'erreur ; si l'attaque ou le sort manque encore, elle ajoute elle-même le jet.
// (Hors combat, le MJ reste libre de demander ou non un jet.)
const MOTS_ATTAQUE = /\b(attaqu\w*|frapp\w*|cogn\w*|tir\w*|decoch\w*|abat\w*|taillad\w*|transperc\w*|poignard\w*|embroch\w*|assen\w*|fend\w*|cingl\w*|coup de (poing|pied|bouclier|tete))\b/;
const MOTS_ARME = /\b(epee longue|epee courte|epee a deux mains|grande epee|hache d.armes|hache a deux mains|grande hache|hachette|marteau de guerre|marteau leger|masse d.armes|morgenstern|fleau|dague|arc long|arc court|arbalete (legere|lourde|de poing)|lance|javeline|baton|gourdin|massue|cimeterre|rapiere|hallebarde|glaive|pique|trident|serpe|fronde|fouet|pic de guerre|maillet|mains nues|poings?)\b/;
function acteurDe(action) {
  const m = (action || "").match(/^([^:\n\[]{1,40}?)\s*:\s*(.+)$/s);
  const f = m && ficheParNom(Partie.d.fiches || [], m[1].trim());
  return f ? { f, texte: m[2] } : null;
}
function sortAnnonce(f, texte) {
  const t = sansAccentsMJ(texte);
  if (/\b(s.il|si (elle|il)|sinon)\b/.test(t) && !/\blance\b/.test(t.split(/\bs.il|\bsi /)[0])) return null;
  // (« Flamme sacrée (tour de magie) — flamme divine… » : seul le nom compte, sinon les tours de magie n'étaient jamais reconnus)
  const noms = [...(f.sorts || []), ...(f.sortsPrepares || [])].map(nomSort).filter(Boolean), droit = x => sansAccentsMJ(x).replace(/’/g, "'"), td = droit(t);
  // Nom d'un seul mot (Amis, Lumière, Bouclier, Soins…) : il faut aussi que le joueur parle de lancer un sort
  const incante = /\b(lanc\w*|incant\w*|jett?e\w*|sorts?|utilis\w*|invoqu\w*|canalis\w*)\b/.test(td);
  // (« Pas brumeux » dit par le joueur, « Foulée brumeuse » sur sa fiche : c'est le même sort)
  for (const n of [...noms]) for (const a of aliasDuSort(n)) if (td.includes(droit(a)) && (/[ ']/.test(droit(a)) || incante)) return n;
  return noms.sort((a, b) => b.length - a.length).find(n => { const d = droit(n); return td.includes(d) && (/[ ']/.test(d) || incante || td.startsWith(d)); }) || null;
}
// Sort annoncé par le joueur alors qu'il n'a plus d'emplacement : le MJ le sait AVANT de raconter (il décrivait la détonation, puis l'application refusait le sort)
function sortImpossible() {
  try {
    const a = acteurDe(Partie.d.derniereAction || ""), n = a && sortAnnonce(a.f, a.texte), s = n && Combat.sort(n);
    if (a && !n && !/parchemin|baguette|objet|anneau|baton/.test(sansAccentsMJ(a.texte)) && [...(a.f.sorts || []), ...(a.f.sortsPrepares || [])].length) {
      // Sort nommé qui n'est pas sur sa fiche : le MJ le sait avant de raconter
      const q = sansAccentsMJ(a.texte).replace(/’/g, "'").match(/\b(?:je |j')(?:lance|incante) (?:le sort |un sort de |un |une |le |la |l')?(.+)$/), v = q && SORTS_SRD.filter(x => q[1].startsWith(sansAccentsMJ(x.nom).replace(/’/g, "'"))).sort((x, y) => y.nom.length - x.nom.length)[0];
      if (v && !Combat.connaitSort(a.f, v.nom)) return `\n[SORT IMPOSSIBLE] ${a.f.nom} ne connaît pas ${v.nom} : ce sort n'est pas sur sa fiche. N'écris pas [SORT]. Ne raconte aucun effet : dis-le simplement et laisse-lui son tour pour choisir autre chose.`;
    }
    if (!s || /parchemin|baguette/.test(sansAccentsMJ(a.texte))) return "";
    // Ce sort vient d'être lancé (son emplacement est déjà dépensé) : le MJ raconte le résultat. Il écrivait « tu n'as plus d'emplacement, rien ne s'est produit »
    const sl = Partie.d.sortLance; if (sl && sl.act === (Partie.d.derniereAction || "") && sl.nom === s.nom) return "";
    const regle = Combat.motifTour(a.f, s, a.texte);
    if (regle) { Telephones.evenement?.(a.f.nom, "refus", `${s.nom} : ${regle}`); return `\n[SORT IMPOSSIBLE] ${s.nom} ne peut PAS être lancé maintenant par ${a.f.nom} : ${regle} N'écris pas [SORT]. Ne raconte aucun effet, aucun essai raté : dis-le simplement et laisse-lui son tour pour choisir autre chose.`; }
    if (!s.niveau) return "";
    const e = Combat.lireEmplacements(a.f), libre = Object.entries(e.niveaux).some(([k, x]) => +k >= s.niveau && x.reste > 0) || e.pacte?.reste > 0 && (e.pacte.niveau ?? 9) >= s.niveau;
    const pourquoi = a.f.forme ? `est en forme sauvage (${a.f.forme.nom})` : Combat.motifSort(a.f, s.nom) === "pas préparé" && !/rituel/.test(sansAccentsMJ(a.texte)) ? `n'a pas préparé ce sort aujourd'hui (préparés : ${(a.f.sortsPrepares || []).join(", ")})` : !libre && !/rituel/.test(sansAccentsMJ(a.texte)) ? `n'a plus d'emplacement de niveau ${s.niveau} ou plus (${a.f.emplacements || "aucun"})` : "";
    if (pourquoi && typeof Telephones !== "undefined") Telephones.evenement(a.f.nom, "refus", `${s.nom} : ${a.f.nom} ${pourquoi.replace(/\s*\([^()]*\)$/, "")}.`);
    return pourquoi ? `\n[SORT IMPOSSIBLE] ${a.f.nom} ${pourquoi} : ${s.nom} ne peut PAS être lancé. Ne raconte aucun effet, aucun essai raté : dis-le simplement et laisse-lui son tour pour choisir autre chose.` : "";
  } catch { return ""; }
}
// Un personnage joueur attaque ou lance un sort alors que son joueur ne l'a pas demandé (« Rosie observe » → le MJ la fait tirer)
function actionImposee(brute, action) {
  if (!action || /^Résultats des jets|^\[RÉSULTATS/.test(action)) return null;
  const t = sansAccentsMJ(action);
  const blocs = type => [...brute.matchAll(new RegExp(`\\[${type}\\]([\\s\\S]*?)\\[\\/${type}\\]`, "gi"))].map(m => m[1].split("|").map(x => x.trim()));
  const reactif = /sauvegarde|opportunit|reaction|concentration|contre la mort|initiative|^bouclier$/;
  for (const [type, b] of [...blocs("JET").map(b => ["JET", b]), ...blocs("SORT").map(b => ["SORT", b])]) {
    const pj = ficheParNom(Partie.d.fiches || [], b[0] || "");
    if (!pj) continue;
    const libelle = sansAccentsMJ(b.slice(1).join(" "));
    const offensif = type === "SORT" ? !reactif.test(sansAccentsMJ(b[1] || "")) : /\b(attaque|tir|frappe)\b/.test(libelle) && !reactif.test(libelle);
    if (!offensif) continue;
    // « Je bénis le groupe », « je stabilise Brokk » : le verbe dit déjà quel sort est lancé
    const verbe = type === "SORT" && (sansAccentsMJ(b[1] || "").match(/[a-z]{4,}/g) || []).some(m => new RegExp(`\\b${m.slice(0, 4)}`).test(t))
      || type === "SORT" && /\b(soign|gueri|beni|stabilis|invoqu|proteg|maudi|enchant|teleport|enflamm|brul|charm|endor|illumin|detect|identifi|envol|magie|magique|pri[es]\b|repouss|ranim|ressuscit)/.test(t);
    const demande = verbe || MOTS_ATTAQUE.test(t) || !!sortAnnonce(pj, action) || /\b(lance|incante|jette un sort|sort)\b/.test(t) || /combat continue|on se bat|au combat/.test(t)
      // « Je jette le gobelin sur l'ogre », « je mords », « je balance ma chaise »
      || type === "JET" && /\b(jet(te|er|ons)|projet\w*|balanc\w*|envoi\w*|mord\w*|griff\w*|charg\w*|fonce\w*|bond\w*|saute\w* sur|ecras\w*|egorg\w*|tranch\w*|coup\w*|plant\w*|enfonc\w*|achev\w*|tu[ee]r?|elimin\w*|massacr\w*|lache\w*|pique\w*|harponn\w*|etrangl\w*|opportunite)\b/.test(t);
    if (!demande) return `${pj.nom} ${type === "SORT" ? "lance un sort" : "attaque"} alors que son joueur ne l'a pas demandé (« ${action.slice(0, 140)} »). Ne fais JAMAIS agir un personnage joueur de toi-même : raconte ce qui arrive et ce que font les ennemis (ils peuvent l'attaquer, donner l'alerte…), puis demande au joueur ce que fait ${pj.nom}.`;
  }
  return null;
}
const actionPreparee = t => /\b(j ?'?attends (que|qu|le moment)|je (me tiens|suis|reste) pret|je (me )?prepare a|je prepare (une |mon |ma )?(action|attaque|fleche|sort|tir)|des qu[e' ]|aussitot qu[e' ]|au moment ou|s'?il (s'?approche|bouge|attaque|avance|vient)|si (un|une|l'?|le|la|quelqu'?un)\b.{0,40}\b(approche|bouge|attaque|avance|sort|entre|passe))/.test(t);
// Le récit contredit les dés : « il s'effondre, terrassé » alors que l'ennemi est encore debout, ou l'inverse
function recitContredit(brute, action) {
  if (!/^Résultats des jets|^\[RÉSULTATS/.test(action || "")) return null;
  const base = n => sansAccentsMJ(n).toLowerCase().replace(/\s*\d+$/, ""), ech = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const recit = sansAccentsMJ((brute.match(/\[narrateur\][\s\S]*?\[\/narrateur\]/gi) || []).join(" ").replace(/\[[^\]]*\]/g, " ")).toLowerCase().replace(/[’`]/g, "'");
  const phrases = recit.split(/(?<=[.!?])\s+/), res = String(action);
  const debout = [...res.matchAll(/([^;:.()→]+?) : \d+ dégâts[^;]*?→ (\d+)\/(\d+) PV, ENCORE DEBOUT/g)].map(m => ({ nom: m[1].trim(), pv: m[2], max: m[3] })), tombes = [...res.matchAll(/([^;:.()→]+?) : \d+ dégâts[^;]*?→ 0 PV, hors de combat/g)].map(m => m[1].trim());
  const CHUTE = /s'(?:effondre|ecroule|affale)\b|avant de s'(?:effondrer|ecrouler)|\bterrassee?\b|\bsuccombe\b|\bsans vie\b|\bmeurt\b|rend (?:son dernier|l'ame)|\btombe (?:raide )?morte?\b|\bcadavre\b/, NIE = /\b(?:sans|manque|faillit?|failli|pres|refuse|menace|presque|ne|n'|pas encore|semble|sur le point|comme s)\b[^.]{0,40}$/;
  // Sort résisté ou coup raté : l'ennemi visé n'a pas « ENCORE DEBOUT » dans les résultats, mais il est bien vivant (« il s'effondre, carbonisé »)
  if (!tombes.length) for (const e of Combat.vivants()) if (res.includes(e.nom) && !debout.some(x => memeNom(x.nom, e.nom)) && new RegExp(`${ech(e.nom)}[^;/]*(?:RÉUSSIE|\\brate\\b)|\\brate ${ech(e.nom)}`).test(res)) debout.push({ nom: e.nom, pv: e.pv, max: e.pvMax });
  // (seulement quand rien d'autre n'est tombé : « le gnoll s'effondre » pourrait parler d'un autre)
  if (debout.length && !tombes.length && !/à terre|INCONSCIENT|paralys|endormi|inconscient/i.test(res)) for (const e of debout) {
    const vivant = Combat.trouver(e.nom); if (!vivant || !(vivant.pv > 0) || /terre/.test(sansAccentsMJ((vivant.etats || []).join()))) continue;
    for (const ph of phrases) { const m = ph.match(CHUTE), k = ph.search(new RegExp(`\\b${ech(base(e.nom))}`)); if (m && k >= 0 && k < m.index && !NIE.test(ph.slice(0, m.index))) return { texte: `Ton récit fait tomber ${e.nom} (« ${ph.trim().slice(0, 140)} »), mais le résultat des dés dit : ${e.pv}/${e.max} PV, ENCORE DEBOUT. ${e.nom} est blessé, pas vaincu : il reste debout et dangereux.`, manque: false }; }
  }
  for (const n of tombes) {
    if (Combat.vivants().some(e => base(e.nom) === base(n))) continue;
    const ph = phrases.find(p => new RegExp(`\\b${ech(base(n))}`).test(p) && /\b(?:encore|toujours|reste) debout\b|\btient bon\b|\bse redresse\b/.test(p) && !CHUTE.test(p));
    if (ph) return { texte: `Ton récit laisse ${n} debout (« ${ph.trim().slice(0, 140)} »), mais le résultat des dés dit : 0 PV, HORS DE COMBAT. ${n} est vaincu : raconte sa chute.`, manque: false };
  }
  return null;
}
function verifierReponseMJ(brute, action) {
  const contredit = recitContredit(brute, action); if (contredit) return contredit;
  // Achat raconté sans paiement : l'objet ne serait pas payé
  if (action && !/^\[|^Résultats des jets/.test(action) && !Combat.vivants().length && /\[OBJET\]/i.test(brute) && !/\[(PO|JET)\]/i.test(brute)) {
    const a = acteurDe(action), t = a && sansAccentsMJ(a.texte).toLowerCase().replace(/[’`]/g, "'"), recit = sansAccentsMJ(brute).toLowerCase();
    if (a && /\b(achete|acheter|je paie|je paye|commande)\b/.test(t) && [...brute.matchAll(/\[OBJET\]([\s\S]*?)\[\/OBJET\]/gi)].some(m => /\|\s*(?:-[^;|]*;\s*)*\+/.test(m[1])) && !/\b(gratuit\w*|cadeau|offert\w*|offre de la maison|c'est pour moi|sans rien demander|deja paye\w*|credit|ardoise|troc|echange)\b/.test(recit))
      return { texte: `${a.f.nom} achète un objet, mais ta réponse n'a pas de bloc [PO] : ajoute le paiement exact ([PO] ${a.f.nom} | -prix [/PO]) avec [OBJET], ou dis clairement que le marchand le lui offre.`, manque: false };
  }
  // Potion absente du sac : corrigé avant que le récit de la gorgée s'affiche
  if (action && !/^\[|^Résultats des jets/.test(action)) {
    const b = [...brute.matchAll(/\[POTION\]([\s\S]*?)\[\/POTION\]/gi)].map(m => m[1].split("|").map(x => x.trim())), f = b.length && ficheParNom(Partie.d.fiches || [], b[0][0] || "");
    if (f && b.every(x => Combat.blocRefuse("POTION", x, f.nom))) return { texte: `${f.nom} n'a AUCUNE potion de soins dans son sac : il ne boit rien et ne donne rien à boire. N'écris pas [POTION], dis simplement qu'il n'en trouve pas ; rien n'est dépensé et c'est toujours à lui de jouer ([TOUR] ${f.nom} [/TOUR]).`, manque: false };
  }
  const imposee = actionImposee(brute, action);
  if (imposee) return { texte: imposee, manque: false };
  // Sort impossible annoncé au MJ : il a raison de ne pas le lancer
  if (sortImpossible()) return null;
  if (!Combat.vivants().length || !action || /^\[|^Résultats des jets/.test(action)) return null;
  const a = acteurDe(action);
  if (!a || (a.f.pv ?? 1) <= 0) return null;
  // Paralysé, étourdi… : il ne peut pas agir, le MJ a raison de ne pas résoudre son action (on redemandait sa réponse pour rien)
  if (["paralyse", "etourdi", "inconscient", "petrifie", "neutralise"].some(k => aEtat(a.f.etats, k))) return null;
  const nom = a.f.nom, prenom = sansAccentsMJ(nom).split(" ")[0];
  const blocs = type => [...brute.matchAll(new RegExp(`\\[${type}\\]([\\s\\S]*?)\\[\\/${type}\\]`, "gi"))].map(m => m[1].split("|").map(x => x.trim()));
  const jets = blocs("JET"), sorts = blocs("SORT"), actions = blocs("ACTION"), capas = blocs("CAPACITE");
  const deLui = l => l.some(b => ficheParNom([{ nom }], b[0] || ""));
  const autres = (Partie.d.fiches || []).filter(f => f !== a.f);
  const problemes = [];
  // 1. Un autre personnage agit à sa place (jets d'attaque ou sorts d'un autre ; les réactions et sauvegardes restent permises)
  const reactif = /sauvegarde|opportunit|reaction|concentration|contre la mort|initiative|bouclier/;
  const intrus = autres.find(f => [...jets, ...sorts].some(b => ficheParNom([{ nom: f.nom }], b[0] || "") && !reactif.test(sansAccentsMJ(b.slice(1).join(" ")))));
  const recit = sansAccentsMJ(brute.replace(/\[[A-Z_]+\][\s\S]*?\[\/[A-Z_]+\]/g, " ").replace(/\[CARTE[\s\S]*$/i, ""));
  const nomme = n => new RegExp(`\\b${sansAccentsMJ(n).split(" ")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(recit);
  if (intrus && !deLui(jets) && !deLui(sorts))
    problemes.push(`C'est ${nom} qui vient d'annoncer son action (« ${a.texte.slice(0, 120)} »), mais ta réponse fait agir ${intrus.nom}. Raconte et résous l'action de ${nom}, pas celle de ${intrus.nom}.`);
  else if (!nomme(nom) && autres.some(f => nomme(f.nom)) && !deLui(jets) && !deLui(sorts))
    problemes.push(`C'est ${nom} qui vient d'annoncer son action (« ${a.texte.slice(0, 120)} »), mais ton récit ne parle pas de ${nom} : raconte l'action de ${nom}.`);
  // 2. Attaque ou sort annoncé sans le bloc qui le résout
  const t = sansAccentsMJ(a.texte), sort = sortAnnonce(a.f, a.texte);
  const attaque = !sort && MOTS_ATTAQUE.test(t) && !/\b(sans attaquer|n.attaque pas|ne (le |la )?frappe pas)\b/.test(t);
  // « J'attends que l'ogre approche et je le frappe », « dès qu'il bouge, je tire » : action préparée, rien à résoudre maintenant
  if (actionPreparee(t)) return problemes.length ? { texte: problemes.join(" "), acteur: a, sort, attaque: false, manque: false } : null;
  const refus = /impossible|hors de (portee|vue)|trop loin|ne (le |la |les )?voit pas|pas de ligne de vue|n.a plus d.emplacement|deja utilise/.test(recit);
  const tp = Combat.tourEnCours(nom), plusDAction = tp && Combat.actionsUtilisees(tp) >= (tp.actionsMax || 1) && (tp.bonus || !Combat.attaqueBonusPossible(nom));
  if ((attaque || sort) && !refus && !plusDAction && !deLui(jets) && !deLui(sorts) && !deLui(actions) && !deLui(capas))
    problemes.push(sort
      ? `${nom} lance ${sort} : il manque le bloc [SORT] ${nom} | ${sort} | niveau | cible [/SORT] (l'application lance les dés).`
      : `${nom} attaque : il manque le jet d'attaque [JET] ${nom} | Attaque à <arme> | +bonus | <cible> [/JET] (l'application compare à la CA). Ne raconte pas le résultat avant le jet.`);
  const manque = problemes.length && /il manque/.test(problemes[problemes.length - 1]);
  return problemes.length ? { texte: problemes.join(" "), acteur: a, sort, attaque: attaque && !sort, manque } : null;
}
// Dernier recours : le MJ a encore oublié le jet → l'application ajoute elle-même le bloc
function jetAjoute(controle) {
  const { acteur: { f, texte }, sort } = controle, t = sansAccentsMJ(texte);
  const vivants = Combat.vivants();
  let cible = vivants.find(e => t.includes(sansAccentsMJ(e.nom))) || vivants.find(e => t.includes(sansAccentsMJ(e.nom).replace(/\s*\d+$/, "")));
  if (!cible && typeof Grille !== "undefined" && Grille.entre) cible = vivants.map(e => ({ e, d: Grille.entre(f.nom, e.nom) })).filter(x => x.d != null).sort((x, y) => x.d - y.d)[0]?.e;
  cible ||= vivants[0];
  if (sort) {
    const s = Combat.sort(sort);
    return `\n[SORT] ${f.nom} | ${s?.nom || sort} | ${s?.niveau ?? 1} | ${cible?.nom || ""} [/SORT]`;
  }
  // L'arme nommée par le joueur (un mot de son nom suffit : « ma hache »), sinon la première arme de sa fiche
  const armes = (f.inventaire || []).flatMap(x => String(x).replace(/\s*\(.*?\)/g, "").split(/\s*(?:,|\bet\b|\bou\b)\s*/))
    .map(x => x.replace(/^(une?|des|la|le|les|l'|deux|\d+)\s*/i, "").trim()).filter(x => x && !/carreaux|fleches|bouclier|munitions/i.test(x)).filter(x => MOTS_ARME.test(sansAccentsMJ(x)) || /hache|epee|marteau|arc\b|arbalete|dague|lance|baton|masse/.test(sansAccentsMJ(x)));
  const mots = x => sansAccentsMJ(x).split(/[^a-z]+/).filter(m => m.length >= 4 && !/^(armes?|longue|courte|legere|lourde|deux|mains)$/.test(m));
  let arme = armes.find(x => mots(x).some(m => t.includes(m))) || ((t.match(/\b(mains nues|poings?)\b/) || [])[0] ? "mains nues" : armes[0]) || "mains nues";
  // « deux épées courtes » → « Attaque à l'épée courte »
  if (!/^mains/.test(arme)) arme = arme.split(" ").map((m, i, l) => (i === 0 || (i === 1 && /s$/.test(l[0]))) && m.length > 4 ? m.replace(/s$/, "") : m).join(" ");
  const article = /^mains/.test(arme) ? "à " : /^h/i.test(arme) ? "à la " : /^[aeiouyéèêâ]/i.test(arme) ? "à l'" : /^(epee|dague|lance|masse|hache|arbalete|fronde|hallebarde|rapiere|pique|serpe)/.test(sansAccentsMJ(arme)) ? "à la " : "au ";
  const nomJet = `Attaque ${article}${arme.charAt(0).toLowerCase() + arme.slice(1)}`;
  let bonus = "+0";
  try { const c = typeof calculerAttaque === "function" && calculerAttaque(f, nomJet); if (c && c.attaque != null) bonus = (c.attaque >= 0 ? "+" : "") + c.attaque; } catch { /* recalculé au lancer */ }
  return `\n[JET] ${f.nom} | ${nomJet} | ${bonus} | ${cible?.nom || ""} [/JET]`;
}

// ---------- Morts des personnages : annoncées par l'application, sans ambiguïté ----------
function annoncerMorts(notifications) {
  const morts = (Partie.d.fiches || []).filter(f => (f.etats || []).some(e => /^mort$/i.test(e))).map(f => f.nom);
  const deja = new Set(Partie.d.mortsAnnonces || []);
  for (const n of morts) if (!deja.has(n)) notifications.push(`💀 ${n} est MORT : ${ficheParNom(Partie.d.fiches || [], n)?.causeMort || "trois échecs aux jets contre la mort"}. Il ne peut revenir que par une magie de résurrection. Son joueur peut créer un nouveau personnage : Menu → 🪦 Nouveau personnage.`);
  for (const n of deja) if (!morts.includes(n)) notifications.push(`✨ ${n} est revenu à la vie.`);
  Partie.d.mortsAnnonces = morts;
}

// Le message fait-il jouer un personnage ? (pas les suites automatiques, ni l'initiative, ni les sauvegardes, ni les jets contre la mort)
function aJoue(action) {
  if (!action || /^\[/.test(action)) return false;
  if (!/^Résultats des jets/.test(action)) return true;
  const passif = /sauvegarde|contre la mort|initiative|concentration|opportunit|reaction/;
  return action.replace(/^Résultats des jets\s*:\s*/, "").split(/ ; (?=[^;]{1,40} — )/).some(x => !passif.test(sansAccentsMJ(x.split(" : ")[0])));
}

// ---------- Qui se déplace ? ----------
// « Sariel : je monte » → Sariel seule ; « on monte tous » → tout le groupe ; tour de table → ceux qui disent qu'ils bougent.
// Jets et suites automatiques : on garde la dernière intention (« je monte » → jet → l'étage).
function noterVoyage(action) {
  if (!action || /^\[(?!TOUR DE TABLE)|^Résultats des jets/.test(action)) return;
  // Se désengager vaut pour tout le tour, même si le pion est ensuite déplacé avec le téléphone
  if (Partie.d.tourPJ?.nom && !/^\s*\[/.test(action) && /\bdesengag|\bme degage\b/.test(sansAccentsMJ(action)) && !/\b(sans|pas)\b[^.]{0,15}desengag/.test(sansAccentsMJ(action))) Partie.d.desengage = { nom: Partie.d.tourPJ.nom, round: Partie.d.round || 0, combat: Partie.d.combatNo || 0 };
  Partie.d.noAction = (Partie.d.noAction || 0) + 1;   // compte les vraies demandes des joueurs (pas les suites de dés)
  Partie.d.derniereAction = /^\s*\[RÉSULTATS/.test(action) ? "" : sansAccentsMJ(action).toLowerCase();
  const fiches = Partie.d.fiches || [], ech = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (fiches.length < 2) { Partie.d.voyage = { tous: true, acteur: fiches[0]?.nom }; return; }
  const table = /^\[TOUR DE TABLE\]/.test(action);
  const re = new RegExp(`(?:^|;\\s*|\\]\\s*|\\n)(${fiches.map(f => ech(f.nom)).join("|")})\\s*:\\s*`, "g");
  const morceaux = [], marques = [...action.matchAll(re)];
  marques.forEach((m, i) => morceaux.push({ nom: m[1], texte: action.slice(m.index + m[0].length, marques[i + 1]?.index ?? action.length) }));
  if (!morceaux.length) { Partie.d.voyage = { tous: true }; return; }   // la table parle d'une seule voix
  const BOUGE = /\b(mont|descend|gravi|grimp|emprunt|pren(ds|ons|d) (l'|les |le )?(escalier|echelle|marches)|escalier|echelle|etage|cave|cale|grenier|combles|sous-sol|pont|suis\b|suivre|suivons|rejoin|accompagn|avec (toi|lui|elle|eux|vous|les autres)|remont|redescend|vais|allons|retourn|sors\b|sort\b|entre\b)/;
  const noms = new Set();
  let tous = false, bouge = false;
  for (const { nom, texte } of morceaux) {
    // (« je monte la garde » n'est pas monter l'escalier)
    const t = sansAccentsMJ(texte).replace(/[’]/g, "'").replace(/\b(re)?mont\w* (?=(la|bonne) garde|le camp|la tente|un plan)/g, "garde ");
    if (BOUGE.test(t)) bouge = true;
    const reste = /\b(reste|restez|restent|rester|attend\w*|surveill\w*|garde\w* la|bouge pas|bougez pas)\b/.test(t);
    const seul = /\b(seule?|sans (vous|les autres|eux))\b/.test(t) || (reste && !/\b(on|nous) (ne )?rest/.test(t));
    if (!seul && (/\b(on|nous)\s+(y\s+)?(va|monte|descend|remonte|redescend|grimpe|gravit|prend|emprunte|rejoin|suit|sort|entre|retourne|allons|montons|descendons|remontons|redescendons|prenons|empruntons|rejoignons|suivons|sortons|entrons|retournons|continu)/.test(t)
      // « puis on s'engage sur l'escalier », « j'entraîne le groupe hors de la taverne » (une simple proposition ne déplace personne)
      || !/\b(propos\w*|sugger\w*|conseill\w*|demande si|et si (on|nous))\b/.test(t) && (/\b(on|nous)\s+(nous\s+)?(s'|se )?(engag|avanc|embarqu|dirig|gagn(?!e? (la|le) (combat|pari))|franchi|faufil|gliss|mett?(ons)? en (route|marche)|fil(e|ons)\b|part(ons)?\b|quitt|gagnons|progress|remont|introdui)/.test(t) || /\bj'(entraine|emmene|guide) (tout )?(le|notre) (groupe|petit groupe)|\bje (guide|conduis|mene) (tout )?(le|notre) groupe/.test(t))
      // (« une blague pour détendre tout le monde » : seulement avec un verbe de déplacement)
      || BOUGE.test(t.replace(/\bsuis\b(?! (moi|le|la|les))/g, "")) && !/\bje (suis|accompagne|rejoins) (tout )?(le groupe|tout le monde)/.test(t) && /\b(tout le monde|tout le groupe|le groupe|tous ensemble|tous les (deux|trois|quatre|cinq|six))\b/.test(t)
      || /\b(suivez[- ]moi|venez|allons-y|montons|descendons|remontons|redescendons)\b/.test(t))) tous = true;
    if (!table || (BOUGE.test(t) && !(reste && !/\bje (monte|descend|remonte|redescend|vais)/.test(t)))) noms.add(nom);
    // Compagnon emmené : « avec Brokk », « je porte Brokk »
    for (const m of t.matchAll(/\b(?:avec|et|port\w*|emmen\w*|train\w*|aid\w*|soutien\w*|tir\w*)\s+([^.;!?]{2,40})/g))
      for (const f of fiches) if (f.nom !== nom && new RegExp(`\\b${ech(sansAccentsMJ(f.nom).split(" ")[0])}\\b`).test(m[1]) && !reste) noms.add(f.nom);
  }
  Partie.d.voyage = tous ? { tous: true, acteur: morceaux[0].nom } : { noms: [...noms], bouge, acteur: morceaux[0].nom };
}

// ---------- Texte écrit avant les dés ----------
// Le MJ raconte parfois l'issue d'une attaque ou d'un sort dans le message qui la demande, alors que l'application n'a pas encore
// donné les dés : le texte contredisait les résultats affichés. On garde l'annonce, on coupe à partir de l'issue inventée
// (le MJ raconte les vrais résultats juste après « Continuer »).
const ISSUE_INVENTEE = /\b(touch(e|ent|ant|é|ée)|transperc\w*|perfor\w*|entaill\w*|lacer\w*|dechir\w*|bless\w*|enfonc\w*|plante(nt)?|mord(ent)?|griffe(nt)?|pique(nt)?|cisaill\w*|percut\w*|heurt\w*|cogn\w*|frappe(nt)?|s'abat(tent)?|rate(nt)?|manqu\w*|esquiv\w*|evit\w*|ricoch\w*|gliss\w*|devie|par(e|ent)|bloqu\w*|sang|sanglant\w*|douleur|degats|points? de vie|hurl\w*|gemi\w*|s'effondr\w*|s'ecroul\w*|tomb\w*|vacill\w*|chancel\w*|titub\w*|succomb\w*|agonis\w*|inconscien\w*|mort(e|s|es|el|elle)?(?!-vivant)\b|meur(t|ent)|resist\w*|reussi\w*|echou\w*|endor\w*|brul\w*|s'embras\w*|projet(e|te|tent|ee?s?)|arrach\w*|recul\w* sous|encaiss\w*|en vain|dans le vide|de justesse|de plein fouet)\b/;
const INTENTION = /\b(tente(nt)?|essai(e|ent)|cherche(nt)?|s'apprete(nt)?|vise(nt)?|menace(nt)?|pret(s|e|es)? a|pour (le|la|les|te|vous)?\s*(mordre|frapper|toucher|blesser|griffer|transpercer)|va|vont)\b/;
const ATTAQUE_ANNONCEE = /\b(attaqu\w*|bondi\w*|se (jette|rue|precipite)\w*|s'elance\w*|fond(ent)?|charg\w*|brandi\w*|leve\w*|lance\w*|incant\w*|tir(e|ent)|decoche\w*|assene\w*|riposte\w*|plong\w*|se rapproch\w*|frapp\w*|mord\w*|griff\w*)\b/;
function retirerIssuesInventees(segments, resultats) {
  const acteurs = new Set(), cibles = new Set();
  let annonce = false;
  const nomCourt = n => sansAccentsMJ(n).replace(/[’]/g, "'").replace(/\s+\d+$/, "").trim();
  for (const l of resultats) {
    if (/^INITIATIVE : |ignorée/.test(l)) continue;
    const m = String(l).match(/^(?:ATTAQUE D'OPPORTUNITÉ — )?(.+?) (?:attaque|utilise|lance|a déjà (?:fait|utilisé)) (?:(.+?) \()?/);
    if (m) { acteurs.add(nomCourt(m[1])); if (ficheParNom(Partie.d.fiches || [], m[1])) annonce = true; if (m[2]) cibles.add(nomCourt(m[2])); }
    else if (/sauvegarde|RÉUSSI|ÉCHEC/.test(l) && Partie.d.tourPJ?.nom) { acteurs.add(nomCourt(Partie.d.tourPJ.nom)); annonce = true; }   // sort d'un personnage : tout effet raconté est inventé
    for (const e of (Partie.d.ennemis || [])) if (String(l).includes(e.nom) && !acteurs.has(nomCourt(e.nom))) cibles.add(nomCourt(e.nom));
  }
  if (!acteurs.size) return segments;
  const place = (t, noms) => Math.min(...[...noms].flatMap(n => [n, n.split(" ")[0]]).filter(n => n.length >= 3).map(n => { const i = t.search(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)); return i < 0 ? Infinity : i; }), Infinity);
  const phrases = t => t.match(/[^.!?…]+[.!?…]+[»"”]?\s*|[^.!?…]+$/g) || [t];
  const garde = [];
  for (const s of segments) {
    const ph = phrases(s.texte), sansIssue = [];
    let coupe = false;
    for (const p of ph) {
      const t = sansAccentsMJ(p).replace(/[’]/g, "'"), a = place(t, acteurs), c = place(t, cibles);
      // (« ta hache touche le gobelin » : le gobelin subit, c'est le résultat du joueur, déjà connu : on le garde)
      const avant = a < Infinity ? t.slice(0, a) : "";
      const sujet = a < c && !ISSUE_INVENTEE.test(avant) && !ATTAQUE_ANNONCEE.test(avant), issue = ISSUE_INVENTEE.test(t) && !INTENTION.test(t);
      // Cible en complément (« une lame te transperce, Brokk ») sans que l'attaquant soit nommé
      const subie = a === Infinity && c !== Infinity && c > 12 && annonce;
      if (issue && (sujet || annonce || subie)) { coupe = true; break; }
      if (sujet && ATTAQUE_ANNONCEE.test(t)) annonce = true;
      sansIssue.push(p);
    }
    if (!coupe) { garde.push(s); continue; }
    const texte = sansIssue.join("").trim();
    if (texte) {
      const part = texte.length / Math.max(1, s.texte.length), pv = s.voix ? phrases(s.voix) : null;
      const g = { ...s, texte, sfx: (s.sfx || []).filter(x => (x.frac || 0) <= part).map(x => ({ ...x, frac: Math.min(1, (x.frac || 0) / part) })) };
      if (pv && pv.length === ph.length) g.voix = pv.slice(0, sansIssue.length).join("").trim(); else delete g.voix;
      garde.push(g);
    }
    break;   // ce qui suit découle de l'issue inventée
  }
  return garde;
}

// ---------- Un tour de MJ ----------
async function jouerTour(prompt, action) {
  let brute = await demanderIA(avecEtat(prompt));  // en cas d'erreur, l'écran affiche le message
  const controle = verifierReponseMJ(brute, action);
  if (controle) {
    try {
      const b2 = await demanderIA(avecEtat(prompt) + `\n[CORRECTION DEMANDÉE PAR L'APPLICATION] Ta première réponse à ce message avait une erreur : ${controle.texte} Réécris ENTIÈREMENT ta réponse, corrigée, avec le même format et tous les blocs nécessaires.`);
      // Correction vide ou coupée (réseau, filtre de Gemini) : on garde la première réponse au lieu d'un écran vide
      if (String(b2 || "").replace(/\s/g, "").length < 20) throw new Error("correction vide");
      const c2 = verifierReponseMJ(b2, action);
      brute = b2;
      if (c2?.manque) brute += jetAjoute(c2);
    } catch (e) {
      console.warn("Contrôle MJ :", e);
      if (controle.manque) brute += jetAjoute(controle);
    }
  }
  if (typeof Journal !== "undefined") Journal.avant();
  Partie.d.noteMJ = null;
  const dejaFinie = !!Partie.d.trame?.terminee;
  // Tours passés sur l'étape en cours (hors combat : un long combat n'est pas une histoire qui piétine)
  if (Partie.d.trame && !dejaFinie && !enCombat()) Partie.d.trame.toursEtape = (Partie.d.trame.toursEtape || 0) + 1;
  // Suite automatique (résultats lancés par l'application) : c'est la continuation du même moment du combat
  suiteApplication = /^\[RÉSULTATS LANCÉS PAR L'APPLICATION/.test(action || "");
  joueurAgit = aJoue(action); messageCourant = String(action || "");
  const res = analyserReponse(brute);
  suiteApplication = false; joueurAgit = true;
  annoncerMorts(res.notifications);
  await relireFrancais(res.segments, res.aides);
  // Journal de combat ; bilan quand le combat se termine
  let bilanCombat = null;
  try { if (typeof Journal !== "undefined") bilanCombat = Journal.apres(res, action); } catch (e) { console.warn("Journal :", e); }
  if (action) Partie.ajouterHistorique(`Joueur (Table): ${action}`);
  Partie.ajouterHistorique(`MJ: ${brute.replace(/\[FICHES\][\s\S]*?(?:\[\/FICHES\]|$)/gi, "[FICHES mises à jour]")}`);
  // (le décor du lieu sans carte voyage avec la réponse : sans lui, « Pas de carte pour ce lieu » malgré le [DECOR] du MJ)
  if (res.decor) Decors.preparer(res.decor);
  const rep = { type: "narration", segments: res.segments, nomCarte: res.nomCarte, positions: res.positions, ...(res.decor ? { decor: res.decor } : {}),
                sfx: res.sfx, notifications: res.notifications, options: [], aides: res.aides,
                ...(res.resultatsCombat?.length ? { resultatsCombat: res.resultatsCombat, attendJets: res.attendJets } : {}),
                ...(!dejaFinie && Partie.d.trame?.terminee ? { finAventure: Partie.d.finAventure } : {}),
                ...(bilanCombat ? { bilanCombat } : {}) };
  Partie.d.dernier = rep;
  Partie.d.tours = (Partie.d.tours || 0) + 1;
  Partie.sauver();
  if (Partie.d.tours - (Partie.d.sauvegardeAutoTours || 0) >= 3) Partie.sauvegardeAuto();
  if (toursNonResumes() >= 6) mettreAJourChronique().catch(e => console.warn("Chronique :", e));
  return rep;
}

// ---------- Mémoire longue : chronique et « Précédemment dans… » ----------
const BLOCS_TECHNIQUES = /\[(SECRET|SUGGESTIONS|TOUR|INITIATIVE|JET|FICHES|PV|NIVEAU|QUETE|LIEU|MAJ_FICHE|MAJ_INVENTAIRE|OBJET|PO|XP|REPOS|ENNEMIS|DEGATS|JS|ATTAQUE|FIN_COMBAT|SOINS|PVTEMP|ETAT|RESSOURCE|EPUISEMENT|CAPACITE|EQUIPER|SORT|POTION|PORTE|DECOUVERTE|LUMIERE|DESAMORCE|BRECHE|ETAPE|FIN_AVENTURE|PLAN|ALLIE|BOUSCULER|ACTION|SURPRIS|MILIEU)\][\s\S]*?\[\/\1\]|\[PNJ\][^\[\n]*\|[^\[]*?\[\/PNJ\]|\[CARTE\]?\s*[:\s][\s\S]*?(?=\n(?:Joueur|MJ|Jet)\b|$)|\[(?:SFX|AMBIANCE|ton|emotion|émotion)\s*:[^\]]*\]/gi;
const lignesHistorique = () => Partie.d.historique.split("\n").filter(Boolean);
const toursNonResumes = () => lignesHistorique().slice(Partie.d.chroniqueLignes || 0).filter(l => l.startsWith("MJ:")).length;
let chroniqueEnCours = null;

function mettreAJourChronique() {
  if (chroniqueEnCours) return chroniqueEnCours;
  const id = Partie.id, lignes = lignesHistorique();
  const nouveaux = lignes.slice(Partie.d.chroniqueLignes || 0).join("\n").replace(BLOCS_TECHNIQUES, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!nouveaux) return Promise.resolve();
  chroniqueEnCours = demanderIA(`Tu es le chroniqueur d'une campagne de Donjons et Dragons. Mets à jour la chronique ci-dessous en y intégrant les nouveaux événements. Rien d'important ne doit être perdu : noms, promesses, dettes, indices, objets, ennemis, alliés.

[CHRONIQUE ACTUELLE]
${Partie.d.chronique || "(vide : la campagne commence)"}

[NOUVEAUX ÉVÉNEMENTS]
${nouveaux}

Réponds UNIQUEMENT par la nouvelle chronique complète, en français, 700 mots maximum, avec exactement ces parties :
## Résumé de l'histoire
(les événements dans l'ordre, de façon concise)
## Personnages rencontrés
(nom : rôle, attitude envers le groupe)
## Promesses, dettes et accords
## Indices et mystères en suspens
## Objets et récompenses importants
## Situation actuelle
(où est le groupe, ce qu'il était en train de faire)`).then(texte => {
    if (Partie.id !== id) return;               // on a changé de campagne entre-temps
    Partie.d.chronique = texte.trim();
    Partie.d.chroniqueLignes = lignes.length;
    Partie.sauver();
  }).finally(() => { chroniqueEnCours = null; });
  return chroniqueEnCours;
}

// Court récapitulatif lu par le narrateur quand on reprend une campagne
async function precedemment() {
  const d = Partie.d;
  if (d.precedemment?.tours === d.tours && d.precedemment.texte) return d.precedemment.texte;
  if (!d.chronique && lignesHistorique().length > 40) await mettreAJourChronique();
  const recents = lignesHistorique().slice(-30).join("\n").replace(BLOCS_TECHNIQUES, "").trim();
  const texte = (await demanderIA(`Tu es le narrateur d'une campagne de Donjons et Dragons intitulée « ${d.titre} ». Les joueurs reprennent la partie après une pause.
Écris un « Précédemment dans ${d.titre}… » de 4 à 6 phrases, vivant et au passé, qui leur rappelle les événements clés, où ils se trouvent maintenant et ce qui les attend. Nomme les personnages joueurs. Pas de titre, pas de balises, pas de liste : juste le texte à lire à voix haute.

[CHRONIQUE]
${d.chronique || "(pas encore de chronique)"}

[DERNIERS ÉCHANGES]
${recents}`)).replace(/\[\/?[^\]]+\]/g, "").replace(/^\s*Précédemment dans[^\n]*?…\s*/i, "").trim();
  d.precedemment = { tours: d.tours, texte };
  Partie.sauver();
  return texte;
}

// ---------- Montée de niveau ----------
async function gainsNiveau(fiche, niveau, classe = null, niveauClasse = null) {
  const brut = await demanderIA(`Le personnage suivant passe au niveau ${niveau}${classe ? ` en prenant ce niveau dans la classe ${classe} (il devient ${classe} de niveau ${niveauClasse}${niveauClasse === 1 ? " : c'est une NOUVELLE classe, applique les règles de multiclassage pour les maîtrises gagnées" : ""})` : ""} selon les règles de Donjons et Dragons 5e (Manuel des joueurs, termes de la version française).
[FICHE]
${JSON.stringify(fiche)}

Réponds UNIQUEMENT par du JSON valide, sans texte autour, sur ce modèle :
{"gains":["…"],"choix":[{"titre":"…","aide":"…","nombre":1,"options":[{"nom":"…","desc":"…"}]}]}
- "gains" : chaque nouveauté de ce niveau, expliquée simplement pour un débutant en une ou deux phrases (nouvelles capacités, emplacements de sorts, bonus de maîtrise s'il change, attaque supplémentaire…). N'inclus pas les points de vie : l'application s'en charge.
- "choix" : seulement les choix que les règles imposent à ce niveau (archétype ou sous-classe, nouveaux sorts ou tours de magie appris, style de combat, invocations…). "nombre" = combien d'options choisir. Pour les sorts, propose de 4 à 8 sorts adaptés au personnage. N'inclus JAMAIS l'amélioration de caractéristiques : l'application la propose elle-même. Liste vide s'il n'y a aucun choix.`);
  const res = lireJSON(brut);
  const choix = Array.isArray(res?.choix) ? res.choix.filter(c => c?.options?.length) : [];
  marquerConseils(fiche, choix, classe);
  const gains = Array.isArray(res?.gains) ? res.gains : [];
  const idClasse = (classe ? (typeof REGLES !== "undefined" && REGLES.classes.find(c => sansAccentsMJ(c.nom) === sansAccentsMJ(classe))?.id) : null)
    || (typeof classesDeFiche === "function" && classesDeFiche(fiche)[0]?.id) || "";
  filtrerOptionsSorts(choix, idClasse, niveauClasse || niveau, fiche);
  limiterSortsAppris(fiche, choix, niveauClasse || niveau, classe, gains);
  return { gains, choix };
}
// Barde du Collège du savoir : 3 compétences de plus au niveau 3, 2 sorts de n'importe quelle classe au niveau 6.
// L'application pose elle-même ces questions (le MJ les oubliait) ; retire de « choix » les doublons du MJ.
function questionsCollegeSavoir(f, id, niveauClasse, choix) {
  if (id !== "barde") return [];
  const estSavoir = t => /savoir|lore/.test(sansAccentsMJ(t || ""));
  if (niveauClasse === 3) {
    for (let i = 0; i < choix.length; i++) if (/competence|maitrise/.test(sansAccentsMJ(choix[i].titre || "")) && !/expertise/.test(sansAccentsMJ(`${choix[i].titre} ${choix[i].aide || ""}`))) choix.splice(i--, 1);
    const connues = (f.competences || []).map(x => sansAccentsMJ(String(x))), bm = bonusMaitrise((f.niveau || 1) + 1);
    const options = Object.keys(COMP_CARAC).filter(c => !connues.some(x => x.startsWith(sansAccentsMJ(c)))).map(c => {
      const m = modificateur(f.caracs?.[COMP_CARAC[c]] ?? 10), b = m + bm;
      return { nom: c, competence: true, desc: `${DESC_COMPETENCES[c] || ""} (bonus ${b >= 0 ? "+" : ""}${b})`, conseil: ["Perception", "Intuition", "Investigation"].includes(c) };
    });
    return [1, 2, 3].map(rang => ({ titre: "Compétence du Collège du savoir", rang, total: 3, options,
      aide: "Maîtrises supplémentaires : le Collège du savoir apprend trois compétences de ton choix.",
      si: reps => estSavoir(f.sousClasse) || reps.some(x => !x.competence && estSavoir(x.valeur) && /college|sous-classe/.test(sansAccentsMJ(x.titre))) }));
  }
  if (niveauClasse === 6 && estSavoir(f.sousClasse)) {
    for (let i = 0; i < choix.length; i++) if (/secrets? magiques?/.test(sansAccentsMJ(choix[i].titre || ""))) choix.splice(i--, 1);
    const connus = (f.sorts || []).map(x => sansAccentsMJ(nomSort(x)).replace(/[’']/g, "'"));
    const conseil = ["Boule de feu", "Contresort", "Esprits gardiens", "Retour à la vie", "Hâte", "Vol", "Éclair", "Arme spirituelle", "Foulée brumeuse", "Rayon de lune", "Toile d’araignée", "Bouclier"];
    const options = conseil.map(n => SORTS_SRD.find(s => sansAccentsMJ(s.nom).replace(/[’']/g, "'") === sansAccentsMJ(n).replace(/[’']/g, "'"))).filter(s => s && !connus.includes(sansAccentsMJ(s.nom).replace(/[’']/g, "'")))
      .map((s, i) => ({ nom: s.nom, desc: `niveau ${s.niveau} — ${(DESC_SORTS[s.nom] || s.texte || "").split(/(?<=\.)\s/)[0].slice(0, 140)}`, conseil: i < 3 }));
    return [1, 2].map(rang => ({ titre: "Sort des Secrets magiques", rang, total: 2, options, aide: "Secrets magiques supplémentaires : deux sorts pris dans la liste de n'importe quelle classe." }));
  }
  return [];
}
// Compétences gagnées en montant de niveau : ajoutées à la fiche avec leur bonus
function ajouterCompetences(f, noms) {
  for (const c of noms) {
    if ((f.competences || []).some(x => sansAccentsMJ(String(x)).startsWith(sansAccentsMJ(c)))) continue;
    const b = modificateur(f.caracs?.[COMP_CARAC[c]] ?? 10) + bonusMaitrise(+f.niveau || 1);
    f.competences = [...(f.competences || []), `${c} ${b >= 0 ? "+" : ""}${b}`];
  }
}
// Nom d'un terrain du Cercle de la Terre → sa clé dans SORTS_CERCLE_TERRE (ou null)
function terrainCercle(valeur) {
  const v = sansAccentsMJ(String(valeur || "")).replace(/^(l'|le |la |les )/, "");
  const alias = { cote: "littoral", cotes: "littoral", plaines: "plaine", prairie: "plaine", montagnes: "montagne", forets: "foret", marecage: "marais", "desert": "desert", toundra: "arctique" };
  const k = alias[v] || v;
  return typeof SORTS_CERCLE_TERRE !== "undefined" && SORTS_CERCLE_TERRE[k] ? k : null;
}
// Le nom est-il un vrai sort (SRD ou liste de l'application) ?
function estSortConnu(valeur) {
  if (typeof DESC_SORTS === "undefined") return true;
  const brut = String(valeur || "").replace(/\s*\(.*\)\s*$/, "").trim();
  const n = sansAccentsMJ(typeof renommerSort === "function" ? renommerSort(brut) : brut).replace(/[’']/g, "'");
  return Object.keys(DESC_SORTS).some(k => sansAccentsMJ(k).replace(/[’']/g, "'") === n);
}
// Druide du Cercle de la Terre : ses sorts de cercle (niveaux 3, 5, 7, 9) sont ajoutés « toujours préparé »
function ajouterSortsCercle(f) {
  if (!/terre/i.test(f.sousClasse || "") || typeof SORTS_CERCLE_TERRE === "undefined") return;
  let terrain = f.terrainCercle;
  if (!terrain) { for (const x of [...(f.capacites || []), ...(f.sorts || [])]) { terrain = terrainCercle(String(x).split(/ — | : /)[1] || x); if (terrain) break; } }
  if (!terrain) return;
  f.terrainCercle = terrain;
  f.sorts = (f.sorts || []).filter(x => !terrainCercle(nomSort(x)));   // un terrain enregistré par erreur comme sort
  const nivDruide = (typeof classesDeFiche === "function" && classesDeFiche(f).find(c => c.id === "druide")?.niveau) || f.niveau || 1;
  for (const [n, liste] of Object.entries(SORTS_CERCLE_TERRE[terrain])) if (+n <= nivDruide) for (const s of liste) {
    if (!(f.sorts || []).some(x => sansAccentsMJ(nomSort(x)) === sansAccentsMJ(s))) f.sorts = [...(f.sorts || []), `${s} (toujours préparé)`];
  }
}
// Paladin du Serment de Dévotion, clerc du Domaine de la Vie : leurs sorts de serment / de domaine sont toujours préparés
function ajouterSortsToujours(f) {
  if (typeof SORTS_TOUJOURS === "undefined") return;
  const sc = sansAccentsMJ(f.sousClasse || "");
  for (const [cle, def] of Object.entries(SORTS_TOUJOURS)) {
    if (!sc.includes(cle)) continue;
    const niv = (typeof classesDeFiche === "function" && classesDeFiche(f).find(c => c.id === def.classe)?.niveau) || f.niveau || 1;
    for (const [n, liste] of Object.entries(def.sorts)) if (+n <= niv) for (const nom of liste)
      if (!(f.sorts || []).some(x => sansAccentsMJ(nomSort(x)).replace(/[’']/g, "'") === sansAccentsMJ(nom).replace(/[’']/g, "'"))) f.sorts = [...(f.sorts || []), `${nom} (toujours préparé)`];
  }
}
// Plus haut niveau de sort accessible à une classe à ce niveau de classe
function niveauSortMax(id, n) {
  if (["barde", "clerc", "druide", "ensorceleur", "magicien"].includes(id)) return Math.min(9, Math.ceil(n / 2));
  if (id === "occultiste") return Math.min(5, Math.ceil(n / 2));
  if (["paladin", "rodeur"].includes(id)) return n < 2 ? 0 : Math.min(5, Math.floor((n - 1) / 4) + 1);
  return 0;
}
// Choix de sorts proposés par le modèle : seulement des sorts de la classe et d'un niveau accessible
// (un rôdeur de niveau 5 se voyait proposer Passe-muraille, un sort de magicien de niveau 5)
function filtrerOptionsSorts(choix, id, niveauClasse, fiche = null) {
  if (typeof SORTS_SRD === "undefined" || !id) return;
  const nomClasse = { rodeur: "rôdeur" }[id] || id, max = niveauSortMax(id, niveauClasse);
  const cle = t => sansAccentsMJ(String(t || "").replace(/\s*\(.*?\)\s*$/, "").split(" — ")[0]).replace(/[’']/g, "'");
  const canon = t => typeof renommerSort === "function" ? renommerSort(String(t || "").replace(/\s*\(.*?\)\s*$/, "").split(" — ")[0].trim()) : t;
  const index = new Map(SORTS_SRD.map(x => [cle(x.nom), x]));
  const connus = new Set((fiche?.sorts || []).map(x => cle(canon(typeof nomSort === "function" ? nomSort(x) : x))));
  for (let i = 0; i < choix.length; i++) {
    // « Secrets magiques » sans le mot « sort » : le choix serait rangé dans les capacités au lieu des sorts
    if (/secrets? magiques?/i.test(choix[i].titre || "") && !/sort/i.test(choix[i].titre)) choix[i].titre = "Sort des Secrets magiques";
    const t = sansAccentsMJ(choix[i].titre || ""), tour = /tour/.test(t);
    if (!/\bsorts?\b|tours? de magie/.test(t) || !Array.isArray(choix[i].options)) continue;
    // Secrets magiques (barde 10, 14, 18) : sorts de n'importe quelle classe
    const secrets = /secrets? magiques?/.test(t);
    const accessible = s => (secrets || s.classes.includes(nomClasse)) && (tour ? s.niveau === 0 : s.niveau >= 1 && s.niveau <= Math.max(1, max));
    // Chaque option ramenée au nom exact de la liste de l'application ; un sort qu'elle ne connaît pas est retiré
    // (sinon ses règles ne seraient pas appliquées et il ne serait pas reconnu au lancement)
    const vus = new Set();
    choix[i].options = choix[i].options.map(o => {
      const s = index.get(cle(canon(o.nom)));
      return s && accessible(s) && !connus.has(cle(s.nom)) && !vus.has(s.nom) && vus.add(s.nom) ? { ...o, nom: s.nom } : null;
    }).filter(Boolean);
    // Trop peu d'options valables : on complète avec des sorts de la classe que le personnage n'a pas encore
    const voulu = Math.max(4, (+choix[i].nombre || 1) + 2);
    if (choix[i].options.length < voulu) {
      const ajout = SORTS_SRD.filter(s => accessible(s) && !connus.has(cle(s.nom)) && !vus.has(s.nom))
        .sort((a, b) => b.niveau - a.niveau || a.nom.localeCompare(b.nom)).slice(0, voulu - choix[i].options.length);
      choix[i].options.push(...ajout.map(s => ({ nom: s.nom, desc: `niveau ${s.niveau || "0 (tour de magie)"} — ${(DESC_SORTS?.[s.nom] || s.texte || "").split(/(?<=\.)\s/)[0].slice(0, 140)}` })));
    }
    if (!choix[i].options.length) choix.splice(i--, 1);
  }
}
// Sorts appris à ce niveau : pas plus que la table de la classe (le modèle pose parfois deux fois la même question :
// « Nouveau sort appris » puis « Nouveau sort connu » → un rôdeur de niveau 3 se retrouvait avec un sort de trop)
function limiterSortsAppris(fiche, choix, niveauClasse, classe = null, gains = null) {
  const id = (classe ? (typeof REGLES !== "undefined" && REGLES.classes.find(c => sansAccentsMJ(c.nom) === sansAccentsMJ(classe))?.id) : null)
    || (typeof classesDeFiche === "function" && classesDeFiche(fiche)[0]?.id) || "";
  const estSort = t => /\bsorts?\b/.test(t) && !/tour|remplac|echange/.test(t);
  // Clerc, druide, paladin : ils PRÉPARENT dans toute la liste de leur classe (bouton 📖 après un repos long),
  // ils n'apprennent aucun sort en montant de niveau (le modèle posait « Nouveau sort préparé »)
  if (["clerc", "druide", "paladin"].includes(id)) {
    for (let i = 0; i < choix.length; i++) if (estSort(sansAccentsMJ(choix[i].titre || ""))) choix.splice(i--, 1);
    return;
  }
  const table = typeof SORTS_CONNUS !== "undefined" && SORTS_CONNUS[id];
  if (!table || !niveauClasse) return;
  let reste = Math.max(0, (table[niveauClasse - 1] || 0) - (table[niveauClasse - 2] || 0));
  for (let i = 0; i < choix.length; i++) {
    const t = sansAccentsMJ(choix[i].titre || "");
    if (!estSort(t) || /prepar/.test(t)) continue;
    const n = Math.max(1, +choix[i].nombre || 1);
    if (reste <= 0) { choix.splice(i--, 1); continue; }
    choix[i].nombre = Math.min(n, reste); reste -= choix[i].nombre;
  }
  // … et l'explication « nouveau sort connu » disparaît quand la table n'en donne aucun à ce niveau
  if (!reste && Array.isArray(gains) && !choix.some(c => estSort(sansAccentsMJ(c.titre || ""))))
    for (let i = 0; i < gains.length; i++) { const g = sansAccentsMJ(typeof gains[i] === "string" ? gains[i] : `${gains[i]?.titre || ""} ${gains[i]?.texte || ""}`); if (/nouveaux? sorts? (connus?|appris)|apprendre \d* ?sorts?|apprenez/.test(g)) gains.splice(i--, 1); }
}
// ⭐ dans les choix de montée de niveau : sorts conseillés de la classe, style de combat qui va avec l'équipement
// (sans ⭐, « le premier de la liste » était souvent un mauvais choix : trois châtiments pour un paladin, aucun soin)
function marquerConseils(fiche, choix, classe = null) {
  const idClasse = (typeof classesDeFiche === "function" && classesDeFiche(fiche)[0]?.id) || sansAccentsMJ(classe || fiche.classe || "").split(" ")[0];
  const conseilsSorts = (typeof CONSEIL_SORTS !== "undefined" && CONSEIL_SORTS[idClasse]) || [];
  const inv = sansAccentsMJ((fiche.inventaire || []).join(" ; "));
  const style = /bouclier/.test(inv) || fiche.bouclier ? "defense"
    : /deux mains|grande hache|hache a deux|epee a deux|maillet|hallebarde|coutille|pique|morgenstern/.test(inv) ? "armes lourdes"
    : (fiche.caracs?.DEX || 10) > (fiche.caracs?.FOR || 10) && /arc|arbalete/.test(inv) ? "archerie" : "defense";
  for (const c of choix) {
    if (c.options.some(o => o.conseil)) continue;   // le modèle a déjà marqué ses conseils
    const t = sansAccentsMJ(c.titre || "");
    if (/style/.test(t)) { const o = c.options.find(o => sansAccentsMJ(o.nom || "").includes(style)); if (o) o.conseil = true; continue; }
    if (/sort|tour/.test(t) && conseilsSorts.length) {
      const rang = o => { const i = conseilsSorts.findIndex(n => sansAccentsMJ(n) === sansAccentsMJ(String(o.nom || "").replace(/\s*\(.*\)\s*$/, ""))); return i < 0 ? 999 : i; };
      c.options.sort((a, b) => rang(a) - rang(b));
      c.options.forEach(o => { if (rang(o) < 999) o.conseil = true; });
    }
  }
}

async function validerNiveau(nom, niveau, gainPV, choixFaits, classeNiveau = null) {
  const f = ficheParNom(Partie.d.fiches, nom);
  let ameliorations = "";
  const avantNiveau = f ? photoAvantNiveau(f) : null;
  if (f) {
    const classesAvant = classesDeFiche(f).map(c => ({ ...c }));   // avant de changer le niveau total
    f.niveau = niveau; f.pvMax = (f.pvMax || 0) + gainPV; f.pv = (f.pv || 0) + gainPV;
    // Amélioration de caractéristiques : +1 par point choisi, 20 au maximum ; si la Constitution
    // change de modificateur, les PV maximum gagnent (ou perdent) 1 par niveau
    const points = choixFaits.filter(c => c.carac).map(c => c.carac);
    if (points.length && f.caracs) {
      const avant = { ...f.caracs };
      points.forEach(c => f.caracs[c] = Math.min(20, (f.caracs[c] || 10) + 1));
      const ecart = modificateur(f.caracs.CON ?? 10) - modificateur(avant.CON ?? 10);
      if (ecart) { f.pvMax += ecart * niveau; f.pv += ecart * niveau; }
      ameliorations = CARACS.filter(c => f.caracs[c] !== avant[c]).map(c => `${NOMS_CARACS[c]} ${avant[c]} → ${f.caracs[c]}`).join(", ")
        + (ecart ? ` (Constitution : ${signe(ecart * niveau)} PV maximum)` : "");
    }
    // Un dé de vie de plus à chaque niveau (et un dé disponible de plus)
    // Classe qui gagne ce niveau (multiclassage possible)
    const classes = classesAvant;
    const cible = classeNiveau ? trouver(REGLES.classes, classeNiveau) : null;
    if (cible) {
      const ex = classes.find(c => c.id === cible.id);
      if (ex) ex.niveau++; else classes.push({ id: cible.id, nom: cible.nom, niveau: 1 });
    } else if (classes.length) classes[0].niveau = niveau - classes.slice(1).reduce((a, c) => a + c.niveau, 0);
    f.classes = classes; if (classes.length > 1) f.classe = nomClasses(classes);
    const dv = String(f.desVie || "").match(/(\d+)\s*\/\s*(\d+)/);
    const des = classes.length > 1 ? ` (${classes.map(c => `d${trouver(REGLES.classes, c.id)?.de || 8}×${c.niveau}`).join(", ")})` : ` d${deDeVie(f.classe)}`;
    f.desVie = dv ? `${+dv[1] + 1}/${+dv[2] + 1}${des}` : `${niveau}/${niveau}${des}`;
    // Capacités du SRD gagnées à ce niveau de classe
    const classeGagnee = classeNiveau ? classes.find(c => c.id === classeNiveau) : classes[0];
    var capacitesGagnees = classeGagnee ? capacitesAuNiveau(classeGagnee.id, classeGagnee.niveau, f.sousClasse) : [];
    const deja = (f.capacites || []).map(x => sansAccentsMJ(x.split(" — ")[0]));
    capacitesGagnees = capacitesGagnees.filter(c => !deja.includes(sansAccentsMJ(c.nom)) && !/^(amelioration de caracteristique|sorts)$/.test(sansAccentsMJ(c.nom)));
    f.capacites = [...(f.capacites || []), ...capacitesGagnees.map(resumeCapacite)];
    // Champion primitif (barbare 20) : Force et Constitution +4, 24 au maximum ; la Constitution augmente aussi les PV de tous les niveaux
    if (f.caracs && capacitesGagnees.some(c => /^champion primitif/i.test(c.nom))) {
      const con = modificateur(f.caracs.CON ?? 10);
      for (const c of ["FOR", "CON"]) f.caracs[c] = Math.min(24, (f.caracs[c] || 10) + 4);
      const plus = (modificateur(f.caracs.CON) - con) * niveau; f.pvMax += plus; f.pv += plus;
      ameliorations = [ameliorations, `Champion primitif : Force ${f.caracs.FOR}, Constitution ${f.caracs.CON} (+${plus} PV maximum)`].filter(Boolean).join(", ");
    }
    // Un don choisi à la place de l'amélioration de caractéristiques
    const don = choixFaits.find(c => c.don);
    if (don) { const x = DONS.find(d => d.nom === don.valeur); f.capacites = [...(f.capacites || []), `Don — ${don.valeur}${x ? ` : ${x.desc}` : ""}`]; }
    // Sorts et tours de magie appris, sous-classe : ajoutés tout de suite (sans attendre que le MJ renvoie la fiche)
    ajouterCompetences(f, choixFaits.filter(x => x.competence).map(x => x.valeur));
    for (const c of choixFaits.filter(x => !x.carac && !x.don && !x.competence && x.valeur)) {
      const t = sansAccentsMJ(c.titre || "");
      // « Restauration partielle (Niveau 2) » : le niveau affiché sur le bouton n'est pas dans le nom du sort
      if (/sort|tour(s)? de magie/.test(t)) c.valeur = String(c.valeur).replace(/\s*\((?:sort )?(?:de )?(?:niveau|niv\.?)\s*\d+\)\s*$/i, "").replace(/\s*\((?:tour de magie|sort mineur)\)\s*$/i, "").trim();
      // Terrain du Cercle de la Terre (« Arctique »…) : une capacité, pas un sort
      // (seulement pour un druide du Cercle de la Terre : le « terrain de prédilection » du rôdeur n'en est pas un)
      const druideTerre = classesDeFiche(f).some(x => x.id === "druide") && (!f.sousClasse || /terre/i.test(sansAccentsMJ(f.sousClasse)));
      const terrain = druideTerre ? terrainCercle(c.valeur) : null;
      if (terrain && (/terrain|cercle|environnement|sort/.test(t) || !estSortConnu(c.valeur))) {
        f.terrainCercle = terrain;
        if (!(f.capacites || []).some(x => /^terrain du cercle/i.test(x))) f.capacites = [...(f.capacites || []), `Terrain du cercle — ${String(c.valeur).trim()} : ses sorts de cercle sont toujours préparés`];
        continue;
      }
      if ((/tour(s)? de magie/.test(t) || /\bsort/.test(t)) && !estSortConnu(c.valeur)) {
        f.capacites = [...(f.capacites || []), `${c.titre} — ${String(c.valeur).trim()}`]; continue;
      }
      if (/tour(s)? de magie/.test(t) || /\bsort/.test(t)) {
        const nom = typeof renommerSort === "function" ? renommerSort(String(c.valeur).trim()) : String(c.valeur).trim(), deja = (f.sorts || []).some(x => sansAccentsMJ(nomSort(x)) === sansAccentsMJ(nom));
        if (!deja) f.sorts = [...(f.sorts || []), /tour(s)? de magie/.test(t) ? `${nom} (tour de magie)` : nom];
        // Lanceur qui prépare (clerc, druide…) : le sort choisi à ce niveau est aussi préparé tant qu'il reste de la place
        const info = !/tour(s)? de magie/.test(t) && typeof infoPreparation === "function" && infoPreparation(f);
        if (info && Array.isArray(f.sortsPrepares) && f.sortsPrepares.length < info.nombre && !f.sortsPrepares.some(x => sansAccentsMJ(x) === sansAccentsMJ(nom)))
          f.sortsPrepares = [...f.sortsPrepares, nom];
      } else if (/tradition|archetype|sous-classe|domaine|serment|cercle|college|patron|origine|voie|ecole|conclave|serment/.test(t) && !f.sousClasse) {
        f.sousClasse = String(c.valeur).trim();
      } else {
        // Autre choix (ennemi juré, terrain de prédilection, style de combat…) : gardé sur la fiche
        const ligne = `${String(c.titre || "Choix").replace(/^(nouveau|nouvelle)\s+/i, "").replace(/^./, x => x.toUpperCase())} — ${String(c.valeur).trim()}`;
        if (!(f.capacites || []).some(x => sansAccentsMJ(x) === sansAccentsMJ(ligne))) f.capacites = [...(f.capacites || []), ligne];
      }
    }
  }
  const dejaVoie = f ? completerVoie(f) : [];
  if (f) { ajouterSortsCercle(f); ajouterSortsToujours(f); }
  // Lanceur qui prépare ses sorts : son nouveau niveau lui permet d'en préparer davantage (ou d'un niveau plus haut) → bouton 📖
  const infoPrep = f && typeof infoPreparation === "function" && infoPreparation(f);
  // (paladin de niveau 2 : ses tout premiers sorts se choisissent ainsi, la montée de niveau n'en fait plus apprendre)
  if (infoPrep && !Array.isArray(f.sortsPrepares)) f.sortsPrepares = [];
  if (infoPrep && f.sortsPrepares.length < infoPrep.nombre)
    Partie.d.preparationsEnAttente = [...new Set([...(Partie.d.preparationsEnAttente || []), f.nom])];
  Partie.d.niveauxEnAttente = Partie.d.niveauxEnAttente.filter(x => !(sansAccentsMJ(x.nom) === sansAccentsMJ(nom) && x.niveau === niveau));
  Partie.sauver();
  const choix = [ameliorations && `Amélioration de caractéristiques (déjà appliquée par l'application) : ${ameliorations}`,
    (typeof capacitesGagnees !== "undefined" && capacitesGagnees.length || dejaVoie.length) && `Capacités du SRD déjà ajoutées à sa fiche : ${[...(capacitesGagnees || []).map(c => c.nom), ...dejaVoie].join(", ")}`,
    ...choixFaits.filter(c => !c.carac).map(c => `${c.titre} : ${c.valeur}${c.don ? " (applique ses effets, par exemple +1 dans une caractéristique)" : ""}`)].filter(Boolean).join(" ; ") || "aucun choix à faire";
  if (f) normaliserEmplacements(f);
  const attendu = f ? { niveau, pv: f.pv, pvMax: f.pvMax, desVie: f.desVie, classes: f.classes, classe: f.classe,
    ...(f.caracs && (choixFaits.some(c => c.carac) || ameliorations) ? { caracs: { ...f.caracs } } : {}) } : null;
  // D'autres montées de niveau attendent ce personnage (remplaçant qui monte au niveau du groupe…) :
  // fiche mise à jour en silence, sans récit, pour que l'histoire n'avance pas à chaque niveau
  const encore = Partie.d.niveauxEnAttente.some(x => sansAccentsMJ(x.nom) === sansAccentsMJ(nom));
  let rep;
  if (encore && f) {
    const brut = await demanderIA(`Tu tiens les fiches d'une partie de Donjons et Dragons 5e (Manuel des joueurs, termes de la version française). ${nom} passe au niveau ${niveau}${classeNiveau && f.classes?.length > 1 ? ` (${f.classe})` : ""} : points de vie maximum ${f.pvMax}. Choix du joueur : ${choix}.
Fiche actuelle (JSON) : ${JSON.stringify(f)}
Renvoie UNIQUEMENT sa fiche complète mise à jour (capacités, sorts, bonus de maîtrise des compétences et sauvegardes) dans un bloc [FICHES] [ { … } ] [/FICHES]. Aucun récit, aucun autre bloc.`);
    const notifs = [];
    extraireSuivi(((brut || "").match(/\[FICHES\][\s\S]*?\[\/FICHES\]/i) || [""])[0], notifs);
    rep = { silencieux: true };
  } else rep = await actionDirecte(`[MONTÉE DE NIVEAU VALIDÉE] ${nom} passe au niveau ${niveau}${classeNiveau && f?.classes?.length > 1 ? ` (${f.classe})` : ""} : points de vie maximum ${f?.pvMax ?? "?"}. Choix du joueur : ${choix}. Mets à jour sa fiche complète dans le bloc [FICHES] (niveau, capacités, sorts, emplacements, bonus de maîtrise), félicite-le en une ou deux phrases, puis rends la main aux joueurs dans la MÊME scène, sans faire avancer l'histoire : aucun nouvel événement, déplacement, ennemi ni combat ; même carte, mêmes positions, mêmes suggestions qu'avant.`);
  // Les points de vie et le niveau calculés par l'application font foi, même si le MJ s'est trompé
  const g = attendu && ficheParNom(Partie.d.fiches, nom);
  if (g) { Object.assign(g, attendu); normaliserEmplacements(g); ajusterApresNiveau(g, avantNiveau); ajouterCompetences(g, choixFaits.filter(x => x.competence).map(x => x.valeur)); appliquerExpertises(g); Partie.sauver(); }
  return rep;
}

// État de la fiche juste avant une montée de niveau (pour calculer ce que le niveau ajoute)
function photoAvantNiveau(f) {
  let emp = null;
  try { emp = emplacementsMax(f); } catch (e) {}
  return { niveau: +f.niveau || 1, caracs: { ...(f.caracs || {}) }, competences: [...(f.competences || [])], sauvegardes: [...(f.sauvegardes || [])],
    empMax: emp, emplacements: String(f.emplacements || ""), ressources: JSON.parse(JSON.stringify(f.ressources || {})) };
}
// Expertise choisie en montant de niveau (barde 3 et 10, roublard 6) : le bonus de maîtrise est doublé sur la fiche
function appliquerExpertises(f) {
  const bm = bonusMaitrise(+f.niveau || 1);
  for (const cap of f.capacites || []) {
    const v = (String(cap).match(/^expertise\s*—\s*(.+)$/i) || [])[1]; if (!v) continue;
    for (const nom of v.split(/,| et /).map(x => x.trim())) {
      const c = Object.keys(COMP_CARAC).find(k => sansAccentsMJ(k) === sansAccentsMJ(nom)); if (!c) continue;
      const val = modificateur(f.caracs?.[COMP_CARAC[c]] ?? 10) + 2 * bm, texte = `${c} ${val >= 0 ? "+" : ""}${val} (expertise)`;
      f.competences ||= [];
      const i = f.competences.findIndex(x => sansAccentsMJ(String(x)).startsWith(sansAccentsMJ(c)));
      if (i >= 0) f.competences[i] = texte; else f.competences.push(texte);
    }
  }
}
// Après la montée de niveau (et la fiche renvoyée par le MJ), l'application recalcule ce qui suit des règles :
// - compétences et sauvegardes maîtrisées : modificateur + bonus de maîtrise du nouveau niveau (double pour une expertise) ;
// - un emplacement ou une utilisation de plus (2/3 → 3/4) s'ajoute aussi à ce qui reste, au lieu d'être perdu.
function ajusterApresNiveau(f, avant) {
  if (!avant) return;
  const bmA = bonusMaitrise(avant.niveau), bmN = bonusMaitrise(+f.niveau || 1);
  const caracSauv = Object.fromEntries(Object.entries(NOMS_CARACS).map(([k, v]) => [sansAccentsMJ(v), k]));
  const caracComp = Object.fromEntries(Object.entries(COMP_CARAC).map(([k, v]) => [sansAccentsMJ(k), v]));
  const recalculer = (anciennes, actuelles, table) => {
    const liste = [...(actuelles || [])];
    for (const ligne of anciennes) {
      const m = String(ligne).match(/^\s*(.+?)\s*([+\-−]\s*\d+)\s*(\(.*\))?\s*$/);
      if (!m) continue;
      const nom = m[1].trim(), c = table[sansAccentsMJ(nom)];
      if (!c || avant.caracs[c] == null || f.caracs?.[c] == null) continue;
      const part = parseInt(m[2].replace(/[−\s]/g, x => x === "−" ? "-" : ""), 10) - modificateur(avant.caracs[c]);
      const mult = part === bmA ? 1 : part === 2 * bmA ? 2 : 0;
      if (!mult) continue;
      const val = modificateur(f.caracs[c]) + mult * bmN, texte = `${nom} ${val >= 0 ? "+" : ""}${val}${m[3] ? ` ${m[3]}` : ""}`;
      const i = liste.findIndex(x => sansAccentsMJ(String(x)).startsWith(sansAccentsMJ(nom)));
      if (i >= 0) liste[i] = texte; else liste.push(texte);
    }
    return liste;
  };
  if (avant.competences.length) f.competences = recalculer(avant.competences, f.competences, caracComp);
  if (avant.sauvegardes.length) f.sauvegardes = recalculer(avant.sauvegardes, f.sauvegardes, caracSauv);
  // Emplacements : ceux qui restaient avant la montée, plus ceux que le niveau ajoute
  let max = null;
  try { max = emplacementsMax(f); } catch (e) {}
  if (max?.niveaux || max?.pacte) {
    const restants = {};
    for (const m of avant.emplacements.matchAll(/niv(?:eau|\.)?\s*(\d)\s*:\s*(\d+)/gi)) restants[+m[1]] = +m[2];
    const ancien = avant.empMax?.niveaux || [];
    const parties = (max.niveaux || []).map((n, i) => {
      const a = ancien[i] || 0, r = i + 1 in restants && a ? Math.min(n, restants[i + 1] + Math.max(0, n - a)) : n;
      return `niv. ${i + 1} : ${r}/${n}`;
    });
    // Emplacements de pacte (occultiste) : ceux qui restaient, plus ceux que le niveau ajoute
    if (max.pacte) {
      const rP = avant.emplacements.match(/pacte[^:]*:\s*(\d+)/i), aP = avant.empMax?.pacte?.nombre || 0;
      const r = rP && aP ? Math.min(max.pacte.nombre, +rP[1] + Math.max(0, max.pacte.nombre - aP)) : max.pacte.nombre;
      parties.push(`pacte (niv. ${max.pacte.niveau}) : ${r}/${max.pacte.nombre}`);
    }
    f.emplacements = parties.join(" · ");
  }
  // Ressources (Conduit divin 1/2 → 2/2 au niveau 6…) : l'utilisation gagnée est disponible
  for (const [k, r] of Object.entries(f.ressources || {})) {
    const a = avant.ressources[k];
    if (a && r && +r.max > +a.max) r.reste = Math.min(+r.max, (+a.reste || 0) + (+r.max - +a.max));
  }
}



// ---------- Commandes vocales ----------
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9,
                  dix: 10, onze: 11, douze: 12, vingt: 20, cent: 100 };

function normaliser(t) {
  t = t.toLowerCase().trim();
  for (const [mot, val] of Object.entries(NOMBRES)) t = t.replace(new RegExp(`(^|[^\\p{L}])${mot}(?=$|[^\\p{L}])`, "gu"), `$1${val}`);
  return t;
}

function interpreterDes(t) {
  if (!/(^|\s)(lance|lancer|jet|jette|roule|dé|dés)(\s|$)|\bd\d/.test(t)) return null;
  const m = t.match(/(\d*)\s*(?:d|dé|dés|de)\s*(\d+)\s*(?:(\+|plus|-|moins)\s*(\d+))?/);
  if (!m) return null;
  const nb = m[1] ? +m[1] : 1, faces = +m[2];
  let mod = m[4] ? +m[4] : 0;
  if (m[3] === "-" || m[3] === "moins") mod = -mod;
  if (![4, 6, 8, 10, 12, 20, 100].includes(faces) || nb < 1 || nb > 20) return null;
  return { nb, faces, mod };
}

function interpreterOption(t) {
  const m = t.match(/(?:option|choix|choisis|choisir|numéro)\s*(?:l'|la |le |n°)?\s*(?:option\s*)?([1-3])(?!\d)/);
  return m ? +m[1] : null;
}

function decouperOptionsChapitres(texte) {
  const opts = {}, re = /(?:#+\s*)?\**Option\s*([1-3])\**\s*:?\s*([\s\S]*?)(?=(?:#+\s*)?\**Option\s*[1-3]\b|$)/gi;
  let m;
  while ((m = re.exec(texte))) opts[+m[1]] = m[2].trim();
  return Object.keys(opts).length ? opts : { 1: texte, 2: texte, 3: texte };
}

// "Titre : …  Ambiance : …  [narrateur] … [/narrateur]  [PLAN] … [/PLAN]" → { titre, ambiance, description, plan }
function analyserOption(brut) {
  const plan = ((brut || "").match(/\[PLAN\]([\s\S]*?)(?:\[\/PLAN\]|$)/i) || [])[1]?.trim() || "";
  brut = (brut || "").replace(/\[PLAN\][\s\S]*?(?:\[\/PLAN\]|$)/i, "");
  return { ...analyserOptionTexte(brut), plan };
}
function analyserOptionTexte(brut) {
  const propre = t => (t || "").replace(/\[\/?[^\]]+\]/g, "").replace(/\*\*|__|^#+\s*/gm, "").trim();
  const titre = (brut.match(/Titre\s*\**\s*:\s*\**\s*([^\n]+)/i) || [])[1];
  const ambiance = (brut.match(/Ambiance\s*\**\s*:\s*\**\s*([^\n\[]+)/i) || [])[1];
  let description = (brut.match(/\[narrateur\]([\s\S]*?)\[\/narrateur\]/i) || [])[1];
  if (!description) description = brut.replace(/Titre\s*\**\s*:[^\n]*\n?/i, "").replace(/Ambiance\s*\**\s*:[^\n\[]*/i, "");
  // Apostrophe perdue en route (« L Ennemi Ultime », « L Île d Abbaye ») : on la remet
  const apostrophe = t => t.replace(/(^|[\s«(])([LlDd]) (?=[AEIOUYÉÈÊËÎÏÔÂÀHaeiouyéèêëîïôâàh])/g, "$1$2'");
  return { titre: apostrophe(propre(titre) || ""), ambiance: propre(ambiance) || "", description: propre(description) };
}

// ---------- Préparation d'une nouvelle campagne ----------
function descriptionGroupe(joueurs) {
  const j = joueurs || Partie.d.joueurs || [];
  if (!j.length) return "[GROUPE]\n(Nombre de joueurs non précisé : utilise les fiches de personnages.)";
  return `[GROUPE] ${j.length} joueur${j.length > 1 ? "s" : ""}, donc ${j.length} personnage${j.length > 1 ? "s" : ""} joueur${j.length > 1 ? "s" : ""} :\n` +
    j.map((d, i) => `- Joueur ${i + 1} : ${d}`).join("\n");
}

// Groupe utilisé pour la prochaine campagne (nouveaux personnages, ou ceux de la campagne en cours)
function joueursPreparation() {
  return Preparation.d.garderPersonnages ? (Partie.d.joueurs || []) : (Preparation.d.joueurs || []);
}

// Niveau actuel du groupe (1 pour un nouveau groupe)
function niveauGroupePreparation() {
  return Preparation.d.garderPersonnages ? Math.max(1, ...(Partie.d.fiches || []).map(f => +f.niveau || 1)) : 1;
}

// Aventures des livres chargés (intégrés ou importés), pour l'écran de choix
function aventuresDisponibles() {
  if (typeof Livre === "undefined") return [];
  return Livre.livres.map(l => ({ titre: l.titre, niveau: Livre.niveauDepart(l), chapitres: Livre.chapitres(l).length, aventures: Livre.aventures(l) }))
    .sort((x, y) => x.titre.localeCompare(y.titre));
}

// Prépare une aventure : celle d'un livre (choix.livre = titre du livre, une seule option ; choix.chapitre = une aventure d'une anthologie)
// ou trois aventures inventées par le MJ (sans livre)
async function genererChapitres(choix = {}) {
  const groupe = Preparation.d.garderPersonnages
    ? `${descriptionGroupe(Partie.d.joueurs)}\n[FICHES DES PERSONNAGES]\n${Partie.d.personnages}\n${souvenirsTexte({ souvenirs: [...(Partie.d.souvenirs || []), ...(Partie.d.titre ? [{ titre: Partie.d.titre, resume: Partie.d.finAventure?.resume || (Partie.d.chronique || "").slice(0, 600), terminee: !!Partie.d.trame?.terminee }] : [])] })}`
    : descriptionGroupe(Preparation.d.joueurs);
  const niveauGroupe = niveauGroupePreparation();
  const livre = choix.livre && typeof Livre !== "undefined" ? Livre.livres.find(l => l.titre === choix.livre) : null;
  if (choix.livre && !livre) throw new Error(`Le livre « ${choix.livre} » n'est plus chargé sur cet appareil.`);
  const cartes = MJ.CARTES_DISPONIBLES.join(", ");
  const formatOption = n => `### Option ${n}
Titre : (titre ${livre ? "de l'aventure, en français" : "accrocheur"})
Ambiance : (quelques mots)
[narrateur] Résumé de l'accroche en 4 à 6 phrases, sans dévoiler la suite. [/narrateur]
[PLAN]
But final : (ce que le groupe doit accomplir pour terminer l'aventure)
Méchant : (nom — qui il est, ce qu'il veut et pourquoi)
Étapes :
1. (nom de l'étape) — (lieu) — (ce qui s'y passe et ce que le groupe doit y obtenir ou y apprendre pour avancer) — carte : (nom exact d'une carte de la liste qui convient, sinon « aucune »)${livre ? " — livre : (titre EXACT, en anglais, de la section du livre qui décrit cette étape) — niveau : (niveau que les personnages doivent avoir en ARRIVANT à cette étape, d'après la progression prévue par le livre)" : ""}
2. …
(${choix.chapitre ? "4 à 7 étapes, une par grande partie de cette aventure, dans l'ordre" : livre ? "une étape par grand chapitre ou grand lieu du livre, dans l'ordre" : "4 à 6 étapes"} ; la dernière est la confrontation finale)
Secrets : (2 ou 3 vérités cachées que le groupe peut découvrir)
Rebondissements : (1 ou 2 retournements de situation prévus)
[/PLAN]`;
  let texte;
  if (livre) {
    const chap = choix.chapitre ? (Livre.aventures(livre) || []).find(a => a.titre === choix.chapitre) : null;
    const nivLivre = chap ? chap.niveau : Livre.niveauDepart(livre);
    const nomAventure = chap ? `${chap.titre.replace(/^(chapter \d+|spelljammer academy)\s*:\s*/i, "")} » (une des aventures du livre « ${livre.titre} »` : `${livre.titre} »`;
    texte = await demanderIA(`Tu es un Maître du Jeu de Donjons & Dragons. Le groupe a choisi de jouer l'aventure officielle « ${nomAventure}${chap ? ")" : ""}, tirée du livre du joueur.${chap ? " Le plan ne couvre QUE cette aventure, du début à sa conclusion : pas les autres aventures du livre." : ""}${choix.debut ? ` Le groupe a DÉJÀ joué le début : l'aventure REPREND à la partie « ${choix.debut} ». Le plan commence à cette partie (étape 1 = cette partie) et va jusqu'à la conclusion ; l'accroche résume en une phrase ce qui s'est passé avant, puis présente la situation à ce moment-là.` : ""}${Preparation.d.garderPersonnages && (Partie.d.souvenirs?.length || Partie.d.titre) ? " Le groupe a déjà vécu des aventures (voir plus bas) : si des PNJ ou des lieux reviennent, relie-les à ce qu'ils ont vécu." : ""}
Présente-la comme UNE seule option. Son titre et son accroche reprennent le vrai début de cette aventure (en français, avec tes propres mots), et son [PLAN] suit les vrais chapitres et lieux du livre, dans l'ordre. Pour chaque étape, indique « livre : » suivi du titre EXACT (en anglais) de la section du livre qui décrit cette étape.
${nivLivre !== niveauGroupe ? `Le livre est prévu pour des personnages de niveau ${nivLivre} ; le groupe est de niveau ${niveauGroupe} : adapte la difficulté des rencontres à son niveau.\n` : ""}
${groupe}

${chap ? `Présentation de l'aventure :
${Livre.resumeAventure(livre, chap.titre)}
Parties de l'aventure : ${Livre.partiesAventure(livre, chap.titre).join(" ; ")}` : `Présentation du livre :
${Livre.resume(livre)}
Chapitres du livre : ${Livre.chapitres(livre).join(" ; ")}`}
Cartes de combat reliées à ce livre : ${Livre.cartesDuLivre(livre).join(" ; ") || "(aucune)"}
${(() => { const av = Livre.avancement(livre, chap ? chap.titre : ""); return av.lignes.length || av.parties.length ? `Progression des personnages prévue par le livre (pour remplir « niveau : » de chaque étape) :\n${[...av.parties.map(x => `- en arrivant à « ${x.partie} » : niveau ${x.niveau}`), ...av.lignes.slice(0, 15).map(l => "- " + l.slice(0, 260))].join("\n")}${av.fin ? `\n- niveau à la fin : ${av.fin}` : ""}` : ""; })()}

FORMAT STRICT, sans gras ni astérisques :
${formatOption(1)}

Cartes de combat disponibles : ${cartes}`);
    const o = analyserOption(decouperOptionsChapitres(texte)[1] || texte);
    o.livre = livre.titre;
    o.chapitre = chap ? chap.titre : "";
    o.debut = choix.debut || "";
    o.plan = Livre.corrigerPlan(o.plan, livre, o.chapitre);
    o.titre ||= chap ? chap.titre : livre.titre;
    o.ambiance = `📖 D'après « ${livre.titre} »${o.ambiance ? " — " + o.ambiance : ""}`;
    Preparation.d.options = [o];
  } else {
    texte = await demanderIA(`${MJ.PROMPT_CHAPITRES}

${groupe}

Ce sont trois aventures INVENTÉES par toi (aucune ne vient d'un livre officiel), adaptées à ce groupe de niveau ${niveauGroupe}. Chaque option a une vraie histoire : sous l'accroche, écris son PLAN SECRET (que les joueurs ne verront jamais) dans un bloc [PLAN]. FORMAT STRICT pour chaque option, sans gras ni astérisques :
${formatOption(1)}
### Option 2
(même format)
### Option 3
(même format)

Cartes de combat disponibles : ${cartes}`);
    const brut = decouperOptionsChapitres(texte);
    Preparation.d.options = [1, 2, 3].map(k => analyserOption(brut[k] || ""));
  }
  Preparation.sauver();
  return { type: "choix", options: Preparation.d.options, segments: [], notifications: [] };
}

// Lance l'option choisie : une NOUVELLE campagne (l'ancienne reste dans la liste) qui commence au tout début.
async function lancerAventure(num) {
  const opt = Preparation.d.options?.[num - 1];
  if (!opt) throw new Error("Aucune proposition en attente : dis « nouvelle campagne ».");
  const garder = !!Preparation.d.garderPersonnages;
  // Même groupe : on garde la mémoire de l'aventure précédente (chronique à jour, résumé, PNJ et lieux connus)
  let souvenirs = [], carnet = { quetes: [], pnj: [], lieux: [] };
  if (garder) {
    if (toursNonResumes() > 0) await mettreAJourChronique().catch(e => console.warn("Chronique :", e));
    const a = Partie.d;
    souvenirs = [...(a.souvenirs || [])];
    if (a.titre && (a.chronique || a.finAventure?.resume))
      souvenirs.push({ titre: a.titre, livre: (a.trame?.chapitre || a.trame?.livre || "").replace(/^(chapter \d+|spelljammer academy)\s*:\s*/i, ""),
                       resume: a.finAventure?.resume || "", terminee: !!a.trame?.terminee, chronique: (a.chronique || "").slice(0, 1800) });
    souvenirs = souvenirs.slice(-6);
    carnet = { quetes: (a.carnet?.quetes || []).filter(q => !/accompli|termin|echou|échou|abandon/i.test(q.etat || "")),
               pnj: [...(a.carnet?.pnj || [])], lieux: [...(a.carnet?.lieux || [])] };
  }
  const groupe = garder
    ? { joueurs: Partie.d.joueurs || [], personnages: Partie.d.personnages, inventaire: Partie.d.inventaire }
    : { joueurs: Preparation.d.joueurs || [], personnages: "", inventaire: "" };
  // Fiches de départ : celles de l'assistant de création (le MJ les complète), ou celles de la campagne gardée
  if (garder) groupe.niveauxEnAttente = [...(Partie.d.niveauxEnAttente || [])];
  groupe.fiches = garder ? JSON.parse(JSON.stringify(Partie.d.fiches || []))
    : (Preparation.d.persos || []).filter(Boolean).map(c => ficheDepuisChoix(c));
  // Même groupe, nouvelle aventure : du temps a passé (repos, voyage) → chacun repart reposé
  // (l'aventure suivante commençait avec les PV et les emplacements de la fin de la précédente)
  if (garder) for (const f of groupe.fiches) {
    f.pv = f.pvMax ?? f.pv; f.pvTemp = 0; f.epuisement = 0; delete f.jetsMort; delete f.marque;
    f.etats = (f.etats || []).filter(e => !/^(rage|concentration|agripp|empoisonn|effray|charm|paralys|etourdi|étourdi|aveugl|assourdi|entrav|a terre|à terre|inconscient|stable|esquive|b[eé]ni|sanctuaire)/i.test(e));
    Object.values(f.ressources || {}).forEach(x => { if (x && x.max != null) x.reste = x.max; });
    const dv = String(f.desVie || "").match(/(\d+)\s*\/\s*(\d+)/);
    if (dv) f.desVie = f.desVie.replace(/^(\s*)\d+/, `$1${dv[2]}`);
    try { normaliserEmplacements(f, true); } catch { }
  }
  Partie.nouvelle({ titre: opt.titre || `Campagne du ${new Date().toLocaleDateString("fr-CA")}`, ...groupe, souvenirs, carnet,
    trame: opt.plan ? { plan: opt.plan, etape: 1, toursEtape: 0, livre: opt.livre || "", chapitre: opt.chapitre || "", debut: opt.debut || "" } : null });
  // Portraits encore en train d'être peints : ils rejoignent les fiches dès qu'ils sont prêts
  if (!garder && typeof Portraits !== "undefined") for (const c of (Preparation.d.persos || []).filter(Boolean)) {
    if (c.portrait || !c.nom) continue;
    Portraits.lancer(c).then(id => {
      const f = ficheParNom(Partie.d.fiches || [], c.nom);
      if (id && f && !f.portrait) { f.portrait = id; if (c.apparence && !f.apparence) f.apparence = c.apparence; Partie.sauver(); try { afficherGroupe(); } catch { } }
    }).catch(() => { });
  }
  Preparation.d = { joueurs: [], garderPersonnages: false, options: [], persos: [] }; Preparation.sauver();
  // Nouveau groupe : le magicien (et les autres lanceurs qui préparent) choisit ses sorts du jour dès le début (bouton 📖)
  if (!garder) Partie.d.preparationsEnAttente = (Partie.d.fiches || []).filter(f => infoPreparation(f) && f.sortsPrepares && (f.sorts || []).filter(x => !/tour de magie|toujours préparé/i.test(x)).length > f.sortsPrepares.length).map(f => f.nom);

  const consignesFiches = garder
    ? "Les fiches de personnages existantes restent valables : ne les recrée pas."
    : `Complète les fiches de TOUS les ${groupe.joueurs.length || ""} personnages joueurs (niveau 1, règles D&D 5e) et renvoie-les dans le bloc [FICHES] en JSON complet (modèle plus haut) : classe d'armure, jets de sauvegarde et compétences maîtrisés avec leur bonus, capacités, sorts et emplacements, inventaire et pièces d'or. Pour les personnages qui ont déjà une fiche de départ, garde EXACTEMENT tout ce qu'elle contient : caractéristiques, PV, classe d'armure, sauvegardes, compétences, langues, sous-classe, sorts, emplacements et équipement ont été choisis par le joueur selon les règles ; ajoute seulement les capacités de peuple et de classe du niveau 1 (vision dans le noir, Rage, Attaque sournoise, Style de combat…) et les maîtrises d'armes et d'armures. Crée entièrement les fiches des personnages décrits librement, selon les règles. Ces blocs ne sont pas lus à voix haute.`;
  const prompt = `${contexteJeu()}

[DÉBUT D'UNE NOUVELLE CAMPAGNE]
Le groupe a choisi ce chapitre :
Titre : ${opt.titre}
Ambiance : ${opt.ambiance}
Accroche : ${opt.description}${opt.plan ? "\n(Le plan secret de cette aventure est dans le bloc [TRAME SECRÈTE] plus haut : la première scène prépare l'étape 1.)" : ""}

Consignes pour cette toute première scène :
${opt.debut ? `- Le groupe a DÉJÀ joué le début de cette aventure : elle REPREND à la partie « ${opt.debut} » du livre. Résume en quelques phrases ce qui s'est passé avant (d'après le livre), puis pose la situation telle qu'elle est au début de cette partie.` : "- Commence l'aventure à son TOUT DÉBUT, comme le premier chapitre d'un livre : présente le monde et le lieu, la situation de départ, et comment et pourquoi les personnages se retrouvent ensemble, AVANT les événements de l'accroche. L'accroche ci-dessus est un résumé : ne la reprends pas en cours de route et ne saute aucune étape."}${garder && souvenirs.length ? "\n- Ce groupe a déjà vécu d'autres aventures (bloc [AVENTURES PRÉCÉDENTES]) : les personnages se connaissent ; fais le lien avec ce qu'ils ont vécu (PNJ qui les reconnaissent, réputation, conséquences)." : ""}
- Prends le temps de poser l'ambiance, sans résumer ni abréger.
- ${garder ? "Rappelle en une phrase où en est chaque personnage joueur (nom, ce qui le pousse dans cette nouvelle aventure)." : "Présente chaque personnage joueur par son nom en une ou deux phrases, d'après sa description et son passé."}
- Termine en rendant la main aux joueurs (« Que faites-vous ? »), sans lancer de combat ni de jet de dé.
- ${consignesFiches}`;
  return jouerTour(prompt, `Début de campagne : ${opt.titre || "option " + num}`);
}

const RE_FIN_AVENTURE = /(l'?aventure est (terminee|terminée|finie)|fin de l'?aventure|terminer l'?aventure|on termine l'?aventure)/;
const RE_PAS_FINI = /(l'?aventure n'?est pas (finie|terminee|terminée)|annule(r)? la fin|ce n'?est pas fini)/;
// Ces phrases sont des commandes de l'application (dés, répéter, nouvelle campagne…), pas des actions de personnage
function estCommandeSpeciale(commande) {
  const t = normaliser(commande);
  return /(répète|repete|répéter|encore une fois)/.test(t) || !!interpreterDes(t) || /nouvelle (campagne|aventure|partie)/.test(t) || RE_FIN_AVENTURE.test(t) || RE_PAS_FINI.test(t) ||
         (!!interpreterOption(t) && (Preparation.d.options || []).length > 0);
}
const formulerAction = (texte, auteur) => auteur ? `Action de ${auteur} : ${texte}` : `Action du groupe : ${texte}`;

async function traiterCommande(commande, auteur = null) {
  const t = normaliser(commande);

  if (/(répète|repete|répéter|encore une fois)/.test(t) && Partie.d.dernier) return { ...Partie.d.dernier, rejouer: true };

  const des = interpreterDes(t);
  if (des) {
    const lancers = Array.from({ length: des.nb }, () => 1 + Math.floor(Math.random() * des.faces));
    const total = lancers.reduce((a, b) => a + b, 0) + des.mod;
    const titre = `${des.nb}d${des.faces}${des.mod ? (des.mod > 0 ? "+" : "") + des.mod : ""}`;
    Partie.ajouterHistorique(`Jet de dés (Table): ${titre} = ${total}`); Partie.sauver();
    return { type: "des", titre, total, detail: `Dés : [${lancers.join(", ")}]${des.mod ? `, modificateur ${des.mod > 0 ? "+" : ""}${des.mod}` : ""}` };
  }

  // Fin de l'aventure à la demande, ou annulation d'une fin déclarée trop tôt
  if (RE_FIN_AVENTURE.test(t) && Partie.d.trame?.plan && !Partie.d.trame.terminee) return terminerAventureDemandee();
  if (RE_PAS_FINI.test(t) && annulerFinAventure())
    return jouerTour(`${contexteJeu(commande)}\n\n[DEMANDE DE LA TABLE] L'aventure n'était pas terminée : elle reprend là où elle en était (bloc [TRAME SECRÈTE]). Reprends le récit à la situation actuelle et rends la main aux joueurs.`, "L'aventure n'est pas terminée");

  // « Nouvelle aventure » : le même groupe, avec ses fiches, part dans une autre histoire ; « nouvelle campagne » : nouveau groupe
  if (/nouvelle aventure/.test(t)) return { type: "nouvelleAventure" };
  if (/nouvelle (campagne|partie)/.test(t)) return { type: "preparation" };

  const num = interpreterOption(t);
  if (num && (Preparation.d.options || []).length) return lancerAventure(num);

  noterVoyage(auteur ? `${auteur} : ${commande}` : commande); Grille.suivreActeur(Partie.d.voyage?.acteur);
  return jouerTour(`${contexteJeu(commande)}\n\n${formulerAction(commande, auteur)}`, auteur ? `${auteur} : ${commande}` : commande);
}

// Texte déjà formulé (résultats de jets, tour de table, montée de niveau…) ou action d'un personnage précis
async function actionDirecte(texte, auteur = undefined) {
  noterVoyage(auteur ? `${auteur} : ${texte}` : texte); Grille.suivreActeur(Partie.d.voyage?.acteur);
  const message = auteur === undefined ? texte : formulerAction(texte, auteur);
  return jouerTour(`${contexteJeu(texte)}\n\n${message}`, auteur ? `${auteur} : ${texte}` : texte);
}

// ---------- Test des clés (bouton des Réglages) ----------
async function testerCles() {
  const res = { gemini: null, eleven: null };
  try { await demanderIA("Réponds seulement : OK"); res.gemini = "ok"; }
  catch (e) { res.gemini = e.message; }
  if (Son.audio().narration !== "elevenlabs") { res.eleven = "non utilisée"; return res; }
  try {
    const audio = await syntheseVocale("Les clés fonctionnent. Que l'aventure commence.", MJ.VOIX_DEFAUT);
    res.eleven = "ok";
    try { const ctx = Son.contexte(); const b = await ctx.decodeAudioData(audio); Son.lireBuffers([b]); } catch {}
  } catch (e) { res.eleven = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? "Service ElevenLabs injoignable depuis cet appareil" : e.message; }
  return res;
}
