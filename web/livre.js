// Livres d'aventure importés par le joueur (fichier Markdown de SA copie du livre).
// Le texte reste dans la mémoire de l'appareil (IndexedDB) : il n'est jamais dans les fichiers de l'app ni sur GitHub.
// Pendant la partie, l'application envoie au MJ les passages du livre qui correspondent au lieu où se trouve le groupe.

const Livre = {
  livres: [],          // [{ titre, sections: [{ titre, niveau, parents: [titres], texte, debut, fin }] }]
  pret: false,

  // ---------- Stockage ----------
  _base() {
    return new Promise((ok, ko) => {
      const req = indexedDB.open("tabledd_livres", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("livres", { keyPath: "titre" });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => ko(req.error);
    });
  },
  async charger() {
    try {
      const db = await this._base();
      const tous = await new Promise((ok, ko) => { const r = db.transaction("livres").objectStore("livres").getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
      this.livres = tous.filter(l => l.md).map(l => ({ titre: l.titre, sections: this.analyser(l.md) }));
      // Profils de monstres : fiches des livres, puis bestiaires importés (CSV)
      if (typeof Bestiaire !== "undefined") {
        Bestiaire.vider();
        for (const l of tous) {
          try { if (l.csv) Bestiaire.depuisLignes(Bestiaire.parserCSV(l.csv), l.titre); else if (l.md) Bestiaire.depuisMarkdown(l.md, l.titre); } catch {}
        }
      }
    } catch { this.livres = []; }
    this.pret = true;
    return this.livres;
  },
  async importer(fichier) {
    const md = await fichier.text();
    // Bestiaire (CSV exporté d'un outil comme 5etools : colonnes Name, AC, HP, Strength…, Actions)
    if (/\.csv$/i.test(fichier.name) || /^\uFEFF?"?Name"?,/.test(md)) {
      if (!/^\uFEFF?"?Name"?,.*"?HP"?/m.test(md.slice(0, 2000))) throw new Error("Ce fichier CSV ne ressemble pas à un bestiaire (colonnes Name, AC, HP… attendues).");
      const titre = "Bestiaire " + fichier.name.replace(/\.csv$/i, "").replace(/^[0-9a-f]{8}-/i, "").replace(/_+/g, " ").trim();
      const db = await this._base();
      await new Promise((ok, ko) => { const t = db.transaction("livres", "readwrite"); t.objectStore("livres").put({ titre, csv: md }); t.oncomplete = ok; t.onerror = () => ko(t.error); });
      await this.charger();
      return { titre, sections: 0, monstres: Bestiaire.compte.importes };
    }
    if (!/^#{1,4} /m.test(md)) throw new Error("Ce fichier ne ressemble pas à un livre au format Markdown (aucun titre « # … »).");
    const titre = fichier.name.replace(/\.(md|markdown|txt)$/i, "").replace(/^[0-9a-f]{8}-/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
    const db = await this._base();
    await new Promise((ok, ko) => { const t = db.transaction("livres", "readwrite"); t.objectStore("livres").put({ titre, md }); t.oncomplete = ok; t.onerror = () => ko(t.error); });
    await this.charger();
    return { titre, sections: this.livres.find(l => l.titre === titre)?.sections.length || 0 };
  },
  // ---------- Livres intégrés à l'application (chiffrés, assets/livres/) ----------
  // Ils sont chiffrés avec la clé Gemini du PC (python/chiffrer_livres.py) : la TV les déchiffre avec la même clé,
  // une seule fois, puis les garde dans sa mémoire comme un livre importé. Rien à importer à la main.
  etatIntegres: "",
  async chargerIntegres() {
    const cleGemini = typeof Reglages !== "undefined" ? Reglages.lire().gemini : "";
    let index;
    try { const r = await fetch("assets/livres/index.json", { cache: "no-cache" }); if (!r.ok) return; index = await r.json(); } catch { return; }
    if (!Array.isArray(index) || !index.length) return;
    if (!cleGemini) { this.etatIntegres = "Livres intégrés : entre ta clé Gemini pour les déverrouiller."; return; }
    if (!crypto?.subtle) { this.etatIntegres = "Livres intégrés : déchiffrement impossible sur cet appareil."; return; }
    const db = await this._base();
    const lire = cle => new Promise((ok, ko) => { const r = db.transaction("livres").objectStore("livres").get(cle); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
    const ecrire = obj => new Promise((ok, ko) => { const t = db.transaction("livres", "readwrite"); t.objectStore("livres").put(obj); t.oncomplete = ok; t.onerror = () => ko(t.error); });
    let nouveaux = 0, echecs = 0;
    for (const e of index) {
      try {
        const deja = await lire(e.titre);
        if (deja?.version === e.version) continue;
        const brut = new Uint8Array(await (await fetch(`assets/livres/${e.fichier}`, { cache: "no-cache" })).arrayBuffer());
        if (String.fromCharCode(...brut.slice(0, 4)) !== "TDD1") throw new Error("format");
        const sel = brut.slice(4, 20), iv = brut.slice(20, 32), donnees = brut.slice(32);
        const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(cleGemini), "PBKDF2", false, ["deriveKey"]);
        const cle = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: sel, iterations: e.iterations || 200000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
        const gz = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, cle, donnees);
        const md = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
        await ecrire(e.type === "bestiaire" ? { titre: e.titre, csv: md, version: e.version, integre: true } : { titre: e.titre, md, version: e.version, integre: true });
        nouveaux++;
      } catch { echecs++; }
    }
    this.etatIntegres = echecs ? `⚠️ ${echecs} livre(s) intégré(s) illisible(s) : la clé Gemini de la TV n'est pas celle du PC (relance chiffrer_livres.bat après un changement de clé).` : "";
    if (nouveaux) await this.charger();
  },
  async retirer(titre) {
    const db = await this._base();
    await new Promise((ok, ko) => { const t = db.transaction("livres", "readwrite"); t.objectStore("livres").delete(titre); t.oncomplete = ok; t.onerror = () => ko(t.error); });
    await this.charger();
  },

  // ---------- Découpage en sections (titres # à ####) ----------
  analyser(md) {
    const lignes = md.split(/\r?\n/), sections = [], pile = [];
    let courante = null;
    const nettoyer = t => t.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/^>+\s?/gm, "").replace(/\{@\w+ ([^}|]*)[^}]*\}/g, "$1").replace(/\n{3,}/g, "\n\n").trim();
    const fermer = () => { if (courante) courante.texte = nettoyer(courante.lignes.join("\n")); };
    for (const l of lignes) {
      const m = /^(#{1,4}) +(.*?)\s*#*\s*$/.exec(l);
      if (m) {
        fermer();
        const niveau = m[1].length;
        while (pile.length && pile[pile.length - 1].niveau >= niveau) pile.pop();
        courante = { titre: m[2].trim(), niveau, parents: pile.map(s => s.titre), lignes: [], enfants: [] };
        if (pile.length) pile[pile.length - 1].enfants.push(courante);
        sections.push(courante); pile.push(courante);
      } else if (courante) courante.lignes.push(l);
    }
    fermer();
    for (const s of sections) delete s.lignes;
    return sections;
  },
  // Texte complet d'une section, sous-sections comprises
  texteComplet(s) { return [s.texte, ...s.enfants.map(e => `${"#".repeat(e.niveau)} ${e.titre}\n${this.texteComplet(e)}`)].filter(Boolean).join("\n\n"); },

  // Référence « Wave Echo Cave > W9 » : le dernier morceau est le titre (ou son début avant « : »), les précédents des titres parents.
  // « Rime of the Frostmaiden :: Chapter 2 > Revel's End » : cherche d'abord dans le livre dont le nom contient « Rime of the Frostmaiden », puis dans les autres.
  trouver(ref) {
    if (!ref) return null;
    const norm = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
    const cle = t => norm(t).replace(/[^a-z0-9]/g, "");
    let nomLivre = "";
    if (ref.includes("::")) [nomLivre, ref] = ref.split("::").map(x => x.trim());
    const morceaux = ref.split(">").map(norm).filter(Boolean);
    const fin = morceaux.pop();
    const prefere = l => !nomLivre || cle(l.titre).includes(cle(nomLivre));
    // Titre exact d'abord (« Woodland Manse » avant « Woodland Manse Quest »), puis titre qui commence pareil
    for (const exact of [true, false])
      for (const livre of [...this.livres.filter(prefere), ...this.livres.filter(l => !prefere(l))]) for (const s of livre.sections) {
        const t = norm(s.titre);
        if (exact ? t !== fin : !t.startsWith(fin + ":") && !t.startsWith(fin + " ")) continue;
        let k = 0;
        for (const p of s.parents.map(norm)) if (k < morceaux.length && (p === morceaux[k] || p.startsWith(morceaux[k]))) k++;
        if (k === morceaux.length) return s;
      }
    return null;
  },
  titres() { return this.livres.flatMap(l => l.sections.filter(s => s.niveau <= 4).map(s => [...s.parents.slice(-1), s.titre].join(" > "))); },
  couper(t, max) { return t.length <= max ? t : t.slice(0, max).replace(/\s+\S*$/, "") + " […]"; },

  // ---------- Pour préparer une campagne tirée d'un livre ----------
  // Niveau de départ annoncé par le livre (« for four 1st-level characters »), 1 si rien n'est trouvé
  niveauDepart(livre) {
    if (livre._niveau) return livre._niveau;
    const tout = livre.sections.slice(0, 400).map(s => s.texte).join("\n");
    const re = /(\d{1,2})(?:st|nd|rd|th)[- ]level characters|(\d{1,2})(?:st|nd|rd|th) to \d{1,2}(?:st|nd|rd|th)[- ]level characters|characters of (?:level )?(\d{1,2})(?:st|nd|rd|th)?(?: level)?\b|levels? (\d{1,2})\s*[–-]\s*\d{1,2}|(?:start|begin)\w*(?: the adventure| chapter 1)? at (\d{1,2})(?:st|nd|rd|th) level/gi;
    const niveaux = [...tout.matchAll(re)].map(m => +(m[1] || m[2] || m[3] || m[4] || m[5])).filter(n => n >= 1 && n <= 20);
    return (livre._niveau = niveaux.length ? Math.min(...niveaux) : 1);
  },
  // Présentation de l'aventure : introduction, résumé, contexte (environ 4500 caractères)
  resume(livre) {
    const utiles = livre.sections.slice(0, 120).filter(s => /introduction|overview|summary|synopsis|background|running the adventure|welcome|adventure hooks?|story|premise/i.test(s.titre) && !/creature|statistic|credit/i.test(s.titre));
    let t = "";
    for (const s of utiles) { if (t.length > 4500) break; t += `## ${s.titre}\n${this.couper(s.texte, 1500)}\n\n`; }
    return this.couper(t || livre.sections.slice(0, 6).map(s => `## ${s.titre}\n${s.texte}`).join("\n\n"), 5000);
  },
  // Grandes parties du livre (chapitres), sans annexes ni fiches de créatures
  chapitres(livre) {
    const exclu = /appendix|annexe|credits|creature|statistics|handout|sidekick|proficienc|printable assets|^bandit$|^veteran$/i;
    const chap = livre.sections.filter(s => s.niveau <= 2 && /^(chapter|part|episode|act|adventure|introduction)\b|^[^:]{3,40}: /i.test(s.titre) && !exclu.test(s.titre));
    let t = chap.length >= 3 ? chap : livre.sections.filter(s => s.niveau === 1 && !exclu.test(s.titre) && s.titre.length > 3);
    if (t.length < 3) t = livre.sections.filter(s => s.niveau <= 2 && !exclu.test(s.titre));
    const noms = t.map(s => /^(adventure )?(background|hooks?|summary|overview)$/i.test(s.titre) ? s.parents.at(-1) || "" : s.titre);
    return [...new Set(noms.filter(Boolean))].slice(0, 30);
  },
  // Anthologies : livres faits de plusieurs aventures indépendantes. On joue une aventure à la fois.
  // [titre de la section dans le livre, niveau de départ conseillé]
  ANTHOLOGIES: {
    // niveaux de départ tels que le livre les annonce (« designed for four to six 4th-level characters »)
    ghostsofsaltmarsh: [["Chapter 2: The Sinister Secret of Saltmarsh", 1], ["Chapter 3: Danger at Dunwater", 3], ["Chapter 4: Salvage Operation", 4],
      ["Chapter 5: Isle of the Abbey", 5], ["Chapter 6: The Final Enemy", 7], ["Chapter 7: Tammeraut's Fate", 9], ["Chapter 8: The Styes", 11]],
    keysfromthegoldenvault: [["The Murkmire Malevolence", 1], ["The Stygian Gambit", 2], ["Reach for the Stars", 3], ["Prisoner 13", 4],
      ["Tockworth's Clockworks", 5], ["Masterpiece Imbroglio", 5], ["Axe from the Grave", 6], ["Vidorant's Vault", 7], ["Shard of the Accursed", 8],
      ["Heart of Ashes", 8], ["Affair on the Concordant Express", 9], ["Party at Paliset Hall", 10], ["Fire and Darkness", 11]],
    questsfromtheinfinitestaircase: [["Chapter 2: The Lost City", 1], ["Chapter 3: When a Star Falls", 4], ["Chapter 4: Beyond the Crystal Cave", 6],
      ["Chapter 5: Pharaoh", 7], ["Chapter 6: The Lost Caverns of Tsojcanth", 9], ["Chapter 7: Expedition to the Barrier Peaks", 11]],
    spelljammeracademy: [["Spelljammer Academy: Orientation", 1], ["Spelljammer Academy: Trial By Fire", 2],
      ["Spelljammer Academy: Realmspace Sortie!", 3], ["Spelljammer Academy: Behold H'Catha", 4]],
  },
  // Paliers que le livre décrit en prose, sans phrase « gain a level » exploitable : partie du livre → niveau à avoir en y arrivant
  PALIERS: {
    // « If the characters complete both portions, "The Haunted House" and "The Sea Ghost", they are likely to reach 3rd level. »
    "Chapter 2: The Sinister Secret of Saltmarsh": { parties: [{ partie: "The Sea Ghost", niveau: 2 }], fin: 3 },
    // « the characters gain a level for completing this adventure »
    "Chapter 6: The Final Enemy": { fin: 8 },
  },
  // Progression des personnages prévue par le livre pour une aventure (ou tout le livre) :
  // { lignes: phrases du livre sur les montées de niveau, fin: niveau à la conclusion, parties: paliers par partie }
  avancement(livre, chapitre = "") {
    const cle = `${livre.titre}::${chapitre}`;
    if ((this._avancement ||= {})[cle]) return this._avancement[cle];
    const racine = chapitre ? this.sectionAventure(livre, chapitre) : null;
    const tous = []; const descendre = e => { tous.push(e); e.enfants.forEach(descendre); };
    if (racine) descendre(racine); else tous.push(...livre.sections.filter(x => !/appendix|annexe|credits/i.test([...x.parents, x.titre].join(" "))));
    const re = /[^.!?\n]*\b(gains? (?:1|one|a) level|advances? to (\d{1,2})(?:st|nd|rd|th) level|reach(?:es)? (\d{1,2})(?:st|nd|rd|th) level|should be (\d{1,2})(?:st|nd|rd|th) level|level advancement)[^.!?\n]*[.!?]?/gi;
    const lignes = [], vus = new Set(), parties = []; let fin = null;
    for (const x of tous) {
      const t = x.texte || "", ou = [...new Set([x.parents[0], x.parents.at(-1), x.titre].filter(Boolean))].join(" > ");
      for (const m of t.matchAll(re)) {
        const ph = m[0].replace(/\*\*/g, "").replace(/\s+/g, " ").trim(), n = +(m[2] || m[3] || m[4] || 0);
        if (/sidekick/i.test(ph)) continue;
        // « The characters should be 2nd level when the chapter begins » : palier au début de ce chapitre
        const debut = ph.match(/should be (\d{1,2})(?:st|nd|rd|th) level (?:when|at the start of|as) (?:the|this) (?:chapter|part|episode|act) (?:begins|starts)/i);
        if (debut && x.parents[0]) parties.push({ partie: x.parents[0], niveau: +debut[1] });
        if (n && (/conclusion|completing (?:this|the) adventure|complete both|by the end|end of the adventure|ready for|likely to reach/i.test(ph) || /ending|conclusion/i.test(x.titre))) fin = Math.max(fin || 0, n);
        if (!vus.has(ph)) { vus.add(ph); lignes.push(`${ou} : ${ph}`); }
      }
      // Liste des étapes dans une section « Character Advancement » (« - **Entering the Tomb.** When… gain 1 level »)
      if (/advancement/i.test(x.titre)) for (const l of t.split("\n")) if (/^\s*[-*]\s*\*\*/.test(l)) {
        const ph = l.replace(/\*\*/g, "").replace(/^\s*[-*]\s*/, "").trim();
        if (!vus.has(ph) && ![...vus].some(v => ph.includes(v) || v.includes(ph.replace(/^[^.]{3,60}\.\s*/, "")))) { vus.add(ph); lignes.push(`${ou} : ${ph}`); }
      }
    }
    const connu = this.PALIERS[chapitre] || {};
    return (this._avancement[cle] = { lignes: lignes.slice(0, 25), fin: connu.fin || fin, parties: [...(connu.parties || []), ...parties] });
  },
  // Niveau que le groupe doit avoir en arrivant à une section du livre (paliers par partie)
  niveauPourSection(livre, chapitre, section) {
    if (!section) return 0;
    const chemin = [...(section.parents || []), section.titre].map(t => t.toLowerCase());
    return Math.max(0, ...this.avancement(livre, chapitre).parties.filter(p => chemin.includes(p.partie.toLowerCase())).map(p => p.niveau));
  },
  // Noms propres de l'aventure, tels que le livre les écrit : PNJ (« Eda (CG female human noble) », titres « Eliander Fireborn »)
  // et lieux numérotés du décor (« 13. The Snapping Line »). Le MJ ne doit ni les traduire ni les changer.
  nomsPropres(livre, chapitre = "") {
    const cle = `${livre.titre}::${chapitre}`;
    if ((this._noms ||= {})[cle]) return this._noms[cle];
    const anthologie = this.aventures(livre);
    const titresAventures = new Set((anthologie || []).map(a => a.titre));
    // Sections lues : l'aventure, plus le décor commun du livre (chapitres qui ne sont pas d'autres aventures), sans annexes
    const dansAutreAventure = x => [...x.parents, x.titre].some(t => titresAventures.has(t) && t !== chapitre);
    const lues = livre.sections.filter(x => !/appendix|annexe|credits|creature|statistic/i.test([...x.parents, x.titre].join(" ")) && !dansAutreAventure(x));
    const pnj = new Map(), lieux = new Set();
    const reNom = /\b([A-Z][a-zà-ÿ'’-]+(?: (?:of |the |de |du )?[A-Z][a-zà-ÿ'’-]+){0,2}) \((?:LG|NG|CG|LN|N|CN|LE|NE|CE|unaligned|any alignment)\b/g;
    for (const x of lues) {
      for (const m of (x.texte || "").matchAll(reNom)) if (!/^(The|A|An|If|When|This)$/.test(m[1])) pnj.set(m[1].split(" ")[0], m[1]);
      const num = x.titre.match(/^\d{1,2}[a-z]?\.\s+(.{3,40})$/);
      if (num && x.niveau >= 3 && !x.parents.some(t => titresAventures.has(t))) lieux.add(num[1].trim());
    }
    // Noms en gras qui reviennent souvent dans l'aventure (« **Sanbalet** ») : PNJ importants (les monstres sont en minuscules)
    const gras = new Map();
    const zoneAv = chapitre ? lues.filter(x => [...x.parents, x.titre].includes(chapitre)) : lues;
    for (const x of zoneAv) for (const m of (x.texte || "").matchAll(/\*\*([A-Z][a-zà-ÿ'’-]+(?: [A-Z][a-zà-ÿ'’-]+){0,2})\*\*/g)) gras.set(m[1], (gras.get(m[1]) || 0) + 1);
    for (const [nom, n] of gras) if (n >= 3 && !pnj.has(nom.split(" ")[0]) && !/^(Hit|Armor|Speed|Actions?|Reactions?|Bonus|Treasure|Note|Tip|Saving|Skills|Senses|Languages|Challenge|DC|Initiative|Damage|Immunities|Resistances|Vulnerabilities|Condition|Gear|Proficiency|Expert|Spellcaster|Warrior|Traits?|Legendary|Lair|Multiattack|Spellcasting|Roll|Level|Ability|Monster|Creature|Area|Development|Tactics|Roleplaying|Personality)\b/.test(nom)) pnj.set(nom.split(" ")[0], nom);
    // Nom complet donné par un titre de section (« Eliander Fireborn ») pour un PNJ connu par son prénom
    for (const x of lues) {
      const t = x.titre.trim(), m = t.match(/^([A-Z][a-zà-ÿ'’-]+) ([A-Z][a-zà-ÿ'’-]+)$/);
      if (m && pnj.has(m[1]) && pnj.get(m[1]).split(" ").length < 2) pnj.set(m[1], t);
    }
    return (this._noms[cle] = { pnj: [...pnj.values()], lieux: [...lieux] });
  },
  // Nombre de joueurs prévu par le livre (« designed for four to six 1st-level characters ») : { min, max } ou null.
  // Pour une aventure d'un recueil, d'abord son chapitre, sinon la règle générale du livre.
  joueurs(livre, chapitre = "") {
    const cle = `${livre.titre}::${chapitre}`;
    if (cle in (this._joueurs ||= {})) return this._joueurs[cle];
    const N = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 }, nb = x => N[x.toLowerCase()] || +x;
    const NB = "(one|two|three|four|five|six|seven|eight|\\d)", AVANT = "\\b(?:designed|intended|optimized|built|balanced|is|adventure|run[^.\\n]{0,60}?)\\s+for\\s+(?:a (?:group|party) of\\s+)?\\**";
    const formes = [
      new RegExp(`${AVANT}${NB}\\s+(?:to|or|-|–)\\s+${NB}\\b[^.\\n]{0,40}?\\b(?:characters|players|adventurers)`, "i"),   // « designed for four to six 1st-level characters »
      new RegExp(`\\bas few as ${NB} players?\\b[^.\\n]{0,20}?\\bas many as ${NB}\\b`, "i"),                                // « for as few as one player or as many as five players »
      new RegExp(`${AVANT}${NB}\\s+(?:[^.\\n\\s]+\\s+)?(?:characters|players|adventurers)`, "i"),                                     // « optimized for five characters »
    ];
    let sections = [];
    if (chapitre) { const r = this.sectionAventure(livre, chapitre); const d = e => { sections.push(e); (e.enfants || []).forEach(d); }; if (r) d(r); }
    else sections = livre.sections;
    let res = null;
    for (const re of formes) {
      for (const s of sections.slice(0, 400)) {
        const m = (s.texte || "").match(re);
        const a = m && nb(m[1]), b = m && (m[2] ? nb(m[2]) : a);
        if (a && b && a <= b && b <= 10) { res = { min: a, max: b }; break; }
      }
      if (res) break;
    }
    if (!res && chapitre) res = this.joueurs(livre, "");
    return (this._joueurs[cle] = res);
  },
  // Aventures d'une anthologie présentes dans le livre : [{ titre, niveau }] ; null pour un livre d'une seule aventure
  aventures(livre) {
    const cle = t => (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const k = Object.keys(this.ANTHOLOGIES).find(k => cle(livre.titre).includes(k));
    if (!k) return null;
    const liste = this.ANTHOLOGIES[k].filter(([t]) => livre.sections.some(s => cle(s.titre) === cle(t))).map(([titre, niveau]) => ({ titre, niveau }));
    return liste.length ? liste : null;
  },
  // Section d'une aventure (chapitre) d'un livre
  sectionAventure(livre, titre) {
    const cle = t => (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return livre.sections.find(s => cle(s.titre) === cle(titre)) || null;
  },
  // Présentation d'une aventure d'anthologie : début du chapitre (présentation, contexte, accroches)
  resumeAventure(livre, titre) {
    const s = this.sectionAventure(livre, titre);
    if (!s) return this.resume(livre);
    let t = s.texte ? this.couper(s.texte, 1500) + "\n\n" : "";
    for (const e of s.enfants) {
      if (t.length > 4500) break;
      if (/creature|statistic|credit|appendix/i.test(e.titre)) continue;
      t += `## ${e.titre}\n${this.couper(this.texteComplet(e), /overview|summary|background|synopsis|hook|running|introduction|adventure/i.test(e.titre) ? 1500 : 400)}\n\n`;
    }
    return this.couper(t, 5000);
  },
  // Grandes parties d'une aventure d'anthologie (sous-sections du chapitre)
  partiesAventure(livre, titre) {
    const s = this.sectionAventure(livre, titre);
    return s ? s.enfants.map(e => e.titre).filter(t => !/creature|statistic|credit|appendix/i.test(t)).slice(0, 30) : [];
  },

  // Parties où l'on peut reprendre une aventure en cours de route (sans présentation, accroches ni annexes)
  partiesReprise(livre, chapitre = "") {
    const noms = chapitre ? this.partiesAventure(livre, chapitre) : this.chapitres(livre);
    return noms.filter(t => !/^(introduction|background|adventure (summary|background|hooks?|flow|start)|summary|overview|hooks?|running the adventure|welcome|using the|conclusion|concluding|ending the adventure|extending|character creation|chapter 1: character creation|beginning the adventure|epilogue)\b/i.test(t.replace(/^(chapter \d+|part \d+)\s*:\s*/i, "")) && !/creature|statistic|appendix|^bandit$|neogi|hatchling/i.test(t));
  },
  // Section du livre la plus proche d'un titre approximatif (« The haunted house » → « The Haunted House »), dans une aventure si on la donne
  approx(livre, ref, chapitre = "") {
    const norm = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "'");
    const mots = t => new Set(norm(t).replace(/^(chapter|part)\s*\d+\s*:/, "").split(/[^a-z0-9']+/).filter(m => m.length > 2 && !["the", "and", "of", "les", "des", "une"].includes(m)));
    const racine = chapitre && this.sectionAventure(livre, chapitre);
    const tous = []; const descendre = e => { tous.push(e); e.enfants.forEach(descendre); };
    if (racine) racine.enfants.forEach(descendre); else tous.push(...livre.sections.filter(s => s.niveau <= 4));
    const r = mots(ref), nr = norm(ref).trim();
    let best = null, score = 0;
    for (const s of tous) {
      const t = mots(s.titre), nt = norm(s.titre);
      if (!t.size || !r.size) continue;
      let k = [...r].filter(m => t.has(m)).length / Math.max(r.size, t.size);
      const nc = nt.replace(/^[a-z]{0,3}\d+[a-z]?[.:]\s*/, "").trim();
      if (nc.length >= 6 && (` ${nr} `.includes(` ${nc} `) || ` ${nc} `.includes(` ${nr} `))) k = Math.max(k, .8);
      if (k > score) { score = k; best = s; }
    }
    return score >= .5 ? best : null;
  },
  // Vérifie les « livre : … » du plan : chaque étape doit renvoyer à une vraie section du livre (sinon on prend la plus proche)
  corrigerPlan(plan, livre, chapitre = "") {
    return (plan || "").split("\n").map(l => l.replace(/(livre\s*:\s*)([^—\n]+)/i, (tout, debut, ref) => {
      const r = ref.trim();
      if (!r || /^aucune?$/i.test(r) || this.trouver(`${livre.titre} :: ${r}`)) return tout;
      const s = chapitre ? this.approx(livre, r, chapitre) : this.approx(livre, r);
      return s ? `${debut}${[...s.parents.slice(-1), s.titre].join(" > ")} ` : tout;
    })).join("\n");
  },

  // Cartes de l'application reliées à ce livre
  cartesDuLivre(livre) {
    if (typeof TERRAINS_CARTES === "undefined") return [];
    return Object.entries(TERRAINS_CARTES).filter(([, d]) => { const s = this.trouver(d.livre); return s && livre.sections.includes(s); })
      .map(([nom, d]) => `${nom} (${this.trouver(d.livre).titre})`);
  },
  // Texte de la section du livre indiquée pour l'étape en cours de la trame (« livre : Revel's End »)
  contexteEtape(trame) {
    if (!trame?.livre || !this.livres.length) return "";
    const ligne = (trame.plan || "").split("\n").find(l => new RegExp(`^\\s*${trame.etape || 1}[.)]\\s`).test(l)) || "";
    const ref = (ligne.match(/livre\s*:\s*([^—\n]+)/i) || [])[1];
    const livre = this.livres.find(l => l.titre === trame.livre);
    const s = ref && (this.trouver(`${trame.livre} :: ${ref.trim()}`) || (livre && (trame.chapitre ? this.approx(livre, ref.trim(), trame.chapitre) : this.approx(livre, ref.trim()))));
    return s ? `[LIVRE — section de l'étape en cours : ${s.titre}]\n${this.couper(this.texteComplet(s), 3000)}` : "";
  },

  // ---------- Pour le MJ ----------
  // Lieu de la carte (présentation + caractéristiques générales), salles où est le groupe, et lieux mentionnés à l'instant
  contexte(nomCarte, zones, texteRecent) {
    if (!this.livres.length) return "";
    const def = typeof TERRAINS_CARTES !== "undefined" ? TERRAINS_CARTES[nomCarte] : null;
    const morceaux = [];
    const lieu = this.trouver(def?.livre);
    if (lieu) {
      const general = lieu.enfants.find(e => /features|general/i.test(e.titre));
      const complet = this.texteComplet(lieu);
      // Petit lieu (Old Owl Well, Wyvern Tor…) : tout le texte ; grand lieu : présentation et caractéristiques générales
      morceaux.push(complet.length <= 4500 ? `Lieu : ${lieu.titre}\n${complet}`
        : `Lieu : ${lieu.titre}\n${this.couper(lieu.texte, 1500)}${general ? `\n${general.titre} :\n${this.couper(this.texteComplet(general), 1500)}` : ""}\n(Parties de ce lieu dans le livre : ${lieu.enfants.map(e => e.titre).join(", ")})`);
      // Sous-lieux mentionnés dans les derniers échanges (« Stonehill Inn », « Shrine of Luck »…)
      const norm = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const recent = norm(texteRecent);
      const tous = []; const descendre = e => { tous.push(e); e.enfants.forEach(descendre); }; lieu.enfants.forEach(descendre);
      // « A14. Throne Room » est cité si on parle de « A14 » ou de « Throne Room »
      const cle = t => norm(t.replace(/^[A-Z]{0,3}\d{1,3}[a-z]?(?:[–-][A-Z]?\d+)?[.:]\s*/, ""));
      const code = t => (/^([A-Z]{1,3}\d{1,3}[a-z]?)[.:]/.exec(t) || [])[1];
      const cites = tous.filter(e => !/features|general|locations/i.test(e.titre) && ((cle(e.titre).length > 5 && recent.includes(cle(e.titre))) || (code(e.titre) && new RegExp(`\\b${code(e.titre)}\\b`, "i").test(texteRecent || ""))));
      for (const e of cites.slice(0, 2)) morceaux.push(`${e.titre}\n${this.couper(this.texteComplet(e), 2500)}`);
    }
    for (const z of zones || []) {
      const s = this.trouver(z.livre);
      if (s && !morceaux.some(m => m.startsWith(s.titre))) morceaux.push(`${z.nom} (où se trouve le groupe) — ${s.titre}\n${this.couper(this.texteComplet(s), 3000)}`);
    }
    if (!morceaux.length) return "";
    return `[LIVRE D'AVENTURE — extraits de la copie du joueur, en anglais. Suis-les fidèlement (créatures, trésors, pièges, DD, PNJ), mais raconte en français avec tes propres mots, sans lire le texte mot à mot, et ne révèle pas aux joueurs ce qu'ils n'ont pas découvert]\n${morceaux.join("\n---\n")}`;
  },
};
