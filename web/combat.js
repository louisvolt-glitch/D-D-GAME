// Combat : ennemis tirés du SRD 5.1 (web/monstres.js), suivis et joués par l'application.
// Le MJ (Gemini) fait apparaître les ennemis, choisit leurs actions et raconte ;
// l'application garde leurs statistiques exactes, leurs PV, et lance leurs dés.

const sansAccentsC = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ").replace(/\s+/g, " ").trim();
const INDEX_MONSTRES = new Map(MONSTRES.map(m => [sansAccentsC(m.nom), m]));
const NOMS_CARAC_LONGS = { force: "FOR", dexterite: "DEX", constitution: "CON", intelligence: "INT", sagesse: "SAG", charisme: "CHA",
  for: "FOR", dex: "DEX", con: "CON", int: "INT", sag: "SAG", cha: "CHA" };

const Combat = {
  // Monstre du SRD à partir d'un nom (« gobelins », « Gobelin 2 », « dragon rouge adulte »…)
  modele(nom) {
    let n = sansAccentsC(nom).replace(/\s*(#?\d+|[ivx]+)$/, "").trim();
    if (INDEX_MONSTRES.has(n)) return INDEX_MONSTRES.get(n);
    const singulier = n.split(" ").map(m => m.length > 3 ? m.replace(/(s|x)$/, "") : m).join(" ");
    if (INDEX_MONSTRES.has(singulier)) return INDEX_MONSTRES.get(singulier);
    // « Gnome des profondeurs » pour « Gnome des profondeurs (svirfneblin) »
    for (const [cle, m] of INDEX_MONSTRES) if (cle.replace(/\s*\(.*\)$/, "") === n || cle.replace(/\s*\(.*\)$/, "") === singulier) return m;
    // Monstres hors SRD : bestiaire privé (fiches des livres d'aventure et bestiaire importé, web/bestiaire.js)
    return typeof Bestiaire !== "undefined" ? Bestiaire.trouver(nom) : null;
  },
  ennemis() { return (Partie.d.ennemis ||= []); },
  trouver(nom) {
    const n = sansAccentsC(nom), liste = this.ennemis();
    return liste.find(e => sansAccentsC(e.nom) === n) || liste.find(e => sansAccentsC(e.nom).startsWith(n + " ") && liste.filter(x => sansAccentsC(x.nom).startsWith(n)).length === 1) || null;
  },
  vivants() { return this.ennemis().filter(e => e.pv > 0); },

  // [ENNEMIS] Gobelin ×3 ; Loup ; Klarg (Gobelours) [/ENNEMIS]
  ajouter(texte, notifications) {
    const ajoutes = [], inconnus = [];
    for (let part of texte.split(/[;\n]+/)) {
      part = part.replace(/^\s*[-•*]\s*/, "").trim();
      if (!part) continue;
      let nombre = 1;
      const mN = part.match(/^(.*?)\s*[×x*]\s*(\d+)\s*$/i) || part.match(/^(\d+)\s+(.*)$/);
      if (mN) { if (/^\d+$/.test(mN[1])) { nombre = +mN[1]; part = mN[2]; } else { nombre = +mN[2]; part = mN[1]; } }
      const mNom = part.match(/^(.*?)\s*\((.*)\)\s*$/);   // « Klarg (Gobelours) »
      let nomPropre = null, modele = this.modele(part);
      if (!modele && mNom) { modele = this.modele(mNom[2]); nomPropre = mNom[1].trim(); }
      if (!modele) { inconnus.push(part); continue; }
      let groupe = null;
      for (let i = 0; i < Math.min(nombre, 20); i++) {
        let nom = nomPropre || modele.nom;
        if (!nomPropre) {
          const memes = this.ennemis().filter(e => e.modele === modele.nom && !e.nomPropre);
          if (nombre > 1 || memes.length) {
            if (memes.length === 1 && memes[0].nom === modele.nom) memes[0].nom = `${modele.nom} 1`;
            let k = memes.length + 1; while (this.trouver(`${modele.nom} ${k}`)) k++;
            nom = `${modele.nom} ${k}`;
          }
        }
        // Initiative : un seul jet par groupe de monstres identiques arrivés ensemble (Guide du maître)
        groupe ||= this.lancerInitiative({ modele: modele.nom });
        this.ennemis().push({ nom, modele: modele.nom, nomPropre: !!nomPropre, pv: modele.pv, pvMax: modele.pv, ca: modele.ca, etats: [], initiative: groupe.total });
        ajoutes.push(nom);
      }
    }
    if (ajoutes.length) {
      notifications.push(`⚔️ Ennemis : ${ajoutes.join(", ")}`);
      Partie.d.moralGroupe = false;
      const d = this.difficulte();
      if (d) {
        notifications.push(`📊 Rencontre ${d.niveau} pour votre groupe`);
        if (d.niveau === "mortelle") Partie.d.noteMJ = `Cette rencontre est MORTELLE pour le groupe (${d.ajuste} PX ajustés, seuil mortel ${d.seuils[3]}). Si ce n'est pas voulu, laisse une issue : fuite possible, renforts plus tard, ennemis qui hésitent ou négocient.`;
      }
    }
    return inconnus;
  },

  // Dégâts infligés à un ennemi, avec immunités, résistances et vulnérabilités du SRD
  degats(nom, quantite, type = "", magique = false) {
    const e = this.trouver(nom); if (!e) return null;
    const m = this.modele(e.modele) || {};
    let n = Math.max(0, Math.round(quantite)), note = "";
    const t = sansAccentsC(type).replace(/s$/, "");
    const concerne = texte => {
      const x = sansAccentsC(texte || "");
      if (!t || !x.includes(t)) return false;
      // « contondants, perforants et tranchants des attaques non magiques »
      if (/contondant|perforant|tranchant/.test(t) && /magiques/.test(x) && magique) return false;
      return true;
    };
    if (concerne(m.immunites)) { n = 0; note = " (immunisé)"; }
    else if (concerne(m.resistances)) { n = Math.floor(n / 2); note = " (résistance : moitié)"; }
    else if (concerne(m.vulnerabilites)) { n *= 2; note = " (vulnérable : double)"; }
    const avant = e.pv;
    e.pv = Math.max(0, e.pv - n);
    return { e, avant, n, note, texte: `${e.nom} : ${n} dégâts${note} → ${e.pv > 0 ? `${e.pv}/${e.pvMax} PV` : "0 PV, hors de combat"}` };
  },

  // Bonus d'un jet de sauvegarde (« Dex +6 » dans le SRD, sinon le modificateur)
  bonusSauvegarde(m, carac) {
    const abr = { FOR: "for", DEX: "dex", CON: "con", INT: "int", SAG: "sag", CHA: "cha" }[carac];
    const x = (m.sauvegardes || "").match(new RegExp(`\\b${abr}\\w*\\s*([+−-]\\s*\\d+)`, "i"));
    if (x) return +x[1].replace(/[−\s]/g, s => s === "−" ? "-" : "");
    return Math.floor(((m.caracs?.[carac] ?? 10) - 10) / 2);
  },
  // [JS] Gobelin 1, Gobelin 2 | Dextérité | 13 [/JS]
  sauvegardes(texte) {
    const [cibles, caracTxt, ddTxt] = texte.split("|").map(x => (x || "").trim());
    const carac = NOMS_CARAC_LONGS[sansAccentsC(caracTxt).split(" ")[0]] || "DEX";
    const dd = parseInt((ddTxt || "").replace(/\D/g, ""), 10) || 10;
    return cibles.split(/[,&]| et /).map(n => n.trim()).filter(Boolean).flatMap(n => {
      const liste = this.trouver(n) ? [this.trouver(n)] : this.vivants().filter(e => sansAccentsC(e.nom).startsWith(sansAccentsC(n)));
      return liste.map(e => {
        const m = this.modele(e.modele) || {}, b = this.bonusSauvegarde(m, carac);
        const mods = this.modificateursSauvegarde(e, carac);
        if (mods.echecAuto) return { texte: `${e.nom} — sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} : RATÉE automatiquement (${mods.raisons.join(", ")})` };
        const t1 = 1 + Math.floor(Math.random() * 20), t2 = 1 + Math.floor(Math.random() * 20);
        const d = mods.av < 0 ? Math.min(t1, t2) : t1;
        const total = d + b;
        let reussi = total >= dd, texteR = reussi ? "RÉUSSIE" : "RATÉE";
        // Résistance légendaire (3/jour) : le monstre l'utilise pour réussir un jet raté
        const rl = (m.traits || []).find(x => /resistance legendaire/i.test(sansAccentsC(x.nom)));
        if (rl && e.resistanceLegendaire == null) e.resistanceLegendaire = +((sansAccentsC(rl.nom).match(/\((\d+)/) || [])[1] || 3);
        if (!reussi && rl && e.resistanceLegendaire > 0) { e.resistanceLegendaire--; reussi = true; texteR = `RATÉE, mais RÉUSSIE grâce à la Résistance légendaire (${e.resistanceLegendaire} restante${e.resistanceLegendaire > 1 ? "s" : ""})`; }
        return { texte: `${e.nom} — sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} : ${mods.av < 0 ? `${t1} et ${t2} (désavantage : ${mods.raisons.join(", ")}) → ` : ""}${d} ${b >= 0 ? "+" : "−"} ${Math.abs(b)} = ${total} → ${texteR}` };
      });
    });
  },

  // [ATTAQUE] Gobelin 1 | Cimeterre | Varga | avantage [/ATTAQUE]
  attaque(texte) {
    const [qui, arme, cible, mode, special] = texte.split("|").map(x => (x || "").trim());
    const e = this.trouver(qui);
    if (!e) return { texte: `${qui} n'est pas dans la liste des ennemis : attaque ignorée.` };
    if (e.pv <= 0) return { texte: `${e.nom} est hors de combat : il ne peut pas attaquer.` };
    const m = this.modele(e.modele) || {};
    const actions = [...(m.actions || []), ...(m.reactions || []), ...(m.legendaires || [])].filter(a => a.attaque);
    const a = actions.find(x => sansAccentsC(x.nom) === sansAccentsC(arme)) || actions.find(x => sansAccentsC(x.nom).includes(sansAccentsC(arme)) || sansAccentsC(arme).includes(sansAccentsC(x.nom)));
    if (!a) return { texte: `${e.nom} n'a pas d'attaque « ${arme} » (attaques : ${actions.map(x => x.nom).join(", ") || "aucune"}).` };
    const f = ficheParNom(Partie.d.fiches || [], cible || "");
    const d20 = () => 1 + Math.floor(Math.random() * 20);
    let av = /desavantage/.test(sansAccentsC(mode)) ? -1 : /avantage/.test(sansAccentsC(mode)) ? 1 : 0;
    // Grille : allonge et portée de l'attaque
    const dist = f && typeof Grille !== "undefined" ? Grille.entre(e.nom, f.nom) : null;
    const ldv = f && typeof Grille !== "undefined" ? Grille.ligneDeVue(e.nom, f.nom) : { vue: true, abri: 0 };
    if (dist != null && !ldv.vue) return { texte: `${e.nom} ne voit pas ${f.nom} (mur ou porte fermée entre eux) : attaque IMPOSSIBLE.` };
    if (dist != null) {
      const allonge = parseFloat(((a.texte.match(/allonge (\d+(?:,\d+)?) m/) || [])[1] || "0").replace(",", "."));
      const portee = (a.texte.match(/portée (\d+(?:,\d+)?)\/(\d+(?:,\d+)?) m/) || []).slice(1).map(x => parseFloat(x.replace(",", ".")));
      if (allonge && !portee.length && dist > allonge) return { texte: `${e.nom} est à ${metresTexte(dist)} de ${f.nom}, hors d'allonge (${metresTexte(allonge)}) : attaque IMPOSSIBLE sans s'approcher d'abord.` };
      if (portee.length && !(allonge && dist <= allonge)) {
        if (dist > portee[1]) return { texte: `${f.nom} est à ${metresTexte(dist)} de ${e.nom}, au-delà de la portée maximale (${metresTexte(portee[1])}) : attaque IMPOSSIBLE.` };
        if (dist > portee[0] && av >= 0) av = av > 0 ? 0 : -1;
      }
    }
    const tirages = av ? [d20(), d20()] : [d20()];
    const naturel = av > 0 ? Math.max(...tirages) : av < 0 ? Math.min(...tirages) : tirages[0];
    const total = naturel + a.attaque.bonus;
    const ca = f ? (caDepuisFiche(f) ?? f.ca) + (dist != null ? ldv.abri : 0) : null;   // CA à jour (+2 derrière un obstacle bas)
    const touche = naturel === 20 || (naturel !== 1 && (ca == null || total >= ca));
    let ligne = `${e.nom} attaque ${f?.nom || cible || "?"} (${a.nom}) : ${tirages.length > 1 ? `${tirages.join(" et ")} (${av > 0 ? "avantage" : "désavantage"}) → ` : ""}${naturel} + ${a.attaque.bonus} = ${total}${ca != null ? ` contre CA ${ca}` : ""}`;
    // Cible paralysée ou inconsciente au corps à corps : tout coup qui touche est critique
    const critique = naturel === 20 || (touche && special === "critique-auto");
    if (critique) ligne += naturel === 20 ? " → COUP CRITIQUE" : " → TOUCHÉ, CRITIQUE AUTOMATIQUE (cible neutralisée)";
    else if (naturel === 1) ligne += " → 1 naturel, RATÉ";
    else ligne += touche ? " → TOUCHÉ" : " → RATÉ";
    let degatsTotal = 0;
    if (touche) {
      // Chaque type de dégâts est réduit séparément par les résistances du personnage
      let apres = 0;
      const parts = a.attaque.degats.map(dg => {
        const n = lancerJetMJ({ nom: "dégâts", expr: dg.des }, critique);
        degatsTotal += n.total;
        apres += f ? this.reductionPJ(f, n.total, dg.type) : n.total;
        return `${n.total} dégâts ${dg.type}`;
      });
      ligne += parts.length ? ` : ${parts.join(" + ")}` : "";
      if (f && degatsTotal) ligne += ` → ${this.degatsPJ(f, apres, "", critique).replace(/^(\S+ subit \d+ dégâts)/, "$1 au total")}${apres < degatsTotal ? " (résistance)" : ""}`;
    }
    // Effets en plus des dégâts (sauvegarde, à terre, poison…) : le MJ les applique
    const suite = touche && /sauvegarde|à terre|agripp|empoisonn|entrav/i.test(a.texte) ? " Effet supplémentaire à appliquer selon le texte de l'attaque." : "";
    return { texte: ligne + "." + suite, touche, critique, degats: degatsTotal, cible: f?.nom };
  },

  // Résistance d'un personnage à un type de dégâts (peuple, Rage)
  reductionPJ(f, n, type) {
    const t = sansAccentsC(type || "").replace(/s$/, "");
    const resist = [...(f.resistances || []), ...((f.etats || []).some(e => /^rage$/i.test(e)) ? ["contondant", "perforant", "tranchant"] : [])].map(x => sansAccentsC(x).replace(/s$/, ""));
    return t && resist.some(x => t.startsWith(x) || x.startsWith(t)) ? Math.floor(n / 2) : n;
  },
  // Pour le MJ : liste des monstres disponibles et profils des ennemis présents
  contexte() {
    const lignes = [];
    const ennemis = this.ennemis();
    if (ennemis.length) {
      const d = this.difficulte();
      lignes.push(`[ENNEMIS EN JEU — suivis par l'application, ne change jamais toi-même leurs PV]${d ? ` Difficulté actuelle (Guide du maître) : ${d.niveau}.` : ""}`);
      ennemis.forEach(e => lignes.push(`- ${e.nom}${e.nomPropre ? ` (${e.modele})` : ""} : ${e.pv > 0 ? `${e.pv}/${e.pvMax} PV` : "hors de combat"}, CA ${e.ca}, initiative ${e.initiative ?? "?"}${e.etats?.length ? `, états : ${e.etats.join(", ")}` : ""}` +
        `${e.recharges && Object.values(e.recharges).includes(false) ? `, à recharger : ${Object.keys(e.recharges).filter(k => !e.recharges[k]).join(", ")}` : ""}${e.legendaires ? `, actions légendaires ${e.legendaires.reste}/${e.legendaires.max}` : ""}` +
        `${e.resistanceLegendaire != null ? `, Résistance légendaire ${e.resistanceLegendaire} restante(s)` : ""}`));
      const modeles = [...new Set(ennemis.filter(e => e.pv > 0).map(e => e.modele))].map(n => this.modele(n)).filter(Boolean);
      modeles.forEach(m => lignes.push(this.profil(m)));
    }
    return lignes.join("\n");
  },
  profil(m) {
    const ent = l => (l || []).map(x => `${x.nom ? x.nom + ". " : ""}${x.texte}`).join(" | ");
    return `[PROFIL ${m.nom} — ${m.source ? `profil officiel, ${m.source.replace(/^[0-9a-f]{8}-/, "").replace(/\.md$/, "").replace(/_+/g, " ")} (texte en anglais : traduis-le en jouant)` : "SRD 5.1"}] ${m.type}. CA ${m.ca}${m.caDetail ? ` (${m.caDetail})` : ""}, PV ${m.pv} (${m.pvDes || ""}), vitesse ${m.vitesse}. ` +
      `${CARACS.map(c => `${c} ${m.caracs[c]}`).join(" ")}. ${m.sauvegardes ? `Sauvegardes ${m.sauvegardes}. ` : ""}${m.competences ? `Compétences ${m.competences}. ` : ""}` +
      `${m.vulnerabilites ? `Vulnérabilités ${m.vulnerabilites}. ` : ""}${m.resistances ? `Résistances ${m.resistances}. ` : ""}${m.immunites ? `Immunités ${m.immunites}. ` : ""}` +
      `${m.immunitesEtats ? `Immunités (états) ${m.immunitesEtats}. ` : ""}Sens ${m.sens || "—"}. FP ${m.fp} (${m.px} PX).` +
      `${m.traits ? ` TRAITS : ${ent(m.traits)}` : ""}${m.actions ? ` ACTIONS : ${ent(m.actions)}` : ""}${m.reactions ? ` RÉACTIONS : ${ent(m.reactions)}` : ""}${m.legendaires ? ` ACTIONS LÉGENDAIRES : ${ent(m.legendaires)}` : ""}`;
  },
  listeNoms() { return MONSTRES.map(m => `${m.nom} (${m.fp})`).join(", "); },
};

// ================= États (Manuel des joueurs, annexe A) =================
const ETATS = {
  aterre: /\ba terre\b/, aveugle: /aveugl/, empoisonne: /empoisonn/, entrave: /entrav/, paralyse: /paralys/, inconscient: /inconscient/,
  etourdi: /etourdi/, petrifie: /petrifi/, invisible: /invisible/, effraye: /effray/, agrippe: /agripp/, neutralise: /neutralis/, rage: /^rage\b/,
};
const aEtat = (etats, cle) => (etats || []).some(e => ETATS[cle].test(sansAccentsC(e)));
const niveauEpuisement = c => +(c?.epuisement || 0);

Object.assign(Combat, {
  // Avantage / désavantage d'une attaque selon les états de l'attaquant et de la cible
  // → { av: -1 | 0 | 1, raisons: [], critAuto }
  modificateursAttaque(attaquant, cible, distance) {
    const plus = [], moins = [];
    const a = attaquant?.etats, c = cible?.etats;
    if (aEtat(a, "aveugle")) moins.push("attaquant aveuglé");
    if (aEtat(a, "empoisonne")) moins.push("attaquant empoisonné");
    if (aEtat(a, "aterre")) moins.push("attaquant à terre");
    if (aEtat(a, "entrave")) moins.push("attaquant entravé");
    if (aEtat(a, "effraye")) moins.push("attaquant effrayé");
    if (niveauEpuisement(attaquant) >= 3) moins.push("épuisement");
    if (attaquant?.caracs && typeof penalitesArmure === "function" && penalitesArmure(attaquant).nonMaitrisee) moins.push("armure non maîtrisée");
    if (aEtat(a, "invisible")) plus.push("attaquant invisible");
    if (aEtat(c, "aveugle")) plus.push("cible aveuglée");
    if (aEtat(c, "entrave")) plus.push("cible entravée");
    if (aEtat(c, "paralyse") || aEtat(c, "inconscient") || aEtat(c, "etourdi") || aEtat(c, "petrifie")) plus.push("cible neutralisée");
    if (aEtat(c, "aterre")) (distance ? moins : plus).push(distance ? "cible à terre, à distance" : "cible à terre");
    if (aEtat(c, "invisible")) moins.push("cible invisible");
    const critAuto = !distance && (aEtat(c, "paralyse") || aEtat(c, "inconscient"));
    return { av: plus.length && moins.length ? 0 : plus.length ? 1 : moins.length ? -1 : 0, raisons: [...plus, ...moins], critAuto };
  },
  // Jets de sauvegarde : échec automatique de Force et Dextérité si neutralisé, désavantage si entravé (Dex) ou épuisé (3+)
  modificateursSauvegarde(creature, carac) {
    const e = creature?.etats;
    if (["FOR", "DEX"].includes(carac) && ["paralyse", "etourdi", "inconscient", "petrifie"].some(k => aEtat(e, k))) return { echecAuto: true, raisons: ["neutralisé"] };
    const moins = [];
    if (carac === "DEX" && aEtat(e, "entrave")) moins.push("entravé");
    if (niveauEpuisement(creature) >= 3) moins.push("épuisement");
    if (["FOR", "DEX"].includes(carac) && creature?.caracs && typeof penalitesArmure === "function" && penalitesArmure(creature).nonMaitrisee) moins.push("armure non maîtrisée");
    return { av: moins.length ? -1 : 0, raisons: moins };
  },

  // ================= Points de vie des personnages =================
  // Dégâts : PV temporaires d'abord, résistances (peuple, Rage), 0 PV, mort sur le coup, jets contre la mort, concentration
  degatsPJ(f, n, type = "", critique = false) {
    n = Math.max(0, Math.round(n));
    const t = sansAccentsC(type).replace(/s$/, "");
    let note = "";
    const resist = [...(f.resistances || []), ...(aEtat(f.etats, "rage") ? ["contondant", "perforant", "tranchant"] : [])].map(x => sansAccentsC(x).replace(/s$/, ""));
    if (t && resist.some(x => t.startsWith(x) || x.startsWith(t))) { n = Math.floor(n / 2); note += " (résistance : moitié)"; }
    if ((f.pv ?? 0) <= 0) {
      if (aEtat(f.etats, "inconscient") || /stable/i.test((f.etats || []).join(" "))) {
        const m = f.jetsMort ||= { succes: 0, echecs: 0 };
        m.echecs += critique ? 2 : 1;
        f.etats = (f.etats || []).filter(e => !/stable/i.test(e));
        return `${f.nom} est à 0 PV : ${critique ? "deux échecs" : "un échec"} aux jets contre la mort${this.verifierMort(f)}`;
      }
      return `${f.nom} est déjà hors de combat`;
    }
    let reste = n;
    if (f.pvTemp > 0) { const absorbe = Math.min(f.pvTemp, reste); f.pvTemp -= absorbe; reste -= absorbe; note += ` (${absorbe} absorbés par les PV temporaires)`; }
    const avant = f.pv;
    f.pv = Math.max(0, avant - reste);
    let texte = `${f.nom} subit ${n} dégâts${type ? " " + type : ""}${note} : ${avant} → ${f.pv} PV`;
    if (f.pv === 0) {
      if (reste - avant >= (f.pvMax || 0)) { f.etats = [...new Set([...(f.etats || []).filter(e => !/inconscient/i.test(e)), "Mort"])]; texte += ", MORT SUR LE COUP (dégâts restants ≥ PV maximum)"; }
      else if ((f.ressources?.["Endurance implacable"]?.reste || 0) > 0) { f.pv = 1; f.ressources["Endurance implacable"].reste--; texte += " → Endurance implacable : il reste à 1 PV !"; }
      else { f.etats = [...new Set([...(f.etats || []).filter(e => !/^rage$/i.test(e)), "Inconscient"])]; f.jetsMort = { succes: 0, echecs: 0 }; texte += ", INCONSCIENT (jets contre la mort à ses tours)"; }
      f.etats = (f.etats || []).filter(e => !/concentration/i.test(e) || f.pv > 0);
    } else if ((f.etats || []).some(e => /concentration/i.test(e)))
      texte += ` ; il se concentre : sauvegarde de Constitution DD ${Math.max(10, Math.floor(n / 2))} (bouton 🎲 créé par l'application)`;
    return texte;
  },
  soinsPJ(f, n) {
    if ((f.etats || []).some(e => /^mort$/i.test(e))) return `${f.nom} est mort : les soins ne suffisent pas`;
    const avant = f.pv ?? 0;
    f.pv = Math.min(f.pvMax || avant + n, avant + Math.max(0, Math.round(n)));
    let texte = `${f.nom} récupère ${f.pv - avant} PV : ${avant} → ${f.pv}`;
    if (avant <= 0 && f.pv > 0) {
      f.etats = (f.etats || []).filter(e => !/inconscient|stable/i.test(e)); delete f.jetsMort;
      texte += ", il reprend conscience";
    }
    return texte;
  },
  // PV temporaires : ils ne s'additionnent pas, on garde la plus grande valeur
  pvTemp(f, n) {
    const avant = f.pvTemp || 0;
    f.pvTemp = Math.max(avant, Math.round(n));
    return f.pvTemp > avant ? `${f.nom} a ${f.pvTemp} PV temporaires` : `${f.nom} garde ses ${avant} PV temporaires (ils ne s'additionnent pas)`;
  },
  // Jets contre la mort : 3 succès = stable, 3 échecs = mort, 20 = 1 PV, 1 = deux échecs
  jetMort(f, res) {
    const m = f.jetsMort ||= { succes: 0, echecs: 0 };
    let texte;
    if (res.naturel === 20) { f.pv = 1; f.etats = (f.etats || []).filter(e => !/inconscient|stable/i.test(e)); delete f.jetsMort; return { bon: true, texte: "20 naturel : il reprend 1 PV et se relève !", pourMJ: "20 naturel : il reprend 1 PV et se relève" }; }
    if (res.naturel === 1) { m.echecs += 2; texte = "1 naturel : deux échecs"; }
    else if (res.total >= 10) { m.succes++; texte = "Succès"; }
    else { m.echecs++; texte = "Échec"; }
    const fin = this.verifierMort(f);
    const bilan = `${m.succes} succès, ${m.echecs} échec${m.echecs > 1 ? "s" : ""}`;
    return { bon: /succes/i.test(sansAccentsC(texte)) || /STABLE/.test(fin), texte: `${texte} — ${bilan}${fin}`, pourMJ: `${texte.toLowerCase()} (${bilan})${fin}` };
  },
  verifierMort(f) {
    const m = f.jetsMort; if (!m) return "";
    if (m.echecs >= 3) { f.etats = [...new Set([...(f.etats || []).filter(e => !/inconscient|stable/i.test(e)), "Mort"])]; delete f.jetsMort; return " → MORT"; }
    if (m.succes >= 3) { f.etats = [...new Set([...(f.etats || []), "Stable"])]; delete f.jetsMort; return " → STABLE (inconscient mais hors de danger)"; }
    return "";
  },
  // Dé de vie dépensé pendant un repos court
  deVie(f, total) {
    const dv = String(f.desVie || "").match(/(\d+)\s*\/\s*(\d+)/);
    if (dv && +dv[1] <= 0) return { bon: false, texte: "Plus de dé de vie disponible", pourMJ: `${f.nom} n'a plus de dé de vie : jet annulé` };
    if (dv) f.desVie = f.desVie.replace(/^(\s*)\d+/, `$1${+dv[1] - 1}`);
    const t = this.soinsPJ(f, Math.max(0, total));
    return { bon: true, texte: t, pourMJ: `${t}${dv ? ` (dés de vie restants : ${+dv[1] - 1}/${dv[2]})` : ""}` };
  },

  // ================= Ressources de classe =================
  utiliserRessource(f, nom, n = 1, cible = null) {
    const r = f.ressources || {};
    const cle = Object.keys(r).find(k => sansAccentsC(k) === sansAccentsC(nom)) || Object.keys(r).find(k => sansAccentsC(k).startsWith(sansAccentsC(nom).split(" ")[0]));
    if (!cle) return { ok: false, texte: `${f.nom} n'a pas la ressource « ${nom} »` };
    const x = r[cle];
    if (n < 0) { x.reste = Math.min(x.max, x.reste - n); return { ok: true, texte: `${f.nom} récupère ${-n} ${cle} (${x.reste}/${x.max})` }; }
    if (x.max < 99 && x.reste < n) return { ok: false, texte: `${f.nom} n'a plus assez de ${cle} (${x.reste}/${x.max}) : cette utilisation est IMPOSSIBLE` };
    if (x.max < 99) x.reste -= n;
    if (/^rage$/i.test(cle)) f.etats = [...new Set([...(f.etats || []), "Rage"])];
    let effet = "";
    const niveauDe = id => classesDeFiche(f).find(c => c.id === id)?.niveau || f.niveau || 1;
    const autre = cible ? ficheParNom(Partie.d.fiches || [], cible) : null;
    // Effets appliqués par l'application
    if (/second souffle/i.test(cle)) { const r = lancerJetMJ({ nom: "soins", expr: `1d10+${niveauDe("guerrier")}` }); effet = ` ; 1d10+${niveauDe("guerrier")} = ${r.total} : ${this.soinsPJ(f, r.total)}`; }
    if (/imposition des mains/i.test(cle)) effet = ` ; ${this.soinsPJ(autre || f, n)}`;
    if (/inspiration bardique/i.test(cle) && autre) {
      const de = deInspirationBardique(niveauDe("barde"));
      autre.etats = [...(autre.etats || []).filter(e => !/^inspiration bardique/i.test(e)), `Inspiration bardique (${de})`];
      effet = ` ; ${autre.nom} reçoit un dé d'inspiration bardique (${de}), ajouté automatiquement à son prochain jet raté qu'il peut sauver`;
    }
    return { ok: true, texte: `${f.nom} utilise ${cle}${n > 1 ? ` (${n})` : ""} : ${x.max >= 99 ? "illimité" : `${x.reste}/${x.max} restant${x.reste > 1 ? "s" : ""}`}${effet}` };
  },

  // ================= Initiative =================
  lancerInitiative(e) {
    const m = this.modele(e.modele) || {};
    const d = 1 + Math.floor(Math.random() * 20), b = Math.floor(((m.caracs?.DEX ?? 10) - 10) / 2);
    return { total: d + b, detail: `${d} ${b >= 0 ? "+" : "−"} ${Math.abs(b)}` };
  },
  // Ordre complet quand tous les personnages ont lancé leur initiative
  ordreInitiative() {
    const pjs = (Partie.d.fiches || []).filter(f => f.initiative != null && !(f.etats || []).some(e => /^mort$/i.test(e)));
    const ennemis = this.ennemis().filter(e => e.pv > 0 && e.initiative != null);
    if (!ennemis.length) return null;
    const liste = [...pjs.map(f => ({ nom: f.nom, init: f.initiative, dex: f.caracs?.DEX ?? 10 })),
      ...ennemis.map(e => ({ nom: e.nom, init: e.initiative, dex: this.modele(e.modele)?.caracs?.DEX ?? 10 }))];
    return liste.sort((a, b) => b.init - a.init || b.dex - a.dex);
  },

  // ================= Capacités des monstres =================
  // Recharge (« recharge 5–6 »), actions légendaires et attaques multiples : début du tour du monstre
  debutTour(e, legendaire) {
    const m = this.modele(e.modele) || {}, lignes = [];
    if (legendaire || e.dernierTour === Partie.d.tours) return lignes;
    e.dernierTour = Partie.d.tours; e.attaquesCeTour = 0;
    // Recharge des capacités utilisées
    for (const nom of Object.keys(e.recharges || {})) {
      if (e.recharges[nom]) continue;
      const min = +((nom.match(/recharge (\d)/i) || [])[1] || 6), d = 1 + Math.floor(Math.random() * 6);
      if (d >= min) e.recharges[nom] = true;
      lignes.push(`${e.nom} — recharge de ${nom.replace(/\s*\(.*\)/, "")} : d6 = ${d} → ${d >= min ? "RECHARGÉE" : "pas encore"}`);
    }
    // Actions légendaires : elles reviennent au début de son tour
    const leg = (m.legendaires || []).find(x => /peut entreprendre (\d+) actions? legendaires?/i.test(sansAccentsC(x.texte)));
    if (leg) e.legendaires = { max: +sansAccentsC(leg.texte).match(/peut entreprendre (\d+)/)[1], reste: +sansAccentsC(leg.texte).match(/peut entreprendre (\d+)/)[1] };
    return lignes;
  },
  attaquesMultiples(m) {
    const a = (m.actions || []).find(x => /attaques multiples/i.test(x.nom));
    if (!a) return 1;
    const t = sansAccentsC(a.texte), nombres = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8 };
    if (/autant d.attaques/.test(t)) return 5;                      // hydre : une morsure par tête (5 au départ)
    const des = t.match(/effectue\s+(\d+)d(\d+)\s+attaques?/);      // « 1d4 attaques » : au plus 4
    if (des) return +des[1] * +des[2];
    const total = t.match(/(?:effectue|effectuer|fait|porte)\s+(?:ensuite\s+|alors\s+)?(un|une|deux|trois|quatre|cinq|six|sept|huit|\d+)\s+attaques?/);
    return total ? (nombres[total[1]] || +total[1]) : 2;
  },
  coutLegendaire(nom) { const c = sansAccentsC(nom).match(/coute (\d+) actions?/); return c ? +c[1] : 1; },
  // Vérifie qu'un monstre peut faire cette action maintenant ; renvoie un message d'erreur sinon
  autoriser(e, action, legendaire) {
    const m = this.modele(e.modele) || {};
    if (legendaire) {
      const l = this.modele(e.modele)?.legendaires?.find(x => sansAccentsC(x.nom).includes(sansAccentsC(action.nom)) || sansAccentsC(action.nom).includes(sansAccentsC(x.nom)));
      const cout = this.coutLegendaire(l?.nom || action.nom);
      if (!e.legendaires) this.debutTour(e, false);
      if (!e.legendaires || e.legendaires.reste < cout) return `${e.nom} n'a plus d'action légendaire ce round : action IMPOSSIBLE`;
      e.legendaires.reste -= cout; return null;
    }
    if (/recharge/i.test(action.nom)) {
      e.recharges ||= {};
      if (e.recharges[action.nom] === false) return `${action.nom.replace(/\s*\(.*\)/, "")} n'est pas rechargé : ${e.nom} ne peut pas l'utiliser ce tour-ci`;
      e.recharges[action.nom] = false;
    }
    if (action.attaque) {
      e.attaquesCeTour = (e.attaquesCeTour || 0) + 1;
      const max = this.attaquesMultiples(m);
      if (e.attaquesCeTour > max) return `${e.nom} a déjà fait ${max} attaque${max > 1 ? "s" : ""} ce tour (Attaques multiples) : attaque IMPOSSIBLE`;
    }
    return null;
  },
  // Effet à jet de sauvegarde décrit dans le texte du SRD
  // « … réussir un jet de sauvegarde de Force DD 11 sous peine d'être jetée à terre » ; « … DD 21, et subit 63 (18d6) dégâts de feu en cas d'échec, ou la moitié… »
  effetSauvegarde(texte) {
    const t = texte.replace(/’/g, "'");
    const s = t.match(/jet de sauvegarde de (Force|Dextérité|Constitution|Intelligence|Sagesse|Charisme) DD (\d+)/i);
    if (!s) return null;
    const apres = t.slice(s.index);
    const deg = apres.match(/(\d+)\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)\)\s*dégâts?\s+(?:de\s+|d')?([a-zéèêàçû]+)/i);
    const etatTxt = sansAccentsC((apres.match(/sous peine d'(?:etre|être)\s+([a-zéèêàçû ]+?)(?=[ ,.;]|$)/i) || [])[1] || "");
    const etats = { "jete a terre": "À terre", "jetee a terre": "À terre", "jete": "À terre", "jetee": "À terre", "empoisonne": "Empoisonné", "empoisonnee": "Empoisonné", "paralyse": "Paralysé",
      "paralysee": "Paralysé", "effraye": "Effrayé", "effrayee": "Effrayé", "charme": "Charmé", "charmee": "Charmé", "aveugle": "Aveuglé", "aveuglee": "Aveuglé", "etourdi": "Étourdi",
      "etourdie": "Étourdi", "entrave": "Entravé", "entravee": "Entravé", "petrifie": "Pétrifié", "petrifiee": "Pétrifié", "assourdi": "Assourdi", "assourdie": "Assourdi" };
    const etat = Object.entries(etats).find(([k]) => etatTxt.startsWith(k))?.[1] || null;
    return { carac: NOMS_CARAC_LONGS[sansAccentsC(s[1])], dd: +s[2], degats: deg ? { des: deg[2].replace(/\s/g, "").replace(/[−–]/g, "-"), type: deg[3] } : null,
      moitie: /moitie/.test(sansAccentsC(apres.slice(0, 400))), etat };
  },
  // Jet de sauvegarde à faire lancer à un personnage (bouton 🎲 créé par l'application)
  jetSauvegardePJ(f, effet, source, degatsTotal) {
    const nom = NOMS_CARACS[effet.carac];
    const ligne = (f.sauvegardes || []).find(x => sansAccentsC(x).startsWith(sansAccentsC(nom)));
    const bonus = ligne ? +((ligne.match(/[+−-]\s*\d+/) || ["+0"])[0].replace(/[−\s]/g, s => s === "−" ? "-" : "")) : modificateur(f.caracs?.[effet.carac] ?? 10);
    return { perso: f.nom, nom: `Sauvegarde de ${nom} contre ${source} (DD ${effet.dd})`, expr: signe(bonus),
      effet: { ...effet, source, degatsTotal } };
  },
  // Résultat d'un jet de sauvegarde créé par l'application : dégâts (entiers ou moitié) et état
  appliquerEffet(f, j, res) {
    const e = j.effet, reussi = !res.echecAuto && res.total >= e.dd, parts = [];
    if (e.concentration) {
      if (!reussi) f.etats = (f.etats || []).filter(x => !/^concentration/i.test(x));
      const t = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd}) : ${f.nom} ${reussi ? "garde" : "perd"} sa concentration`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    const pvAvant = f.pv;
    if (e.degatsTotal) {
      const n = reussi ? (e.moitie ? Math.floor(e.degatsTotal / 2) : 0) : e.degatsTotal;
      if (n) parts.push(this.degatsPJ(f, n, e.degats?.type || ""));
    }
    if (!reussi && e.etat) { f.etats = [...new Set([...(f.etats || []), e.etat])]; parts.push(`${f.nom} est ${e.etat.toLowerCase()}`); }
    const bilan = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd})${parts.length ? " : " + parts.join(" ; ") : reussi ? " : aucun effet" : ""}`;
    return { bon: reussi, texte: bilan, pourMJ: bilan, degatsSubis: Math.max(0, (pvAvant ?? 0) - (f.pv ?? 0)) };
  },
  // [CAPACITE] Dragon rouge adulte | Souffle de feu | Varga, Lorien [/CAPACITE]
  capacite(texte) {
    const [qui, nomCap, ciblesTxt, mode] = texte.split("|").map(x => (x || "").trim());
    const e = this.trouver(qui);
    if (!e) return { texte: `${qui} n'est pas dans la liste des ennemis : capacité ignorée.` };
    if (e.pv <= 0) return { texte: `${e.nom} est hors de combat.` };
    const m = this.modele(e.modele) || {};
    const toutes = [...(m.actions || []), ...(m.traits || []), ...(m.reactions || []), ...(m.legendaires || [])];
    const a = toutes.find(x => sansAccentsC(x.nom) === sansAccentsC(nomCap)) || toutes.find(x => x.nom && (sansAccentsC(x.nom).includes(sansAccentsC(nomCap)) || sansAccentsC(nomCap).includes(sansAccentsC(x.nom).replace(/\s*\(.*\)/, ""))));
    if (!a) return { texte: `${e.nom} n'a pas de capacité « ${nomCap} » (capacités : ${toutes.map(x => x.nom).filter(Boolean).join(", ")}).` };
    const legendaire = /legendaire/.test(sansAccentsC(mode)) || (m.legendaires || []).includes(a);
    const lignes = this.debutTour(e, legendaire);
    const refus = this.autoriser(e, a, legendaire);
    if (refus) return { texte: [...lignes, refus].join(" ; ") };
    const effet = this.effetSauvegarde(a.texte);
    const jets = [];
    let detail = `${e.nom} utilise ${a.nom.replace(/\s*\(.*\)/, "")}`;
    if (effet) {
      const total = effet.degats ? lancerJetMJ({ nom: "dégâts", expr: effet.degats.des }).total : 0;
      if (effet.degats) detail += ` : ${total} dégâts ${effet.degats.type} (${effet.degats.des}) en cas d'échec${effet.moitie ? ", la moitié en cas de réussite" : ""}`;
      detail += ` — sauvegarde de ${NOMS_CARACS[effet.carac]} DD ${effet.dd}`;
      const cibles = (ciblesTxt || "").split(/[,&]| et /).map(x => ficheParNom(Partie.d.fiches || [], x.trim())).filter(Boolean);
      cibles.forEach(f => jets.push(this.jetSauvegardePJ(f, effet, a.nom.replace(/\s*\(.*\)/, ""), total)));
      if (cibles.length) detail += ` : ${cibles.map(f => f.nom).join(", ")} ${cibles.length > 1 ? "doivent lancer leur" : "doit lancer sa"} sauvegarde`;
    }
    return { texte: [...lignes, detail + "."].join(" ; "), jets };
  },
});

// Attaque d'un monstre : états, attaques multiples, actions légendaires, effets à sauvegarde
const attaqueSimple = Combat.attaque.bind(Combat);
Combat.attaque = function (texte) {
  const [qui, arme, cible, mode] = texte.split("|").map(x => (x || "").trim());
  const e = this.trouver(qui);
  if (!e || e.pv <= 0) return attaqueSimple(texte);
  const m = this.modele(e.modele) || {};
  const actions = [...(m.actions || []), ...(m.reactions || []), ...(m.legendaires || [])].filter(a => a.attaque);
  const a = actions.find(x => sansAccentsC(x.nom) === sansAccentsC(arme)) || actions.find(x => sansAccentsC(x.nom).includes(sansAccentsC(arme)) || sansAccentsC(arme).includes(sansAccentsC(x.nom)));
  if (!a) return attaqueSimple(texte);
  const legendaire = /legendaire/.test(sansAccentsC(mode)) || (m.legendaires || []).includes(a);
  const lignes = this.debutTour(e, legendaire);
  const refus = this.autoriser(e, a, legendaire);
  if (refus) return { texte: [...lignes, refus].join(" ; ") };
  const f = ficheParNom(Partie.d.fiches || [], cible || "");
  const distance = /a distance/.test(sansAccentsC(a.attaque.type)) && !/corps a corps/.test(sansAccentsC(a.attaque.type));
  const mods = this.modificateursAttaque(e, f, distance);
  const avMJ = /desavantage/.test(sansAccentsC(mode)) ? -1 : /avantage/.test(sansAccentsC(mode)) ? 1 : 0;
  const sources = [avMJ, mods.av].filter(Boolean);
  const av = sources.includes(1) && sources.includes(-1) ? 0 : (sources[0] || 0);
  const r = attaqueSimple(`${e.nom} | ${a.nom} | ${cible} | ${av > 0 ? "avantage" : av < 0 ? "désavantage" : ""} | ${mods.critAuto ? "critique-auto" : ""}`);
  const jets = [];
  if (r.touche && f) {
    const effet = this.effetSauvegarde(a.texte);
    if (effet && (effet.etat || effet.degats)) {
      const total = effet.degats ? lancerJetMJ({ nom: "dégâts", expr: effet.degats.des }).total : 0;
      jets.push(this.jetSauvegardePJ(f, effet, a.nom, total));
      r.texte += ` ${f.nom} doit réussir une sauvegarde de ${NOMS_CARACS[effet.carac]} DD ${effet.dd}${effet.etat ? ` (sinon : ${effet.etat.toLowerCase()})` : ""}${effet.degats ? ` (${total} dégâts ${effet.degats.type} en cas d'échec)` : ""}.`;
    } else if (/agripp/.test(sansAccentsC(a.texte)) && !/sauvegarde/.test(sansAccentsC(a.texte))) {
      const dd = (a.texte.match(/évasion DD (\d+)/) || [])[1];
      f.etats = [...new Set([...(f.etats || []), `Agrippé${dd ? ` (évasion DD ${dd})` : ""}`])];
      r.texte += ` ${f.nom} est agrippé${dd ? ` (évasion DD ${dd})` : ""}.`;
    }
  }
  if (mods.raisons.length) r.texte += ` (${mods.raisons.join(", ")})`;
  if (r.touche && f && r.degats) { const jc = this.jetConcentration(f, r.degats); if (jc) jets.push(jc); }
  return { ...r, texte: [...lignes, r.texte].join(" ; "), jets };
};

// ================= Sorts des personnages (SRD 5.1, web/sorts.js) =================
const ID_CLASSE_SRD = { barde: "barde", clerc: "clerc", druide: "druide", ensorceleur: "ensorceleur", magicien: "magicien", occultiste: "occultiste", paladin: "paladin", rodeur: "rôdeur" };
const INDEX_SORTS = new Map((typeof SORTS_SRD !== "undefined" ? SORTS_SRD : []).map(s => [sansAccentsC(s.nom), s]));

Object.assign(Combat, {
  sort(nom) {
    const n = sansAccentsC(renommerSort(nom || ""));
    return INDEX_SORTS.get(n) || [...INDEX_SORTS.values()].find(s => sansAccentsC(s.nom).startsWith(n) || n.startsWith(sansAccentsC(s.nom))) || null;
  },
  // Caractéristique d'incantation : la classe du personnage qui a ce sort dans sa liste
  lanceur(f, s) {
    const classes = classesDeFiche(f);
    const c = (s && classes.find(x => s.classes.includes(ID_CLASSE_SRD[x.id]))) || classes.find(x => CARAC_LANCEUR[x.id]);
    const carac = c ? CARAC_LANCEUR[c.id] : "INT";
    const mod = modificateur(f.caracs?.[carac] ?? 10), maitrise = bonusMaitrise(f.niveau || 1);
    return { classe: c, carac, dd: 8 + mod + maitrise, attaque: mod + maitrise, mod };
  },
  // Emplacements : « niv. 1 : 2/4 · niv. 2 : 3/3 · pacte (niv. 2) : 1/2 »
  lireEmplacements(f) {
    const t = String(f.emplacements || ""), niveaux = {};
    for (const m of t.matchAll(/niv(?:eau|\.)?\s*(\d)\s*:\s*(\d+)\s*\/\s*(\d+)/gi)) if (!/pacte/i.test(t.slice(Math.max(0, m.index - 8), m.index))) niveaux[+m[1]] = { reste: +m[2], max: +m[3] };
    const p = t.match(/pacte\s*\(niv\.?\s*(\d)\)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
    return { niveaux, pacte: p ? { niveau: +p[1], reste: +p[2], max: +p[3] } : null };
  },
  ecrireEmplacements(f, e) {
    const parties = Object.keys(e.niveaux).sort().map(n => `niv. ${n} : ${e.niveaux[n].reste}/${e.niveaux[n].max}`);
    if (e.pacte) parties.push(`pacte (niv. ${e.pacte.niveau}) : ${e.pacte.reste}/${e.pacte.max}`);
    f.emplacements = parties.join(" · ");
  },
  // Dés d'un sort selon le niveau d'emplacement (ou le niveau du personnage pour un tour de magie)
  desDuSort(s, niv, f) {
    if (!s.degats) return null;
    let des = s.degats.des;
    const m = des.match(/^(\d+)d(\d+)(.*)$/);
    // Tour de magie : plus de dés aux niveaux 5, 11 et 17 (la Décharge occulte crée plutôt des rayons en plus)
    if (s.niveau === 0 && m && s.tourDeMagie && !/decharge occulte/.test(sansAccentsC(s.nom))) { const k = this.paliersTour(f); des = `${+m[1] * k}d${m[2]}${m[3]}`; }
    if (s.parNiveau && niv > s.niveau) des += `+${(niv - s.niveau) * +s.parNiveau.split("d")[0]}d${s.parNiveau.split("d")[1]}`;
    return des;
  },
  paliersTour(f) { const n = f.niveau || 1; return n >= 17 ? 4 : n >= 11 ? 3 : n >= 5 ? 2 : 1; },
  sauvegardeMonstre(e, carac, dd) {
    const m = this.modele(e.modele) || {}, b = this.bonusSauvegarde(m, carac);
    const mods = this.modificateursSauvegarde(e, carac);
    if (mods.echecAuto) return { reussi: false, texte: `${e.nom} — sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} : RATÉE automatiquement (${mods.raisons.join(", ")})` };
    const t1 = 1 + Math.floor(Math.random() * 20), t2 = 1 + Math.floor(Math.random() * 20), d = mods.av < 0 ? Math.min(t1, t2) : t1, total = d + b;
    let reussi = total >= dd, texteR = reussi ? "RÉUSSIE" : "RATÉE";
    const rl = (m.traits || []).find(x => /resistance legendaire/i.test(sansAccentsC(x.nom)));
    if (rl && e.resistanceLegendaire == null) e.resistanceLegendaire = +((sansAccentsC(rl.nom).match(/\((\d+)/) || [])[1] || 3);
    if (!reussi && rl && e.resistanceLegendaire > 0) { e.resistanceLegendaire--; reussi = true; texteR = `RATÉE, mais RÉUSSIE grâce à la Résistance légendaire (${e.resistanceLegendaire} restante${e.resistanceLegendaire > 1 ? "s" : ""})`; }
    return { reussi, texte: `${e.nom} — sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} : ${mods.av < 0 ? `${t1} et ${t2} (désavantage : ${mods.raisons.join(", ")}) → ` : ""}${d} ${b >= 0 ? "+" : "−"} ${Math.abs(b)} = ${total} → ${texteR}` };
  },
  // Sauvegarde de concentration après des dégâts (bouton 🎲 pour le joueur)
  jetConcentration(f, degats) {
    const c = (f.etats || []).find(e => /^concentration/i.test(e));
    if (!c || (f.pv ?? 0) <= 0) return null;
    const dd = Math.max(10, Math.floor(degats / 2));
    return { ...this.jetSauvegardePJ(f, { carac: "CON", dd, degats: null, moitie: false, etat: null, concentration: true }, c.replace(/^concentration\s*:\s*/i, "la concentration sur "), 0),
      nom: `Sauvegarde de Constitution pour garder ${c.replace(/^concentration\s*:\s*/i, "")} (DD ${dd})` };
  },

  // [SORT] Lorien | Boule de feu | 3 | Gobelin 1, Gobelin 2 [| rituel] [/SORT]
  lancerSort(texte) {
    const [qui, nomSortDemande, nivTxt, ciblesTxt, option] = texte.split("|").map(x => (x || "").trim());
    const f = ficheParNom(Partie.d.fiches || [], qui || "");
    if (!f) return { texte: `${qui} n'est pas un personnage joueur : sort ignoré.` };
    const s = this.sort(nomSortDemande);
    const lignes = [];
    // Connaissance du sort : liste de la fiche, sorts préparés (clerc, druide, magicien, paladin)
    const nomsFiche = (f.sorts || []).map(x => sansAccentsC(renommerSort(nomSort(x))));
    const nomVoulu = sansAccentsC(s ? s.nom : renommerSort(nomSortDemande));
    const connu = !nomsFiche.length || nomsFiche.includes(nomVoulu);
    if (!connu) return { texte: `${f.nom} ne connaît pas le sort ${s ? s.nom : nomSortDemande} : lancement IMPOSSIBLE. Raconte-le et laisse le joueur choisir autre chose.` };
    const niveauSort = s ? s.niveau : Math.max(0, parseInt(nivTxt, 10) || 1);
    const toujours = (f.sorts || []).some(x => sansAccentsC(renommerSort(nomSort(x))) === nomVoulu && /toujours prepare|tour de magie/i.test(sansAccentsC(x)));
    if (niveauSort > 0 && f.sortsPrepares?.length && infoPreparation(f) && !toujours && !f.sortsPrepares.map(x => sansAccentsC(renommerSort(x))).includes(nomVoulu) && !/rituel/i.test(option || ""))
      return { texte: `${f.nom} n'a pas préparé ${s ? s.nom : nomSortDemande} aujourd'hui : lancement IMPOSSIBLE (sorts préparés : ${f.sortsPrepares.join(", ")}).` };
    if (penalitesArmure(f).nonMaitrisee) return { texte: `${f.nom} porte une armure qu'il ne maîtrise pas : il ne peut pas lancer de sort.` };
    // Grille : chaque cible doit être à portée du sort
    if (s && typeof Grille !== "undefined") {
      const horsPortee = (ciblesTxt || "").split(/[,;]/).map(x => x.trim()).filter(Boolean).map(c => Grille.porteeSort(f.nom, c, s.portee)).filter(Boolean);
      if (horsPortee.length) return { texte: `${f.nom} ne peut pas lancer ${s.nom} : ${horsPortee.join(" ; ")}. Aucun emplacement dépensé.` };
    }
    // Emplacement de sort (rituel : aucun, mais 10 minutes de plus)
    let niv = niveauSort;
    if (niveauSort > 0) {
      if (/rituel/i.test(option || "") && s?.rituel) lignes.push(`${f.nom} lance ${s.nom} comme un rituel (10 minutes de plus, sans emplacement)`);
      else {
        const e = this.lireEmplacements(f), voulu = Math.max(niveauSort, parseInt(nivTxt, 10) || niveauSort);
        let choisi = null;
        if (e.pacte && e.pacte.reste > 0 && e.pacte.niveau >= niveauSort && (!e.niveaux[voulu]?.reste)) { choisi = "pacte"; niv = e.pacte.niveau; e.pacte.reste--; }
        else {
          const dispo = Object.keys(e.niveaux).map(Number).filter(n => n >= voulu && e.niveaux[n].reste > 0).sort((a, b) => a - b);
          if (dispo.length) { choisi = dispo[0]; niv = choisi; e.niveaux[choisi].reste--; }
        }
        if (!choisi && Object.keys(e.niveaux).length + (e.pacte ? 1 : 0) > 0)
          return { texte: `${f.nom} n'a plus d'emplacement de sort de niveau ${voulu} ou plus : ${s ? s.nom : nomSortDemande} est IMPOSSIBLE (${f.emplacements}).` };
        if (choisi) { this.ecrireEmplacements(f, e); lignes.push(`${f.nom} dépense un emplacement de niveau ${niv}${choisi === "pacte" ? " (pacte)" : ""} : ${f.emplacements}`); }
      }
    }
    // Concentration : un seul sort à la fois
    if (s?.concentration) {
      const ancien = (f.etats || []).find(e => /^concentration/i.test(e));
      f.etats = [...(f.etats || []).filter(e => !/^concentration/i.test(e)), `Concentration : ${s.nom}`];
      if (ancien) lignes.push(`${ancien.replace(/^concentration\s*:\s*/i, "")} prend fin (un seul sort de concentration à la fois)`);
    }
    if (!s) return { texte: [...lignes, `${nomSortDemande} n'est pas dans le SRD : décris toi-même son effet selon le Manuel des joueurs.`].join(" ; ") };
    const l = this.lanceur(f, s);
    const cibles = (ciblesTxt || "").split(/[,&]| et /).map(x => x.trim()).filter(Boolean);
    const jets = [];
    const des = this.desDuSort(s, niv, f);
    if (/projectile magique/i.test(sansAccentsC(s.nom))) {
      // Trois fléchettes (+1 par niveau au-delà du 1er), 1d4+1 chacune, qui touchent toujours
      const n = 3 + Math.max(0, niv - 1), touches = {};
      for (let k = 0; k < n; k++) { const c = cibles[k % Math.max(1, cibles.length)]; if (c) touches[c] = (touches[c] || 0) + lancerJetMJ({ nom: "dégâts", expr: "1d4+1" }).total; }
      Object.entries(touches).forEach(([c, total]) => {
        const e = this.trouver(c), pj = !e && ficheParNom(Partie.d.fiches, c);
        lignes.push(e ? this.degats(e.nom, total, "force", true).texte : pj ? this.degatsPJ(pj, total, "force") : `${c} : ${total} dégâts de force`);
      });
    } else if (s.attaque) {
      // Décharge occulte : un rayon par palier (1, 2, 3 ou 4), sur une même cible ou sur plusieurs
      const rayons = /decharge occulte/.test(sansAccentsC(s.nom)) ? this.paliersTour(f) : 0;
      const liste = rayons ? Array.from({ length: rayons }, (_, k) => cibles[k % Math.max(1, cibles.length)] || cibles[0]) : cibles;
      liste.forEach((c, k) => jets.push({ perso: f.nom, nom: `Attaque de sort : ${s.nom}${rayons > 1 ? ` (rayon ${k + 1})` : ""}`, expr: signe(l.attaque), cible: c, sortDegats: des ? { expr: des, type: s.degats.type, sort: s.nom } : null }));
      lignes.push(`${s.nom} : jet d'attaque de sort ${signe(l.attaque)} contre ${cibles.join(", ") || "la cible"}${des ? ` (dégâts ${des} ${s.degats.type} si ça touche)` : ""}`);
    } else if (s.sauvegarde) {
      const carac = NOMS_CARAC_LONGS[sansAccentsC(s.sauvegarde)], total = des ? lancerJetMJ({ nom: "dégâts", expr: des }).total : 0;
      lignes.push(`${s.nom} : sauvegarde de ${s.sauvegarde} DD ${l.dd}${des ? ` ; ${total} dégâts ${s.degats.type} (${des})${s.moitie ? ", la moitié en cas de réussite" : ""}` : ""}`);
      for (const c of cibles) {
        const e = this.trouver(c), pj = !e && ficheParNom(Partie.d.fiches, c);
        if (e) {
          const r = this.sauvegardeMonstre(e, carac, l.dd);
          lignes.push(r.texte);
          const n = r.reussi ? (s.moitie ? Math.floor(total / 2) : 0) : total;
          if (n) lignes.push(this.degats(e.nom, n, s.degats.type, true).texte);
          if (!r.reussi && !des) lignes.push(`${e.nom} subit l'effet du sort : applique-le avec [ETAT]`);
        } else if (pj) jets.push(this.jetSauvegardePJ(pj, { carac, dd: l.dd, degats: s.degats ? { type: s.degats.type } : null, moitie: !!s.moitie, etat: null }, s.nom, total));
      }
    } else if (s.soins) {
      let expr = s.soins.des;
      if (s.parNiveau && niv > s.niveau) expr += `+${(niv - s.niveau) * +s.parNiveau.split("d")[0]}d${s.parNiveau.split("d")[1]}`;
      for (const c of cibles.length ? cibles : [f.nom]) {
        const pj = ficheParNom(Partie.d.fiches, c), r = lancerJetMJ({ nom: "soins", expr: expr + (s.soins.mod ? signe(l.mod) : "") });
        lignes.push(pj ? `${s.nom} (${expr}${s.soins.mod ? signe(l.mod) : ""} = ${r.total}) : ${this.soinsPJ(pj, r.total)}` : `${c} récupère ${r.total} PV`);
        if (!pj) { const e = this.trouver(c); if (e) e.pv = Math.min(e.pvMax, e.pv + r.total); }
      }
    } else {
      lignes.push(`${s.nom} (${s.ecole.toLowerCase()} niveau ${s.niveau}, portée ${s.portee}, durée ${s.duree}) : effet à appliquer selon le SRD — ${s.texte.slice(0, 350)}${s.texte.length > 350 ? "…" : ""}`);
    }
    return { texte: lignes.join(" ; ") + ".", jets };
  },
});
// Les sauvegardes des monstres ([JS]) passent par la même fonction
Combat.sauvegardes = function (texte) {
  const [cibles, caracTxt, ddTxt] = texte.split("|").map(x => (x || "").trim());
  const carac = NOMS_CARAC_LONGS[sansAccentsC(caracTxt).split(" ")[0]] || "DEX";
  const dd = parseInt((ddTxt || "").replace(/\D/g, ""), 10) || 10;
  return cibles.split(/[,&]| et /).map(n => n.trim()).filter(Boolean).flatMap(n => {
    const liste = this.trouver(n) ? [this.trouver(n)] : this.vivants().filter(e => sansAccentsC(e.nom).startsWith(sansAccentsC(n)));
    return liste.map(e => this.sauvegardeMonstre(e, carac, dd));
  });
};

// ================= Difficulté des rencontres (Guide du maître) =================
// Seuils de PX par personnage : facile, moyenne, difficile, mortelle
const SEUILS_RENCONTRE = [null, [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100],
  [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
const MULTIPLICATEURS = [0.5, 1, 1.5, 2, 2.5, 3, 4];
Object.assign(Combat, {
  difficulte() {
    const pjs = (Partie.d.fiches || []).filter(f => !(f.etats || []).some(e => /^mort$/i.test(e)));
    const ennemis = this.vivants().filter(e => !(e.etats || []).some(x => /en fuite|rendu/i.test(x)));
    if (!pjs.length || !ennemis.length) return null;
    const seuils = [0, 0, 0, 0];
    pjs.forEach(f => SEUILS_RENCONTRE[Math.min(20, Math.max(1, f.niveau || 1))].forEach((v, k) => seuils[k] += v));
    const px = ennemis.reduce((a, e) => a + (this.modele(e.modele)?.px || 0), 0);
    const n = ennemis.length;
    let k = n === 1 ? 1 : n === 2 ? 2 : n <= 6 ? 3 : n <= 10 ? 4 : n <= 14 ? 5 : 6;
    if (pjs.length < 3) k = Math.min(6, k + 1); else if (pjs.length >= 6) k = Math.max(0, k - 1);
    const ajuste = Math.round(px * MULTIPLICATEURS[k]);
    const niveau = ajuste >= seuils[3] ? "mortelle" : ajuste >= seuils[2] ? "difficile" : ajuste >= seuils[1] ? "moyenne" : ajuste >= seuils[0] ? "facile" : "très facile";
    return { niveau, px, ajuste, seuils };
  },
  // Moral (règle optionnelle du Guide du maître) : un monstre seul à la moitié de ses PV, ou un groupe qui a perdu la moitié des siens
  moral(e) {
    if (Reglages.lire().moral === false) return "";
    const lignes = [];
    const peutFuir = x => { const m = this.modele(x.modele) || {}; return x.pv > 0 && !/mort-vivant|artificiel|vase/i.test(m.type || "") && !(x.etats || []).some(t => /en fuite|rendu/i.test(t)); };
    const tester = x => {
      const r = this.sauvegardeMonstre(x, "SAG", 10);
      if (!r.reussi) x.etats = [...(x.etats || []), "En fuite (ou se rend)"];
      lignes.push(`Moral : ${r.texte}${r.reussi ? " → il continue le combat" : " → il FUIT ou SE REND"}`);
    };
    const tous = this.ennemis();
    if (tous.length === 1 && peutFuir(e) && !e.moralTeste && e.pv <= e.pvMax / 2) { e.moralTeste = true; tester(e); }
    if (tous.length > 1 && !Partie.d.moralGroupe && tous.filter(x => x.pv <= 0).length >= tous.length / 2) {
      Partie.d.moralGroupe = true;
      tous.filter(peutFuir).forEach(tester);
    }
    return lignes.length ? " ; " + lignes.join(" ; ") : "";
  },
});
// Après des dégâts infligés à un ennemi : jet de moral si besoin
const degatsSansMoral = Combat.degats.bind(Combat);
Combat.degats = function (nom, quantite, type, magique) {
  const r = degatsSansMoral(nom, quantite, type, magique);
  if (r) r.texte += this.moral(r.e);
  return r;
};
