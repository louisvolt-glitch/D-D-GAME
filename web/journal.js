// Journal de combat (tour par tour) et bilan de fin de combat.
// Tout est rangé dans la partie (Partie.d.journal, Partie.d.bilans) : la sauvegarde et le bouton « Annuler » s'en occupent.

const Journal = {
  MAX_LIGNES: 400,     // par combat
  MAX_BILANS: 8,

  // État des personnages au début du combat, pour le bilan
  photo() {
    return (Partie.d.fiches || []).map(f => ({
      nom: f.nom, pv: f.pv, pvMax: f.pvMax, xp: +f.xp || 0, po: f.po, emplacements: f.emplacements || "",
      ressources: JSON.parse(JSON.stringify(f.ressources || {})), inventaire: [...(f.inventaire || [])], etats: [...(f.etats || [])],
    }));
  },
  actif() { return !!Partie.d?.journal?.actif; },

  // Une ligne dans le round en cours
  ajouter(ligne) {
    const j = Partie.d?.journal;
    if (!j?.actif || !ligne) return;
    const r = Partie.d.round || 1;
    let bloc = j.rounds[j.rounds.length - 1];
    if (!bloc || bloc.round !== r) j.rounds.push(bloc = { round: r, lignes: [] });
    bloc.lignes.push(String(ligne).trim());
    j.nbLignes = (j.nbLignes || 0) + 1;
    // Combat interminable : on oublie les plus anciennes lignes
    while (j.nbLignes > this.MAX_LIGNES && j.rounds.length) {
      const premier = j.rounds[0];
      premier.lignes.shift(); j.nbLignes--;
      if (!premier.lignes.length) j.rounds.shift();
    }
  },

  // Avant la réponse du MJ : photo des personnages si aucun combat n'est en cours (le combat peut commencer dans cette réponse)
  avant() { this._photo = this.actif() ? null : this.photo(); },

  // Après la réponse du MJ (moteur : jouerTour). Renvoie le bilan si le combat vient de finir.
  apres(res, action) {
    const d = Partie.d, vivants = Combat.vivants();
    let j = d.journal;
    if (!j?.actif) {
      if (!vivants.length) return null;
      j = d.journal = { actif: true, debut: new Date().toISOString(), photo: this._photo || this.photo(), rounds: [], ennemis: {}, nbLignes: 0, roundMax: 0 };
    }
    // L'action du joueur (les résultats de jets, déjà notés un par un, et les messages techniques ne sont pas répétés)
    if (action && !/^(\[|Résultats des jets|Joueur)/.test(action)) this.ajouter(`🗣️ ${action}`);
    if (typeof Telephones !== "undefined") for (const l of res.resultatsCombat || []) try { Telephones.noter(`⚙️ ${l}`); } catch (e) { console.warn("Aide du téléphone :", e); }
    for (const l of res.resultatsCombat || []) this.ajouter(`⚙️ ${String(l).replace(/\s*⟦PROTECTION \d+⟧/g, "")}`);
    for (const n of res.notifications || []) if (/^(💥|💚|🛡️|✅|⚠️ (?!Profil)|🔋|⚔️|💀|✨|😩|📊)/u.test(n)) this.ajouter(n);
    for (const e of Combat.ennemis()) j.ennemis[e.nom] = { pv: e.pv, pvMax: e.pvMax };
    j.roundMax = Math.max(j.roundMax || 0, d.round || 0);
    // Fin : [FIN_COMBAT] du MJ, ou deux réponses d'affilée sans ennemi debout (MJ qui a oublié [FIN_COMBAT])
    // État des personnages à la mort du dernier ennemi : le bilan ne compte pas les soins donnés après le combat
    if (!vivants.length && !j.photoFin) j.photoFin = this.photo();
    if (vivants.length) j.photoFin = null;
    const fini = j.finDemandee || (!vivants.length && j.sansEnnemi);
    j.sansEnnemi = !vivants.length;
    if (!fini) return null;
    return this.terminer();
  },

  // [FIN_COMBAT] : appelé juste avant que le moteur ne vide la liste des ennemis
  finCombat(ennemis) {
    const j = Partie.d?.journal;
    if (!j?.actif) return;
    for (const e of ennemis || []) j.ennemis[e.nom] = { pv: e.pv, pvMax: e.pvMax };
    j.finDemandee = true;
  },

  terminer() {
    const d = Partie.d, j = d.journal;
    if (!j?.actif) return null;
    j.actif = false;
    const bilan = this.bilan(j);
    (d.bilans ||= []).unshift({ ...bilan, rounds: j.rounds });
    d.bilans.length = Math.min(d.bilans.length, this.MAX_BILANS);
    return bilan;
  },

  // Bilan : rounds, ennemis vaincus, puis pour chaque personnage : PV, sorts et capacités dépensés, PX, objets gagnés
  bilan(j) {
    const avant = j.photo || [], lignes = [];
    const vaincus = Object.entries(j.ennemis).filter(([, e]) => e.pv <= 0).map(([n]) => n);
    const debout = Object.entries(j.ennemis).filter(([, e]) => e.pv > 0).map(([n]) => n);
    if (vaincus.length) lignes.push(`⚔️ Vaincus : ${vaincus.join(", ")}`);
    if (debout.length) lignes.push(`🏃 Encore debout (enfuis ou épargnés) : ${debout.join(", ")}`);
    const persos = [];
    for (const actuelle of Partie.d.fiches || []) {
      const a = avant.find(x => x.nom === actuelle.nom);
      if (!a) continue;
      // PV, sorts, capacités et états : à la fin des combats ; PX, pièces et objets : maintenant (butin ramassé juste après)
      const fin = (j.photoFin || []).find(x => x.nom === actuelle.nom);
      const f = fin ? { ...actuelle, pv: fin.pv, pvMax: fin.pvMax, emplacements: fin.emplacements, ressources: fin.ressources, etats: fin.etats } : actuelle;
      const parts = [];
      if (f.pvMax > 0) {
        const diff = (f.pv ?? 0) - (a.pv ?? 0);
        parts.push(`${a.pv} → ${f.pv}/${f.pvMax} PV${diff ? ` (${diff > 0 ? "+" : "−"}${Math.abs(diff)})` : ""}`);
      }
      // Emplacements de sorts dépensés
      const ea = Combat.lireEmplacements({ emplacements: a.emplacements }), ef = Combat.lireEmplacements(f);
      const dep = [];
      for (const [n, v] of Object.entries(ea.niveaux)) { const k = v.reste - (ef.niveaux[n]?.reste ?? v.reste); if (k > 0) dep.push(`niv. ${n} ×${k}`); }
      if (ea.pacte && ef.pacte && ea.pacte.reste > ef.pacte.reste) dep.push(`pacte ×${ea.pacte.reste - ef.pacte.reste}`);
      if (dep.length) parts.push(`emplacements dépensés : ${dep.join(", ")}`);
      // Capacités limitées dépensées (rage, conduit divin, second souffle…)
      const res = [];
      for (const [k, v] of Object.entries(a.ressources || {})) {
        const maintenant = f.ressources?.[k]?.reste;
        if (maintenant != null && v.reste > maintenant && v.max < 99) res.push(`${k} −${v.reste - maintenant}`);
      }
      if (res.length) parts.push(res.join(", "));
      const xp = (+f.xp || 0) - a.xp;
      if (xp > 0) parts.push(`+${xp} PX`);
      const po = cuivreDe(f) - cuivreDe(a);
      if (po) parts.push(`${po > 0 ? "+" : "−"}${texteSomme(po)}`);
      const nouveaux = (f.inventaire || []).filter(o => !a.inventaire.includes(o));
      if (nouveaux.length) parts.push(`objets : ${nouveaux.join(", ")}`);
      const etats = (f.etats || []).filter(e => /^(mort|inconscient|stable|empoisonn|à terre|effray|charm|paralys|étourdi|entrav)/i.test(e) && !a.etats.includes(e));
      if (etats.length) parts.push(`état : ${etats.join(", ").toLowerCase()}`);
      persos.push({ nom: f.nom, texte: parts.join(" · ") || "rien à signaler" });
    }
    const rounds = j.roundMax || (j.rounds.length ? j.rounds[j.rounds.length - 1].round : 1);
    return { date: new Date().toISOString(), debut: j.debut, titre: `Bilan du combat — ${rounds} round${rounds > 1 ? "s" : ""}`, lignes, persos };
  },

  // Texte lisible (carnet) : round par round
  htmlRounds(rounds, esc) {
    if (!rounds?.length) return `<p class="recap">Rien de noté pour l'instant.</p>`;
    return rounds.map(b => `<h3>Round ${b.round}</h3>` + b.lignes.map(l => `<p class="ligne-journal">${esc(l)}</p>`).join("")).join("");
  },
  htmlBilan(b, esc) {
    return `<div class="bilan-combat"><div class="titre">🏆 ${esc(b.titre)}</div>${b.lignes.map(l => `<div>${esc(l)}</div>`).join("")}` +
      (b.persos || []).map(p => `<div><b>${esc(p.nom)}</b> : ${esc(p.texte)}</div>`).join("") + `</div>`;
  },
};
