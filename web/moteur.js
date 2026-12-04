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
  lire(id) { try { return Object.assign(this.vide(), JSON.parse(localStorage.getItem("dnd_campagne_" + id) || "null")); } catch { return null; } },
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
    const ecrire = () => localStorage.setItem("dnd_campagne_" + id, JSON.stringify(d));
    try { ecrire(); }
    catch {
      // Stockage plein : on raccourcit l'historique et on réessaie.
      d.historique = d.historique.split("\n").slice(-400).join("\n");
      try { ecrire(); } catch {}
    }
    const liste = this.index().filter(c => c.id !== id);
    liste.unshift({ id, titre: d.titre || "Campagne sans titre", majLe: d.majLe, groupe: nomsGroupe(d) });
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
    const json = JSON.stringify(this.d, null, 2);
    const nom = `dnd_${this.nomFichier()}_${new Date().toISOString().slice(0, 10)}.json`;
    // Dans l'application Google TV, c'est l'appli qui enregistre le fichier (dossier Téléchargements)
    if (window.AndroidApp?.exporter) { window.AndroidApp.exporter(json, nom); return; }
    const blob = new Blob([json], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nom;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  // Une sauvegarde importée devient une nouvelle campagne (elle n'écrase rien)
  async importer(fichier) {
    const d = JSON.parse(await fichier.text());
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
async function demanderIA(prompt) {
  const r = Reglages.lire();
  const modele = r.modele || MJ.GEMINI_MODEL_DEFAUT;
  const rep = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": r.gemini },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
  });
  if (!rep.ok) {
    const detail = (await rep.text()).slice(0, 300);
    if ([400, 401, 403].includes(rep.status) && /key|auth|credential/i.test(detail))
      throw new Error("Clé Gemini refusée. Ouvre les Réglages et vérifie-la (attention aux 0 et aux O).");
    if (rep.status === 404) throw new Error(`Modèle Gemini « ${modele} » introuvable. Vérifie son nom dans les Réglages.`);
    if (rep.status === 429) throw new Error("Quota Gemini dépassé pour le moment. Réessaie dans une minute.");
    throw new Error(`Gemini ${rep.status} : ${detail.slice(0, 150)}`);
  }
  const json = await rep.json();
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

async function syntheseVocale(texte, voiceId, essai = 0) {
  const cle = await empreinte(`${voiceId}_${texte}`);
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
    body: JSON.stringify({ text: texte, model_id: "eleven_multilingual_v2" }),
  });
  if (!rep.ok) {
    let detail = {};
    try { const j = await rep.json(); detail = typeof j.detail === "object" ? j.detail : { message: String(j.detail || "") }; } catch {}
    const code = `${detail.status || ""} ${detail.message || ""}`;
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
const MUSIQUE_MENU = "ambiance_base.mp3";   // musique des menus et de la préparation (dossier assets/ambiances)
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
  changerAmbiance(nomCarte) { return this.fond(MJ.AMBIANCES_CONFIG[nomCarte] || MJ.AMBIANCE_DEFAUT, 0.15); },
  musiqueMenu() { if (!this.audio().menu) { this.arreterFond(); return; } return this.fond(MUSIQUE_MENU, 0.4); },
  // Coupe la musique pendant qu'on parle dans la manette
  sourdine(active) {
    this.enSourdine = active;
    this.appliquerFond(active ? 0.08 : 0.8);
  },
  arreterVoix() {
    this.jeton++;                       // annule une scène encore en préparation
    clearTimeout(this.minuterie);
    this.minuteries.forEach(clearTimeout); this.minuteries = [];
    this.sources.forEach(s => { try { s.stop(); } catch {} });
    this.sources = [];
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    this.attenuer(false);
  },
  // segments : [{role, texte}] ; surSegment(i) est appelé quand le segment i commence (-1 à la fin)
  // → { mode: "elevenlabs" | "mixte" | "navigateur" | "annule", erreur? }
  async jouerScene(segments, nomCarte, nomSfx, surSegment = () => {}) {
    this.arreterVoix();
    const jeton = this.jeton, ctx = this.contexte();
    this.changerAmbiance(nomCarte);
    this.effet(nomSfx);
    const aLire = segments.map((s, i) => ({ ...s, i })).filter(s => !["etat_groupe", "conseil_mj"].includes(s.role) && nettoyerPourVoix(s.texte));
    // Réglages > Audio : narration coupée, ou voix de l'appareil au lieu d'ElevenLabs
    const narration = this.audio().narration;
    if (narration === "aucune" || !aLire.length) { this.derniere = { segments: aLire, nomSfx, buffers: null, surSegment, muet: true }; surSegment(-1); return { mode: "aucune" }; }
    if (narration === "appareil") {
      this.derniere = { segments: aLire, nomSfx, buffers: null, surSegment };
      this.voixNavigateur(aLire, true, surSegment);
      return { mode: "navigateur" };
    }
    this.attenuer(true);
    const buffers = [];
    let t = ctx.currentTime + 0.1;
    for (let k = 0; k < aLire.length; k++) {
      const texte = nettoyerPourVoix(aLire[k].texte);
      const voix = MJ.VOIX_CONFIG[aLire[k].role] || MJ.VOIX_DEFAUT;
      let audio = null, erreur = null;
      try { audio = await syntheseVocale(texte, voix); }
      catch (e) {
        erreur = e;
        if (e.voixIntrouvable && voix !== MJ.VOIX_DEFAUT) {   // voix du personnage indisponible → voix du narrateur
          try { audio = await syntheseVocale(texte, MJ.VOIX_DEFAUT); erreur = null; } catch (e2) { erreur = e2; }
        }
      }
      if (jeton !== this.jeton) return { mode: "annule" };
      if (erreur) {
        // On finit la scène avec la voix du navigateur, après ce qui est déjà en lecture
        const reste = aLire.slice(k);
        this.minuterie = setTimeout(() => { if (jeton === this.jeton) this.voixNavigateur(reste, false, surSegment); },
                                    Math.max(0, (t - ctx.currentTime) * 1000));
        this.derniere = { segments: aLire, nomSfx, buffers: null, surSegment };
        return { mode: buffers.length ? "mixte" : "navigateur", erreur: erreur.message };
      }
      const b = await ctx.decodeAudioData(audio);
      if (jeton !== this.jeton) return { mode: "annule" };
      buffers.push({ b, i: aLire[k].i });
      t = Math.max(t, ctx.currentTime + 0.05);
      t = this.planifier(b, aLire[k].i, t, surSegment, k === aLire.length - 1);
    }
    this.derniere = { segments: aLire, nomSfx, buffers, surSegment };
    return { mode: "elevenlabs" };
  },
  // Programme un extrait à l'instant t et prévient l'affichage quand il commence ; renvoie l'instant suivant
  planifier(b, indice, t, surSegment, dernier) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = b; src.connect(this.sortieVoix()); src.start(t);
    this.sources.push(src);
    this.minuteries.push(setTimeout(() => surSegment(indice), Math.max(0, (t - ctx.currentTime) * 1000)));
    if (dernier) this.minuteries.push(setTimeout(() => { this.attenuer(false); surSegment(-1); }, Math.max(0, (t + b.duration - ctx.currentTime) * 1000)));
    return t + b.duration + 0.25;
  },
  minuteries: [],
  lireBuffers(buffers, surSegment = () => {}) {
    const ctx = this.contexte();
    let t = ctx.currentTime + 0.1;
    buffers.forEach((x, k) => { t = this.planifier(x.b, x.i, t, surSegment, k === buffers.length - 1); });
  },
  async effet(nomSfx) {
    const fichier = nomSfx && MJ.SFX_CONTEXTUELS[nomSfx], niveau = this.audio().effets;
    if (!fichier || !niveau) return;
    try {
      const ctx = this.contexte(), buf = await this.fichier(`assets/sons/${fichier}`);
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buf; gain.gain.value = 0.6 * niveau; src.connect(gain).connect(ctx.destination); src.start();
      this.sources.push(src);
    } catch (e) { console.warn(e); }
  },
  voixNavigateur(segments, annulerAvant = true, surSegment = () => {}) {
    if (!("speechSynthesis" in window)) return;
    if (annulerAvant) speechSynthesis.cancel();
    if (!segments.length) return;
    this.attenuer(true);
    const volume = this.audio().voix;
    segments.forEach((s, k) => {
      const u = new SpeechSynthesisUtterance(nettoyerPourVoix(s.texte));
      u.volume = volume;
      u.lang = "fr-FR"; u.pitch = s.role === "narrateur" ? 0.9 : 1.1;
      u.onstart = () => surSegment(s.i ?? k);
      if (k === segments.length - 1) u.onend = () => { this.attenuer(false); surSegment(-1); };
      speechSynthesis.speak(u);
    });
  },
  rejouer(surSegment) {
    if (!this.derniere) return;
    this.arreterVoix();
    const cb = surSegment || this.derniere.surSegment || (() => {});
    if (this.audio().narration === "aucune") { cb(-1); this.effet(this.derniere.nomSfx); return; }
    if (this.derniere.buffers && this.audio().narration === "elevenlabs") { this.attenuer(true); this.lireBuffers(this.derniere.buffers, cb); } else this.voixNavigateur(this.derniere.segments, true, cb);
    this.effet(this.derniere.nomSfx);
  },
};

function nettoyerPourVoix(t) { return t.replace(/\[\/?[^\]]+\]|[*_«»"]/g, "").trim(); }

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
  async dessiner(canvas, nom, positions, fiches = [...(Partie.d?.fiches || []), ...(Partie.d?.ennemis || [])]) {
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
function decouperSegments(texte) {
  const segments = [], re = /\[([\p{L}_]+)\]([\s\S]*?)\[\/\1\]/gu;
  let dernier = 0, m;
  const libre = t => { t = t.replace(/\[\/?[^\]]+\]/g, "").trim(); if (t) segments.push({ role: "narrateur", texte: t }); };
  while ((m = re.exec(texte))) {
    libre(texte.slice(dernier, m.index));
    const t = m[2].replace(/\[\/?[^\]]+\]/g, "").trim();
    if (t) segments.push({ role: m[1].toLowerCase(), texte: t });
    dernier = re.lastIndex;
  }
  libre(texte.slice(dernier));
  return segments;
}

// Blocs d'aide de jeu : [SUGGESTIONS], [TOUR], [INITIATIVE], [JET] (affichés à l'écran, jamais lus)
function extraireAides(texte) {
  const aides = { suggestions: [], tour: "", initiative: [], jets: [] };
  const bloc = nom => new RegExp(`\\[${nom}\\]([\\s\\S]*?)\\[\\/${nom}\\]`, "gi");
  texte = texte.replace(bloc("SUGGESTIONS"), (_, c) => {
    aides.suggestions = c.split("\n").map(l => l.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, "").replace(/\*\*/g, "").trim()).filter(Boolean).slice(0, 3);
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
  if (des.length && !(des.length === 1 && des[0].f === 20 && des[0].n === 1)) {
    let total = 0; const morceaux = [];
    termes.forEach(t => {
      if (!t.f) { total += t.valeur; return; }
      const n = doubler ? t.n * 2 : t.n, tirage = de(n, t.f);
      total += t.signe * tirage.reduce((a, b) => a + b, 0);
      morceaux.push(`${t.signe < 0 ? "−" : ""}${n}d${t.f} [${tirage.join(", ")}]`);
    });
    const mod = termes.filter(t => !t.f).reduce((a, t) => a + t.valeur, 0);
    return { total: Math.max(0, total), naturel: null, doubler,
      detail: `${morceaux.join(" + ")}${mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : ""}${doubler ? " (coup critique : dés doublés)" : ""}` };
  }
  const mod = termes.filter(t => !t.f).reduce((a, t) => a + t.valeur, 0);
  const tirages = de(avantage ? 2 : 1, 20);
  const d20 = avantage > 0 ? Math.max(...tirages) : avantage < 0 ? Math.min(...tirages) : tirages[0];
  const total = d20 + mod;
  const detail = `d20${avantage ? ` (${tirages.join(" et ")}, ${avantage > 0 ? "avantage" : "désavantage"})` : ""} = ${d20}, ${mod >= 0 ? "+" : ""}${mod}`;
  return { total, detail, naturel: d20 === 20 ? 20 : d20 === 1 ? 1 : null };
}

function lireJSON(texte) {
  const t = (texte || "").replace(/```(?:json)?/gi, "");
  const debut = Math.min(...["[", "{"].map(c => t.indexOf(c)).filter(i => i >= 0));
  const fin = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (!isFinite(debut) || fin < debut) return null;
  try { return JSON.parse(t.slice(debut, fin + 1)); } catch { return null; }
}

// Met à jour fiches, PV, montées de niveau et carnet à partir des blocs cachés du MJ
let resultatsCombat = [], jetsCombat = [], fougueCeTour = new Set();
function extraireSuivi(texte, notifications) {
  const d = Partie.d;
  const bloc = nom => new RegExp(`\\[${nom}\\]([\\s\\S]*?)\\[\\/${nom}\\]`, "gi");
  texte = texte.replace(bloc("FICHES"), (_, c) => {
    let liste = lireJSON(c);
    if (liste && !Array.isArray(liste)) liste = [liste];
    if (Array.isArray(liste) && liste.length) {
      // PV, niveau, ressources, jets contre la mort… : l'application les tient elle-même (blocs [DEGATS], [SOINS], [RESSOURCE]…)
      const PROTEGES = ["pv", "pvMax", "pvTemp", "jetsMort", "ressources", "desVie", "epuisement", "niveau", "xp", "classes", "ca", "initiative", "emplacements", "sortsPrepares"];
      const recues = liste.filter(f => f && f.nom).map(f => {
        const ancienne = ficheParNom(d.fiches, f.nom);
        const nouvelle = { ...f };
        if (ancienne) PROTEGES.forEach(k => { if (k in ancienne) delete nouvelle[k]; });
        return Object.assign({}, ancienne || {}, nouvelle);
      });
      // Un personnage oublié dans la mise à jour garde sa fiche précédente
      d.fiches = [...recues, ...d.fiches.filter(a => !ficheParNom(recues, a.nom))];
      notifications.push("📜 Fiches des personnages mises à jour");
    }
    return "";
  });
  texte = texte.replace(bloc("PV"), (_, c) => {
    for (const m of c.matchAll(/([^;,\n|]+?)\s*[:=]?\s*(-?\d+)\s*\/\s*(\d+)/g)) {
      const nom = m[1].trim();
      let f = ficheParNom(d.fiches, nom);
      if (!f) { f = { nom }; d.fiches.push(f); }
      f.pv = Math.max(0, +m[2]); f.pvMax = +m[3];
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
      if (!long) { if (classesDeFiche(f).some(x => x.id === "occultiste")) { const p = f.emplacements; f.emplacements = String(p || "").replace(/pacte[^·]*$/i, ""); normaliserEmplacements(f); } continue; }
      // Repos long : il faut au moins 1 PV au début du repos
      if ((f.pv ?? 0) <= 0) { notifications.push(`🌙 ${f.nom} n'avait pas 1 PV : pas de bénéfice du repos long`); continue; }
      f.pv = f.pvMax; f.pvTemp = 0;
      const dv = String(f.desVie || "").match(/(\d+)\s*\/\s*(\d+)/);
      if (dv) f.desVie = f.desVie.replace(/^(\s*)\d+/, `$1${Math.min(+dv[2], +dv[1] + Math.max(1, Math.floor(+dv[2] / 2)))}`);
      if (f.epuisement > 0) f.epuisement--;
      normaliserEmplacements(f, true);
    }
    if (long) {
      d.preparationsEnAttente = d.fiches.filter(f => infoPreparation(f) && (f.pv ?? 0) > 0).map(f => f.nom);
      notifications.push("🌙 Repos long : PV, dés de vie (moitié), emplacements et capacités récupérés ; épuisement −1");
    } else notifications.push("☕ Repos court : capacités « par repos court » récupérées ; dépensez des dés de vie pour vous soigner");
    return "";
  });
  // Combat : apparition des ennemis, dégâts, sauvegardes, attaques, fin du combat
  texte = texte.replace(bloc("ENNEMIS"), (_, c) => {
    const inconnus = Combat.ajouter(c, notifications);
    if (inconnus.length) {
      // Pas de renvoi immédiat : la remarque part avec le prochain message au MJ
      d.listeMonstres = true;
      d.noteMJ = `Créatures sans profil connu, non ajoutées : ${inconnus.join(", ")}. Utilise le nom exact d'un monstre du SRD (français) ou d'un profil officiel (nom anglais, voir [MONSTRES OFFICIELS]) ; sinon, le profil le plus proche, sous la forme [ENNEMIS] Nom (Profil) [/ENNEMIS].`;
      notifications.push(`⚠️ Profil inconnu : ${inconnus.join(", ")} (le MJ va choisir un profil proche)`);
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
      const r = Combat.degats(qui, parseInt(n, 10) || 0, type, /magique/i.test(magie || ""));
      if (r) notifications.push(`💥 ${r.texte}`);
    }
    return "";
  });
  texte = texte.replace(bloc("SOINS"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, n] = ligne.split("|").map(x => (x || "").trim());
      const pj = ficheParNom(d.fiches, qui || ""), e = !pj && Combat.trouver(qui || "");
      if (pj) notifications.push(`💚 ${Combat.soinsPJ(pj, parseInt(n, 10) || 0)}`);
      else if (e) { e.pv = Math.min(e.pvMax, e.pv + (parseInt(n, 10) || 0)); notifications.push(`💚 ${e.nom} se soigne`); }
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
      const cible = ficheParNom(d.fiches, qui || "") || Combat.trouver(qui || "");
      if (!cible) continue;
      for (let ch of changements.join(",").split(",").map(x => x.trim()).filter(Boolean)) {
        const retirer = ch.startsWith("-") || /^(fin|plus)\b/i.test(ch);
        ch = ch.replace(/^[+-]\s*/, "").replace(/^(fin|plus)\s+(de\s+)?/i, "");
        const cle = sansAccentsMJ(ch).split(" (")[0];
        cible.etats = (cible.etats || []).filter(e => sansAccentsMJ(e).split(" (")[0] !== cle);
        if (!retirer) cible.etats.push(ch.charAt(0).toUpperCase() + ch.slice(1));
        notifications.push(`${retirer ? "✅" : "⚠️"} ${cible.nom} : ${retirer ? "n'est plus" : "est"} ${ch.toLowerCase()}`);
      }
    }
    return "";
  });
  // [RESSOURCE] Varga | Rage [| 1] [/RESSOURCE] ; nombre négatif = récupérer
  texte = texte.replace(bloc("RESSOURCE"), (_, c) => {
    for (const ligne of c.split(/[;\n]+/)) {
      const [qui, nom, n, cible] = ligne.split("|").map(x => (x || "").trim());
      const pj = ficheParNom(d.fiches, qui || "");
      if (!pj || !nom) continue;
      verifierFiches();
      // « | Varga » sans nombre : la cible est dans le 3e champ
      const nombre = n && /^-?\d+$/.test(n) ? parseInt(n, 10) : 1, qui2 = n && !/^-?\d+$/.test(n) ? n : cible;
      const r = Combat.utiliserRessource(pj, nom, nombre, qui2);
      if (r.ok && /fougue/i.test(nom)) fougueCeTour.add(sansAccentsMJ(pj.nom));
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
  texte = texte.replace(/\[(PORTE|DECOUVERTE|LUMIERE|DESAMORCE)\][\s\S]*?\[\/\1\]/gi, "");   // déjà lus par la grille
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

  texte = texte.replace(/\[(JS|ATTAQUE|CAPACITE|SORT)\]([\s\S]*?)\[\/\1\]/gi, (_, quoi, c) => {
    const q = quoi.toUpperCase();
    if (q === "SORT") { const r = Combat.lancerSort(c); resultatsCombat.push(r.texte); (r.jets || []).forEach(j => jetsCombat.push(j)); return ""; }
    if (q === "JS") { Combat.sauvegardes(c).forEach(x => resultatsCombat.push(x.texte)); return ""; }
    if (q === "ATTAQUE" && !Options.monstresAuto()) return "";
    const r = q === "ATTAQUE" ? Combat.attaque(c) : Combat.capacite(c);
    resultatsCombat.push(r.texte); (r.jets || []).forEach(j => jetsCombat.push(j));
    return "";
  });
  texte = texte.replace(bloc("FIN_COMBAT"), () => {
    const vaincus = Combat.ennemis().filter(e => e.pv <= 0);
    if (Options.xp() && vaincus.length && d.fiches.length) {
      const px = vaincus.reduce((a, e) => a + (Combat.modele(e.modele)?.px || 0), 0), part = Math.floor(px / d.fiches.length);
      d.fiches.forEach(f => f.xp = (+f.xp || 0) + part);
      if (part) notifications.push(`✨ Ennemis vaincus : chacun gagne ${part} PX`);
    }
    d.ennemis = [];
    return "";
  });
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
    if (d.trame && n > 0 && n !== d.trame.etape) { d.trame.etape = n; notifications.push("📜 L'histoire avance…"); }
    return "";
  });
  texte = texte.replace(bloc("PNJ"), (_, c) => { const [nom, desc] = c.split("|").map(x => (x || "").trim()); if (nom) fusion(d.carnet.pnj, nom, { desc: desc || "" }); return ""; });
  texte = texte.replace(bloc("LIEU"), (_, c) => { const [nom, desc] = c.split("|").map(x => (x || "").trim()); if (nom) fusion(d.carnet.lieux, nom, { desc: desc || "" }); return ""; });
  return texte;
}

// Bloc [CARTE: nom.jpg] suivi des positions, une ligne par pion :
// « - Nom: x=20, y=80, type=pj » ou, de préférence, par des mots que l'application convertit en case :
// « - Nom: zone=A14 » · « contact=Gobelin 2 » · « vers=Gobelin 2, m=6 » · « porte=Porte 3 » · « escalier=… » · « objet=… » · « reste »
function lirePositions(texte) {
  const bloc = texte.match(/\[?CARTE[:\s]+([a-zA-Z0-9_.-]+)\]?([\s\S]*)/i);
  const positions = [];
  if (!bloc) return { bloc: false, nomCarte: Partie.d?.dernier?.nomCarte || MJ.CARTES_DISPONIBLES[0], positions, index: texte.length };
  let nomCarte = bloc[1].trim();
  if (!MJ.CARTES_DISPONIBLES.includes(nomCarte)) nomCarte = MJ.CARTES_DISPONIBLES.includes(Partie.d?.dernier?.nomCarte) ? Partie.d.dernier.nomCarte : MJ.CARTES_DISPONIBLES[0];
  const CLES = ["zone", "salle", "contact", "vers", "m", "porte", "escalier", "passage", "objet"];
  for (const ligne of bloc[2].split("\n")) {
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

function analyserReponse(brute) {
  const sfx = (brute.match(/\[SFX:\s*([a-zA-Z0-9_-]+)\]/i) || [])[1]?.toLowerCase() || null;
  const notifications = [];
  resultatsCombat = []; jetsCombat = []; fougueCeTour = new Set();
  // Grille : positions en mètres, déplacements limités à la vitesse, attaques d'opportunité (avant les attaques de cette réponse)
  const tourDe = (brute.match(/\[TOUR\]([\s\S]*?)\[\/TOUR\]/i) || [])[1]?.trim() || "";
  const ordre = Combat.ordreInitiative();
  const premierPJ = ordre?.find(x => ficheParNom(Partie.d.fiches || [], x.nom))?.nom;
  if (premierPJ && tourDe && ficheParNom([{ nom: premierPJ }], tourDe) && !ficheParNom([{ nom: premierPJ }], Partie.d.dernier?.aides?.tour || "")) Grille.nouveauRound();
  const lu = lirePositions(brute), notesGrille = [];
  Grille.blocsLieux(brute, lu.bloc ? lu.nomCarte : Partie.d.dernier?.nomCarte, notifications);
  const etages = [];
  const grille = lu.bloc ? Grille.deplacer(lu.nomCarte, lu.positions, brute.slice(0, lu.index), tourDe, notesGrille, etages) : null;
  for (const n of etages) notifications.push(`🪜 ${n}`);
  // Groupe sur plusieurs étages : l'écran montre l'étage du personnage dont c'est le tour
  const bascule = Grille.suivreTour(tourDe, notifications);
  if (grille) {
    resultatsCombat.push(...grille.attaques); jetsCombat.push(...grille.jets);
    for (const n of notesGrille) notifications.push(`📏 ${n}`);
    if (notesGrille.length) Partie.d.noteMJ = [Partie.d.noteMJ, ...notesGrille.map(n => n + " (l'application a corrigé sa position sur la carte)")].filter(Boolean).join(" ");
  }
  const { texte: sansAides, aides } = extraireAides(extraireSuivi(brute, notifications));
  // Attaque supplémentaire : pas plus d'attaques qu'autorisé (+1 pour une attaque d'action bonus ; Fougue double l'action)
  const parPerso = {};
  aides.jets = aides.jets.filter(j => {
    if (typeJet(j.nom) !== "attaque" || /sort/i.test(j.nom)) return true;
    const f = ficheParNom(Partie.d.fiches || [], j.perso); if (!f) return true;
    const k = sansAccentsMJ(f.nom), max = attaquesParAction(f) * (fougueCeTour.has(k) ? 2 : 1) + 1;
    parPerso[k] = (parPerso[k] || 0) + 1;
    if (parPerso[k] > max) { Partie.d.noteMJ = `${f.nom} ne peut faire que ${attaquesParAction(f)} attaque(s) par action Attaquer (+1 avec une action bonus) : jets d'attaque en trop retirés.`; return false; }
    return true;
  });
  // Sauvegardes créées par l'application (souffle, poison, mise à terre…) : boutons 🎲 pour les joueurs
  aides.jets.push(...jetsCombat);
  let texte = sansAides.replace(/\[SFX:.*?\]/gi, "").trim();

  const majFiche = texte.match(/\[MAJ_FICHE\]([\s\S]*?)\[\/MAJ_FICHE\]/i);
  if (majFiche && Partie.d.fiches?.length) { texte = texte.replace(majFiche[0], "").trim(); }
  else if (majFiche) { Partie.d.personnages = majFiche[1].trim() + "\n"; notifications.push("📈 Fiches de personnages mises à jour"); texte = texte.replace(majFiche[0], "").trim(); }
  const majInv = texte.match(/\[MAJ_INVENTAIRE\]([\s\S]*?)\[\/MAJ_INVENTAIRE\]/i);
  if (majInv && Partie.d.fiches?.length) { texte = texte.replace(majInv[0], "").trim(); }
  else if (majInv) { Partie.d.inventaire = majInv[1].trim() + "\n"; notifications.push("🎒 Inventaire actualisé"); texte = texte.replace(majInv[0], "").trim(); }

  const etat = texte.match(/ETAT_COMBAT\s*:\s*([\s\S]*?)(?=\[|$)/i);
  if (etat) { Partie.d.etatCombat = etat[1].trim(); texte = texte.replace(etat[0], "").trim(); }

  const carteLue = lirePositions(texte);
  // Sans bloc [CARTE], la carte et les pions restent où ils étaient
  const nomCarte = bascule ? Grille.carte().nom : grille?.nomCarte || (carteLue.bloc ? carteLue.nomCarte : Partie.d.dernier?.nomCarte || carteLue.nomCarte);
  const positions = bascule ? Grille.carte().positions : grille ? grille.positions : carteLue.bloc ? carteLue.positions : (Partie.d.dernier?.positions || []);
  if (carteLue.bloc) texte = texte.slice(0, carteLue.index).trim();
  return { segments: decouperSegments(texte), nomCarte, positions, sfx, notifications, aides, resultatsCombat: resultatsCombat.slice(), attendJets: aides.jets.length > 0 };
}

// ---------- Prompts ----------
// Plan secret de la campagne (choisi avec l'option) : le MJ sait vers où va l'histoire, sans jamais forcer les joueurs
function trameTexte() {
  const t = Partie.d.trame;
  if (!t?.plan) return "";
  const etape = (t.plan.split("\n").find(l => new RegExp(`^\\s*${t.etape}[.)]\\s`).test(l)) || "").trim();
  const livre = t.livre && typeof Livre !== "undefined" ? Livre.contexteEtape(t) : "";
  return `
[TRAME SECRÈTE DE LA CAMPAGNE — ne la révèle JAMAIS aux joueurs]${t.livre ? `\nAventure officielle : « ${t.livre} »` : ""}
${t.plan}
Étape en cours : ${t.etape}${etape ? ` — ${etape.replace(/^\s*\d+[.)]\s*/, "")}` : ""}
Comment t'en servir :
- Les joueurs restent libres. Ne les force jamais : fais avancer l'histoire vers l'étape en cours à travers le monde (PNJ, rumeurs, indices, événements, menaces du méchant), en réagissant à ce qu'ils font.
- S'ils s'écartent de l'intrigue, joue le jeu, puis ramène-la doucement vers eux (un messager, une trace, une conséquence des actions du méchant).
- Tu peux adapter les étapes à leurs choix (ordre, lieux, alliés, façon de réussir), mais garde le but final, le méchant et ses motivations.
- Dévoile les secrets et rebondissements seulement quand les joueurs les découvrent ou au moment prévu.
- Quand le groupe termine l'étape en cours, ajoute [ETAPE] numéro de l'étape suivante [/ETAPE] (bloc invisible). Quand il arrive dans le lieu d'une étape, utilise la carte indiquée si elle convient.
${livre ? livre + "\n" : ""}`;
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
4. FICHES ET INVENTAIRE : chaque personnage a sa fiche en JSON (inventaire et pièces d'or compris). Mets-les à jour UNIQUEMENT avec les blocs [FICHES] et [PV] décrits plus bas. N'utilise jamais d'autre format (pas de [MAJ_FICHE] ni de [MAJ_INVENTAIRE]).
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
- Autres dégâts (sort à sauvegarde, chute, piège…), aux ennemis comme aux personnages joueurs : [DEGATS] Gobelin 1 | 8 | feu ; Varga | 5 | contondants [/DEGATS]. Soins : [SOINS] Lorien | 7 [/SOINS]. PV temporaires : [PVTEMP] Varga | 8 [/PVTEMP]. N'utilise plus [PV] que pour corriger une erreur : l'application gère les PV temporaires, les résistances, l'inconscience et les jets contre la mort.
- États (à terre, aveuglé, empoisonné, entravé, paralysé, étourdi, inconscient, invisible, effrayé, agrippé, charmé…) : [ETAT] Varga | +À terre ; Gobelin 2 | -Aveuglé [/ETAT]. L'application en tire l'avantage, le désavantage, les échecs automatiques et les coups critiques automatiques : n'écris pas toi-même « avec avantage » quand il vient d'un état.
- Ressources de classe (Rage, Second souffle, Fougue, points de ki, Imposition des mains, Inspiration bardique, Canalisation divine, Forme sauvage, points de sorcellerie, Souffle draconique…) : à chaque utilisation, [RESSOURCE] Varga | Rage [/RESSOURCE] (avec « | 5 » pour 5 points). L'application refuse si la ressource est épuisée ; les restants sont dans "ressources" des fiches.
- Épuisement : [EPUISEMENT] Varga | 1 [/EPUISEMENT] (−1 pour en retirer).
- LIEUX (cartes dont l'application connaît la disposition) : le bloc [LIEUX] te dit ce que le groupe voit (portes, objets, terrain) et ce qui est CACHÉ. Les murs, les portes verrouillées, le vide et les dénivelés bloquent les déplacements ; l'application fait contourner les obstacles, compte le terrain difficile double, ouvre les portes non verrouillées au passage, déclenche les pièges et applique les chutes. Une porte change d'état avec [PORTE] Porte 2 | ouverte [/PORTE] (ou fermée, verrouillée ; écris-le AVANT de déplacer le pion qui passe). Un objet ou une porte secrète trouvé : [DECOUVERTE] Coffre piégé [/DECOUVERTE]. Un piège désamorcé : [DESAMORCE] Fosse [/DESAMORCE]. Pour la nuit ou une torche éteinte : [LUMIERE] sombre [/LUMIERE] (ou jour). Un combattant hors de vue du groupe n'est pas visible : ne le décris pas. Les attaques et les sorts exigent une ligne de vue ; un obstacle bas entre l'attaquant et la cible donne un demi-abri (+2 CA).
- CAPACITÉS DE CLASSE appliquées par l'application : Second souffle ([RESSOURCE] Varga | Second souffle) soigne 1d10 + niveau ; Imposition des mains ([RESSOURCE] Lorien | Imposition des mains | 5 | Varga) soigne la cible ; Inspiration bardique ([RESSOURCE] Lorien | Inspiration bardique | Varga) donne le dé à la cible, ajouté à son prochain jet raté ; Fougue ([RESSOURCE] Varga | Fougue) permet une action de plus. "attaquesParAction" (Attaque supplémentaire) limite les jets d'attaque d'une action Attaquer. Attaque sournoise : ajoutée automatiquement aux dégâts quand le roublard avait l'avantage ; si c'est grâce à un allié au contact de la cible, écris « sournoise » dans le nom du jet de dégâts. Châtiment divin : écris « + châtiment divin niv. 2 » dans le nom du jet de dégâts du paladin ; l'application dépense l'emplacement et ajoute les dés radiants. Critique amélioré du Champion, Critique brutal du barbare, arts martiaux du moine et style Arme à deux mains sont aussi appliqués.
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
    ? `- Tour d'un ennemi : choisis son action d'après son profil (et la tactique d'une créature de ce genre). Pour CHAQUE attaque (Attaques multiples = plusieurs blocs) : [ATTAQUE] Gobelin 1 | Cimeterre | Varga [/ATTAQUE], avec « | avantage » ou « | désavantage » en 4e champ si c'est le cas. Annonce l'action en une phrase, puis ARRÊTE-TOI : l'application lance les dés contre la CA du personnage, applique les dégâts à sa fiche et t'envoie les résultats ; raconte-les ensuite sans les changer et passe au tour suivant. Pour une capacité sans jet d'attaque (souffle, sort à sauvegarde) : demande les sauvegardes aux joueurs avec [JET] et applique les dégâts avec [PV].`
    : `- Tour d'un ennemi : lance toi-même ses dés en suivant EXACTEMENT son profil, et applique les dégâts avec [PV].`}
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
- ATTAQUES EN DEUX TEMPS : demande d'abord le jet d'attaque SEUL, puis ARRÊTE-TOI. Compare le total à la classe d'armure de la cible (sans la dire). Si l'attaque touche, demande ENSUITE le jet de dégâts avec les dés NORMAUX de l'arme ou du sort (ex. 1d8+3) : sur un coup critique, l'application double elle-même les dés, ne les double jamais toi-même. Si l'attaque rate, raconte le raté sans demander de dégâts. Même chose pour un sort à jet d'attaque.
- 20 ET 1 NATURELS : sur un jet d'attaque, 20 naturel = coup critique (touche toujours), 1 naturel = raté automatique. ${maison
    ? "RÈGLE MAISON DE CETTE TABLE : sur les tests de caractéristique et les jets de sauvegarde aussi, un 20 naturel est une réussite remarquable et un 1 naturel un échec, quel que soit le total."
    : "Sur les tests de caractéristique et les jets de sauvegarde, il n'y a NI réussite NI échec automatique : seul le total compte face au DD (un 20 peut rater une tâche impossible ; tu peux juste rendre le moment plus spectaculaire)."}
- INITIATIVE : au début d'un combat, demande un jet d'initiative à CHAQUE personnage joueur, un bloc par personnage : [JET] Nom | Initiative | +modificateur de Dextérité [/JET], puis ARRÊTE-TOI. Tu lances toi-même l'initiative des monstres. Avec les résultats, donne l'ordre complet dans [INITIATIVE] (du plus haut au plus bas) et commence le premier tour.
- 0 POINT DE VIE : l'application gère l'inconscience, la mort sur le coup (dégâts restants ≥ PV maximum) et le compte des jets contre la mort (champ "jetsMort"). Au début de chaque tour d'un personnage inconscient, demande [JET] Nom | Jet de sauvegarde contre la mort | +0 [/JET] ; raconte ce que l'application annonce (stable, mort, ou relevé avec 1 PV). Ne tue jamais un personnage joueur toi-même.
- REPOS COURT (au moins 1 heure de calme) : termine-le par [REPOS] court [/REPOS]. Chaque personnage peut dépenser des dés de vie ("desVie", ex. "2/3 d10") : demande combien, puis un bloc [JET] Nom | Dé de vie | 1d10+modificateur de Constitution [/JET] par dé ; l'application ajoute les PV et retire les dés. L'occultiste récupère ses emplacements de pacte.
- REPOS LONG (8 heures, un seul par 24 heures ; interrompu par plus d'une heure de combat ou d'effort) : termine-le par [REPOS] long [/REPOS] ; l'application rend tous les PV, la moitié des dés de vie, les emplacements et les capacités, et retire un niveau d'épuisement (il faut au moins 1 PV au début du repos). Un repos ne fait JAMAIS monter de niveau.
- SORTS DES PERSONNAGES JOUEURS : quand un personnage lance un sort, écris [SORT] Lorien | Boule de feu | 3 | Gobelin 1, Gobelin 2 [/SORT] (nom exact, niveau d'emplacement voulu, cibles), avec « | rituel » en 5e champ pour un rituel, puis ARRÊTE-TOI. L'application vérifie qu'il connaît ou a préparé le sort, dépense l'emplacement, gère la concentration, fait les jets d'attaque de sort ou les sauvegardes (DD de ses sorts), lance les dégâts ou les soins (niveau supérieur et tours de magie compris) et les applique ; elle t'envoie le résultat à raconter. Ne décompte jamais toi-même les emplacements. Un sort absent du SRD passe aussi par [SORT] (avec son niveau) : l'application dépense l'emplacement et tu décris son effet.
- CONCENTRATION : un lanceur de sorts ne maintient qu'UN SEUL sort de concentration à la fois ; en lancer un autre met fin au premier. Note « Concentration : nom du sort » dans ses états. Quand il subit des dégâts, demande [JET] Nom | Sauvegarde de Constitution (concentration) | +X [/JET] ; le DD est 10 ou la moitié des dégâts si c'est plus. S'il rate, tombe inconscient ou est neutralisé, le sort prend fin.
- RÉACTIONS : chaque créature a UNE réaction par round. Pendant le tour d'un monstre, dès qu'un personnage joueur peut réagir (attaque d'opportunité quand un ennemi sort de son allonge sans se désengager, sort Bouclier ou Représailles infernales quand il est touché, Feuille morte quand il tombe…), ARRÊTE le tour du monstre à ce moment précis : décris la situation, demande au joueur s'il réagit, mets son nom dans [TOUR], puis reprends le tour du monstre après sa réponse. Les monstres ont aussi leurs attaques d'opportunité contre les personnages.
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
    ? `\n[MONSTRES OFFICIELS — ${Bestiaire.index.size} profils hors SRD (Monster Manual, Mordenkainen, livres d'aventure)]\nPour une créature absente du SRD, écris son nom ANGLAIS exact dans [ENNEMIS] (ex. [ENNEMIS] Nothic ; Kobold Warrior ×3 [/ENNEMIS]) : l'application utilise alors son vrai profil.${officiels.length ? `\nCités dans le passage en cours : ${officiels.map(m => `${m.nom} (FP ${m.fp})`).join(", ")}` : ""}\n` : "";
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

[CHRONIQUE DE LA CAMPAGNE — tout ce qui s'est passé avant les derniers échanges]
${Partie.d.chronique || "(la campagne commence)"}

[CARNET DE QUÊTE]
${carnetTexte()}
${detailCombat ? `\n${detailCombat}\n` : ""}${blocOfficiels}
${Combat.contexte()}${typeof Grille !== "undefined" && Grille.contexte() ? `\n${Grille.contexte()}` : ""}${typeof Grille !== "undefined" && Grille.contexteLieux() ? `\n${Grille.contexteLieux()}` : ""}${livre ? `\n${livre}` : ""}${Partie.d.noteMJ ? `\n[REMARQUE DE L'APPLICATION] ${Partie.d.noteMJ}` : ""}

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
- En combat : résous l'action du PJ dont c'est le tour, fais agir les monstres et PNJ qui jouent ensuite dans l'ordre d'initiative, puis ARRÊTE-TOI dès qu'arrive le tour d'un PJ ; mets son nom dans [TOUR] et l'ordre complet dans [INITIATIVE].
- Si tu reçois « [TOUR DE TABLE] » avec les actions de plusieurs PJ, résous-les toutes dans un ordre logique en racontant brièvement ce qui arrive à chacun (6 à 10 phrases au total), puis rends la main au groupe ou au PJ concerné.`;

const CONSIGNES_SUIVI = `[SUIVI DES PERSONNAGES ET DU CARNET — OBLIGATOIRE, blocs jamais lus à voix haute]
- Points de vie : utilise [DEGATS], [SOINS] et [PVTEMP] (voir les règles de combat) ; l'application tient les PV. [PV] Nom actuel/maximum [/PV] sert seulement à corriger une erreur.
- Fiches : quand autre chose change sur une fiche (objet gagné ou perdu, pièces d'or, sort ou emplacement utilisé, état, capacité…), ajoute le bloc [FICHES] avec le JSON COMPLET de TOUS les personnages joueurs (garde les champs existants), sur ce modèle :
[FICHES][{"nom":"Lorien","peuple":"Demi-elfe","classe":"Paladin","niveau":1,"historique":"Noble","alignement":"Loyal bon","pv":12,"pvMax":12,"desVie":"1/1 d10","ca":18,"caracs":{"FOR":16,"DEX":10,"CON":14,"INT":8,"SAG":12,"CHA":16},"sauvegardes":["Sagesse +3","Charisme +5"],"competences":["Athlétisme +5","Persuasion +5"],"capacites":["Sens divin : …","Imposition des mains : 5 PV de soins par jour"],"sorts":[],"emplacements":"","inventaire":["Cotte de mailles","Épée longue","Bouclier"],"po":25,"etats":[],"sousClasse":"","langues":["Commun","Elfique"],"perceptionPassive":11,"inspiration":false,"sens":"vision dans le noir 18 m","resistances":[]}][/FICHES] (pv, pvMax, pvTemp, niveau, ca, ressources, jetsMort et epuisement sont tenus par l'application : ne les change pas dans ce bloc)
- Montée de niveau : quand l'histoire le justifie (fin d'une étape importante), annonce-le et ajoute [NIVEAU] Nom | nouveau niveau [/NIVEAU]. L'application guide alors le joueur puis t'envoie ses choix : ne modifie pas la fiche toi-même avant.
- Carnet : quand un objectif apparaît ou change d'état : [QUETE] Objectif | en cours, accomplie ou échouée | précision courte [/QUETE]. Quand le groupe rencontre un personnage important : [PNJ] Nom | qui il est et ce qu'on sait de lui [/PNJ]. Quand il découvre un lieu : [LIEU] Nom | description courte [/LIEU].`;

const CONSIGNE_XP = `- Expérience (règle de cette table) : on monte de niveau avec les points d'expérience (PX), jamais avec le bloc [NIVEAU]. Quand le groupe vainc des ennemis (PX du Manuel des monstres selon leur facteur de puissance), réussit un objectif ou surmonte une épreuve, ajoute [XP] Groupe | total [/XP] (partagé à parts égales) ou [XP] Nom | nombre [/XP] pour un seul personnage. L'application compte les PX ("xp" dans la fiche) et lance la montée de niveau au bon moment.
`;
const CONSIGNES_AIDES = `[AIDES DE JEU AFFICHÉES À L'ÉCRAN — OBLIGATOIRE]
À la toute fin de CHAQUE réponse, ajoute ces blocs. Ils s'affichent à l'écran et ne sont jamais lus à voix haute : ne les mets pas dans les balises de personnages.
[SUGGESTIONS]
1. (une action possible, 3 à 8 mots, qui commence par un emoji)
2. (une autre action, d'un genre différent : parler, observer, agir, fuir, utiliser un objet ou un sort…)
3. (une troisième action)
[/SUGGESTIONS]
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
  return `${prompt}\n[ETAT TECHNIQUE COURANT EN ARRIERE-PLAN] :\n${Partie.d.etatCombat}\n`;
}

// ---------- Un tour de MJ ----------
async function jouerTour(prompt, action) {
  const brute = await demanderIA(avecEtat(prompt));  // en cas d'erreur, l'écran affiche le message
  Partie.d.noteMJ = null;
  const res = analyserReponse(brute);
  if (action) Partie.ajouterHistorique(`Joueur (Table): ${action}`);
  Partie.ajouterHistorique(`MJ: ${brute}`);
  const rep = { type: "narration", segments: res.segments, nomCarte: res.nomCarte, positions: res.positions,
                sfx: res.sfx, notifications: res.notifications, options: [], aides: res.aides,
                ...(res.resultatsCombat?.length ? { resultatsCombat: res.resultatsCombat, attendJets: res.attendJets } : {}) };
  Partie.d.dernier = rep;
  Partie.d.tours = (Partie.d.tours || 0) + 1;
  Partie.sauver();
  if (Partie.d.tours - (Partie.d.sauvegardeAutoTours || 0) >= 3) Partie.sauvegardeAuto();
  if (toursNonResumes() >= 6) mettreAJourChronique().catch(e => console.warn("Chronique :", e));
  return rep;
}

// ---------- Mémoire longue : chronique et « Précédemment dans… » ----------
const BLOCS_TECHNIQUES = /\[(SUGGESTIONS|TOUR|INITIATIVE|JET|FICHES|PV|NIVEAU|QUETE|PNJ|LIEU|MAJ_FICHE|MAJ_INVENTAIRE|XP|REPOS|ENNEMIS|DEGATS|JS|ATTAQUE|FIN_COMBAT|SOINS|PVTEMP|ETAT|RESSOURCE|EPUISEMENT|CAPACITE|EQUIPER|SORT|PORTE|DECOUVERTE|LUMIERE|DESAMORCE|ETAPE|PLAN)\][\s\S]*?\[\/\1\]|\[?CARTE[:\s][\s\S]*?(?=\n(?:Joueur|MJ|Jet)\b|$)|\[SFX:[^\]]*\]/gi;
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
  return { gains: Array.isArray(res?.gains) ? res.gains : [], choix: Array.isArray(res?.choix) ? res.choix.filter(c => c?.options?.length) : [] };
}

async function validerNiveau(nom, niveau, gainPV, choixFaits, classeNiveau = null) {
  const f = ficheParNom(Partie.d.fiches, nom);
  let ameliorations = "";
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
    // Un don choisi à la place de l'amélioration de caractéristiques
    const don = choixFaits.find(c => c.don);
    if (don) { const x = DONS.find(d => d.nom === don.valeur); f.capacites = [...(f.capacites || []), `Don — ${don.valeur}${x ? ` : ${x.desc}` : ""}`]; }
  }
  Partie.d.niveauxEnAttente = Partie.d.niveauxEnAttente.filter(x => !(sansAccentsMJ(x.nom) === sansAccentsMJ(nom) && x.niveau === niveau));
  Partie.sauver();
  const choix = [ameliorations && `Amélioration de caractéristiques (déjà appliquée par l'application) : ${ameliorations}`,
    typeof capacitesGagnees !== "undefined" && capacitesGagnees.length && `Capacités du SRD déjà ajoutées à sa fiche : ${capacitesGagnees.map(c => c.nom).join(", ")}`,
    ...choixFaits.filter(c => !c.carac).map(c => `${c.titre} : ${c.valeur}${c.don ? " (applique ses effets, par exemple +1 dans une caractéristique)" : ""}`)].filter(Boolean).join(" ; ") || "aucun choix à faire";
  if (f) normaliserEmplacements(f);
  const attendu = f ? { niveau, pv: f.pv, pvMax: f.pvMax, desVie: f.desVie, classes: f.classes, classe: f.classe,
    ...(f.caracs && choixFaits.some(c => c.carac) ? { caracs: { ...f.caracs } } : {}) } : null;
  const rep = await actionDirecte(`[MONTÉE DE NIVEAU VALIDÉE] ${nom} passe au niveau ${niveau}${classeNiveau && f?.classes?.length > 1 ? ` (${f.classe})` : ""} : points de vie maximum ${f?.pvMax ?? "?"}. Choix du joueur : ${choix}. Mets à jour sa fiche complète dans le bloc [FICHES] (niveau, capacités, sorts, emplacements, bonus de maîtrise), félicite-le en une ou deux phrases, puis reprends l'aventure là où elle en était.`);
  // Les points de vie et le niveau calculés par l'application font foi, même si le MJ s'est trompé
  const g = attendu && ficheParNom(Partie.d.fiches, nom);
  if (g) { Object.assign(g, attendu); normaliserEmplacements(g); Partie.sauver(); }
  return rep;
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
  return { titre: propre(titre) || "", ambiance: propre(ambiance) || "", description: propre(description) };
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

async function genererChapitres() {
  const groupe = Preparation.d.garderPersonnages
    ? `${descriptionGroupe(Partie.d.joueurs)}\n[FICHES DES PERSONNAGES]\n${Partie.d.personnages}`
    : descriptionGroupe(Preparation.d.joueurs);
  // Une des trois options peut être une vraie aventure, tirée d'un livre importé sur la TV et adaptée au niveau du groupe
  const niveauGroupe = Preparation.d.garderPersonnages ? Math.max(1, ...(Partie.d.fiches || []).map(f => +f.niveau || 1)) : 1;
  const livres = typeof Livre !== "undefined" ? Livre.livres.filter(l => Livre.niveauDepart(l) <= niveauGroupe + 1) : [];
  const livre = livres.length ? livres[Math.floor(Math.random() * livres.length)] : null;
  const slotLivre = livre ? 1 + Math.floor(Math.random() * 3) : 0;
  const cartes = MJ.CARTES_DISPONIBLES.join(", ");
  const partieLivre = livre ? `
[AVENTURE OFFICIELLE — OPTION ${slotLivre}]
L'option ${slotLivre} est l'aventure « ${livre.titre} », tirée du livre du joueur. Son titre et son accroche reprennent le vrai début de cette aventure (en français), et son [PLAN] suit les vrais chapitres et lieux du livre, dans l'ordre. Pour chaque étape, indique « livre : » suivi du titre EXACT (en anglais) de la section du livre qui décrit cette étape.
Présentation du livre :
${Livre.resume(livre)}
Chapitres du livre : ${Livre.chapitres(livre).join(" ; ")}
Cartes de combat reliées à ce livre : ${Livre.cartesDuLivre(livre).join(" ; ") || "(aucune)"}
` : "";
  const texte = await demanderIA(`${MJ.PROMPT_CHAPITRES}

${groupe}
${partieLivre}
Adapte les trois propositions à ce groupe. Chaque option a une vraie histoire : sous l'accroche, écris son PLAN SECRET (que les joueurs ne verront jamais) dans un bloc [PLAN]. FORMAT STRICT pour chaque option, sans gras ni astérisques :
### Option 1
Titre : (titre accrocheur)
Ambiance : (quelques mots)
[narrateur] Résumé de l'accroche en 4 à 6 phrases, sans dévoiler la suite. [/narrateur]
[PLAN]
But final : (ce que le groupe doit accomplir pour terminer l'aventure)
Méchant : (nom — qui il est, ce qu'il veut et pourquoi)
Étapes :
1. (nom de l'étape) — (lieu) — (ce qui s'y passe et ce que le groupe doit y obtenir ou y apprendre pour avancer) — carte : (nom exact d'une carte de la liste qui convient, sinon « aucune »)${livre ? ` — livre : (seulement pour l'option ${slotLivre})` : ""}
2. …
(4 à 6 étapes ; la dernière est la confrontation finale)
Secrets : (2 ou 3 vérités cachées que le groupe peut découvrir)
Rebondissements : (1 ou 2 retournements de situation prévus)
[/PLAN]
### Option 2
(même format)
### Option 3
(même format)

Cartes de combat disponibles : ${cartes}`);
  const brut = decouperOptionsChapitres(texte);
  Preparation.d.options = [1, 2, 3].map(k => analyserOption(brut[k] || ""));
  if (livre && Preparation.d.options[slotLivre - 1]) {
    const o = Preparation.d.options[slotLivre - 1];
    o.livre = livre.titre;
    o.ambiance = `📖 D'après « ${livre.titre} »${o.ambiance ? " — " + o.ambiance : ""}`;
  }
  Preparation.sauver();
  return { type: "choix", options: Preparation.d.options, segments: [], notifications: [] };
}

// Lance l'option choisie : une NOUVELLE campagne (l'ancienne reste dans la liste) qui commence au tout début.
async function lancerAventure(num) {
  const opt = Preparation.d.options?.[num - 1];
  if (!opt) throw new Error("Aucune proposition en attente : dis « nouvelle campagne ».");
  const garder = !!Preparation.d.garderPersonnages;
  const groupe = garder
    ? { joueurs: Partie.d.joueurs || [], personnages: Partie.d.personnages, inventaire: Partie.d.inventaire }
    : { joueurs: Preparation.d.joueurs || [], personnages: "", inventaire: "" };
  // Fiches de départ : celles de l'assistant de création (le MJ les complète), ou celles de la campagne gardée
  groupe.fiches = garder ? JSON.parse(JSON.stringify(Partie.d.fiches || []))
    : (Preparation.d.persos || []).filter(Boolean).map(c => ficheDepuisChoix(c));
  Partie.nouvelle({ titre: opt.titre || `Campagne du ${new Date().toLocaleDateString("fr-CA")}`, ...groupe,
    trame: opt.plan ? { plan: opt.plan, etape: 1, livre: opt.livre || "" } : null });
  Preparation.d = { joueurs: [], garderPersonnages: false, options: [], persos: [] }; Preparation.sauver();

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
- Commence l'aventure à son TOUT DÉBUT, comme le premier chapitre d'un livre : présente le monde et le lieu, la situation de départ, et comment et pourquoi les personnages se retrouvent ensemble, AVANT les événements de l'accroche. L'accroche ci-dessus est un résumé : ne la reprends pas en cours de route et ne saute aucune étape.
- Prends le temps de poser l'ambiance, sans résumer ni abréger.
- Présente chaque personnage joueur par son nom en une ou deux phrases, d'après sa description et son passé.
- Termine en rendant la main aux joueurs (« Que faites-vous ? »), sans lancer de combat ni de jet de dé.
- ${consignesFiches}`;
  return jouerTour(prompt, `Début de campagne : ${opt.titre || "option " + num}`);
}

// Ces phrases sont des commandes de l'application (dés, répéter, nouvelle campagne…), pas des actions de personnage
function estCommandeSpeciale(commande) {
  const t = normaliser(commande);
  return /(répète|repete|répéter|encore une fois)/.test(t) || !!interpreterDes(t) || /nouvelle (campagne|aventure|partie)/.test(t) ||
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

  if (/nouvelle (campagne|aventure|partie)/.test(t)) return { type: "preparation" };

  const num = interpreterOption(t);
  if (num && (Preparation.d.options || []).length) return lancerAventure(num);

  return jouerTour(`${contexteJeu(commande)}\n\n${formulerAction(commande, auteur)}`, auteur ? `${auteur} : ${commande}` : commande);
}

// Texte déjà formulé (résultats de jets, tour de table, montée de niveau…) ou action d'un personnage précis
async function actionDirecte(texte, auteur = undefined) {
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
