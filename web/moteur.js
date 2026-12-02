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
  complets() { const r = this.lire(); return !!(r.gemini && r.eleven); },
};

// ---------- Sauvegarde de la partie ----------
const Partie = {
  d: null,
  vide() {
    return { historique: "", personnages: "", inventaire: "", etatCombat: "Aucun combat en cours.",
             optionsScenes: {}, optionsListe: [], dernier: null,
             joueurs: [],            // descriptions des personnages, une par joueur
             archive: null };        // campagne précédente (sauvegardée au lancement d'une nouvelle)
  },
  async charger() {
    try { this.d = JSON.parse(localStorage.getItem("dnd_partie") || "null"); } catch { this.d = null; }
    if (!this.d) {
      this.d = this.vide();
      // Première visite : on part des fichiers du dépôt, s'ils existent.
      this.d.personnages = await lireFichierDepot("donnees/personnages.txt");
      this.d.inventaire = await lireFichierDepot("donnees/inventaire.txt");
      this.d.historique = await lireFichierDepot("donnees/memoire_campagne.txt");
      this.sauver();
    }
  },
  sauver() {
    try { localStorage.setItem("dnd_partie", JSON.stringify(this.d)); }
    catch (e) {
      // Stockage plein : on raccourcit l'historique et on réessaie.
      this.d.historique = this.d.historique.split("\n").slice(-400).join("\n");
      try { localStorage.setItem("dnd_partie", JSON.stringify(this.d)); } catch {}
    }
  },
  ajouterHistorique(ligne) { this.d.historique += (this.d.historique && !this.d.historique.endsWith("\n") ? "\n" : "") + ligne + "\n"; },
  historiqueRecent(n = 20) { return this.d.historique.split("\n").filter(Boolean).slice(-n).join("\n"); },
  exporter() {
    const json = JSON.stringify(this.d, null, 2);
    const nom = `sauvegarde_dnd_${new Date().toISOString().slice(0, 10)}.json`;
    // Dans l'application Google TV, c'est l'appli qui enregistre le fichier (dossier Téléchargements)
    if (window.AndroidApp?.exporter) { window.AndroidApp.exporter(json, nom); return; }
    const blob = new Blob([json], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nom;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  async importer(fichier) {
    const d = JSON.parse(await fichier.text());
    this.d = Object.assign(this.vide(), d);
    this.sauver();
  },
  effacer() { this.d = this.vide(); this.sauver(); },
};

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
  async changerAmbiance(nomCarte) {
    const nom = MJ.AMBIANCES_CONFIG[nomCarte] || MJ.AMBIANCE_DEFAUT;
    if (nom === this.ambianceNom) return;
    const ctx = this.contexte();
    if (this.ambiance) { try { this.ambiance.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5); this.ambiance.src.stop(ctx.currentTime + 2); } catch {} }
    this.ambianceNom = nom; this.ambiance = null;
    try {
      const buf = await this.fichier(`assets/ambiances/${nom}`);
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buf; src.loop = true; gain.gain.value = 0;
      gain.gain.setTargetAtTime(0.15, ctx.currentTime, 1);
      src.connect(gain).connect(ctx.destination); src.start();
      this.ambiance = { src, gain };
    } catch (e) { console.warn(e); }
  },
  arreterVoix() {
    this.jeton++;                       // annule une scène encore en préparation
    clearTimeout(this.minuterie);
    this.sources.forEach(s => { try { s.stop(); } catch {} });
    this.sources = [];
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  },
  // segments : [{role, texte}] → { mode: "elevenlabs" | "mixte" | "navigateur" | "annule", erreur? }
  async jouerScene(segments, nomCarte, nomSfx) {
    this.arreterVoix();
    const jeton = this.jeton, ctx = this.contexte();
    this.changerAmbiance(nomCarte);
    this.effet(nomSfx);
    const aLire = segments.filter(s => !["etat_groupe", "conseil_mj"].includes(s.role));
    const buffers = [];
    let t = ctx.currentTime + 0.1;
    for (let i = 0; i < aLire.length; i++) {
      const texte = nettoyerPourVoix(aLire[i].texte);
      if (!texte) continue;
      const voix = MJ.VOIX_CONFIG[aLire[i].role] || MJ.VOIX_DEFAUT;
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
        const reste = aLire.slice(i);
        this.minuterie = setTimeout(() => { if (jeton === this.jeton) this.voixNavigateur(reste, false); },
                                    Math.max(0, (t - ctx.currentTime) * 1000));
        this.derniere = { segments: aLire, nomSfx, buffers: null };
        return { mode: buffers.length ? "mixte" : "navigateur", erreur: erreur.message };
      }
      const b = await ctx.decodeAudioData(audio);
      if (jeton !== this.jeton) return { mode: "annule" };
      buffers.push(b);
      t = Math.max(t, ctx.currentTime + 0.05);
      const src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(t);
      this.sources.push(src); t += b.duration + 0.25;
    }
    this.derniere = { segments: aLire, nomSfx, buffers };
    return { mode: "elevenlabs" };
  },
  lireBuffers(buffers) {
    const ctx = this.contexte();
    let t = ctx.currentTime + 0.1;
    for (const b of buffers) {
      const src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(t);
      this.sources.push(src); t += b.duration + 0.25;
    }
  },
  async effet(nomSfx) {
    const fichier = nomSfx && MJ.SFX_CONTEXTUELS[nomSfx];
    if (!fichier) return;
    try {
      const ctx = this.contexte(), buf = await this.fichier(`assets/sons/${fichier}`);
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buf; gain.gain.value = 0.6; src.connect(gain).connect(ctx.destination); src.start();
      this.sources.push(src);
    } catch (e) { console.warn(e); }
  },
  voixNavigateur(segments, annulerAvant = true) {
    if (!("speechSynthesis" in window)) return;
    if (annulerAvant) speechSynthesis.cancel();
    for (const s of segments) {
      const u = new SpeechSynthesisUtterance(nettoyerPourVoix(s.texte));
      u.lang = "fr-FR"; u.pitch = s.role === "narrateur" ? 0.9 : 1.1;
      speechSynthesis.speak(u);
    }
  },
  rejouer() {
    if (!this.derniere) return;
    this.arreterVoix();
    if (this.derniere.buffers) this.lireBuffers(this.derniere.buffers); else this.voixNavigateur(this.derniere.segments);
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
        img.src = `assets/cartes/${nom}`;
      });
    }
    return this.images[nom];
  },
  async dessiner(canvas, nom, positions) {
    let img;
    try { img = await this.charger(nom); }
    catch { delete this.images[nom]; img = await this.charger("sword_coast.jpg"); }
    const largeur = Math.min(img.naturalWidth, 1920);
    const ratio = largeur / img.naturalWidth;
    canvas.width = largeur; canvas.height = Math.round(img.naturalHeight * ratio);
    const c = canvas.getContext("2d");
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (!positions.length) positions = [{ nom: "Groupe", x: 50, y: 50, type: "pj" }];
    const r = Math.max(10, canvas.width / 90), police = Math.max(16, canvas.width / 60);
    c.font = `bold ${police}px Georgia, serif`; c.textBaseline = "middle";
    for (const p of positions) {
      const x = (p.x / 100) * canvas.width, y = (p.y / 100) * canvas.height;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = p.type === "pj" ? "rgba(0,120,255,.88)" : p.type === "ennemi" ? "rgba(255,50,50,.88)" : "rgba(50,200,50,.88)";
      c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke();
      c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.8)"; c.strokeText(p.nom, x + r + 6, y);
      c.fillStyle = "#fff"; c.fillText(p.nom, x + r + 6, y);
    }
  },
};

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

function analyserReponse(brute) {
  const sfx = (brute.match(/\[SFX:\s*([a-zA-Z0-9_-]+)\]/i) || [])[1]?.toLowerCase() || null;
  let texte = brute.replace(/\[SFX:.*?\]/gi, "").trim();
  const notifications = [];

  const majFiche = texte.match(/\[MAJ_FICHE\]([\s\S]*?)\[\/MAJ_FICHE\]/i);
  if (majFiche) { Partie.d.personnages = majFiche[1].trim() + "\n"; notifications.push("📈 Fiches de personnages mises à jour"); texte = texte.replace(majFiche[0], "").trim(); }
  const majInv = texte.match(/\[MAJ_INVENTAIRE\]([\s\S]*?)\[\/MAJ_INVENTAIRE\]/i);
  if (majInv) { Partie.d.inventaire = majInv[1].trim() + "\n"; notifications.push("🎒 Inventaire actualisé"); texte = texte.replace(majInv[0], "").trim(); }

  const etat = texte.match(/ETAT_COMBAT\s*:\s*([\s\S]*?)(?=\[|$)/i);
  if (etat) { Partie.d.etatCombat = etat[1].trim(); texte = texte.replace(etat[0], "").trim(); }

  let nomCarte = "sword_coast.jpg";
  const positions = [];
  const bloc = texte.match(/\[?CARTE[:\s]+([a-zA-Z0-9_.-]+)\]?([\s\S]*)/i);
  if (bloc) {
    nomCarte = bloc[1].trim();
    if (!MJ.CARTES_DISPONIBLES.includes(nomCarte)) nomCarte = "sword_coast.jpg";
    texte = texte.slice(0, bloc.index).trim();
    const rePos = /-\s*([^:\n]+):\s*x\s*=\s*([0-9.]+),\s*y\s*=\s*([0-9.]+)(?:,\s*z\s*=\s*([0-9.]+))?,?\s*type\s*=\s*([a-zA-Z]+)/g;
    let m;
    while ((m = rePos.exec(bloc[2]))) positions.push({ nom: m[1].trim(), x: +m[2], y: +m[3], type: m[5].toLowerCase() });
  }
  return { segments: decouperSegments(texte), nomCarte, positions, sfx, notifications };
}

// ---------- Prompts ----------
function contexteJeu() {
  return `${MJ.PROMPT_BASE}

${descriptionGroupe()}

[FICHES DES PERSONNAGES]
${Partie.d.personnages || "(aucune fiche)"}

[INVENTAIRE ACTUEL]
${Partie.d.inventaire || "(vide)"}

[HISTORIQUE RÉCENT DE LA PARTIE]
${Partie.historiqueRecent(20)}`;
}

function avecEtat(prompt) {
  return `${prompt}\n[ETAT TECHNIQUE COURANT EN ARRIERE-PLAN] :\n${Partie.d.etatCombat}\n`;
}

// ---------- Un tour de MJ ----------
async function jouerTour(prompt, action) {
  const brute = await demanderIA(avecEtat(prompt));  // en cas d'erreur, l'écran affiche le message
  const res = analyserReponse(brute);
  if (action) Partie.ajouterHistorique(`Joueur (Table): ${action}`);
  Partie.ajouterHistorique(`MJ: ${brute}`);
  const rep = { type: "narration", segments: res.segments, nomCarte: res.nomCarte, positions: res.positions,
                sfx: res.sfx, notifications: res.notifications, options: [] };
  Partie.d.dernier = rep;
  Partie.sauver();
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

// "Titre : …  Ambiance : …  [narrateur] … [/narrateur]" → { titre, ambiance, description }
function analyserOption(brut) {
  const propre = t => (t || "").replace(/\[\/?[^\]]+\]/g, "").replace(/\*\*|__|^#+\s*/gm, "").trim();
  const titre = (brut.match(/Titre\s*\**\s*:\s*\**\s*([^\n]+)/i) || [])[1];
  const ambiance = (brut.match(/Ambiance\s*\**\s*:\s*\**\s*([^\n\[]+)/i) || [])[1];
  let description = (brut.match(/\[narrateur\]([\s\S]*?)\[\/narrateur\]/i) || [])[1];
  if (!description) description = brut.replace(/Titre\s*\**\s*:[^\n]*\n?/i, "").replace(/Ambiance\s*\**\s*:[^\n\[]*/i, "");
  return { titre: propre(titre) || "", ambiance: propre(ambiance) || "", description: propre(description) };
}

// ---------- Préparation d'une nouvelle campagne ----------
function descriptionGroupe() {
  const j = Partie.d.joueurs || [];
  if (!j.length) return "[GROUPE]\n(Nombre de joueurs non précisé : utilise les fiches de personnages.)";
  return `[GROUPE] ${j.length} joueur${j.length > 1 ? "s" : ""}, donc ${j.length} personnage${j.length > 1 ? "s" : ""} joueur${j.length > 1 ? "s" : ""} :\n` +
    j.map((d, i) => `- Joueur ${i + 1} : ${d}`).join("\n");
}

async function genererChapitres() {
  const texte = await demanderIA(`${MJ.PROMPT_CHAPITRES}

${descriptionGroupe()}

Adapte les trois propositions à ce groupe. FORMAT STRICT pour chaque option, sans gras ni astérisques :
### Option 1
Titre : (titre accrocheur)
Ambiance : (quelques mots)
[narrateur] Résumé de l'accroche en 4 à 6 phrases, sans dévoiler la suite. [/narrateur]
### Option 2
(même format)
### Option 3
(même format)`);
  Partie.d.optionsScenes = decouperOptionsChapitres(texte);
  Partie.d.optionsListe = [1, 2, 3].map(k => analyserOption(Partie.d.optionsScenes[k] || ""));
  const rep = { type: "choix", options: Partie.d.optionsListe, segments: [], notifications: [] };
  Partie.d.dernier = rep; Partie.sauver();
  return rep;
}

// Lance l'option choisie : nouvelle campagne qui commence au tout début de l'histoire.
async function lancerAventure(num, garderPersonnages) {
  const opt = Partie.d.optionsListe?.[num - 1] || analyserOption(Partie.d.optionsScenes?.[num] || "");
  // La campagne précédente est mise de côté, puis on repart d'une histoire vierge
  if (Partie.d.historique.trim()) Partie.d.archive = { date: new Date().toISOString(), historique: Partie.d.historique };
  Partie.d.historique = "";
  Partie.d.etatCombat = "Aucun combat en cours.";
  if (!garderPersonnages) { Partie.d.personnages = ""; Partie.d.inventaire = ""; }
  Partie.d.optionsScenes = {}; Partie.d.optionsListe = [];
  const consignesFiches = garderPersonnages
    ? "Les fiches de personnages existantes restent valables : ne les recrée pas."
    : `Crée les fiches complètes des ${Partie.d.joueurs.length || "différents"} personnages (niveau 1, règles D&D 5e) dans un bloc [MAJ_FICHE], et leur équipement de départ dans un bloc [MAJ_INVENTAIRE] (reprends exactement l'équipement indiqué pour chaque joueur ; sinon, celui de sa classe et de son historique). Respecte EXACTEMENT le peuple, la classe, l'historique, l'alignement, les caractéristiques, les points de vie et l'équipement indiqués pour chaque joueur ; complète le reste (compétences, sorts, capacités) selon les règles. Ces blocs ne sont pas lus à voix haute.`;
  const prompt = `${contexteJeu()}

[DÉBUT D'UNE NOUVELLE CAMPAGNE]
Le groupe a choisi ce chapitre :
Titre : ${opt.titre}
Ambiance : ${opt.ambiance}
Accroche : ${opt.description}

Consignes pour cette toute première scène :
- Commence l'aventure à son TOUT DÉBUT, comme le premier chapitre d'un livre : présente le monde et le lieu, la situation de départ, et comment et pourquoi les personnages se retrouvent ensemble, AVANT les événements de l'accroche. L'accroche ci-dessus est un résumé : ne la reprends pas en cours de route et ne saute aucune étape.
- Prends le temps de poser l'ambiance, sans résumer ni abréger.
- Présente chaque personnage joueur par son nom en une ou deux phrases, d'après sa description.
- Termine en rendant la main aux joueurs (« Que faites-vous ? »), sans lancer de combat ni de jet de dé.
- ${consignesFiches}`;
  return jouerTour(prompt, `Début de campagne : ${opt.titre || "option " + num}`);
}

async function traiterCommande(commande) {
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
  if (num && (Partie.d.optionsListe || []).length) return lancerAventure(num, Partie.d.garderPersonnages);

  return jouerTour(`${contexteJeu()}\n\nAction joueur: ${commande}`, commande);
}

// ---------- Test des clés (bouton des Réglages) ----------
async function testerCles() {
  const res = { gemini: null, eleven: null };
  try { await demanderIA("Réponds seulement : OK"); res.gemini = "ok"; }
  catch (e) { res.gemini = e.message; }
  try {
    const audio = await syntheseVocale("Les clés fonctionnent. Que l'aventure commence.", MJ.VOIX_DEFAUT);
    res.eleven = "ok";
    try { const ctx = Son.contexte(); const b = await ctx.decodeAudioData(audio); Son.lireBuffers([b]); } catch {}
  } catch (e) { res.eleven = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? "Service ElevenLabs injoignable depuis cet appareil" : e.message; }
  return res;
}
