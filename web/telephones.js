// Téléphones des joueurs (page compagnon.html), reliés par une base Firebase Realtime Database (REST, sans bibliothèque).
// La TV publie les fiches et dit qui doit écrire ; chaque téléphone envoie l'action de son personnage.
// Rien n'est dans GitHub : l'adresse de la base et le code secret de la table restent dans la TV (Réglages) et dans le code QR.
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

  // ---------- Qui doit écrire ? ----------
  phase() {
    const d = Partie.d, noms = pjNoms(), cles = l => l.map(n => this.cleDe(n)), combat = Combat.vivants().length > 0;
    const dire = (mode, msg, pour = [], x = {}) => ({ id: `${Partie.id || 0}-${d?.tours || 0}-${this.n}-${mode}-${pour.length === 1 ? cles(pour)[0] : ""}`, mode, msg, pour: cles(pour), faits: [], combat, ...x });
    if (!d || !(d.fiches || []).length) return dire("attente", "La partie n'a pas encore commencé.");
    if (enPause || ["ecranAccueil", "ecranGroupe", "ecranOptions", "ecranFin", "ecranCampagnes"].some(ouvert)) return dire("attente", "La partie est en pause.");
    // Tour de table : chacun écrit en secret, tout part ensemble
    if (tdt.actif) return dire("table", "Que fais-tu ? Tout le monde écrit en même temps, en secret.", tdt.ordre, { faits: cles(tdt.ordre.filter(n => n in tdt.actions)) });
    if (occupe) return dire("attente", "Le Maître du Jeu raconte…");
    if (suiteTour) return $("recit").querySelector(".reactions-pj button") ? dire("attente", "Une réaction est possible : choisissez sur la TV.") : dire("continuer", "Regardez les dés sur la TV.", noms);
    if (guide.jets.some(j => !j.resultat) || animationDe) return dire("attente", "🎲 Les dés roulent sur la TV.");
    const actifs = pjActifs(), tour = d.dernier?.aides?.tour || "", vise = actifs.find(n => memeNom(n, tour));
    if (vise) return dire("tour", combat ? "C'est ton tour de combat !" : "Le Maître du Jeu s'adresse à toi.", [vise], { tour: vise });
    if (combat && tour && !/^(groupe|tous|tout le monde)$/i.test(tour)) return dire("attente", `Tour de ${tour}.`);
    return dire("libre", "Le premier qui envoie son action la joue.", actifs);
  },
  async publierPhase() {
    if (this.enEcriture || Date.now() < (this.pauseJusqua || 0)) return;
    const p = this.phase();
    // Dernier récit du MJ, pour le relire sur le téléphone (jamais avant que la TV l'affiche)
    const recit = (Partie.d?.dernier?.segments || []).map(s => s.texte).join("\n").slice(0, 2500);
    const persos = (Partie.d?.fiches || []).map(f => ({ cle: this.cleDe(f.nom), nom: f.nom, classe: `${f.classe || ""}${f.niveau ? ` · niv. ${f.niveau}` : ""}`, couleur: couleurJoueur(f.nom) }));
    const etat = { phase: p, recit, persos, titre: Partie.d?.titre || "", carte: this.vueCarte(p), sortsJeu: this.nomsSorts() };
    const change = Object.fromEntries(Object.entries(etat).filter(([k, v]) => JSON.stringify(v) !== this.publie["e:" + k]));
    if (!Object.keys(change).length) return;
    // Quelqu'un a bougé ou agi : les cibles possibles des sorts changent aussi
    if (change.carte || change.phase) this.publierFiches();
    this.enEcriture = true;
    try { await this.ecrire("etat", change, "PATCH"); Object.entries(change).forEach(([k, v]) => { this.publie["e:" + k] = JSON.stringify(v); }); }
    catch (e) { this.erreur = /fetch|Load failed|Network/i.test(e.message) ? "base injoignable (Internet ?)" : e.message; this.pauseJusqua = Date.now() + 5000; }
    finally { this.enEcriture = false; }
  },
  async publierFiches() {
    if (this.enFiches || Date.now() < (this.pauseJusqua || 0) || !Partie.d) return;
    this.enFiches = true;
    try {
      // Autre campagne : on repart de zéro (les fiches de l'ancienne disparaissent des téléphones)
      if (this.cle !== Partie.id) { await this.ecrire("", { fiches: null, actions: null }, "PATCH"); this.cle = Partie.id; this.publie = {}; this.traites = {}; }
      for (const f of Partie.d.fiches || []) {
        if (!f.nom) continue;
        const k = this.cleDe(f.nom), vue = this.vueFiche(f);
        const change = Object.fromEntries(Object.entries(vue).filter(([s, v]) => JSON.stringify(v) !== this.publie[`${k}:${s}`]));
        if (!Object.keys(change).length) continue;
        await this.ecrire(`fiches/${k}`, change, "PATCH");
        Object.entries(change).forEach(([s, v]) => { this.publie[`${k}:${s}`] = JSON.stringify(v); });
      }
    } catch (e) { this.erreur = /fetch|Load failed|Network/i.test(e.message) ? "base injoignable (Internet ?)" : e.message; this.pauseJusqua = Date.now() + 5000; }
    finally { this.enFiches = false; }
  },

  // ---------- Carte de combat : cases où le personnage dont c'est le tour peut aller ----------
  // Cases atteignables : mêmes règles que la surbrillance bleue de la TV (murs, portes, terrain difficile, cases occupées, brouillard)
  casesPossibles(nom) {
    const { nom: carte, positions } = Grille.carte(), moi = Grille.pion(nom, positions || []);
    if (!moi || !Grille.tactique(carte)) return null;
    const T = Grille.aDisposition(carte) ? Grille.terrain(carte) : null, reste = Grille.resteDeplacement(nom), A = Grille.celluleDe(moi, carte);
    const cellules = positions.filter(p => p !== moi && !(ficheParNom(Partie.d.fiches || [], p.nom)?.pv <= 0) && !(Combat.trouver(p.nom)?.pv <= 0)).map(p => ({ ...Grille.celluleDe(p, carte), e: !!Combat.trouver(p.nom) }));
    const res = [];
    let vis = null;
    if (T) {
      const i = q => q.r * T.cols + q.c, occupees = new Set(cellules.map(i)), nage = Grille.typeCase(T, A.c, A.r) === "e";
      vis = Grille.visibles(carte, positions);
      if (reste > 0) for (const [k, cout] of Grille.accessibles(T, A, reste, new Set(cellules.filter(q => q.e).map(i)))) {
        const c = k % T.cols, r = (k / T.cols) | 0;
        if ((c === A.c && r === A.r) || occupees.has(k) || !Grille.caseLibre(T, carte, c, r) || (!nage && Grille.typeCase(T, c, r) === "e") || (Grille.brumeActive() && vis && !vis.vu.has(k) && !vis.deja[k])) continue;
        res.push({ c, r, m: Math.round(cout * 10) / 10 });
      }
    } else for (let n = Math.floor(reste / 1.5), dc = -n; dc <= n; dc++) for (let dr = -n; dr <= n; dr++)
      if ((dc || dr) && !cellules.some(q => q.c === A.c + dc && q.r === A.r + dr)) res.push({ c: A.c + dc, r: A.r + dr, m: 1.5 * Math.max(Math.abs(dc), Math.abs(dr)) });
    return { carte, positions, T, vis, moi: A, reste, cases: res };
  },
  desengage(nom) { const d = Partie.d.desengage; return !!d && d.nom === nom && d.round === (Partie.d.round || 0) && d.combat === (Partie.d.combatNo || 0); },
  vueCarte(p) {
    const noms = pjNoms(), qui = Partie.d?.tourPJ?.nom || p.tour;
    if (!Combat.vivants().length || !qui || p.mode === "attente" && enPause) return null;
    const { nom, positions } = Grille.carte(), actif = p.mode === "tour" && p.combat;
    if (!positions?.length || !Grille.pion(qui, positions)) return null;
    // Calcul refait seulement quand quelque chose a bougé
    const cle = JSON.stringify([nom, positions.map(x => [x.nom, x.x, x.y]), qui, actif, this.desengage(qui), Grille.resteDeplacement(qui), Combat.vivants().map(e => e.nom), (Partie.d.fiches || []).map(f => f.pv > 0), Grille.aDisposition(nom) ? Grille.terrain(nom).etat.portes : 0]);
    if (cle === this.cleCarte) return this.carteVue;
    this.cleCarte = cle;
    const v = this.casesPossibles(qui);
    if (!v) return (this.carteVue = null);
    const e = Grille.echelle(nom), R = Math.max(6, Math.min(13, Math.ceil(v.reste / 1.5) + 2)), cols = v.T?.cols || Math.floor(e.W / e.cx) + 2, rows = v.T?.rows || Math.floor(e.H / e.cy) + 2;
    const w = { c0: Math.max(1, v.moi.c - R), r0: Math.max(1, v.moi.r - R), c1: Math.min(cols - 1, v.moi.c + R), r1: Math.min(rows - 1, v.moi.r + R) };
    // 0 = jamais vu, 1 = déjà vu, 2 = en vue (le téléphone cache le reste, comme la TV)
    let vue = "";
    if (v.vis && Grille.brumeActive()) for (let r = w.r0; r <= w.r1; r++) for (let c = w.c0; c <= w.c1; c++) { const i = r * v.T.cols + c; vue += v.vis.vu.has(i) ? 2 : v.vis.deja[i] ? 1 : 0; }
    const pions = positions.filter(x => !v.vis || Grille.pionVisible(nom, x, v.vis)).map(x => {
      const f = ficheParNom(Partie.d.fiches || [], x.nom), en = !f && Combat.trouver(x.nom);
      return { n: f?.nom || x.nom, t: f ? "pj" : en ? "ennemi" : "pnj", ...Grille.celluleDe(x, nom), ko: f ? !(f.pv > 0) : !!en && en.pv <= 0, ...(en ? { al: Grille.allonge(en.nom) } : {}), ...(f ? { k: this.cleDe(f.nom), coul: couleurJoueur(f.nom) } : {}) };
    }).filter(x => !(x.t === "ennemi" && x.ko));
    return (this.carteVue = { img: `assets/cartes/${nom}`, titre: Grille.titreCarte(nom), cx: e.cx, cy: e.cy, ox: e.pxOx, oy: e.pxOy, w, vue, pions, qui, k: this.cleDe(qui), reste: v.reste, des: this.desengage(qui),
      cases: actif ? v.cases.filter(q => q.c >= w.c0 && q.c <= w.c1 && q.r >= w.r0 && q.r <= w.r1).map(q => `${q.c},${q.r},${q.m}`).join(";") : "" });
  },
  // Le joueur a touché une case : l'application déplace le pion avec toutes les règles (pièges, attaques d'opportunité…)
  bouger(nom, c, r) {
    const v = this.casesPossibles(nom);
    if (!v || !v.cases.some(q => q.c === c && q.r === r)) return;
    const pos = v.positions.map(p => ({ ...p })), moi = Grille.pion(nom, pos), notes = [], etages = [];
    Object.assign(moi, Grille.centreDe(c, r, v.carte)); delete moi.decale; delete moi.ordre;
    Combat.viderCoups();
    const res = Grille.deplacer(v.carte, pos, this.desengage(nom) ? `${nom} se désengage` : "", "", notes, etages);
    const fait = Math.max(0, v.reste - Grille.resteDeplacement(nom)), d = Partie.d;
    d.depTel = { nom, round: d.round || 0, combat: d.combatNo || 0, m: (d.depTel?.nom === nom && d.depTel.round === (d.round || 0) && d.depTel.combat === (d.combatNo || 0) ? d.depTel.m : 0) + fait };
    if (d.dernier) { d.dernier.nomCarte = res.nomCarte; d.dernier.positions = res.positions; }
    Carte.dessiner($("canvas"), res.nomCarte, res.positions).catch(() => {});
    afficherGroupe();
    statut(`📱 ${echapper(nom)} se déplace de ${metresTexte(fait)}.${notes.length ? " " + echapper(notes[0]) : ""}`);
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

  // ---------- Actions reçues ----------
  // Texte d'un joueur : sans crochets (blocs du MJ) ni « ; Nom : » (tour de table), 500 caractères au plus
  propre(t) { return String(t || "").replace(/[\[\]{}⟦⟧⟪⟫]/g, "").replace(/;/g, ",").replace(/\s+/g, " ").trim().slice(0, 500); },
  traiter() {
    for (const [k, a] of Object.entries(this.recues || {})) {
      if (!a || !a.ts || this.traites[k] === a.ts) continue;
      const ph = this.phase();
      // Pion déplacé du doigt : seulement pendant son propre tour de combat
      if (k.startsWith("mv-")) {
        this.traites[k] = a.ts;
        const nom = pjNoms().find(n => this.cleDe(n) === k.slice(3));
        if (nom && a.phase === ph.id && ph.mode === "tour" && ph.combat && ph.pour.includes(k.slice(3)) && Number.isInteger(a.c) && Number.isInteger(a.r)) { this.vus[k.slice(3)] = Date.now(); this.bouger(nom, a.c, a.r); return; }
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
        tdt.actions[nom] = a.type === "passer" ? null : texte;
        statut(`📱 ${echapper(nom)} est prêt.`);
        const reste = tdt.ordre.filter(n => !(n in tdt.actions));
        if (!reste.length) { this.n++; envoyerTdt(); return; }
        if (memeNom(orateur || "", nom)) choisirOrateur(reste.find(n => !this.connecte(n)) || reste[0]);
        afficherGuide(Partie.d.dernier?.aides);
        continue;
      }
      this.n++; choisirOrateur(nom);
      envoyer(a.type === "fin" ? `${nom} finit son tour.` : texte, "suggestion");
      return;
    }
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
      const max = s ? Grille.metresSort(s.portee) : null;
      sorts.push({ n: nom, v, t: /reaction/.test(tps) ? "r" : /minute|heure/.test(tps) ? "l" : /bonus/.test(tps) ? "b" : "a", ...(max != null ? { p: max } : {}), ...(s && /personnelle/i.test(s.portee) ? { z: 1 } : {}), ...(s && (s.attaque || s.sauvegarde || s.degats) ? { o: 1 } : {}),
        ...(v > 0 && prepares && !tour && !prepares.includes(k) ? { np: 1 } : {}), ...(s?.rituel ? { r: 1 } : {}), ...(s?.concentration ? { c: 1 } : {}), ...(s && s.nom !== nom ? { a: s.nom } : {}),
        // Déjà actif : on le réutilise sans emplacement
        ...(actif && /^(marque du chasseur|malefice|appel de la foudre|rayon de lune|trait ensorcele)$/.test(sansAccentsC(s.nom)) ? { sans: 1 } : {}) });
    }
    return { sorts, combat: Combat.vivants().length > 0, limite, emp: Object.entries(e.niveaux).map(([n, x]) => [+n, x.reste]), pacte: e.pacte ? [e.pacte.niveau, e.pacte.reste] : null,
      bloc: penalitesArmure(f).nonMaitrisee ? "Tu portes une armure que tu ne maîtrises pas : aucun sort possible." : neutre ? `Tu es ${neutre.toLowerCase()} : aucun sort possible.` : "",
      noAction: !!t && Combat.actionsUtilisees(t) >= (t.actionsMax || 1), noBonus: !!t?.bonus, noReaction: Combat.vivants().length > 0 && Combat.reactionUtilisee(f.nom),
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
    const { nom, positions } = Grille.carte(), sig = JSON.stringify([nom, (positions || []).map(p => [p.nom, p.x, p.y]), Partie.d.round, (Partie.d.ennemis || []).map(e => [e.nom, e.pv > 0, e.etats]), (Partie.d.fiches || []).map(g => [g.nom, g.pv > 0, g.etats]), f.inventaire, f.caracs, f.niveau, Combat.tourEnCours(f.nom), Grille.resteDeplacement(f.nom), Grille.aDisposition(nom) ? Grille.terrain(nom).etat.portes : 0]);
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
    const sac = { armes: [], armures: [], objets: [] };
    for (const o of inv) {
      const morceaux = /bouclier/i.test(o) && armeDans(o) ? o.split(/\s+et\s+/) : [o];
      for (const m of morceaux) {
        const arme = armeDans(m) || armeDans(simple(m)), bouclier = /\bbouclier\b/i.test(m), armure = !bouclier && armureNommee(m), nom = m.charAt(0).toUpperCase() + m.slice(1);
        if (arme) { const a = attaques.find(x => x.nom === arme.nom); sac.armes.push({ nom, info: a ? `${signe(a.attaque)} pour toucher · ${a.degats} ${a.type}${a.deuxMains ? ` (${a.deuxMains} à deux mains)` : ""}` : "", desc: descObjet(m) }); }
        else if (armure || bouclier) sac.armures.push({ nom, porte: bouclier ? !!porte.bouclier : porte.armure?.objet === o, desc: descObjet(m) });
        else sac.objets.push({ nom, desc: descObjet(m) });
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
      sac: { ...sac, po: +f.po || 0, charge: f.caracs ? capaciteCharge(f) : 0 },
      talents: { capacites: (f.capacites || []).map(c => { const [n, ...r] = String(c).split(/\s+—\s+|\s*:\s+/); return { nom: n, desc: r.join(" : ") }; }), langues: (f.langues || []).map(String), maitrises: f.caracs && f.classe ? (({ armes, armures }) => ({ armes: armes.join(", "), armures: armures.join(", ") || "aucune" }))(maitrisesFiche(f)) : null,
        sens: f.sens || "", resistances: (f.resistances || []).join(", "), apparence: f.apparence || "", trait: f.trait || "", passe: f.passe || "" },
      ...(f.caracs ? this.vueCombat(f) : { cibles: null, armes: null }),
      magie: f.caracs ? this.vueMagie(f) : null,
      idees: suggestionsPour(Partie.d.dernier?.aides, f.nom).map(sansEmoji),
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
