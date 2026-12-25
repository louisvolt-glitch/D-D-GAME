// Téléphones des joueurs (page compagnon.html), reliés par une base Firebase Realtime Database (REST, sans bibliothèque).
// La TV publie les fiches et dit qui doit écrire ; chaque téléphone envoie l'action de son personnage.
// Rien n'est dans GitHub : l'adresse de la base et le code secret de la table restent dans la TV (Réglages) et dans le code QR.
// Zones des sorts du SRD placées sur un point choisi (r : rayon, u : côté du carré), en mètres
const ZONES_SORTS = { "boule de feu": ["r", 6], "boule de feu a retardement": ["r", 6], "brume mortelle": ["r", 6], "cercle de mort": ["r", 18], "colonne de flamme": ["r", 3], "confusion": ["r", 3], "eclat du soleil": ["r", 18],
  "enchevetrement": ["u", 6], "ennemi subconscient": ["r", 9], "fleau d insectes": ["r", 6], "fracassement": ["r", 3], "graisse": ["u", 3], "motif hypnotique": ["u", 9], "nuage incendiaire": ["r", 6], "nuage nauseabond": ["r", 6],
  "nuee de meteores": ["r", 12], "rayon de lune": ["r", 1.5], "sphere glacee": ["r", 18], "tempete de grele": ["r", 6], "tempete de neige": ["r", 12], "toile d araignee": ["u", 6], "apaisement des emotions": ["r", 6],
  "lueurs feeriques": ["u", 6], "zone de verite": ["r", 4.5], "sommeil": ["r", 6], "inversion de la gravite": ["r", 15], "appel de la foudre": ["r", 1.5] };
const Telephones = {
  n: 0, minuteries: [], sources: [], publie: {}, vus: {}, traites: {}, presences: {}, cle: null, erreur: "", dernierOk: 0,

  // ---------- Adresse et code secret ----------
  // « table-dnd-1a2b3 », « table-dnd-1a2b3-default-rtdb.firebaseio.com » ou l'adresse complète → https://…  (null si ce n'est pas Firebase)
  normaliser(v) {
    let t = String(v || "").trim().replace(/^["']|["']$/g, "").replace(/\s/g, "");
    if (!t) return null;
    if (/^http:\/\/localhost:\d+$/.test(t) && location.hostname === "localhost") return t;   // tests sur le PC
    t = t.replace(/^https?:\/\//i, "").replace(/\/.*$/, "").toLowerCase();
    if (/^[a-z0-9-]+$/.test(t)) t = `${t}${/-default-rtdb$/.test(t) ? "" : "-default-rtdb"}.firebaseio.com`;
    return /^[a-z0-9-]+(\.firebaseio\.com|\.[a-z0-9-]+\.firebasedatabase\.app)$/.test(t) ? `https://${t}` : null;
  },
  base() { return this.normaliser(Reglages.lire().firebase); },
  // 26 lettres et chiffres au hasard : impossible à deviner, c'est la clé de la table
  code(nouveau = false) {
    const r = Reglages.lire();
    if (r.codeTable && !nouveau) return r.codeTable;
    const a = "abcdefghjkmnpqrstuvwxyz23456789";
    const code = [...crypto.getRandomValues(new Uint8Array(26))].map(x => a[x % a.length]).join("");
    Reglages.ecrire({ ...Reglages.lire(), codeTable: code });
    return code;
  },
  url(chemin = "") { return `${this.base()}/tables/${this.code()}${chemin ? "/" + chemin : ""}.json`; },
  lien() {
    // Application ouverte sur le PC (« localhost ») : un vrai téléphone ne peut pas y entrer, il ouvre la page du site
    const surPC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^https:/.test(this.base() || "");
    const page = new URL("compagnon.html", surPC ? "https://louisvolt-glitch.github.io/D-D-GAME/" : location.href.split(/[?#]/)[0]);
    return `${page.href}#t=${this.code()}&b=${encodeURIComponent(this.base().replace(/^https:\/\//, ""))}`;
  },
  async ecrire(chemin, valeur, methode = "PUT") {
    const r = await fetch(this.url(chemin) + "?print=silent", { method: methode, body: JSON.stringify(valeur ?? null) });
    if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "accès refusé : les règles de la base ne sont pas les bonnes" : r.status === 404 ? "base introuvable : vérifie l'adresse" : `erreur ${r.status}`);
    this.dernierOk = Date.now(); this.erreur = "";
  },
  // Suit un endroit de la base en direct ; rappel(donnees) à chaque changement. Se reconnecte tout seul.
  ecouter(chemin, rappel) {
    let arbre = null, src = null, vie = 0, arret = false;
    const poser = (racine, chem, v) => {
      const p = chem.split("/").filter(Boolean);
      if (!p.length) return v;
      const o = racine && typeof racine === "object" ? racine : {};
      let x = o;
      p.slice(0, -1).forEach(k => { x = x[k] = x[k] && typeof x[k] === "object" ? x[k] : {}; });
      if (v === null) delete x[p[p.length - 1]]; else x[p[p.length - 1]] = v;
      return o;
    };
    const ouvrir = () => {
      if (arret) return;
      try { src?.close(); } catch {}
      vie = Date.now(); src = new EventSource(this.url(chemin));
      const recu = patch => ev => {
        vie = Date.now(); this.dernierOk = Date.now();
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        if (patch) Object.entries(m.data || {}).forEach(([k, v]) => { arbre = poser(arbre, `${m.path}/${k}`, v); });
        else arbre = poser(arbre, m.path, m.data);
        try { rappel(arbre || {}); } catch (e) { console.warn("Téléphones :", e); }
      };
      src.addEventListener("put", recu(false)); src.addEventListener("patch", recu(true));
      src.addEventListener("keep-alive", () => { vie = Date.now(); });
      src.addEventListener("cancel", () => { this.erreur = "accès refusé : les règles de la base ne sont pas les bonnes"; });
    };
    ouvrir();
    const garde = setInterval(() => { if (Date.now() - vie > 70000 || src?.readyState === 2) ouvrir(); }, 5000);
    this.sources.push({ fermer: () => { arret = true; clearInterval(garde); try { src?.close(); } catch {} } });
  },

  // ---------- Marche / arrêt ----------
  actif() { return this.sources.length > 0; },
  arreter() { this.sources.forEach(s => s.fermer()); this.minuteries.forEach(clearInterval); Object.assign(this, { sources: [], minuteries: [], publie: {}, vus: {}, cle: null }); },
  demarrer() {
    this.arreter();
    if (!this.base()) return;
    // (la première réponse contient les anciens signes de vie : on les note sans croire que ces téléphones sont là)
    let premier = true;
    this.ecouter("presence", p => { for (const [k, v] of Object.entries(p)) if (v && this.presences[k] !== v.t) { this.presences[k] = v.t; if (!premier) this.vus[k] = Date.now(); } premier = false; });
    this.ecouter("actions", a => { this.recues = a; this.traiter(); });
    this.minuteries.push(setInterval(() => { this.publierPhase(); this.traiter(); }, 700), setInterval(() => this.publierFiches(), 2500));
    this.publierFiches();
  },
  // Personnage tenu par un téléphone (signe de vie depuis moins de 5 minutes)
  connecte(nom) { return !!nom && Date.now() - (this.vus[this.cleDe(nom)] || 0) < 300000; },
  nombre() { return pjNoms().filter(n => this.connecte(n)).length; },
  cleDe(nom) { return sansAccentsMJ(nom).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "perso"; },

  // ---------- Dés et réactions demandés à un joueur précis ----------
  attentes: [], numero: 0,
  // En combat, ce personnage se déplace seulement en touchant sa carte (option « Déplacements en combat ») : ni ses mots ni le MJ ne bougent son pion.
  // Sans téléphone, sans carte à cases ou pion absent : comme avant, avec des mots.
  bougeSeul(nom) {
    if (!nom || !this.actif() || Reglages.lire().deplacementTel === false || !this.connecte(nom) || !Combat.vivants().length || !Partie.d?.tourPJ) return false;
    const { nom: carte, positions } = Grille.carte(); return !!carte && Grille.tactique(carte) && !!Grille.pion(nom, positions || []);
  },
  // Le joueur veut encore bouger après son action (bouton du téléphone, ou « … puis je recule ») : son tour n'est pas fini
  bougeApres(nom) {
    const b = Partie.d?.bougeApres; if (!this.bougeSeul(nom) || (Grille.resteDeplacement(nom) || 0) < 1.5) return false;
    if (b && b.nom === nom && b.round === (Partie.d.round || 0) && b.combat === (Partie.d.combatNo || 0)) return true;
    const act = Partie.d.derniereAction || "";
    // (« je me désengage » : c'est justement pour bouger ensuite)
    return act.startsWith(sansAccentsMJ(nom) + " :") && /\bdesengag|\b(puis|ensuite|et|apres)\b[^.;]*\b(recul\w*|m.eloign\w*|me repli\w*|me deplac\w*|bouge|m.ecarte|me mets a l.abri)\b/.test(act);
  },
  // Action écrite ou dite en combat par un joueur qui a son téléphone : ce qui n'est qu'un déplacement, ou une attaque trop lointaine,
  // est réglé tout de suite par l'application (sans appeler le MJ). Renvoie le texte à montrer, ou null
  consigneDeplacement(nom, texte) {
    const tp = Partie.d?.tourPJ; if (!tp || !memeNom(tp.nom, nom || "") || !this.bougeSeul(nom)) return null;
    const t = sansAccentsMJ(texte).toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim(), f = ficheParNom(Partie.d.fiches || [], nom); if (!f) return null;
    // Foncer : l'action qui double les cases bleues
    if (/^(je |j')?(fonce|cours|sprinte)\b[^,;]*$/.test(t) && !/\b(attaqu|frapp|tire|lance|poignard|cogne|et|puis)/.test(t)) {
      const r = Combat.actionSpeciale(`${f.nom} | Foncer`); if (!r) return null;
      if (/IMPOSSIBLE/.test(r.texte)) return { k: "refus", texte: r.texte };
      Partie.d.noteMJ = [Partie.d.noteMJ, `Déjà fait par l'application : ${r.texte}.`].filter(Boolean).join(" ");
      return { k: "ok", texte: `${f.nom} fonce : ses cases bleues sont doublées. Touche la carte pour y aller.` };
    }
    // « Je ferme la trappe », « je bloque la trappe avec le coffre » : même effet que les boutons de sa carte
    const geste = Grille.gesteDit(t), frappe = /\b(attaqu|frapp|tire sur|lance|poignard|cogne)/.test(t);
    if (geste && !frappe && Grille.trappeProche(nom, t) && !/\b((re)?mont|(re)?descend|grimp)/.test(t)) { const r = this.trappe(f.nom, geste); return { k: r.ok ? "ok" : "refus", texte: r.texte }; }
    // « Je monte l'échelle », « je descends l'escalier » : même effet que toucher 🪜 sur sa carte
    if ((/\b((re)?mont|(re)?descend|gravi|grimp|emprunt|prend)\w*\b.*\b(escaliers?|echelles?|trappe|marches|ecoutille|passage)\b/.test(t) || (/\b(mont|grimp|continu|descend)/.test(t) && Partie.d.montees?.[sansAccentsMJ(f.nom).toLowerCase()]?.combat === (Partie.d.combatNo || 0))) && !/\b(attaqu|frapp|tire|lance|poignard|cogne)/.test(t)) {
      const l = (this.casesPossibles(nom)?.passages || []), mots = t.split(/[^a-z]+/).filter(m => m.length > 3), note = q => mots.filter(m => sansAccentsMJ(q.n + " " + q.v).toLowerCase().includes(m)).length;
      const q = [...l].sort((a, b) => note(b) - note(a) || (a.m ?? 999) - (b.m ?? 999))[0];
      if (!q) return null;
      if (q.barre) return { k: "refus", texte: q.barre[0].toUpperCase() + q.barre.slice(1) + "." };
      if (q.m == null) return { k: "bouger", texte: `« ${q.n} » est trop loin pour ce tour : rapproche-toi en touchant une case bleue.` };
      setTimeout(() => { this.bouger(nom, q.c, q.r, true); if (/^(fermer|bloquer)$/.test(geste || "") && Grille.carteOu(f.nom) !== q.carte && Grille.trappeProche(f.nom)) this.trappe(f.nom, geste); }, 0); return { k: "ok", texte: `${f.nom} prend « ${q.n} »${q.suite ? " : il finira de passer à son prochain tour" : ""}.` };
    }
    if (/^(je |j'|on )?(m'|me |vais m'|vais me |vais )?(avance|avancer|recule|reculer|approche|approcher|rapproche|rapprocher|eloigne|eloigner|deplace|deplacer|bouge|bouger|ecarte|ecarter|fais (un|deux|trois|quatre|\d+) pas|marche|vais (vers|jusqu|a cote|pres|au contact|derriere|devant))\b(?!.*\b(et|puis|pour|en|,|;)\b)[^,;]*$/.test(t))
      return { k: "bouger", texte: `En combat, ${f.nom} se déplace en touchant une case bleue sur la carte de son téléphone.` };
    // Attaque d'arme contre un ennemi nommé qu'aucune de ses armes n'atteint d'ici
    if (f.forme || !/\b(attaqu\w*|frapp\w*|cogne|poignard\w*|tranche|tire)\b/.test(t) || (typeof sortAnnonce === "function" && sortAnnonce(f, t))) return null;
    const vises = Combat.vivants().filter(e => { const n = sansAccentsMJ(e.nom).toLowerCase(); return t.includes(n) || (t.includes(n.replace(/\s*\d+$/, "")) && Combat.vivants().filter(x => sansAccentsMJ(x.nom).toLowerCase().replace(/\s*\d+$/, "") === n.replace(/\s*\d+$/, "")).length === 1); });
    if (!vises.length) return null;
    // (même liste que l'onglet Attaques : « deux hachettes », « quatre javelines » comprises)
    const armes = (this.vueCombat(f).armes?.armes || []).map(a => calculerAttaque(f, `Attaque à ${a.n}`)).filter(c => c && !c.sort && c.arme), bout = n => sansAccentsMJ(n).toLowerCase().split(/[^a-z]+/).filter(m => m.length >= 4 && !/^(armes?|longue|courte|legere|lourde|deux|mains|guerre)$/.test(m)).map(m => m.replace(/s$/, ""));
    const citees = armes.filter(c => { const m = bout(c.arme); return m.length ? m.every(x => t.includes(x)) : /\b(mains nues|poings?|coup de pied)\b/.test(t) && /mains nues/i.test(c.arme); }), liste = citees.length ? citees : armes;
    if (!liste.length) return null;
    const pb = vises.map(e => { const l = liste.map(c => Grille.porteeArme(f.nom, e.nom, c.arme, c.distance || Grille.doitLancer(f.nom, e.nom, c.arme))); return l.every(x => x?.impossible) ? l.sort((a, b) => a.texte.length - b.texte.length)[0].texte.replace(/ : il faut d'abord s'approcher$/, "").replace(/ — d'où il est,[\s\S]*$/, "") : null; });
    // Trop loin pour l'arme de mêlée, mais une autre arme peut l'atteindre : on dit laquelle au MJ (il choisissait la masse, puis l'attaque était refusée)
    if (!citees.length && vises.length === 1) {
      const e = vises[0], bonnes = liste.filter(c => !Grille.porteeArme(f.nom, e.nom, c.arme, c.distance || Grille.doitLancer(f.nom, e.nom, c.arme))?.impossible).map(c => c.arme);
      if (bonnes.length && bonnes.length < liste.length) Partie.d.noteMJ = [Partie.d.noteMJ, `${f.nom} est à ${metresTexte(Grille.entre(f.nom, e.nom) ?? 1.5)} de ${e.nom} et ne se déplace pas : d'ici, seulement ${bonnes.join(" ou ")} peut l'atteindre. Utilise cette arme dans [JET].`].filter(Boolean).join(" ");
    }
    if (pb.some(x => !x)) return null;
    const reste = Grille.resteDeplacement(f.nom) || 0;
    return { k: "bouger", texte: `${pb[0][0].toUpperCase() + pb[0].slice(1)}. ${reste >= 1.5 ? `Touche d'abord une case bleue de la carte (il te reste ${metresTexte(reste)}), puis renvoie ton attaque.` : "Tu n'as plus de déplacement : choisis une autre action, ou finis ton tour."}` };
  },
  // Ce personnage lance ses dés sur son téléphone
  lance(nom) { return this.actif() && Reglages.lire().desTelephone !== false && this.connecte(nom); },
  // Ce qui vient d'arriver à un personnage et mérite une explication sur son téléphone (refus, sort annulé, attaque d'opportunité…)
  evenement(nom, k, txt) {
    const d = Partie.d; if (!d || !nom || !this.actif()) return;
    const l = (d.aideTel ||= {})[nom] ||= []; if (l.some(x => x.t === txt && (d.tours || 0) - x.n < 2)) return;
    l.push({ id: `${d.tours || 0}-${(d.aideNo = (d.aideNo || 0) + 1)}`, k, t: txt, n: d.tours || 0 }); if (l.length > 3) l.shift();
  },
  noter(ligne) {
    const t = String(ligne || "").replace(/^\S+\s/, ""), d = Partie.d; if (!d || !this.actif()) return;
    const propre = x => x.replace(/ (Raconte-le|Son tour est fini|Fais-)[\s\S]*$/, "").replace(/\s*\([^()]*\[[A-Z_]{2,}\][^()]*\)/g, "").replace(/\[[^\]]*\]/g, "").trim().slice(0, 260);
    const ajoute = (nom, k, txt) => this.evenement(nom, k, txt);
    for (const f of d.fiches || []) {
      if (!t.includes(f.nom)) continue;
      const nom = f.nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), sort = t.match(new RegExp(`^${nom} (?:dépense|lance)[\\s\\S]*RÉACTION d[^:]*: Contresort[^→]*→ (.+?) est ANNULÉ`));
      const refus = t.match(new RegExp(`(?:^|; )(${nom} (?:a déjà|n'a plus|n'a pas|ne connaît|ne peut|est en forme|est (?:paralys|étourdi|inconscient)|porte une armure)[^;]*)`));
      if (sort) ajoute(f.nom, "contre", `${sort[1]} n'a eu aucun effet.`);
      else if (refus && /IMPOSSIBLE|ne peut pas/.test(refus[1])) ajoute(f.nom, "refus", propre(refus[1]));
      else if (new RegExp(`ATTAQUE D'OPPORTUNITÉ — .* attaque ${nom} `).test(t)) ajoute(f.nom, "oppo", propre(t.replace(/^.*?— /, "").replace(/ \([^)]*\) : .*?→/, " :")));
    }
  },
  demanderDe(j, info) {
    j.telId = `${Date.now().toString(36)}${++this.numero}`; delete j.parTel;
    return new Promise(resolve => {
      this.attentes.push({ j, info, finir: v => { this.attentes = this.attentes.filter(x => x.j !== j); if (v !== undefined) j.parTel = true; resolve(v); } });
      this.publierPhase();
    });
  },
  finirDe(j) { this.attentes.find(x => x.j === j)?.finir(null); },
  // Téléphone parti, option coupée ou jet abandonné : on n'attend plus
  surveillerDes() { for (const x of [...this.attentes]) if (!guide.jets.includes(x.j) || !this.lance(x.j.perso)) x.finir(undefined); },
  demandes() {
    const l = [], tours = Partie.d?.tours || 0;
    for (const { j, info } of this.attentes) if (guide.jets.includes(j)) l.push({ id: j.telId, k: this.cleDe(j.perso), g: "de", nom: j.nomDemande || j.nom, ...(j.cible ? { cible: j.cible } : {}), de: info.d20 ? "d20" : info.texte, mod: info.mod || 0, nb: info.nb || 1, av: info.avantage || 0, min: info.min, max: info.max, ...(desPhysiques() ? { reel: 1 } : {}), ...(ddAffiche(j) ? { dd: ddAffiche(j) } : {}), ...(j.pourquoi ? { pq: j.pourquoi } : {}) });
    for (const j of guide.jets) if (j.resultat && j.telId && j.montre) l.push({ id: j.telId, k: this.cleDe(j.perso), g: "res", nom: j.nom, ...(j.dit ? { dit: j.dit } : {}), total: j.resultat.echecAuto ? "—" : j.resultat.total, detail: j.resultat.detail || "", ...(j.resultat.verdict?.texte ? { verdict: j.resultat.verdict.texte, bon: j.resultat.verdict.bon ? 1 : 0 } : {}) });
    // Réactions encore affichées sur la TV
    if ($("recit").querySelector(".reactions-pj button")) {
      for (const c of protectionsEnAttente()) l.push({ id: `p${tours}-${c.id}`, k: this.cleDe(c.protecteur), g: "reac", t: "Protéger un allié ?", x: `${c.attaquant} attaque ${c.cible}. Avec ton bouclier, tu peux lui donner un désavantage. Le dé est encore caché.`, oui: "🛡️ Je m'interpose", non: "Je laisse passer" });
      for (const o of Combat.reactionsPossibles()) { const c = Combat.coups.find(x => x.id === o.coup); l.push({ id: `r${tours}-${o.coup}-${o.type}`, k: this.cleDe(o.perso), g: "reac", t: "Une réaction ?", x: o.type === "contresort" ? `${c.attaquant} lance ${c.sort} (niveau ${c.niv}). Contresort dépense un emplacement de niveau 3 ou plus. Une seule réaction par round.` : `${c ? `${c.attaquant} t'attaque (${c.arme}) : ${c.total}${c.ca != null ? ` contre ta CA de ${c.ca}` : ""}.` : ""} Une seule réaction par round.`, oui: o.libelle.replace(new RegExp(`${o.perso.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} : `), ""), non: "Je la garde" }); }
    }
    return l;
  },
  repondre(d, a) {
    if (d.g === "de") {
      const x = this.attentes.find(y => y.j.telId === d.id); if (!x) return;
      if (a.type === "reel") {
        const v = String(a.texte || "").split(",").map(Number);
        if (v.length !== d.nb || v.some(n => !Number.isInteger(n) || n < d.min || n > d.max)) return;
        x.finir(v);
      } else x.finir(null);
      return;
    }
    const oui = a.type === "oui";
    if (d.id[0] === "p") { const c = protectionsEnAttente().find(y => d.id.endsWith(`-${y.id}`)); if (c) decider(c.id, oui); return; }
    const o = Combat.reactionsPossibles().find(y => d.id.endsWith(`-${y.coup}-${y.type}`)); if (!o) return;
    if (oui) { utiliserReaction(o); return; }
    Combat.refuserReaction(o.perso, o.type); statut(`📱 ${echapper(o.perso)} garde sa réaction.`);
    Partie.sauver(); afficherReactions(); programmerJets(200);
  },

  // ---------- Qui doit écrire ? ----------
  phase() {
    const d = Partie.d, noms = pjNoms(), cles = l => l.map(n => this.cleDe(n)), combat = Combat.vivants().length > 0;
    const dire = (mode, msg, pour = [], x = {}) => ({ id: `${Partie.id || 0}-${d?.tours || 0}-${this.n}-${mode}-${pour.length === 1 ? cles(pour)[0] : ""}`, mode, msg, pour: cles(pour), faits: [], combat, ...x });
    if (!d || !(d.fiches || []).length) return dire("attente", "La partie n'a pas encore commencé.");
    if (enPause || ["ecranAccueil", "ecranGroupe", "ecranOptions", "ecranFin", "ecranCampagnes"].some(ouvert)) return dire("attente", "La partie est en pause.");
    // Tour de table : chacun écrit en secret, tout part ensemble
    if (tdt.actif) return dire("table", "Que fais-tu ? Tout le monde écrit en même temps, en secret.", tdt.ordre, { faits: cles(tdt.ordre.filter(n => n in tdt.actions)) });
    if (occupe) return dire("attente", "Le Maître du Jeu raconte…");
    if ($("recit").querySelector(".reactions-pj button") && (suiteTour || guide.jets.some(j => !j.resultat))) {
      const qui = [...new Set([...protectionsEnAttente().map(c => c.protecteur), ...Combat.reactionsPossibles().map(o => o.perso)])], tel = qui.filter(n => this.connecte(n));
      return dire("attente", tel.length === qui.length ? `${tel.join(" et ")} choisi${tel.length > 1 ? "ssent" : "t"} une réaction.` : "Une réaction est possible : choisissez sur la TV.");
    }
    if (suiteTour) return dire("continuer", "Regardez les dés sur la TV.", noms);
    if (this.attentes.length && !animationDe) { const n = [...new Set(this.attentes.map(x => x.j.perso))]; return dire("attente", `🎲 ${n.join(", ")} lance${n.length > 1 ? "nt leurs dés" : " son dé"}.`); }
    if (guide.jets.some(j => !j.resultat) || animationDe) return dire("attente", "🎲 Les dés roulent sur la TV.");
    const actifs = pjActifs(), tour = d.dernier?.aides?.tour || "", vise = actifs.find(n => memeNom(n, tour));
    if (vise) return dire("tour", combat ? "C'est ton tour de combat !" : "Le Maître du Jeu s'adresse à toi.", [vise], { tour: vise });
    if (combat && tour && !/^(groupe|tous|tout le monde)$/i.test(tour)) return dire("attente", `Tour de ${tour}.`);
    return dire("libre", "Le premier qui envoie son action la joue.", actifs);
  },
  async publierPhase() {
    this.surveillerDes();
    if (this.enEcriture || Date.now() < (this.pauseJusqua || 0)) return;
    const p = this.phase();
    // Dernier récit du MJ, pour le relire sur le téléphone (jamais avant que la TV l'affiche)
    const attend = typeof voileVoix !== "undefined" && voileVoix ? new Set(voileVoix.caches().map(p => +p.dataset.seg.slice(1))) : new Set();
    const recit = (Partie.d?.dernier?.segments || []).filter((s, i) => !attend.has(i)).map(s => s.texte).join("\n").slice(0, 2500);
    const persos = (Partie.d?.fiches || []).map(f => ({ cle: this.cleDe(f.nom), nom: f.nom, classe: `${f.classe || ""}${f.niveau ? ` · niv. ${f.niveau}` : ""}`, couleur: couleurJoueur(f.nom) }));
    const etat = { phase: p, recit, persos, titre: Partie.d?.titre || "", carte: this.vueCarte(p), sortsJeu: this.nomsSorts(), demandes: this.demandes() };
    const change = Object.fromEntries(Object.entries(etat).filter(([k, v]) => JSON.stringify(v) !== this.publie["e:" + k]));
    if (!Object.keys(change).length) return;
    // Quelqu'un a bougé ou agi : les cibles possibles des sorts changent aussi
    if (change.carte || change.phase) this.publierFiches();
    this.enEcriture = true;
    try { await this.ecrire("etat", change, "PATCH"); Object.entries(change).forEach(([k, v]) => { this.publie["e:" + k] = JSON.stringify(v); }); }
    catch (e) { this.erreur = /fetch|Load failed|Network/i.test(e.message) ? "base injoignable (Internet ?)" : e.message; this.pauseJusqua = Date.now() + 5000; }
    finally { this.enEcriture = false; }
  },
  // Assistant de niveau et de sorts : un seul envoi à la fois par joueur, toujours avec l'état du moment
  // (deux envois qui se croisaient laissaient le téléphone sur « Le Maître du Jeu consulte les règles… »)
  async envoyerAssistant(k, nom) {
    const E = (this.envoisAssistant ||= {}), cle = `${k}:assist`;
    if (E[k]) { E[k] = 2; return; }
    try {
      do {
        E[k] = 1;
        const f = ficheParNom(Partie.d?.fiches || [], nom), x = f ? this.vueAssistant(f) : null, j = JSON.stringify(x ?? null);
        if (j !== this.publie[cle]) { await this.ecrire(`fiches/${k}/assist`, x ?? null); this.publie[cle] = j; }
      } while (E[k] === 2);
    } catch { delete this.publie[cle]; }
    finally { delete E[k]; }
  },
  async publierFiches() {
    if (this.enFiches) { this.fichesEncore = true; return; }
    if (Date.now() < (this.pauseJusqua || 0) || !Partie.d) return;
    this.enFiches = true;
    try {
      // Autre campagne : on repart de zéro (les fiches de l'ancienne disparaissent des téléphones)
      if (this.cle !== Partie.id) { await this.ecrire("", { fiches: null, actions: null }, "PATCH"); this.cle = Partie.id; this.publie = {}; this.traites = {}; this.assistants = {}; this.file = []; }
      for (const f of Partie.d.fiches || []) {
        if (!f.nom) continue;
        const k = this.cleDe(f.nom), vue = this.vueFiche(f);
        delete vue.assist; this.envoyerAssistant(k, f.nom);
        const change = Object.fromEntries(Object.entries(vue).filter(([s, v]) => JSON.stringify(v) !== this.publie[`${k}:${s}`]));
        if (!Object.keys(change).length) continue;
        await this.ecrire(`fiches/${k}`, change, "PATCH");
        Object.entries(change).forEach(([s, v]) => { this.publie[`${k}:${s}`] = JSON.stringify(v); });
      }
    } catch (e) { this.erreur = /fetch|Load failed|Network/i.test(e.message) ? "base injoignable (Internet ?)" : e.message; this.pauseJusqua = Date.now() + 5000; }
    finally { this.enFiches = false; if (this.fichesEncore) { this.fichesEncore = false; setTimeout(() => this.publierFiches(), 150); } }
  },

  // ---------- Carte de combat : cases où le personnage dont c'est le tour peut aller ----------
  // Cases atteignables : mêmes règles que la surbrillance bleue de la TV (murs, portes, terrain difficile, cases occupées, brouillard)
  casesPossibles(nom) {
    const { nom: carte, positions } = Grille.carte(), moi = Grille.pion(nom, positions || []);
    if (!moi || !Grille.tactique(carte)) return null;
    const T = Grille.aDisposition(carte) ? Grille.terrain(carte) : null, reste = Grille.resteDeplacement(nom), A = Grille.celluleDe(moi, carte);
    const cellules = positions.filter(p => p !== moi && !(ficheParNom(Partie.d.fiches || [], p.nom)?.pv <= 0) && !(Combat.trouver(p.nom)?.pv <= 0)).map(p => ({ ...Grille.celluleDe(p, carte), e: !!Combat.trouver(p.nom) }));
    const res = [], passages = [];
    let vis = null;
    if (T) {
      const i = q => q.r * T.cols + q.c, occupees = new Set(cellules.map(i)), nage = Grille.typeCase(T, A.c, A.r) === "e";
      vis = Grille.visibles(carte, positions);
      if (reste > 0) for (const [k, cout] of Grille.atteignables(T, A, reste, new Set(cellules.filter(q => q.e).map(i)))) {
        const c = k % T.cols, r = (k / T.cols) | 0;
        if ((c === A.c && r === A.r) || occupees.has(k) || !Grille.caseLibre(T, carte, c, r) || (!nage && Grille.typeCase(T, c, r) === "e") || (Grille.brumeActive() && vis && !vis.vu.has(k) && !vis.deja[k])) continue;
        res.push({ c, r, m: Math.round(cout * 10) / 10 });
      }
      // 🪜 Escaliers, échelles et trappes connus qui mènent à une autre carte : m = distance s'il peut les prendre ce tour-ci
      const L = T.objets.filter(o => Grille.lienExterne(o, carte) && Grille.trouve(T, o) && (!vis || vis.vu.has(i(o)) || vis.deja[i(o)]));
      if (L.length) { const at = Grille.atteignables(T, A, Math.max(0, reste), new Set(cellules.filter(q => q.e).map(i)));
        for (const o of L) {
          const la = (o.c === A.c && o.r === A.r) || !!Grille.monteeDe(nom, o, carte), d = la ? 0 : at.get(i(o)), h = Grille.coutMontee(nom, o, carte), b = Grille.barrage(nom, o, carte) || (Grille.placeArrivee(o, carte) ? null : { texte: "il n'y a plus de place de l'autre côté" }), tr = Grille.trappe(o, carte)?.etat;
          // m = mètres en tout (trajet + montée) ; suite = il n'a pas assez pour finir ce tour-ci ; barre = raison pour laquelle il ne peut pas passer
          const ok = !b && d != null && d <= reste + 0.01 && (d + h <= reste + 0.01 || reste - d >= 1.5);
          passages.push({ o, carte, d: d ?? null, h, c: o.c, r: o.r, n: o.nom, v: Grille.titreCarte(Grille.lienExterne(o, carte).carte), m: ok ? Math.round((d + h) * 10) / 10 : null, suite: ok && d + h > reste + 0.01, barre: b?.texte || "", tr: tr && tr !== "ouverte" ? tr : "", g: Grille.naturePassage(o, carte).genre });
        } }
    } else for (let n = Math.floor(reste / 1.5), dc = -n; dc <= n; dc++) for (let dr = -n; dr <= n; dr++)
      if ((dc || dr) && !cellules.some(q => q.c === A.c + dc && q.r === A.r + dr)) res.push({ c: A.c + dc, r: A.r + dr, m: 1.5 * Math.max(Math.abs(dc), Math.abs(dr)) });
    return { carte, positions, T, vis, moi: A, reste, cases: res, passages };
  },
  desengage(nom) { const d = Partie.d.desengage; return !!d && d.nom === nom && d.round === (Partie.d.round || 0) && d.combat === (Partie.d.combatNo || 0); },
  vueCarte(p) {
    const noms = pjNoms(), qui = Partie.d?.tourPJ?.nom || p.tour;
    if (!Combat.vivants().length || !qui || p.mode === "attente" && enPause) return null;
    const { nom, positions } = Grille.carte(), actif = p.mode === "tour" && p.combat, large = actif && this.zoneLarge === this.cleDe(qui);
    if (!actif || this.zoneLarge !== this.cleDe(qui)) this.zoneLarge = null;
    if (!positions?.length || !Grille.pion(qui, positions)) return null;
    // Calcul refait seulement quand quelque chose a bougé
    const cle = JSON.stringify([nom, positions.map(x => [x.nom, x.x, x.y]), qui, actif, large, this.bougeSeul(qui), this.desengage(qui), Grille.resteDeplacement(qui), Combat.vivants().map(e => e.nom), (Partie.d.fiches || []).map(f => f.pv > 0), Grille.aDisposition(nom) ? [Grille.terrain(nom).etat.portes, Grille.terrain(nom).etat.breches, Grille.terrain(nom).etat.trouves] : 0, Partie.d.trappes, Partie.d.montees, Partie.d.interaction, Partie.d.tourPJ?.autres, Partie.d.tourPJ?.attaques, Object.values(Partie.d.ailleurs || {}).map(l => l.map(x => [x.nom, x.x, x.y]))]);
    if (cle === this.cleCarte) return this.carteVue;
    this.cleCarte = cle;
    const v = this.casesPossibles(qui);
    if (!v) return (this.carteVue = null);
    const e = Grille.echelle(nom), R = large ? 18 : Math.max(6, Math.min(13, Math.ceil(v.reste / 1.5) + 2)), cols = v.T?.cols || Math.floor(e.W / e.cx) + 2, rows = v.T?.rows || Math.floor(e.H / e.cy) + 2;
    const w = { c0: Math.max(1, v.moi.c - R), r0: Math.max(1, v.moi.r - R), c1: Math.min(cols - 1, v.moi.c + R), r1: Math.min(rows - 1, v.moi.r + R) };
    // 0 = jamais vu, 1 = déjà vu, 2 = en vue (le téléphone cache le reste, comme la TV)
    let vue = "";
    if (v.vis && Grille.brumeActive()) for (let r = w.r0; r <= w.r1; r++) for (let c = w.c0; c <= w.c1; c++) { const i = r * v.T.cols + c; vue += v.vis.vu.has(i) ? 2 : v.vis.deja[i] ? 1 : 0; }
    const pions = positions.filter(x => !v.vis || Grille.pionVisible(nom, x, v.vis)).map(x => {
      const f = ficheParNom(Partie.d.fiches || [], x.nom), en = !f && Combat.trouver(x.nom);
      return { n: f?.nom || x.nom, t: f ? "pj" : en ? "ennemi" : "pnj", ...Grille.celluleDe(x, nom), ko: f ? !(f.pv > 0) : !!en && en.pv <= 0, ...(en ? { al: Grille.allonge(en.nom) } : {}), ...(f ? { k: this.cleDe(f.nom), coul: couleurJoueur(f.nom) } : {}) };
    }).filter(x => !(x.t === "ennemi" && x.ko));
    return (this.carteVue = { ...(this.bougeSeul(qui) ? { seul: 1 } : {}), img: `assets/cartes/${nom}`, titre: Grille.titreCarte(nom), cx: e.cx, cy: e.cy, ox: e.pxOx, oy: e.pxOy, w, vue, pions, ...((l => l.length ? { br: l } : {})((v.T?.etat.breches || []).filter(b => b.c >= w.c0 && b.c <= w.c1 && b.r >= w.r0 && b.r <= w.r1).map(b => ({ c: b.c, r: b.r, c2: b.c2, r2: b.r2, cases: b.cases || [] })))), ...((l => l.length ? { pa: l } : {})(v.passages.filter(q => q.c >= w.c0 && q.c <= w.c1 && q.r >= w.r0 && q.r <= w.r1).map(({ c, r, n, v: ou, m, h, suite, barre, tr, g }) => ({ c, r, n, v: ou, ...(h ? { h } : {}), ...(g === "echelle" ? { e: 1 } : {}), ...(tr ? { t: tr } : {}), ...(barre ? { x: barre } : {}), ...(actif && m != null ? { m, ...(suite ? { s: 1 } : {}) } : {}) })))), ...((x => { const l = actif && x ? Grille.gestesTrappe(qui, x) : []; return l.length ? { tr: { n: x.o.nom, g: l } } : {}; })(Grille.trappeProche(qui))), qui, k: this.cleDe(qui), reste: v.reste, des: this.desengage(qui),
      cases: actif ? v.cases.filter(q => q.c >= w.c0 && q.c <= w.c1 && q.r >= w.r0 && q.r <= w.r1).map(q => `${q.c},${q.r},${q.m}`).join(";") : "" });
  },
  // Le joueur a touché une case : l'application déplace le pion avec toutes les règles (pièges, attaques d'opportunité…)
  // (prendre : il a touché 🪜 et veut changer d'étage ; la distance jusqu'au passage est comptée, puis il arrive de l'autre côté)
  bouger(nom, c, r, prendre = false) {
    const v = this.casesPossibles(nom), pa = prendre && v?.passages.find(q => q.c === c && q.r === r && q.m != null);
    if (!v || (prendre ? !pa : !v.cases.some(q => q.c === c && q.r === r))) return;
    const pos = v.positions.map(p => ({ ...p })), moi = Grille.pion(nom, pos), notes = [], etages = [];
    if (!pa || pa.d > 0) { Object.assign(moi, Grille.centreDe(c, r, v.carte)); delete moi.decale; } delete moi.ordre; if (pa) moi._prendre = pa.o; else if (Partie.d.montees) delete Partie.d.montees[sansAccentsMJ(moi.nom).toLowerCase()];
    Combat.viderCoups();
    // (« depTel » mis de côté : après un Désengagement, le deuxième bout de déplacement était annulé par la règle « le MJ ne remet pas ce pion ailleurs »)
    const dt = Partie.d.depTel; Partie.d.depTel = null; Grille._doigt = true;
    let res; try { res = Grille.deplacer(v.carte, pos, this.desengage(nom) ? `${nom} se désengage` : "", "", notes, etages); } finally { Partie.d.depTel = dt; Grille._doigt = false; }
    // Il a changé d'étage : la TV et son téléphone montrent la carte où il est maintenant
    const monte = !!pa && Grille.suivreTour(nom); if (monte) res = { ...res, nomCarte: Grille.carte().nom, positions: Grille.carte().positions };
    const fait = Math.max(0, v.reste - Grille.resteDeplacement(nom)), d = Partie.d;
    d.depTel = { nom, round: d.round || 0, combat: d.combatNo || 0, m: (d.depTel?.nom === nom && d.depTel.round === (d.round || 0) && d.depTel.combat === (d.combatNo || 0) ? d.depTel.m : 0) + fait };
    if (d.dernier) { d.dernier.nomCarte = res.nomCarte; d.dernier.positions = res.positions; }
    Carte.dessiner($("canvas"), res.nomCarte, res.positions).catch(() => {});
    afficherGroupe();
    statut(`📱 ${echapper(nom)} se déplace de ${metresTexte(fait)}.${etages.length && !monte ? ` 🪜 ${echapper(etages[etages.length - 1].replace(/ \(carte [\w.-]+\)/g, ""))}.` : monte ? ` 🪜 Il est maintenant sur : ${echapper(Grille.titreCarte(res.nomCarte))}.` : notes.length ? " " + echapper(notes[0]) : ""}`);
    if (!res.attaques.length && !res.jets.length) { Partie.sauver(); afficherGuide(guide.source); return; }
    // Attaque d'opportunité, piège, chute : les dés s'affichent sur la TV, puis le MJ raconte
    const lignes = res.attaques.length ? res.attaques : [`${nom} se déplace : ${notes.join(" ; ") || "un jet est nécessaire"}`];
    this.n++; resultatsAffiches = lignes.slice();
    const bloc = document.createElement("div"); bloc.className = "resultats-combat tour-ennemi";
    bloc.innerHTML = `<div class="titre">🎲 Pendant le déplacement ${echapper(Combat.deNom ? Combat.deNom(nom) : "de " + nom)}</div><div class="lignes-res">${lignes.map(htmlLigneDe).join("")}</div>`;
    $("recit").querySelectorAll(".resultats-combat").forEach(x => x.remove()); ($("recit").querySelector("h1") || $("recit").firstChild)?.after(bloc); $("recit").scrollTop = 0;
    const texte = `${nom} s'est déplacé de ${metresTexte(fait)} sur la carte : ${lignes.join(" ; ")}`;
    if (res.jets.length) {
      d.resultatsEnAttente = texte; guide.jets = res.jets.map(j => ({ ...j })); if (guide.source) guide.source.jets = res.jets.map(j => ({ ...j }));
      Partie.sauver(); afficherGuide(guide.source); afficherReactions(); programmerJets(1500); return;
    }
    const m = `[RÉSULTATS LANCÉS PAR L'APPLICATION — ils sont définitifs] ${texte} Raconte ces résultats tels quels (sans changer les chiffres ni redemander de jet), puis rends la main à ${nom} s'il est conscient : c'est toujours son tour, il n'a pas encore utilisé son action.`;
    Partie.sauver(); afficherReactions();
    if (pauseNecessaire()) { cacherGuide(); attendreContinuer(m); } else envoyer(m, "brut-auto");
  },

  // Trappe à côté de lui : fermer ou ouvrir (gratuit), bloquer, débloquer ou forcer (action)
  trappe(nom, geste) {
    const r = Grille.manierTrappe(nom, geste), d = Partie.d; statut(`📱 🪜 ${echapper(r.texte)}.`);
    if (!r.ok) { this.evenement(nom, "refus", r.texte); this.publierPhase(); return r; }
    if (r.deja) return r;
    d.noteMJ = [d.noteMJ, `Déjà fait par l'application : ${r.texte}.`].filter(Boolean).join(" ");
    Carte.dessiner($("canvas"), Grille.carte().nom, Grille.carte().positions).catch(() => {});
    if (r.jets) {
      d.resultatsEnAttente = r.texte; this.n++; guide.jets = r.jets.map(j => ({ ...j })); if (guide.source) guide.source.jets = r.jets.map(j => ({ ...j }));
      Partie.sauver(); afficherGuide(guide.source); programmerJets(1500); return r;
    }
    Partie.sauver(); afficherGuide(guide.source); return r;
  },

  // ---------- Actions reçues ----------
  // Texte d'un joueur : sans crochets (blocs du MJ) ni « ; Nom : » (tour de table), 500 caractères au plus
  propre(t) { return String(t || "").replace(/[\[\]{}⟦⟧⟪⟫]/g, "").replace(/;/g, ",").replace(/\s+/g, " ").trim().slice(0, 500); },
  traiter() {
    for (const [k, a] of Object.entries(this.recues || {})) {
      if (!a || !a.ts || this.traites[k] === a.ts) continue;
      const ph = this.phase();
      // Dé lancé ou réaction choisie : seulement par le joueur à qui on le demande
      if (k.startsWith("rep-")) {
        const q = k.slice(4), d = this.demandes().find(x => x.id === a.phase && x.k === q && x.g !== "res");
        if (d && d.g !== "de" && occupe) continue;
        this.traites[k] = a.ts; if (!d) continue;
        this.vus[q] = Date.now(); this.repondre(d, a); this.publierPhase(); continue;
      }
      // Don d'un objet, montée de niveau, sorts préparés : à tout moment, mais pas pendant que le MJ modifie les fiches
      if (/^(dn|nv)-/.test(k)) {
        const q = k.slice(3), nom = pjNoms().find(n => this.cleDe(n) === q);
        if (k[0] === "d" && occupe) continue;
        this.traites[k] = a.ts; if (!nom) continue;
        this.vus[q] = Date.now(); if (k[0] === "d") this.donner(nom, a); else this.assister(q, nom, a).catch(e => console.warn("Téléphones :", e)); continue;
      }
      // « Annuler ma dernière action » (ou mon dernier dé) : seulement la sienne
      if (k.startsWith("an-")) {
        if (occupe || animationDe) continue;
        this.traites[k] = a.ts; const nom = pjNoms().find(n => this.cleDe(n) === k.slice(3));
        if (nom && annulablePar(nom)) { this.vus[k.slice(3)] = Date.now(); annulerDerniere("joueur"); this.publierFiches(); this.publierPhase(); return; }
        continue;
      }
      // Zone de sort essayée sur la carte : on répond qui serait touché
      if (k.startsWith("zo-")) {
        this.traites[k] = a.ts; const q = k.slice(3), nom = pjNoms().find(n => this.cleDe(n) === q);
        if (nom && ph.mode === "tour" && ph.combat && ph.pour.includes(q)) { this.vus[q] = Date.now(); if (a.fin) { this.zoneLarge = null; this.publierPhase(); } else this.montrerZone(q, nom, a); }
        continue;
      }
      // Pion déplacé du doigt : seulement pendant son propre tour de combat
      if (k.startsWith("mv-")) {
        this.traites[k] = a.ts;
        const nom = pjNoms().find(n => this.cleDe(n) === k.slice(3));
        if (nom && a.phase === ph.id && ph.mode === "tour" && ph.combat && ph.pour.includes(k.slice(3)) && Number.isInteger(a.c) && Number.isInteger(a.r)) { this.vus[k.slice(3)] = Date.now(); if (typeof a.g === "string") { if (/^(fermer|ouvrir|bloquer|debloquer|forcer)$/.test(a.g)) this.trappe(nom, a.g); } else this.bouger(nom, a.c, a.r, a.p === 1); return; }
        continue;
      }
      if (a.phase !== ph.id || !ph.pour.includes(k)) { if (a.phase !== ph.id && ph.mode !== "attente") this.traites[k] = a.ts; continue; }
      const nom = pjNoms().find(n => this.cleDe(n) === k), texte = this.propre(a.texte);
      if (!nom) continue;
      this.traites[k] = a.ts; this.vus[k] = Date.now();
      if (ph.mode === "continuer") { if (a.type === "continuer") { this.n++; continuerTour(); } return; }
      if (a.type !== "passer" && a.type !== "fin" && !texte) continue;
      if (ph.mode === "table") {
        // La TV dit seulement que le joueur est prêt, jamais ce qu'il a écrit
        tdt.actions[nom] = a.type === "passer" ? null : texte; if (tdt.actions[nom]) noterDeAnnonce(nom, texte);
        statut(`📱 ${echapper(nom)} est prêt.`);
        const reste = tdt.ordre.filter(n => !(n in tdt.actions));
        if (!reste.length) { this.n++; envoyerTdt(); return; }
        if (memeNom(orateur || "", nom)) choisirOrateur(reste.find(n => !this.connecte(n)) || reste[0]);
        afficherGuide(Partie.d.dernier?.aides);
        continue;
      }
      this.n++; choisirOrateur(nom); this.zoneLarge = null; delete Partie.d.zoneTel;
      if (a.zone && ph.combat) {
        const z = this.calculerZone(nom, String(a.zone.s || ""), a.zone.c | 0, a.zone.r | 0);
        if (z && !z.pb) Partie.d.zoneTel = { nom, sort: z.sort, cibles: z.touches, c: a.zone.c | 0, r: a.zone.r | 0, round: Partie.d.round || 0, combat: Partie.d.combatNo || 0 };
      }
      if (a.apres && ph.combat) Partie.d.bougeApres = { nom, round: Partie.d.round || 0, combat: Partie.d.combatNo || 0 }; else if (ph.combat) Partie.d.bougeApres = null;
      envoyer(a.type === "fin" ? `${nom} finit son tour.` : texte, "suggestion");
      return;
    }
  },

  // ---------- Messages secrets du MJ : [SECRET] Lila | Tu remarques que… [/SECRET] ----------
  secret(nom, texte) {
    const f = ficheParNom(Partie.d.fiches || [], nom); if (!f || !texte) return null;
    const l = ((Partie.d.secrets ||= {})[f.nom] ||= []); l.push({ id: `${Partie.d.tours || 0}-${l.length}`, x: texte.slice(0, 600) }); if (l.length > 12) l.shift();
    return this.connecte(f.nom) ? `🤫 ${f.nom} reçoit un message sur son téléphone.` : `🤫 Pour ${f.nom} : ${texte}`;
  },

  // ---------- Donner un objet ou de l'or ----------
  async avisDon(k, ok, t) { try { await this.ecrire(`fiches/${k}/avis`, { ts: Date.now(), ok: ok ? 1 : 0, t }); } catch {} },
  donner(nom, a) {
    const f = ficheParNom(Partie.d.fiches || [], nom), vers = (Partie.d.fiches || []).find(x => x !== f && this.cleDe(x.nom) === a.a), k = this.cleDe(nom);
    if (!f || !vers) return;
    const d = Grille.entre(f.nom, vers.nom), etage = d == null && !!(Grille.carte().positions || []).length && !!Grille.pion(f.nom, Grille.carte().positions) !== !!Grille.pion(vers.nom, Grille.carte().positions);
    if ((f.pv ?? 1) <= 0) return this.avisDon(k, 0, "Tu es inconscient.");
    if (etage || d === Infinity) return this.avisDon(k, 0, `${vers.nom} n'est pas au même endroit que toi.`);
    if (Combat.vivants().length && d != null && d > 1.5) return this.avisDon(k, 0, `En combat, il faut être au contact : ${vers.nom} est à ${metresTexte(d)}.`);
    let quoi = "";
    if (a.or || a.argent) {
      const ent = x => Math.max(0, Math.floor(+x || 0)), n = ent(a.or) * 100 + ent(a.pa) * 10 + ent(a.pc); if (!(n > 0) || n > cuivreDe(f)) return this.avisDon(k, 0, `Tu n'as que ${texteOr(f)}.`);
      f.po = (cuivreDe(f) - n) / 100; vers.po = (cuivreDe(vers) + n) / 100; quoi = texteSomme(n);
    } else {
      const inv = f.inventaire || [], i = inv[a.i] === a.o ? a.i : inv.indexOf(a.o); if (i < 0) return this.avisDon(k, 0, "Cet objet n'est plus dans ton sac.");
      const m = inv[i].match(/^(\d+)\s+(.+)$/), n = m ? Math.max(1, Math.min(+m[1], Math.floor(+a.n) || +m[1])) : 0;
      if (m && n < +m[1]) { inv[i] = `${+m[1] - n} ${m[2]}`; quoi = `${n} ${m[2]}`; } else quoi = inv.splice(i, 1)[0];
      // (même objet compté : on additionne)
      const j = m ? (vers.inventaire ||= []).findIndex(o => sansAccentsMJ(o).replace(/^\d+\s+/, "") === sansAccentsMJ(m[2]) && /^\d/.test(o)) : -1;
      if (j >= 0) vers.inventaire[j] = `${+vers.inventaire[j].match(/^\d+/)[0] + (n || +m[1])} ${m[2]}`; else (vers.inventaire ||= []).push(quoi);
      const p = penalitesArmure(f); if (p.armure || p.bouclier || armureNommee(quoi) || /bouclier/i.test(quoi)) verifierFiches([]);
    }
    Partie.d.noteMJ = [Partie.d.noteMJ, `${f.nom} a donné ${quoi} à ${vers.nom} (déjà fait sur les fiches : n'écris ni [OBJET] ni [PO] pour cela).`].filter(Boolean).join(" ");
    Journal.ajouter?.(`🎒 ${f.nom} donne ${quoi} à ${vers.nom}`);
    Partie.sauver(); afficherGroupe(); this.publierFiches(); statut(`🎒 ${echapper(f.nom)} donne ${echapper(quoi)} à ${echapper(vers.nom)}.`);
    this.avisDon(k, 1, `Tu as donné ${quoi} à ${vers.nom}.`); this.avisDon(this.cleDe(vers.nom), 1, `${f.nom} te donne ${quoi}.`);
  },

  // ---------- Montée de niveau et sorts préparés : chacun sur son téléphone, tous en même temps ----------
  assistants: {}, file: [],
  attendNiveau(nom) { return (Partie.d?.niveauxEnAttente || []).filter(n => memeNom(n.nom, nom)).sort((a, b) => a.niveau - b.niveau)[0]; },
  attendSorts(nom) { return (Partie.d?.preparationsEnAttente || []).some(n => memeNom(n, nom)); },
  vueAssistant(f) {
    const k = this.cleDe(f.nom), N = this.assistants[k], n = this.attendNiveau(f.nom), occ = this.file.some(x => x.k === k);
    if (occ) return { e: "file" };
    if (!N) return n ? { e: "niveau", niveau: n.niveau } : this.attendSorts(f.nom) ? { e: "sorts" } : null;
    const base = { mode: N.mode, niveau: N.niveau, e: N.etape };
    if (N.etape === "erreur") return { ...base, t: N.erreur };
    if (N.etape === "classe") return { ...base, options: N.optionsClasse.map(c => ({ n: c.nom, id: c.id, ...(classesDeFiche(f).some(x => x.id === c.id) ? { c: 1 } : {}) })) };
    if (N.etape === "gains") return { ...base, gains: N.gains };
    if (N.etape === "pv") return { ...base, de: N.de, mod: N.modCON, plus: N.bonusPV, moyenne: Math.max(1, N.de / 2 + 1 + N.modCON) + N.bonusPV, gain: N.gainPV || 0 };
    if (N.etape === "choix" && N.mode === "prep") return { ...base, nombre: N.questions.length, aide: N.questions[0].aide || "", options: N.questions[0].options.map(o => ({ n: o.nom, d: o.desc || "", ...((N.fiche.sortsPrepares || []).includes(o.nom) ? { h: 1 } : {}), ...(o.conseil ? { c: 1 } : {}) })) };
    if (N.etape === "choix") { const q = N.questions[N.q]; return { ...base, q: N.q, titre: q.titre, aide: q.aide || "", rang: q.rang || 1, total: q.total || 1, options: optionsNiveau(N).map(o => ({ n: o.nom, d: o.desc || "", ...(o.conseil ? { c: 1 } : {}) })) }; }
    if (N.etape === "recap") return { ...base, gain: N.gainPV, pvMax: (f.pvMax || 0) + N.gainPV, choix: N.reponses.filter(x => !x.ignorer).map(x => `${x.titre} : ${x.valeur}`) };
    return base;
  },
  async assister(k, nom, a) {
    const f = ficheParNom(Partie.d.fiches || [], nom), c = String(a.c || ""), v = String(a.v ?? ""); let N = this.assistants[k];
    if (!f) return;
    // Réponse immédiate, sans attendre la prochaine mise à jour de toutes les fiches
    const montrer = () => this.envoyerAssistant(k, nom);
    if (c === "plustard") { delete this.assistants[k]; return montrer(); }
    if (c === "ouvrir" || c === "reessayer") {
      const n = this.attendNiveau(nom); N = null;
      if (n) N = nouveauNiveau(f, n.niveau); else if (this.attendSorts(nom) || a.v === "sorts") N = nouvellePreparation(f);
      if (!N) return; this.assistants[k] = N; montrer();
      if (N.etape === "chargement") { await (N.mode === "prep" ? chargerPreparation(N) : chargerNiveau(N)); montrer(); }
      return;
    }
    if (!N) return montrer();
    if (c === "classe" && N.etape === "classe" && N.optionsClasse.some(x => x.id === v)) { classeDuNiveau(N, v); montrer(); await chargerNiveau(N); }
    else if (c === "suite" && N.etape === "gains") N.etape = "pv";
    else if (c === "suite" && N.etape === "pv" && N.gainPV) { N.etape = N.questions.length ? "choix" : "recap"; N.q = 0; }
    else if (c === "pv" && N.etape === "pv" && !N.gainPV) {
      const d = v === "moyenne" ? N.de / 2 + 1 : /^\d+$/.test(v) && +v >= 1 && +v <= N.de ? +v : 1 + Math.floor(Math.random() * N.de);
      N.gainPV = Math.max(1, d + N.modCON) + N.bonusPV;
    }
    else if (c === "choix" && N.etape === "choix" && N.mode !== "prep") { const o = optionsNiveau(N).find(x => x.nom === v); if (o) choisirNiveau(N, o); }
    else if (c === "sorts" && N.mode === "prep" && N.etape === "choix") {
      let l = []; try { l = JSON.parse(v); } catch {} const permis = new Set(N.questions[0].options.map(o => o.nom)); l = [...new Set(l)].filter(x => permis.has(x)).slice(0, N.questions.length);
      if (!l.length) return; N.reponses = l.map((x, q) => ({ q, titre: "Sort préparé", valeur: x })); validerPreparation(N); delete this.assistants[k]; afficherGuide(Partie.d.dernier?.aides);
    }
    else if (c === "retour") { if (N.etape === "choix") { const q = questionValide(N.q - 1, -1, N); if (q >= 0) { N.q = q; N.reponses = N.reponses.filter(x => x.q < q); } else N.etape = "pv"; } else if (N.etape === "recap") { N.reponses = []; N.q = 0; N.etape = N.questions.length ? "choix" : "pv"; } }
    // Le MJ met les fiches à jour l'une après l'autre : les autres joueurs continuent leurs choix pendant ce temps
    else if (c === "valider" && N.etape === "recap" && this.attendNiveau(nom)?.niveau === N.niveau) { this.file.push({ k, N }); delete this.assistants[k]; this.viderFile(); }
    montrer();
  },
  async viderFile() {
    if (this.enFile) return; this.enFile = true;
    try {
      while (this.file.length) {
        if (occupe || animationDe || ouvert("ecranNiveau")) { await new Promise(r => setTimeout(r, 500)); continue; }
        const { N } = this.file[0];
        if (this.attendNiveau(N.nom)?.niveau === N.niveau) await appliquerNiveau(N);
        this.file.shift(); this.publierFiches();
      }
    } finally { this.enFile = false; }
  },

  // ---------- Zone d'un sort placée du doigt ----------
  // forme : r (rayon autour d'un point), u (carré), c (cône), l (ligne) ; taille en mètres ; soi : part du lanceur
  zoneDe(s) {
    const m = (s?.portee || "").match(/personnelle \((cône|ligne|cube|rayon) de (\d+(?:,\d+)?) m/i);
    if (m) return { f: { "cône": "c", ligne: "l", cube: "u", rayon: "r" }[m[1].toLowerCase()], t: parseFloat(m[2].replace(",", ".")), soi: 1 };
    const z = ZONES_SORTS[sansAccentsC(s?.nom || "").replace(/[’']/g, " ")]; return z ? { f: z[0], t: z[1] } : null;
  },
  // Cases et créatures touchées quand le joueur vise la case (c, r)
  calculerZone(nom, sort, c, r) {
    const s = Combat.sort(sort), z = this.zoneDe(s), { nom: carte, positions } = Grille.carte(), moi = Grille.pion(nom, positions || []);
    if (!z || !moi || !Grille.tactique(carte)) return null;
    const T = Grille.aDisposition(carte) ? Grille.terrain(carte) : null, A = Grille.celluleDe(moi, carte), n = z.t / 1.5, cases = [], i = (x, y) => y * T.cols + x;
    const dx = c - A.c, dy = r - A.r, L = Math.hypot(dx, dy), centre = z.soi ? A : { c, r }, portee = Grille.metresSort(s.portee);
    let pb = "";
    if (z.soi && z.f !== "r" && !L) pb = "Touche une case dans la direction que tu vises.";
    const vueMoi = T && Grille.vues(T, A.c, A.r, Infinity);
    if (!z.soi) {
      const d = 1.5 * Math.max(Math.abs(dx), Math.abs(dy));
      if (portee != null && d > portee) pb = `Ce point est à ${metresTexte(d)} : le sort porte à ${metresTexte(portee)}.`;
      else if (T && !vueMoi.has(i(c, r)) && L) pb = "Un mur ou un obstacle te cache ce point.";
    }
    if (!pb) {
      const vue = T && (z.soi ? vueMoi : Grille.vues(T, c, r, Infinity)), R = Math.ceil(n) + 1, ux = L ? dx / L : 0, uy = L ? dy / L : 0, k = Math.max(1, Math.round(n)), avant = Math.floor((k - 1) / 2);
      const horiz = Math.abs(dx) >= Math.abs(dy), sens = horiz ? Math.sign(dx) : Math.sign(dy);
      for (let y = centre.r - R; y <= centre.r + R; y++) for (let x = centre.c - R; x <= centre.c + R; x++) {
        if (x < 1 || y < 1 || (T && (x >= T.cols || y >= T.rows))) continue;
        const a = x - centre.c, b = y - centre.r, d = Math.hypot(a, b); let ok;
        if (z.f === "r") ok = d <= n + .1 && !(z.soi && !d);
        else if (z.f === "u" && !z.soi) ok = a >= -avant && a < k - avant && b >= -avant && b < k - avant;
        else if (z.f === "u") { const long = (horiz ? a : b) * sens, large = horiz ? b : a; ok = long >= 1 && long <= k && large >= -avant && large < k - avant; }
        else { const long = a * ux + b * uy, large = Math.abs(a * uy - b * ux); ok = d > 0 && long > 0 && d <= n + .1 && large <= (z.f === "c" ? long / 2 + .3 : .55); }
        if (ok && (!T || vue.has(i(x, y)) || (!z.soi && !d))) cases.push({ c: x, r: y });
      }
    }
    const dans = new Set(cases.map(q => q.c + "," + q.r)), vis = T ? Grille.visibles(carte, positions) : null, touches = [], visibles = [];
    for (const p of positions) {
      const q = Grille.celluleDe(p, carte), en = Combat.trouver(p.nom), pj = !en && ficheParNom(Partie.d.fiches || [], p.nom);
      if (!dans.has(q.c + "," + q.r) || (en && en.pv <= 0)) continue;
      touches.push(pj ? pj.nom : en ? en.nom : p.nom);
      if (pj || !vis || Grille.pionVisible(carte, p, vis)) visibles.push({ n: pj ? pj.nom : en ? en.nom : p.nom, ...(en ? { e: 1 } : {}), ...(pj && pj.nom === nom ? { m: 1 } : {}) });
    }
    // Évocateur : ses alliés dans la zone sont épargnés
    const f = ficheParNom(Partie.d.fiches || [], nom); let n2 = f && Combat.faconne(f, s) ? 1 + s.niveau : 0;
    for (const v of visibles) if (!v.e && !v.m && n2 > 0) { v.p = 1; n2--; }
    return { sort: s.nom, c, r, pb, cases, touches, visibles };
  },
  async montrerZone(k, nom, a) {
    this.zoneLarge = k; let v = { ts: a.ts };
    if (Number.isInteger(a.c) && Number.isInteger(a.r)) { const z = this.calculerZone(nom, String(a.sort || ""), a.c, a.r); if (z) v = { ts: a.ts, s: a.sort, c: a.c, r: a.r, pb: z.pb, cases: z.cases.map(q => `${q.c},${q.r}`).join(";"), touches: z.visibles }; }
    try { await this.ecrire(`fiches/${k}/zone`, v); } catch {}
    this.publierPhase();
  },

  // ---------- Sorts : ce qui empêche de les lancer maintenant (mêmes règles que Combat.lancerSort) ----------
  // Le téléphone reconnaît le sort pendant que le joueur écrit et le prévient avant l'envoi
  vueMagie(f) {
    if (!(f.sorts || []).length && !(f.sortsPrepares || []).length) return null;
    const cle = x => sansAccentsC(renommerSort(nomSort(x))).replace(/[’']/g, "'"), t = Combat.tourEnCours(f.nom), e = Combat.lireEmplacements(f), limite = !!Object.keys(e.niveaux).length || !!e.pacte;
    const neutre = (f.etats || []).find(x => /paralys|etourdi|inconscient|petrifi|neutralis|endormi/i.test(sansAccentsC(x)));
    const prepares = f.sortsPrepares?.length && infoPreparation(f) ? f.sortsPrepares.map(cle) : null, vus = new Set(), sorts = [];
    for (const x of [...(f.sorts || []), ...(f.sortsPrepares || [])]) {
      const nom = nomSort(x), k = cle(x), s = Combat.sort(nom); if (vus.has(k)) continue; vus.add(k);
      const tour = /toujours prepare|tour de magie/i.test(sansAccentsC(String(x))), v = s ? s.niveau : /tour de magie/i.test(sansAccentsC(String(x))) ? 0 : 1, tps = sansAccentsC(s?.temps || ""), actif = !!s && (f.etats || []).some(y => sansAccentsC(y) === sansAccentsC(`Concentration : ${s.nom}`));
      const max = s ? Grille.metresSort(Combat.porteeDuSort(s)) : null;
      sorts.push({ n: nom, v, t: /reaction/.test(tps) ? "r" : /minute|heure/.test(tps) && !/^1 action/.test(tps) ? "l" : /bonus/.test(tps) ? "b" : "a", ...(max != null ? { p: max } : {}), ...(s && /personnelle/i.test(s.portee) ? { z: 1 } : {}), ...(s && (s.attaque || s.sauvegarde || s.degats) ? { o: 1 } : {}),
        ...(v > 0 && prepares && !tour && !prepares.includes(k) ? { np: 1 } : {}), ...(s?.rituel ? { r: 1 } : {}), ...(s?.concentration ? { c: 1 } : {}), ...(s && s.nom !== nom ? { a: s.nom } : {}), ...(s && this.zoneDe(s) ? { zg: this.zoneDe(s) } : {}),
        // Déjà actif : on le réutilise sans emplacement
        ...(actif && /^(marque du chasseur|malefice|appel de la foudre|rayon de lune|trait ensorcele|caresse du vampire)$/.test(sansAccentsC(s.nom)) ? { sans: 1 } : {}) });
    }
    return { sorts, combat: Combat.vivants().length > 0, limite, emp: Object.entries(e.niveaux).map(([n, x]) => [+n, x.reste]), pacte: e.pacte ? [e.pacte.niveau, e.pacte.reste] : null,
      bloc: penalitesArmure(f).nonMaitrisee ? "Tu portes une armure que tu ne maîtrises pas : aucun sort possible." : neutre ? `Tu es ${neutre.toLowerCase()} : aucun sort possible.` : "",
      noAction: !!t && Combat.actionsUtilisees(t) >= (t.actionsMax || 1), noBonus: !!t?.bonus, ...(t?.sortBonus ? { sb: t.sortBonus } : {}), ...(t?.sortNiveau ? { sn: t.sortNiveau } : {}), noReaction: Combat.vivants().length > 0 && Combat.reactionUtilisee(f.nom),
      conc: ((f.etats || []).find(x => /^concentration/i.test(x)) || "").replace(/^concentration\s*:\s*/i, "") };
  },
  // ---------- Cibles et armes : ce que le personnage peut atteindre d'où il est (mêmes règles que les jets d'attaque) ----------
  // Cibles que la TV montre : distance, et si quelque chose les cache à ce personnage
  vueCibles(f) {
    const { nom: carte, positions } = Grille.carte(), cibles = [];
    if (positions?.length && Grille.tactique(carte) && Grille.pion(f.nom, positions)) {
      const vis = Grille.aDisposition(carte) ? Grille.visibles(carte, positions) : null;
      for (const p of positions) {
        const en = Combat.trouver(p.nom), pj = !en && ficheParNom(Partie.d.fiches || [], p.nom);
        if (memeNom(p.nom, f.nom) || (en && en.pv <= 0) || (!pj && vis && !Grille.pionVisible(carte, p, vis))) continue;
        const d = Grille.entre(f.nom, p.nom), l = Grille.ligneDeVue(f.nom, p.nom); if (d == null) continue;
        cibles.push({ n: pj ? pj.nom : en ? en.nom : p.nom, d, ...(en ? { e: 1 } : {}), ...(l.etage ? { g: 1 } : !l.vue ? { m: 1 } : {}) });
      }
    }
    // Ennemi d'un autre étage, atteignable par un escalier, une échelle ou une trappe ouverte
    for (const e of Combat.vivants()) if (!cibles.some(c => c.n === e.nom)) { const x = Grille.entreEtages(f.nom, e.nom); if (x) cibles.push({ n: e.nom, d: x.d, e: 1 }); }
    for (const g of Partie.d.fiches || []) if (g !== f && !cibles.some(c => c.n === g.nom) && Grille.carteDe?.(g.nom) && !Grille.pion(g.nom, positions || [])) cibles.push({ n: g.nom, d: 0, g: 1 });
    return cibles;
  },
  vueArmes(f, cibles) {
    const ennemis = cibles.map((c, i) => ({ c, i })).filter(x => x.c.e); if (!ennemis.length) return null;
    const t = Combat.tourEnCours(f.nom), neutre = (f.etats || []).find(x => /paralys|etourdi|inconscient|petrifi|neutralis|endormi/i.test(sansAccentsC(x)));
    const armes = attaquesFiche(f).map(a => {
      const arme = ARMES.find(x => x.nom === a.nom), lancer = !!arme?.props.includes("lancer"), v = [];
      for (const { c, i } of ennemis) {
        if (c.g || c.m) continue;   // autre étage ou mur : déjà dit par la cible
        const allonge = arme?.props.includes("allonge") ? 3 : 1.5, loin = arme?.portee === "d" || (lancer && c.d > allonge), max = loin ? (PORTEES_ARMES[a.nom] || [24, 96])[1] : allonge;
        const p = Grille.porteeArme(f.nom, c.n, a.nom, arme?.portee === "d"); if (!p) continue;
        if (p.impossible) { v.push({ i, x: max, ...(loin ? { l: 1 } : {}) }); continue; }
        const m = Combat.modificateursAttaque(f, Combat.trouver(c.n), loin, a.nom), moins = p.desavantage ? p.texte : "";
        const av = moins ? (m.av > 0 ? 0 : -1) : m.av, r = { i, ...(av ? { a: av, t: [...m.raisons, moins].filter(Boolean).join(", ") } : {}), ...(p.abri ? { b: 1 } : {}), ...(loin && lancer ? { j: 1 } : {}) };
        if (Object.keys(r).length > 1) v.push(r);
      }
      return { n: a.nom, v, ...(lancer ? { l: 1 } : {}) };
    });
    return { armes, bloc: neutre ? `Tu es ${neutre.toLowerCase()} : tu ne peux pas attaquer.` : "", fini: !!t && (t.attaques || 0) + 1 > Combat.attaquesPermises(f.nom), reste: t ? Grille.resteDeplacement(f.nom) : Grille.vitesse(f.nom) };
  },
  // Refait seulement quand un pion, un état ou l'équipement a changé (les lignes de vue sont longues à calculer)
  vueCombat(f) {
    const { nom, positions } = Grille.carte(), sig = JSON.stringify([nom, (positions || []).map(p => [p.nom, p.x, p.y]), Partie.d.round, Partie.d.ailleurs, Partie.d.trappes, Partie.d.montees, (Partie.d.ennemis || []).map(e => [e.nom, e.pv > 0, e.etats]), (Partie.d.fiches || []).map(g => [g.nom, g.pv > 0, g.etats]), f.inventaire, f.caracs, f.niveau, Combat.tourEnCours(f.nom), Grille.resteDeplacement(f.nom), Grille.aDisposition(nom) ? [Grille.terrain(nom).etat.portes, Grille.terrain(nom).etat.breches] : 0]);
    const c = (this.cacheCombat ||= {})[f.nom]; if (c?.sig === sig) return c.vue;
    const cibles = this.vueCibles(f), vue = { cibles, armes: this.vueArmes(f, cibles) };
    this.cacheCombat[f.nom] = { sig, vue }; return vue;
  },
  // Tous les noms de sorts du jeu : pour dire « ce sort n'est pas dans ta liste »
  nomsSorts() { return (this._noms ||= SORTS_SRD.map(s => s.nom).join("|")); },

  // ---------- Fiche telle que l'affiche le téléphone (tout est déjà calculé ici) ----------
  vueFiche(f) {
    const mod = c => modificateur(f.caracs?.[c] ?? 10), bm = bonusMaitrise(+f.niveau || 1), inv = (f.inventaire || []).map(String);
    const sauv = c => { const l = (f.sauvegardes || []).find(x => sansAccentsMJ(x).startsWith(sansAccentsMJ(NOMS_CARACS[c]))); const m = l && String(l).match(/([+\-−])\s*(\d+)/); return { b: m ? (m[1] === "+" ? 1 : -1) * +m[2] : mod(c), m: !!l }; };
    const attaques = f.caracs ? attaquesFiche(f) : [], lanceurs = f.caracs ? lanceursFiche(f) : [], emp = Combat.lireEmplacements(f);
    const prepares = (f.sortsPrepares || []).map(x => sansAccentsMJ(nomSort(x))), prepare = f.caracs && infoPreparation(f);
    const sorts = (f.sorts || []).map(x => {
      const nom = nomSort(x), s = Combat.sort(nom), l = s ? Combat.lanceur(f, s) : null, tour = /tour de magie|sort mineur/i.test(String(x));
      const niveau = s ? s.niveau : tour ? 0 : +((String(x).match(/niv(?:eau|\.)?\s*(\d)/i) || [])[1] || 1);
      return { nom, niveau, texte: s?.texte || DESC_SORTS[nom] || String(x).split(" — ")[1] || "", temps: s?.temps || "", portee: s?.portee || "", duree: s?.duree || "", comp: s?.composantes || "", ecole: s?.ecole || "", rituel: !!s?.rituel, conc: !!s?.concentration,
        degats: s?.degats ? `${Combat.desDuSort(s, s.niveau, f) || s.degats.des} ${s.degats.type || ""}`.trim() : "", jet: s?.attaque && l ? `${signe(l.attaque)} pour toucher` : s?.sauvegarde && l ? `Sauvegarde de ${s.sauvegarde}, DD ${l.dd}` : "",
        prepare: !prepare || niveau === 0 || !prepares.length || prepares.includes(sansAccentsMJ(nom)) };
    }).sort((a, b) => a.niveau - b.niveau || a.nom.localeCompare(b.nom, "fr"));
    // Inventaire : armes, armures et boucliers, le reste
    const porte = f.caracs ? penalitesArmure(f) : {}, simple = o => o.replace(/([a-zà-ÿ]{3,})s\b/gi, "$1");
    const sac = { armes: [], armures: [], objets: [] }, donnable = o => ({ i: inv.indexOf(o), o });
    for (const o of inv) {
      const morceaux = /bouclier/i.test(o) && armeDans(o) ? o.split(/\s+et\s+/) : [o];
      for (const m of morceaux) {
        const arme = armeDans(m) || armeDans(simple(m)), bouclier = /\bbouclier\b/i.test(m), armure = !bouclier && armureNommee(m), nom = m.charAt(0).toUpperCase() + m.slice(1);
        if (arme) { const a = attaques.find(x => x.nom === arme.nom); sac.armes.push({ ...donnable(o), nom, info: a ? `${signe(a.attaque)} pour toucher · ${a.degats} ${a.type}${a.deuxMains ? ` (${a.deuxMains} à deux mains)` : ""}` : "", desc: descObjet(m) }); }
        else if (armure || bouclier) sac.armures.push({ ...donnable(o), nom, porte: bouclier ? !!porte.bouclier : porte.armure?.objet === o, desc: descObjet(m) });
        else sac.objets.push({ ...donnable(o), nom, desc: descObjet(m) });
      }
    }
    return {
      entete: { nom: f.nom, sous: [f.peuple, `${f.classe || ""}${f.sousClasse ? ` (${f.sousClasse})` : ""} niveau ${f.niveau || 1}`, f.historique, f.alignement].filter(Boolean).join(" · "), classe: sansAccentsMJ(f.classe || "").split(" ")[0],
        pv: f.pv ?? 0, pvMax: f.pvMax || 0, pvTemp: f.pvTemp || 0, ca: (f.caracs && caDepuisFiche(f)) || f.ca || 10, initiative: f.caracs ? signe(bonusTestFiche(f, "initiative").bonus) : "", vitesse: metresTexte(Grille.vitesse(f.nom) ?? 9), maitrise: `+${bm}`,
        etats: (f.etats || []).map(String), mort: f.jetsMort ? `${f.jetsMort.succes} succès, ${f.jetsMort.echecs} échecs` : "", inspiration: !!f.inspiration, couleur: couleurJoueur(f.nom) },
      stats: { caracs: f.caracs ? CARACS.map(c => ({ n: NOMS_CARACS[c], v: f.caracs[c] ?? 10, m: signe(mod(c)), s: signe(sauv(c).b), sm: sauv(c).m })) : [],
        competences: f.caracs ? Object.keys(COMP_CARAC).sort((a, b) => a.localeCompare(b, "fr")).map(c => ({ n: c, c: NOMS_CARACS[COMP_CARAC[c]], b: signe(bonusTestFiche(f, c)?.bonus ?? mod(COMP_CARAC[c])), m: (f.competences || []).some(x => sansAccentsMJ(x).startsWith(sansAccentsMJ(c))), e: (f.competences || []).some(x => sansAccentsMJ(x).startsWith(sansAccentsMJ(c)) && /expertise/i.test(x)), d: DESC_COMPETENCES[c] || "" })) : [],
        passive: f.perceptionPassive || 10 + (bonusTestFiche(f, "Perception")?.bonus ?? mod("SAG")), desVie: f.desVie || "", xp: f.xp ?? "" },
      combat: { attaques: attaques.map(a => ({ nom: a.nom, info: `${signe(a.attaque)} pour toucher`, degats: `${a.degats} ${a.type}${a.deuxMains ? ` (${a.deuxMains} à deux mains)` : ""}`, non: !a.maitrisee })),
        lanceurs: lanceurs.map(l => ({ classe: l.classe, carac: NOMS_CARACS[l.carac], dd: l.dd, attaque: signe(l.attaque) })), aPreparer: prepare ? prepare.nombre : 0,
        emplacements: [...Object.entries(emp.niveaux || {}).map(([n, x]) => ({ n: `Niveau ${n}`, reste: x.reste, max: x.max })), ...(emp.pacte ? [{ n: `Pacte (niveau ${emp.pacte.niveau})`, reste: emp.pacte.reste, max: emp.pacte.max }] : [])],
        ressources: Object.entries(f.ressources || {}).map(([n, r]) => ({ n, reste: r.reste, max: r.max, r: r.recharge || "" })), sorts },
      sac: { ...sac, po: +f.po || 0, pt: texteOr(f), charge: f.caracs ? capaciteCharge(f) : 0 },
      talents: { capacites: (f.capacites || []).map(c => { const [n, ...r] = String(c).split(/\s+—\s+|\s*:\s+/); return { nom: n, desc: r.join(" : ") }; }), langues: (f.langues || []).map(String), maitrises: f.caracs && f.classe ? (({ armes, armures }) => ({ armes: armes.join(", "), armures: armures.join(", ") || "aucune" }))(maitrisesFiche(f)) : null,
        sens: f.sens || "", resistances: (f.resistances || []).join(", "), apparence: f.apparence || "", trait: f.trait || "", passe: f.passe || "" },
      ...(f.caracs ? this.vueCombat(f) : { cibles: null, armes: null }),
      assist: this.vueAssistant(f),
      secrets: Partie.d.secrets?.[f.nom] || null,
      aide: (Partie.d.aideTel?.[f.nom] || []).filter(x => (Partie.d.tours || 0) - x.n < 5).map(({ id, k, t }) => ({ id, k, t })),
      eco: f.caracs ? Combat.economie(f) : null, annule: annulablePar(f.nom),
      prepare: !!(f.caracs && infoPreparation(f)),
      magie: f.caracs ? this.vueMagie(f) : null,
      idees: document.body.classList.contains("en-attente-voix") ? [] : suggestionsPour(Partie.d.dernier?.aides, f.nom).map(sansEmoji).filter(x => !this.bougeSeul(f.nom) || !/^\W*(s'|se |m'|me |je |j')?(avanc|recul|approch|rapproch|deplac|eloign|repli|ecart)\w*/.test(sansAccentsMJ(x).toLowerCase()) || /attaqu|frapp|lance|tire/.test(sansAccentsMJ(x).toLowerCase())),
    };
  },

  // ---------- Test (Réglages) ----------
  async tester() {
    if (!this.base()) return { ok: false, texte: "Adresse non reconnue. Exemple : table-dnd-1a2b3-default-rtdb.firebaseio.com" };
    try {
      const jeton = String(Date.now());
      await this.ecrire("test", jeton);
      const lu = await fetch(this.url("test")).then(r => r.json());
      if (lu !== jeton) return { ok: false, texte: "La base répond mal : réessaie." };
      await this.ecrire("test", null);
      // La liste des tables ne doit pas être lisible : sinon n'importe qui trouverait le code
      const ouverte = await fetch(`${this.base()}/tables.json?shallow=true`).then(r => r.ok).catch(() => false);
      return ouverte ? { ok: true, alerte: true, texte: "La connexion marche, mais la base est ouverte à tous : colle les règles de sécurité dans Firebase (onglet Règles)." } : { ok: true, texte: "Connexion et règles de sécurité : tout est bon." };
    } catch (e) { return { ok: false, texte: /fetch|Load failed|Network/i.test(e.message) ? "Base injoignable : vérifie l'adresse et Internet." : e.message.charAt(0).toUpperCase() + e.message.slice(1) }; }
  },
  // Dessin du code QR (fond blanc, noir pur : lisible de loin par un téléphone)
  dessinerQR(canvas, taille = 640) {
    const q = qrcode(0, "M"); q.addData(this.lien()); q.make();
    const n = q.getModuleCount(), m = 4, pas = Math.floor(taille / (n + 2 * m)), t = pas * (n + 2 * m), x = canvas.getContext("2d");
    canvas.width = canvas.height = t; x.fillStyle = "#fff"; x.fillRect(0, 0, t, t); x.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + m) * pas, (r + m) * pas, pas, pas);
  },
};
