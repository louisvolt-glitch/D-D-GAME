"use strict";
// Banc d'essai des combats : ce fichier est chargé DANS la vraie application (index.html) par test_combats.html.
// Il prépare les personnages, la carte et les ennemis, et peut remplacer Gemini par un MJ simulé.
// Tout le reste (règles, dés, grille, téléphones) est le code normal de l'application.
window.TestCombats = (() => {
  const S = sansAccentsMJ, hasard = t => t[Math.floor(Math.random() * t.length)];
  let cfg = {}, simule = true, message = "", debut = "";
  const erreurs = [];
  addEventListener("error", e => erreurs.push(`${e.message} (${String(e.filename || "").split("/").pop()}:${e.lineno})`));
  addEventListener("unhandledrejection", e => erreurs.push(`promesse : ${e.reason?.message || e.reason}`));

  // ---------- Branchements ----------
  const vraiLire = Reglages.lire.bind(Reglages), vraiEcrire = Reglages.ecrire.bind(Reglages), vraieIA = demanderIA, vraiTour = jouerTour, vraieRelecture = relireFrancais;
  Reglages.lire = () => { const r = vraiLire(); return { ...r, ...(simule ? { gemini: "simule", narration: "aucune" } : {}), pauseMonstres: cfg.pause !== false, jetsAuto: cfg.des !== "bouton", desTelephone: cfg.des === "tel" || cfg.des === "vrais", desPhysiques: cfg.des === "vrais", ...(cfg.relais ? { firebase: cfg.relais } : cfg.firebase ? { firebase: cfg.firebase } : { firebase: "" }) }; };
  Reglages.ecrire = r => { const v = vraiLire(), x = { ...r }; if (x.gemini === "simule") { delete x.gemini; if (v.gemini) x.gemini = v.gemini; x.narration = v.narration; } delete x.firebase; vraiEcrire(JSON.parse(JSON.stringify(x))); };
  jouerTour = (prompt, action) => { message = action || ""; return vraiTour(prompt, action); };
  demanderIA = async prompt => { if (!simule) return vraieIA(prompt); if (/passe au niveau \d+[\s\S]*JSON valide/.test(prompt)) return gainsSimules(prompt); await new Promise(r => setTimeout(r, 350)); return repondre(message); };
  relireFrancais = async (a, b) => simule ? undefined : vraieRelecture(a, b);
  mettreAJourChronique = async () => {};
  // Un téléphone simulé est en cours d'utilisation : la TV ne lui vole pas le clavier
  const vraiFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (...a) { if (parent !== window && parent.document.activeElement?.classList?.contains("tel")) return; return vraiFocus.apply(this, a); };

  // ---------- Personnages : l'assistant de création de l'application, avec ses choix conseillés ----------
  function creer(p) {
    const c = { genre: "homme", age: "adulte", cheveux: "chauve" }, garde = { choix: prep.choix, i: prep.i, q: prep.q, n: prep.n };
    Object.assign(prep, { choix: [c], i: 0, q: 0, n: 1 });
    try {
      for (let k = 0; k < 90; k++) {
        const etapes = etapesPersonnage(c); if (k >= etapes.length) break;
        prep.q = k;
        const q = questionBrute(), e = q.etape; if (e === "recap") break;
        if (e === "peuple") c.peuple = p.peuple;
        else if (e === "classe") c.classe = p.classe;
        else if (e === "nom") c.nom = p.nom;
        else if (c[e] == null) { const o = q.options || [], libres = o.filter(x => !Object.entries(c).some(([kk, v]) => kk.replace(/\d+$/, "") === e.replace(/\d+$/, "") && /\d$/.test(e) && !/^equip/.test(e) && v === x.id)); c[e] = (libres.find(x => x.conseil) || libres[0] || o[0])?.id; }
      }
      // Sorts du niveau 1 : quelques sorts de combat plutôt que les premiers de la liste
      const forts = ["Trait de feu", "Décharge occulte", "Flamme sacrée", "Produire une flamme", "Moquerie cruelle", "Projectile magique", "Soins", "Mot de guérison", "Bouclier", "Mains brûlantes", "Sommeil", "Trait ensorcelé", "Bénédiction", "Maléfice", "Marque du chasseur", "Vague tonnante", "Rayon traçant", "Murmures dissonants"];
      for (const [serie, plan] of [["tour", planTours(c)], ["sort", planSorts(c)]]) {
        const pris = new Set(plan.map((_, i) => c[serie + i]));
        plan.forEach((x, i) => { const f = (x.liste || []).map(o => o?.id ?? o).filter(n => typeof n === "string" && forts.includes(n) && !pris.has(n)).sort((a, b) => forts.indexOf(a) - forts.indexOf(b))[0]; if (f && !forts.includes(c[serie + i])) { pris.delete(c[serie + i]); c[serie + i] = f; pris.add(f); } });
      }
      return ficheDepuisChoix(c);
    } finally { Object.assign(prep, garde); }
  }
  const VOIES = { barbare: [3, "Voie du berserker"], barde: [3, "Collège du savoir"], druide: [2, "Cercle de la Terre"], guerrier: [3, "Champion"], magicien: [2, "École d'évocation"], moine: [3, "Voie de la Main Ouverte"], paladin: [3, "Serment de dévotion"], rodeur: [3, "Chasseur"], roublard: [3, "Voleur"] };
  const utile = s => (s.degats && (s.attaque || s.sauvegarde) ? 0 : /soin|guerison/.test(S(s.nom)) ? 1 : s.sauvegarde ? 2 : 3);
  function sortsPossibles(f, id, max) {
    const cl = { rodeur: "rôdeur" }[id] || id, connus = new Set((f.sorts || []).map(x => S(nomSort(x))));
    return SORTS_SRD.filter(s => s.classes.includes(cl) && s.niveau >= 1 && s.niveau <= max && /action|réaction/.test(s.temps) && !connus.has(S(s.nom))).sort((a, b) => b.niveau - a.niveau || utile(a) - utile(b));
  }
  async function monter(f, niveau) {
    const id = f.classes[0].id, ordre = trouver(REGLES.classes, id).ordre;
    const ia = demanderIA; demanderIA = async () => "";
    try {
      for (let n = 2; n <= niveau; n++) {
        const choix = [], voie = VOIES[id], max = niveauSortMax(id, n);
        if (voie?.[0] === n && !f.sousClasse) choix.push({ titre: "Archétype", valeur: voie[1] });
        if (["paladin", "rodeur"].includes(id) && n === 2) choix.push({ titre: "Style de combat", valeur: "Défense" });
        if (niveauxAmelioration(f.classe).includes(n)) { const c = ordre.find(k => (f.caracs[k] || 0) < 20) || "CON"; choix.push({ carac: c }, { carac: (f.caracs[c] || 0) < 19 ? c : ordre.find(k => k !== c && (f.caracs[k] || 0) < 20) || "CON" }); }
        if (max && !["clerc", "druide", "paladin"].includes(id)) sortsPossibles(f, id, max).slice(0, id === "magicien" || (id === "rodeur" && n === 2) ? 2 : 1).forEach(s => choix.push({ titre: "Sort appris", valeur: s.nom }));
        // (un niveau de plus en attente : l'application met la fiche à jour sans faire raconter la scène)
        Partie.d.niveauxEnAttente = [{ nom: f.nom, niveau: n }, { nom: f.nom, niveau: n + 1 }];
        await validerNiveau(f.nom, n, Math.floor(deDeVie(f.classe) / 2) + 1 + modificateur(f.caracs.CON), choix, null);
      }
    } finally { demanderIA = ia; Partie.d.niveauxEnAttente = []; }
    const info = infoPreparation(f);
    if (info) {
      const max = niveauSortMax(id, niveau);
      if (id !== "magicien") for (const s of sortsPossibles(f, id, max).slice(0, info.nombre + 2)) f.sorts.push(s.nom);
      const noms = f.sorts.filter(x => !/tour de magie|toujours préparé/i.test(x)).map(nomSort);
      f.sortsPrepares = noms.map(n => Combat.sort(n)).filter(Boolean).sort((a, b) => utile(a) - utile(b) || b.niveau - a.niveau).slice(0, info.nombre).map(s => s.nom);
    }
    normaliserEmplacements(f, true); verifierFiches([]);
    Object.values(f.ressources || {}).forEach(r => { r.reste = r.max; });
    f.pv = f.pvMax;
  }

  // Montée de niveau sans Gemini : la sous-classe du SRD et les sorts à apprendre
  function gainsSimules(prompt) {
    const n = +prompt.match(/passe au niveau (\d+)/)[1], f = (Partie.d.fiches || []).find(x => prompt.includes(`"nom":"${x.nom}"`)); if (!f) return '{"gains":[],"choix":[]}';
    const id = f.classes[0].id, voie = VOIES[id], choix = [], max = niveauSortMax(id, n);
    if (voie?.[0] === n && !f.sousClasse) choix.push({ titre: "Archétype", aide: "Choisis ta voie. Le MJ simulé ne propose que celle du SRD.", nombre: 1, options: [{ nom: voie[1], desc: "" }] });
    if (max && !["clerc", "druide", "paladin"].includes(id)) choix.push({ titre: "Sort appris", aide: "Un nouveau sort pour ta liste.", nombre: id === "magicien" ? 2 : 1, options: sortsPossibles(f, id, max).slice(0, 12).map(s => ({ nom: s.nom, desc: `niveau ${s.niveau}` })) });
    return JSON.stringify({ gains: [], choix });
  }

  // ---------- Carte : le groupe d'un côté, les ennemis à la distance voulue, sur des cases libres et reliées ----------
  function placer(carte, noms, ennemis, distance) {
    const T = Grille.terrain(carte), libres = [];
    for (let r = 1; r < T.rows; r++) for (let c = 1; c < T.cols; c++) if (Grille.caseLibre(T, carte, c, r) && Grille.typeCase(T, c, r) !== "e") libres.push({ c, r });
    if (!libres.length) throw new Error("Aucune case libre sur cette carte.");
    let bon = null;
    for (let k = 0; k < 60; k++) {
      const A = hasard(libres), cases = [];
      for (const [i, m] of Grille.accessibles(T, A, distance + 9)) { const q = { c: i % T.cols, r: (i / T.cols) | 0, m }; if (Grille.caseLibre(T, carte, q.c, q.r) && Grille.typeCase(T, q.c, q.r) !== "e") cases.push(q); }
      const vue = Grille.vues(T, A.c, A.r, 999);
      cases.sort((a, b) => a.m - b.m);
      const amis = [A, ...cases.filter(q => q.c !== A.c || q.r !== A.r)].slice(0, noms.length), pris = new Set(amis.map(q => q.c + "," + q.r));
      const loin = cases.filter(q => !pris.has(q.c + "," + q.r) && q.m >= distance - .1 && vue.has(q.r * T.cols + q.c) && 1.5 * Math.max(Math.abs(q.c - A.c), Math.abs(q.r - A.r)) >= distance * .8);
      if (amis.length < noms.length || loin.length < ennemis.length) { if (!bon && cases.length >= noms.length + ennemis.length) bon = { amis, mechants: cases.filter(q => !pris.has(q.c + "," + q.r)).slice(-ennemis.length), note: "pas assez de place pour la distance demandée" }; continue; }
      const E = hasard(loin.filter(q => q.m <= distance + 1.6)) || loin[0];
      bon = { amis, mechants: loin.sort((a, b) => Math.max(Math.abs(a.c - E.c), Math.abs(a.r - E.r)) - Math.max(Math.abs(b.c - E.c), Math.abs(b.r - E.r))).slice(0, ennemis.length) }; break;
    }
    if (!bon) throw new Error("Cette carte est trop petite pour ce combat : prends-en une autre ou mets moins de monstres.");
    const ligne = (n, q, type) => { const p = Grille.centreDe(q.c, q.r, carte); return `- ${n}: x=${p.x.toFixed(2)}, y=${p.y.toFixed(2)}, type=${type}`; };
    return { texte: `[CARTE: ${carte}]\n${[...noms.map((n, i) => ligne(n, bon.amis[i], "pj")), ...ennemis.map((n, i) => ligne(n, bon.mechants[i], "ennemi"))].join("\n")}`, note: bon.note || "" };
  }

  // ---------- Lancer le combat ----------
  async function lancer(config) {
    cfg = config; simule = config.mj !== "gemini"; erreurs.length = 0; message = "";
    if (!simule && !vraiLire().gemini) { ouvrirReglages("Colle ta clé Gemini, enregistre, puis relance le combat."); return { erreur: "Pour jouer avec le vrai MJ, colle ta clé Gemini dans les Réglages affichés sur la TV, puis relance." }; }
    for (let k = 0; occupe && k < 100; k++) await new Promise(r => setTimeout(r, 200));
    if (occupe) return { erreur: "Le MJ répond encore : attends quelques secondes, puis relance." };
    clearTimeout(minuterieSuite); suiteAuto = null; suiteTour = null; envoiBloque = false; tdt.actif = false; Son.arreterVoix?.();
    fermerEcrans(); $("reglages").classList.remove("ouvert");
    for (const c of Partie.index()) Partie.supprimer(c.id);
    const fiches = config.persos.map(creer);
    Partie.nouvelle({ titre: "Combat d'essai", fiches, joueurs: fiches.map(f => f.nom), trame: null });
    for (const f of Partie.d.fiches) await monter(f, config.niveau);
    Partie.d.preparationsEnAttente = []; Partie.d.niveauxEnAttente = [];
    const noms = Partie.d.fiches.map(f => f.nom), ennemis = [], totaux = {};
    // (deux lignes du même monstre : une seule, sinon les numéros se mélangent)
    for (const m of config.ennemis) totaux[m.nom] = Math.min(12, (totaux[m.nom] || 0) + m.nombre);
    const bloc = Object.entries(totaux).map(([nom, n]) => { for (let i = 1; i <= n; i++) ennemis.push(n > 1 ? `${nom} ${i}` : nom); return n > 1 ? `${nom} ×${n}` : nom; }).join(" ; ");
    const place = placer(config.carte, noms, ennemis, config.distance);
    debut = `[ENNEMIS] ${bloc} [/ENNEMIS]\n${place.texte}\n${Partie.d.fiches.map(f => `[JET] ${f.nom} | Initiative | ${signe(modificateur(f.caracs.DEX))} [/JET]`).join("\n")}\n[TOUR] Groupe [/TOUR]`;
    Partie.d.essai = { ordre: null, curseur: null }; Partie.sauver();
    enPause = false; effacerCarte("⚔️"); afficherGroupe();
    envoyer(simule ? "[ESSAI] Début du combat" : `[COMBAT D'ESSAI] C'est un test des règles de combat : pas d'histoire, des descriptions d'une ou deux phrases. Le combat commence tout de suite. Annonce les ennemis en une phrase, puis recopie exactement ces blocs :\n${debut}`, "brut");
    return { note: place.note };
  }

  // ---------- MJ simulé : il suit les mêmes consignes que Gemini, avec les mêmes blocs ----------
  const dire = t => `[narrateur] ${t} [/narrateur]`;
  const debout = f => f && (f.pv ?? 1) > 0 && !(f.etats || []).some(e => /^mort|inconscient/i.test(e));
  const fiche = n => ficheParNom(Partie.d.fiches || [], n || "");
  const actif = () => { const n = Partie.d.essai?.curseur; return n && fiche(n) ? fiche(n) : null; };
  function rendreMain(f, texte, blocs = "") {
    const e = proches(f.nom)[0]?.e, idees = [e && `⚔️ Attaquer ${e.nom}`, (f.sorts || []).length && `✨ Lancer ${nomSort(f.sortsPrepares?.[0] || f.sorts.find(x => Combat.sort(nomSort(x))?.degats) || f.sorts[0])}${e ? ` sur ${e.nom}` : ""}`, "🛡️ Esquiver", "⏭️ Finir mon tour"].filter(Boolean).slice(0, 4);
    return `${dire(texte)}${blocs}\n[SUGGESTIONS]\n${idees.map((t, i) => `${i + 1}. ${f.nom} : ${t}`).join("\n")}\n[/SUGGESTIONS]\n[TOUR] ${f.nom} [/TOUR]`;
  }
  const proches = nom => Combat.vivants().map(e => ({ e, d: Grille.entre(nom, e.nom) ?? 1.5 })).sort((a, b) => a.d - b.d);

  function repondre(m) {
    const E = Partie.d?.essai;
    if (!E) return dire("Lance un combat avec le bouton « Lancer le combat ».");
    if (/^\[ESSAI\]/.test(m)) return `${dire(`${Combat.vivants().length ? "" : "Des ennemis surgissent. "}Lancez l'initiative !`)}\n${debut}`;
    if (!Combat.vivants().length && E.ordre) return `${dire("Tous les ennemis sont hors de combat : victoire ! Relance un combat pour continuer les essais.")}\n[FIN_COMBAT] [/FIN_COMBAT]\n[TOUR] Groupe [/TOUR]`;
    if (!E.ordre) {
      if ((Partie.d.fiches || []).some(f => f.initiative == null)) return `${dire("Il manque encore des jets d'initiative.")}\n${Partie.d.fiches.filter(f => f.initiative == null).map(f => `[JET] ${f.nom} | Initiative | ${signe(modificateur(f.caracs.DEX))} [/JET]`).join("\n")}\n[TOUR] Groupe [/TOUR]`;
      E.ordre = Combat.ordreInitiative().map(x => x.nom); return avancer([], true);
    }
    const a = acteurDe(m);
    if (/^\[(RÉSULTATS|SUITE)/.test(m) || /^Résultats des jets/.test(m)) {
      const f = actif();
      return debout(f) ? rendreMain(f, `${/ne peut pas|IMPOSSIBLE|n'a plus/.test(m) ? "L'application a refusé une action : la raison est affichée avec les dés." : "C'est noté."} ${reste(f)}`) : avancer([]);
    }
    const f = a?.f || actif();
    if (!f || !actif()) return avancer([]);
    if (f !== actif()) return rendreMain(actif(), `Ce n'est pas le tour de ${f.nom} : c'est à ${actif().nom} de jouer.`);
    return jouer(f, a?.texte || m);
  }
  const reste = f => { const r = Combat.resumeTour(f.nom); if (!r) return `${f.nom} peut continuer ou finir son tour.`;
    return `Il reste à ${f.nom} : ${[r.action ? "son action" : r.attaquesRestantes ? `${r.attaquesRestantes} attaque${r.attaquesRestantes > 1 ? "s" : ""}` : "", r.bonus ? "son action bonus" : "", r.reste ? `${metresTexte(r.reste)} de déplacement` : ""].filter(Boolean).join(", ") || "rien, il peut finir son tour"}.`; };

  // Tour d'un personnage : la phrase du joueur devient les blocs que Gemini écrirait
  function jouer(f, texte) {
    const t = S(texte), n = f.nom, sort = sortAnnonce(f, texte);
    const cible = [...Combat.vivants()].sort((a, b) => b.nom.length - a.nom.length).find(e => t.includes(S(e.nom))) || Combat.vivants().find(e => t.includes(S(e.nom).replace(/\s*\d+$/, ""))) || proches(n)[0]?.e;
    const allie = (Partie.d.fiches || []).find(x => x !== f && t.includes(S(x.nom).split(" ")[0]));
    if (/\b(fini\w*|termine\w*|passe) (mon|son|ton|le|du) .{0,8}tour|\bc.est tout\b/.test(t)) return avancer([`${n} termine son tour.`]);
    const attaque = !sort && MOTS_ATTAQUE.test(t);
    // Déplacement annoncé avec des mots
    let carte = "", bouge = "";
    if (/\b(approch\w*|avanc\w*|rejoin\w*|fonc\w*|cour[st]?|vais (vers|sur|au)|contact)\b/.test(t)) {
      const vers = allie && !cible?.nom.split(" ").some(w => w.length > 3 && t.includes(S(w))) ? allie.nom : cible?.nom;
      if (vers) { carte = deplacer(n, `contact=${vers}`); bouge = `${n} ${/\bfonc|\bcour/.test(t) && !attaque ? "fonce" : "avance"} vers ${vers}. `; }
    }
    const ress = Object.keys(f.ressources || {}).find(r => t.includes(S(r)));
    if (sort) {
      const s = Combat.sort(sort), niv = +(t.match(/niv(?:eau|\.)?\s*(\d)/) || [])[1] || s?.niveau || 0, soin = /soin|guerison|benedic|aide|heroism|bouclier de la foi|protection/.test(S(sort)) || /récupère .*points de vie/i.test(s?.texte || "");
      const nommes = [...Combat.vivants(), ...(Partie.d.fiches || [])].filter(x => S(texte.replace(sort, "")).includes(S(x.nom))).map(x => x.nom);
      let cibles = nommes;
      if (!cibles.length && soin) cibles = [(allie || [...Partie.d.fiches].sort((x, y) => x.pv / x.pvMax - y.pv / y.pvMax)[0]).nom];
      if (!cibles.length && cible) cibles = [cible.nom];
      // Zone : les ennemis voisins de la cible sont touchés aussi
      if (!soin && s?.sauvegarde && cible && /rayon|cône|cube|ligne/i.test(s.texte || "") && nommes.length < 2) cibles = [...new Set([...cibles, ...Combat.vivants().filter(e => e !== cible && (Grille.entre(cible.nom, e.nom) ?? 99) <= 3).map(e => e.nom)])];
      return rendreMain(f, `${bouge}${n} incante ${sort}.`, `\n[SORT] ${n} | ${s?.nom || sort} | ${niv} | ${cibles.join(", ")} [/SORT]${carte}`);
    }
    if (ress && !attaque) return rendreMain(f, `${n} utilise ${ress}.`, `\n[RESSOURCE] ${n} | ${ress}${/souffle draconique/i.test(ress) ? ` | ${cible?.nom || ""}` : /imposition/i.test(ress) ? ` | ${(t.match(/\d+/) || [5])[0]} | ${(allie || f).nom}` : /inspiration bardique/i.test(ress) && allie ? ` | ${allie.nom}` : ""} [/RESSOURCE]${carte}`);
    if (/\bbouscul|\brenvers/.test(t) && cible) return rendreMain(f, `${bouge}${n} bouscule ${cible.nom}.`, `\n[BOUSCULER] ${n} | ${cible.nom} | ${/repouss/.test(t) ? "repousser" : "à terre"} [/BOUSCULER]${carte}`);
    if (/\b(empoign|agripp|saisi)/.test(t) && cible) return rendreMain(f, `${bouge}${n} empoigne ${cible.nom}.`, `\n[ACTION] ${n} | Empoigner | ${cible.nom} [/ACTION]${carte}`);
    if (/\blibere|\bdegage de/.test(t)) return rendreMain(f, `${n} tente de se libérer.`, `\n[ACTION] ${n} | Se libérer [/ACTION]`);
    if (attaque && cible) return rendreMain(f, `${bouge}${n} passe à l'attaque contre ${cible.nom}.`, `${jetAjoute({ acteur: { f, texte }, sort: null })}${carte}`);
    if (/\besquiv/.test(t)) return rendreMain(f, `${n} se met en garde.`, `\n[ACTION] ${n} | Esquiver [/ACTION]${carte}`);
    if (/\b(aide|aider)\b/.test(t) && allie) return rendreMain(f, `${n} aide ${allie.nom}.`, `\n[ACTION] ${n} | Aider | ${allie.nom} [/ACTION]${carte}`);
    if (/desengag/.test(t)) { Combat.utiliserAction(n); return rendreMain(f, `${n} se désengage : ses déplacements ne provoquent plus d'attaque d'opportunité ce tour-ci.`, carte); }
    if (carte) return rendreMain(f, bouge, carte);
    if (/\b(bouge|deplac|recul|eloign)/.test(t)) return rendreMain(f, `Pour reculer ou choisir une case précise, touche une case bleue sur le téléphone de ${n}. Avec des mots, dis « j'avance vers » un ennemi ou un allié.`);
    return rendreMain(f, `Le MJ simulé n'a pas compris « ${texte.slice(0, 80)} ». Il connaît : attaquer, lancer un sort de ta fiche, avancer vers quelqu'un, esquiver, se désengager, aider, bousculer, empoigner, une capacité de classe, et finir ton tour.`);
  }
  // Bloc [CARTE] où un seul pion bouge
  function deplacer(nom, ordre) {
    const { nom: carte, positions } = Grille.carte();
    return `\n[CARTE: ${carte}]\n${positions.map(p => `- ${p.nom}: ${S(p.nom) === S(nom) ? ordre : "reste"}, type=${p.type || (Combat.trouver(p.nom) ? "ennemi" : "pj")}`).join("\n")}`;
  }

  // Combattant suivant dans l'ordre d'initiative ; un ennemi joue tout de suite, un personnage reçoit la main
  function avancer(textes, premier = false) {
    const E = Partie.d.essai, ordre = E.ordre, init = `\n[INITIATIVE] ${Combat.ordreInitiative()?.map(x => x.nom).join(", ") || ordre.join(", ")} [/INITIATIVE]`;
    // (tous endormis par un souffle : les ennemis continuent, ce n'est pas encore la fin)
    if (!(Partie.d.fiches || []).some(f => debout(f) || (f.pv ?? 1) > 0)) return `${dire([...textes, "Tout le groupe est à terre : le combat d'essai s'arrête ici. Tu peux soigner tout le monde ou recommencer avec les boutons du haut."].join(" "))}${init}\n[TOUR] Groupe [/TOUR]`;
    let i = premier ? -1 : ordre.indexOf(E.curseur);
    for (let k = 0; k < ordre.length * 2; k++) {
      i = (i + 1) % ordre.length;
      const nom = ordre[i], f = fiche(nom), e = !f && Combat.vivants().find(x => x.nom === nom);
      if (f) { E.curseur = nom; if (!debout(f)) continue; Partie.sauver(); return rendreMain(f, [...textes, `À ${f.nom} de jouer !`].join(" "), init); }
      if (!e) continue;
      E.curseur = nom; Partie.sauver();
      const r = ennemi(e); textes.push(r.texte);
      if (r.blocs) return `${dire(textes.join(" "))}${r.blocs}${init}${r.carte || ""}\n[TOUR] ${e.nom} [/TOUR]`;
      if (r.carte) return `${dire(textes.join(" "))}${init}${r.carte}\n[TOUR] ${e.nom} [/TOUR]`;
    }
    return `${dire([...textes, "Plus personne ne peut agir."].join(" "))}\n[TOUR] Groupe [/TOUR]`;
  }
  // Tour d'un monstre : sa capacité à recharge s'il en a une, sinon ses attaques (toutes, s'il en a plusieurs), sinon il s'approche
  function ennemi(e) {
    const m = Combat.modele(e.modele) || {}, act = m.actions || [];
    if ((e.etats || []).some(x => /inconscient|paralys|étourdi|etourdi|pétrifi|petrifi|neutralis|endormi/i.test(x))) return { texte: `${e.nom} ne peut pas agir.` };
    if ((e.etats || []).some(x => /en fuite/i.test(x))) return { texte: `${e.nom}, démoralisé, n'attaque plus.` };
    const valides = Partie.d.fiches.filter(debout), cibles = (valides.length ? valides : Partie.d.fiches.filter(f => (f.pv ?? 1) > 0)).map(f => ({ f, d: Grille.entre(e.nom, f.nom) ?? 1.5 })).sort((a, b) => a.d - b.d), c = cibles[0], nom = c.f.nom;
    const capa = act.find(x => !x.attaque && /jet de sauvegarde/i.test(x.texte || "") && !/attaques multiples/i.test(x.nom) && !(/recharge/i.test(x.nom) && e.recharges?.[x.nom] === false) && !(/\/\s*(jour|day)/i.test(x.nom) && e.usages?.[x.nom]));
    if (capa && c.d <= 9 && (/recharge/i.test(capa.nom) || Math.random() < .35)) return { texte: `${e.nom} utilise ${capa.nom.replace(/\s*\(.*\)/, "")}.`, blocs: `\n[CAPACITE] ${e.nom} | ${capa.nom} | ${cibles.filter(x => x.d <= 9).slice(0, 3).map(x => x.f.nom).join(", ")} [/CAPACITE]` };
    const nb = v => parseFloat(String(v).replace(",", ".")), melee = [], tir = [];
    for (const x of act.filter(y => y.attaque)) {
      const ty = S(x.attaque.type || x.texte);
      if (/corps/.test(ty)) melee.push({ x, a: nb((x.texte.match(/allonge (\d+(?:,\d+)?)/) || [])[1] || 1.5) });
      if (/distance/.test(ty)) tir.push({ x, a: nb((x.texte.match(/portée (\d+(?:,\d+)?)/) || [])[1] || 9) });
    }
    const vitesse = Grille.vitesse(e.nom) || 9, total = act.length ? Combat.attaquesMultiples(m) : 1;
    const serie = (liste) => { const l = []; for (const y of liste) for (let k = 0; k < Math.min(Combat.limiteAttaque(m, y.x.nom), total) && l.length < total; k++) l.push(`\n[ATTAQUE] ${e.nom} | ${y.x.nom} | ${nom} [/ATTAQUE]`); return l.join(""); };
    const pres = melee.filter(y => c.d <= y.a + .1);
    if (pres.length) return { texte: `${e.nom} attaque ${nom}.`, blocs: serie(pres) };
    const allonge = Math.max(0, ...melee.map(y => y.a));
    if (melee.length && c.d - allonge <= vitesse + .1) return { texte: `${e.nom} se jette sur ${nom}.`, blocs: serie(melee), carte: deplacer(e.nom, `contact=${nom}`) };
    const loin = tir.filter(y => c.d <= y.a);
    if (loin.length) return { texte: `${e.nom} vise ${nom}.`, blocs: serie(loin) };
    if (!melee.length && !tir.length) return { texte: `${e.nom} reste sur ses gardes.` };
    return { texte: `${e.nom} s'approche de ${nom}.`, carte: deplacer(e.nom, `vers=${nom}`) };
  }

  // ---------- Boutons du banc d'essai ----------
  const redessiner = () => { Partie.sauver(); afficherGroupe(); const d = Partie.d.dernier; if (d) Carte.dessiner($("canvas"), d.nomCarte, d.positions || []).catch(() => {}); };
  const outils = {
    soigner() { for (const f of Partie.d?.fiches || []) { f.pv = f.pvMax; f.etats = []; delete f.jetsMort; normaliserEmplacements(f, true); Object.values(f.ressources || {}).forEach(r => { r.reste = r.max; }); } redessiner(); },
    affaiblir() { Combat.vivants().forEach(e => { e.pv = 1; }); redessiner(); },
    blesser() { for (const f of Partie.d?.fiches || []) if (f.pv > 1) f.pv = 1; redessiner(); },
    niveau() { for (const f of Partie.d?.fiches || []) if (f.niveau < 20 && !(Partie.d.niveauxEnAttente || []).some(n => n.nom === f.nom)) (Partie.d.niveauxEnAttente ||= []).push({ nom: f.nom, niveau: f.niveau + 1 }); Partie.sauver(); if (!occupe) afficherGuide(Partie.d.dernier?.aides); },
    repos() { outils.soigner(); Partie.d.preparationsEnAttente = (Partie.d.fiches || []).filter(f => infoPreparation(f)).map(f => f.nom); Partie.sauver(); if (!occupe) afficherGuide(Partie.d.dernier?.aides); },
    secret() { const f = hasard(Partie.d?.fiches || []); if (f) { statut(Telephones.secret(f.nom, "Toi seul remarques une lueur étrange au loin. (Message d'essai)")); Partie.sauver(); } },
    finir() { const f = actif(); if (suiteTour) continuerTour(); else if (f) envoyer(`${f.nom} finit son tour.`, "suggestion"); },
  };
  function rapport() {
    const d = Partie.d || {};
    return [`BANC D'ESSAI — version ${VERSION_TABLE}`, `MJ : ${simule ? "simulé" : "Gemini"} · carte ${cfg.carte} · niveau ${cfg.niveau} · distance ${cfg.distance} m`,
      `Round ${d.round || 0}, tour de ${d.dernier?.aides?.tour || "?"}`, "", "PERSONNAGES", ...(d.fiches || []).map(f => `- ${f.nom} (${f.peuple}, ${f.classe} ${f.niveau}) ${f.pv}/${f.pvMax} PV, CA ${f.ca} [${(f.etats || []).join(", ")}] ${f.emplacements || ""}`),
      "ENNEMIS", ...(d.ennemis || []).map(e => `- ${e.nom} ${e.pv}/${e.pvMax} PV, CA ${e.ca} [${(e.etats || []).join(", ")}]`),
      "PIONS", ...(Grille.carte().positions || []).map(p => { const c = Grille.celluleDe(p, Grille.carte().nom); return `- ${p.nom} : case ${c.c},${c.r}`; }), "",
      `ERREURS : ${erreurs.length ? "\n" + erreurs.join("\n") : "aucune"}`, "", "DERNIERS MESSAGES", String(d.historique || "").slice(-7000)].join("\n");
  }
  const infos = () => ({
    peuples: REGLES.peuples.map(p => ({ id: p.id, nom: p.nom })), classes: REGLES.classes.map(c => ({ id: c.id, nom: c.nom })),
    monstres: MONSTRES.map(m => ({ nom: m.nom, fp: m.fp })), cartes: MJ.CARTES_DISPONIBLES.filter(n => Grille.aDisposition(n)).map(n => ({ id: n, nom: Grille.titreCarte(n) })), version: VERSION_TABLE.replace(/\s*#.*$/, ""),
  });
  return { infos, lancer, outils, rapport, erreurs, cles: () => (Partie.d?.fiches || []).map(f => ({ nom: f.nom, cle: Telephones.cleDe(f.nom) })), code: () => Telephones.code(), regler: c => { cfg = c; },
    lien: () => Telephones.lien(), qr: c => Telephones.dessinerQR(c, 420), tester: () => Telephones.tester(), adresse: a => Telephones.normaliser(a) };
})();
