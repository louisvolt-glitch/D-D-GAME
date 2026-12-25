// Combat : ennemis tirés du SRD 5.1 (web/monstres.js), suivis et joués par l'application.
// Le MJ (Gemini) fait apparaître les ennemis, choisit leurs actions et raconte ;
// l'application garde leurs statistiques exactes, leurs PV, et lance leurs dés.

const sansAccentsC = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ").replace(/\s+/g, " ").trim();
// « Saurial (homme-lézard) 2 » → ["saurial 2", "homme-lezard 2"]
const variantesNom = nom => { const m = sansAccentsC(nom).match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/); return m ? [`${m[1]} ${m[3]}`.trim(), `${m[2]} ${m[3]}`.trim()] : []; };
const INDEX_MONSTRES = new Map(MONSTRES.map(m => [sansAccentsC(m.nom), m]));
const NOMS_CARAC_LONGS = { force: "FOR", dexterite: "DEX", constitution: "CON", intelligence: "INT", sagesse: "SAG", charisme: "CHA",
  for: "FOR", dex: "DEX", con: "CON", int: "INT", sag: "SAG", cha: "CHA" };

const Combat = {
  // Ni arme, ni armure, ni bouclier : seulement des armes naturelles (loup, araignée…). Fiche inconnue ou doute : on laisse faire.
  sansMetal(e) {
    const m = this.modele(e.modele || e.nom), att = (m?.actions || []).filter(a => a.attaque);
    if (!att.length || /armure|maille|ecailles|harnois|bouclier|clout|broigne|cuirasse|plate|rapiece/.test(sansAccentsC(m.caDetail || "").replace(/armure naturelle/g, ""))) return false;
    if (/construct|artificiel|elementaire/.test(sansAccentsC(m.type || ""))) return false;
    return att.every(a => /^(griffe|morsure|corne|sabot|queue|tentacule|bec|serre|dard|coup|pseudopode|crocs?|defense|patte|toucher|gifle|poing|etreinte|constriction|ecrasement|charge|belier|toile|langue|crachat|aile|pince)/.test(sansAccentsC(a.nom)));
  },
  // Monstre du SRD à partir d'un nom (« gobelins », « Gobelin 2 », « dragon rouge adulte »…)
  modele(nom) {
    if (!nom) return null;   // allié du groupe (acolyte, garde…) : ni fiche ni profil de monstre ; sans ce contrôle, la réponse du MJ était perdue
    let n = sansAccentsC(nom).replace(/(?:\s*#?\d+|\s+[ivx]+)$/, "").trim();
    if (INDEX_MONSTRES.has(n)) return INDEX_MONSTRES.get(n);
    const singulier = n.split(" ").map(m => m.length > 3 ? m.replace(/(s|x)$/, "") : m).join(" ");
    if (INDEX_MONSTRES.has(singulier)) return INDEX_MONSTRES.get(singulier);
    // « Gnome des profondeurs » pour « Gnome des profondeurs (svirfneblin) »
    for (const [cle, m] of INDEX_MONSTRES) if (cle.replace(/\s*\(.*\)$/, "") === n || cle.replace(/\s*\(.*\)$/, "") === singulier) return m;
    // Monstres hors SRD : bestiaire privé (fiches des livres d'aventure et bestiaire importé, web/bestiaire.js)
    if (typeof Bestiaire === "undefined") return null;
    const b = Bestiaire.trouver(nom), livre = sansAccentsC(Partie.d?.trame?.livre || "");
    // Nom anglais d'un monstre du SRD (le MJ lit le livre en anglais) : le profil SRD 2014, sauf si le livre joué a sa propre fiche
    // (évite p. ex. le mille-pattes de « Heroes of the Borderlands », règles 2024, dans Ghosts of Saltmarsh)
    const fr = Bestiaire.nomFrancais?.(nom.replace(/(?:\s*#?\d+|\s+[ivx]+)$/i, "").trim());
    const srd = fr && INDEX_MONSTRES.get(sansAccentsC(fr));
    if (srd && !(b && livre && memeSource(b.source, livre))) return srd;
    return b;
  },
  ennemis() { return (Partie.d.ennemis ||= []); },
  trouver(nom) {
    const n = sansAccentsC(nom), liste = this.ennemis();
    return liste.find(e => sansAccentsC(e.nom) === n) || liste.find(e => e.alias && sansAccentsC(e.alias) === n)
      || liste.find(e => sansAccentsC(e.nom).startsWith(n + " ") && liste.filter(x => sansAccentsC(x.nom).startsWith(n)).length === 1)
      || liste.find(e => e.alias && sansAccentsC(e.alias).startsWith(n + " ") && liste.filter(x => x.alias && sansAccentsC(x.alias).startsWith(n)).length === 1)
      // « Homme-lézard 1 » ou « Saurial 1 » pour « Saurial (homme-lézard) 1 » : le nom avec ou sans sa précision entre parenthèses
      || liste.find(e => variantesNom(e.nom).includes(n))
      || (liste.filter(e => variantesNom(e.nom).some(v => v.startsWith(n + " "))).length === 1 ? liste.find(e => variantesNom(e.nom).some(v => v.startsWith(n + " "))) : null)
      // « Capitaine Sigurd 1 » pour le seul « Capitaine Sigurd » (le MJ numérote un ennemi unique)
      || (/ 1$/.test(n) && !liste.some(e => sansAccentsC(e.nom) === n.replace(/ 1$/, " 2")) ? this.trouver(nom.replace(/\s*1$/, "")) : null) || null;
  },
  // ---------- Alliés du groupe (Ned, un garde, un acolyte…) : PV, CA et attaques suivis par l'application ----------
  allies() { return (Partie.d.allies ||= []); },
  allie(nom) {
    const n = sansAccentsC(String(nom || "")); if (!n) return null;
    const l = this.allies(); return l.find(a => sansAccentsC(a.nom) === n) || l.find(a => n.length > 2 && sansAccentsC(a.nom).split(" ")[0] === n.split(" ")[0] && !/\d$/.test(n)) || null;
  },
  profilAllie(texte) {
    const n = sansAccentsC(texte || ""), T = [[/garde|soldat|sentinelle|milicien|guard/, "Garde"], [/acolyte|moine|novice/, "Acolyte"], [/pretre|clerc|priest/, "Ecclésiastique (prêtre)"], [/eclaireur|chasseur|rodeur|scout/, "Éclaireur"],
      [/espion|roublard|voleur|contrebandier|spy/, "Espion"], [/veteran|capitaine|guerrier/, "Vétéran"], [/marin|matelot|bandit|pirate/, "Bandit"], [/noble|seigneur|dame/, "Noble"], [/druide/, "Druide"]];
    return this.modele(texte) || this.modele((T.find(([re]) => re.test(n)) || [])[1] || "Roturier");
  },
  ajouterAllie(nom, profil, notifications, suit = true) {
    if (!nom || ficheParNom(Partie.d.fiches || [], nom)) return null;
    let a = this.allie(nom); const m = this.profilAllie(profil || nom);
    if (!a) { a = { nom, modele: m.nom, pv: m.pv, pvMax: m.pv, ca: m.ca, etats: [], suit }; this.allies().push(a); if (suit) notifications?.push(`🤝 ${nom} accompagne le groupe`); }
    else { if (suit && !a.suit) { a.suit = true; notifications?.push(`🤝 ${a.nom} accompagne le groupe`); } if (profil && m.nom !== a.modele && a.pv === a.pvMax && this.modele(profil)) Object.assign(a, { modele: m.nom, pv: m.pv, pvMax: m.pv, ca: m.ca }); }
    return a;
  },
  // PNJ présent sur la carte (type=pnj) que le MJ fait combattre sans l'avoir déclaré : il reçoit un profil simple au lieu d'être ignoré
  allieOuCree(nom) {
    const a = this.allie(nom); if (a) return a;
    const p = typeof Grille !== "undefined" && Grille.pion(nom, Grille.carte().positions || []);
    return p && p.type === "pnj" && !ficheParNom(Partie.d.fiches || [], p.nom) && !this.trouver(p.nom) ? this.ajouterAllie(p.nom, "", null, false) : null;
  },
  degatsAllie(a, n, type = "", magique = false) {
    const m = this.modele(a.modele) || {}, t = sansAccentsC(type || "").replace(/s$/, ""), dit = x => { const y = sansAccentsC(x || ""); return !!t && y.includes(t) && !(/contondant|perforant|tranchant/.test(t) && /magiques/.test(y) && magique); };
    if (dit(m.immunites)) n = 0; else if (dit(m.resistances)) n = Math.floor(n / 2);
    a.pv = Math.max(0, a.pv - n);
    if (a.pv <= 0 && !a.etats.includes("Inconscient")) a.etats = [...a.etats, "Inconscient"];
    return `${a.nom} (allié) : ${n} dégâts → ${a.pv > 0 ? `${a.pv}/${a.pvMax} PV, ENCORE DEBOUT` : "0 PV, inconscient (un soin ou une potion le relève)"}`;
  },
  soinsAllie(a, n) {
    if (a.mort) return `${a.nom} est mort : aucun effet`;
    a.pv = Math.min(a.pvMax, a.pv + Math.max(0, n)); if (a.pv > 0) a.etats = (a.etats || []).filter(x => !/^inconscient/i.test(x));
    return `${a.nom} (allié) récupère ${n} PV : ${a.pv}/${a.pvMax} PV`;
  },
  // Combat terminé : un allié tombé (mais pas mort) reprend connaissance avec 1 PV, au lieu de rester inconscient pour toute l'aventure
  releverAllies(notifications) {
    for (const a of this.allies()) if (a.pv <= 0 && !a.mort) { a.pv = 1; a.etats = (a.etats || []).filter(x => !/^inconscient/i.test(x)); notifications?.push(`💚 ${a.nom} (allié) reprend connaissance : 1/${a.pvMax} PV`); }
  },
  // [ATTAQUE] Ned | Dague | Gobelin 2 [/ATTAQUE] : l'allié frappe avec son profil, contre la vraie CA et les vrais PV de l'ennemi
  attaqueAllie(a, arme, cible, mode) {
    if (a.pv <= 0) return { texte: `${a.nom} est à terre (0 PV) : il ne peut pas attaquer.` };
    const e = this.trouver(cible || ""); if (!e) return { texte: `${a.nom} attaque ${cible || "?"} : cette cible n'est pas dans la liste des ennemis, attaque ignorée.` };
    if (e.pv <= 0) return { texte: `${e.nom} est déjà hors de combat : ${a.nom} garde son attaque.` };
    const m = this.modele(a.modele) || {}, max = this.attaquesMultiples(m), cle = `${Partie.d.combatNo || 0}|${Partie.d.round || 0}`;
    if (a.tour !== cle) { a.tour = cle; a.faites = 0; }
    if (a.faites >= max) return { texte: `${a.nom} a déjà attaqué ce round (${max} attaque${max > 1 ? "s" : ""}) : attaque IMPOSSIBLE. Donne [TOUR] au combattant suivant.` };
    const actions = (m.actions || []).filter(x => x.attaque), ar = sansAccentsC(arme), fr = x => typeof Bestiaire !== "undefined" ? sansAccentsC(Bestiaire.attaqueFr(x.nom)) : "";
    const loin = x => /portée \d/.test(x.texte), al = x => Math.max(1.5, parseFloat(((x.texte.match(/allonge (\d+(?:,\d+)?) m/) || [])[1] || "1,5").replace(",", ".")));
    let dist = Grille.entre(a.nom, e.nom), x = actions.find(y => sansAccentsC(y.nom) === ar || fr(y) === ar) || actions.find(y => ar && (sansAccentsC(y.nom).includes(ar) || ar.includes(sansAccentsC(y.nom))));
    x ||= (dist > 3 && actions.find(loin)) || actions[0]; if (!x) return { texte: `${a.nom} n'a pas d'attaque : il peut aider, se cacher ou reculer.` };
    let approche = "";
    if (dist != null && dist > al(x) && !loin(x)) { const m2 = Grille.approcher(a.nom, e.nom); if (m2) { approche = ` ${a.nom} s'est d'abord approché de ${metresTexte(m2)}.`; dist = Grille.entre(a.nom, e.nom); } }
    const ldv = Grille.ligneDeVue(a.nom, e.nom);
    if (!ldv.vue && (dist != null || ldv.etage)) return { texte: `${a.nom} ne voit pas ${e.nom} (${ldv.etage ? "autre étage" : "mur ou porte fermée entre eux"}) : attaque IMPOSSIBLE.` };
    const portee = +((x.texte.match(/portée \d+(?:,\d+)?\/(\d+)/) || [])[1] || 0);
    if (dist != null && dist > Math.max(al(x), portee)) return { texte: `${e.nom} est à ${metresTexte(dist)} de ${a.nom}, hors de portée : attaque IMPOSSIBLE, il peut seulement s'approcher.` };
    a.faites++;
    const d20 = () => 1 + Math.floor(Math.random() * 20), et = sansAccentsC((e.etats || []).join(" ; "));
    const plus = /(^|[^s])avantage/.test(sansAccentsC(mode)) || /paralys|etourdi|entrav|aveugl|inconscient|petrifi/.test(et) || (/a terre/.test(et) && dist != null && dist <= 1.5), moins = /desavantage/.test(sansAccentsC(mode)) || /invisible|esquive/.test(et) || (portee && dist != null && dist <= 1.5 && loin(x) && !/allonge/.test(x.texte));
    const av = plus && !moins ? 1 : moins && !plus ? -1 : 0, l = av ? [d20(), d20()] : [d20()], nat = av > 0 ? Math.max(...l) : Math.min(...l), total = nat + x.attaque.bonus, ca = e.ca + (dist != null ? ldv.abri || 0 : 0), touche = nat === 20 || (nat !== 1 && total >= ca);
    const nomA = typeof Bestiaire !== "undefined" && m.source ? Bestiaire.attaqueFr(x.nom) : x.nom;
    let t = `${a.nom} (allié) attaque ${e.nom} (${nomA}) : ${l.length > 1 ? `${l.join(" et ")} (${av > 0 ? "avantage" : "désavantage"}) → ` : ""}${nat} + ${x.attaque.bonus} = ${total} contre CA ${ca} → ${nat === 20 ? "COUP CRITIQUE" : touche ? "TOUCHÉ" : "RATÉ"}`;
    if (touche) t += " ; " + this.degatsDuCoup(a, x, dist).map(dg => { if (e.pv <= 0) return ""; const n = lancerJetMJ({ nom: "dégâts", expr: dg.des }, nat === 20).total; return this.degats(e.nom, n, dg.type).texte; }).filter(Boolean).join(" ; ");
    return { texte: t + "." + approche, touche, critique: nat === 20, cible: e.nom };
  },
  // Rappel en fin de message (le MJ laissait l'allié immobile tout le combat) : au plus deux fois par round, tant qu'il n'a pas agi
  rappelAllies() {
    if (!this.vivants().length || !(Partie.d.round > 0)) return "";
    const cle = `${Partie.d.combatNo || 0}|${Partie.d.round || 0}`, l = this.allies().filter(a => a.suit && !a.mort && a.pv > 0 && a.tour !== cle && Grille.pion(a.nom, Grille.carte().positions || []) && !(a.etats || []).some(x => /inconscient|paralys|etourdi|petrifi|neutralis|ligote|prisonnier/.test(sansAccentsC(x))));
    const a = l.find(x => { if (x.rappel?.cle !== cle) x.rappel = { cle, n: 0 }; return x.rappel.n < 2; }); if (!a) return "";
    a.rappel.n++;
    const e = this.vivants().map(x => ({ x, d: Grille.entre(a.nom, x.nom) ?? 99 })).sort((p, q) => p.d - q.d)[0].x, arme = (this.modele(a.modele)?.actions || []).find(x => x.attaque)?.nom || "arme";
    return `\n[ALLIÉ QUI N'A PAS AGI CE ROUND] ${a.nom} est là, avec le groupe : dès que le tour des personnages le permet dans cette réponse, fais-le agir en une phrase, soit [ATTAQUE] ${a.nom} | ${arme} | ${e.nom} [/ATTAQUE], soit il aide, se met à l'abri ou recule (dis-le).`;
  },
  contexteAllies() {
    const pions = typeof Grille !== "undefined" ? (Grille.carte().positions || []) : [], l = this.allies().filter(a => !a.mort && (a.suit || pions.some(p => sansAccentsC(p.nom) === sansAccentsC(a.nom))));
    const autres = pions.filter(p => p.type === "pnj" && !this.allie(p.nom)).map(p => p.nom), combat = this.vivants().length > 0;
    if (!l.length && !autres.length) return "";
    const cle = `${Partie.d.combatNo || 0}|${Partie.d.round || 0}`;
    return `[ALLIÉS ET PNJ PRÈS DU GROUPE — PV suivis par l'application, ne les change jamais toi-même]\n` + l.map(a => { const m = this.modele(a.modele) || {};
      return `- ${a.nom} (profil ${a.modele}) : ${a.pv > 0 ? `${a.pv}/${a.pvMax} PV` : "0 PV, inconscient"}, CA ${a.ca}${a.etats?.length ? `, états : ${a.etats.join(", ")}` : ""}, attaques : ${(m.actions || []).filter(x => x.attaque).map(x => x.nom).join(", ") || "aucune"}${combat && a.pv > 0 && a.suit ? (a.tour === cle ? " ; a déjà attaqué ce round" : " ; N'A PAS ENCORE AGI ce round") : ""}`; }).join("\n")
      + (autres.length ? `${l.length ? "\n" : ""}- Présents sans rôle de combat : ${autres.slice(0, 8).join(", ")}` : "")
      + (combat ? "\nCes personnages ne disparaissent pas pendant le combat : garde chacun dans la liste de la carte (type=pnj). Un allié prêt à se battre agit une fois par round, pendant le tour des ennemis ou entre deux personnages : [ATTAQUE] Nom de l'allié | arme | ennemi [/ATTAQUE] (l'application lance ses dés), ou il aide, se met à l'abri, fuit s'il a peur. Les ennemis peuvent l'attaquer : [ATTAQUE] ennemi | attaque | nom de l'allié [/ATTAQUE]. Il ne vole jamais la vedette aux joueurs et ne prend jamais [TOUR]." : "");
  },
  // Un ennemi vaincu puis soigné par le groupe reste « Prisonnier » : il ne relance pas le combat
  vivants() { return this.ennemis().filter(e => e.pv > 0 && !(e.etats || []).some(x => /^prisonnier/i.test(x))); },
  // Une réaction par round et par créature (registre partagé avec les attaques d'opportunité de la grille)
  reactionUtilisee(nom) { const r = Partie.d.reactions || {}; return sansAccentsC(nom) in r && r[sansAccentsC(nom)] === (Partie.d.round || 0); },
  utiliserReaction(nom) { (Partie.d.reactions ||= {})[sansAccentsC(nom)] = Partie.d.round || 0; },

  // [ENNEMIS] Gobelin ×3 ; Loup ; Klarg (Gobelours) [/ENNEMIS]
  ajouter(texte, notifications) {
    const ajoutes = [], inconnus = [];
    // Le MJ recopie le même bloc [ENNEMIS] dans sa réponse suivante (repérés, puis combat) : ce sont les mêmes, pas des renforts
    const cleBloc = sansAccentsC(texte).replace(/\s+/g, " ").trim();
    if (cleBloc && cleBloc === Partie.d.dernierBlocEnnemis && this.vivants().length) {
      const parties = texte.split(/[;\n]+/).map(x => x.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);
      const tousLa = parties.every(part => {
        const mN = part.match(/^(.*?)\s*[×x*]\s*(\d+)/i) || part.match(/^(\d+)\s+(.*)$/);
        const nombre = mN ? (/^\d+$/.test(mN[1]) ? +mN[1] : +mN[2]) : 1;
        const nom = (mN ? (/^\d+$/.test(mN[1]) ? mN[2] : mN[1]) : part).replace(/\s*\(.*\)\s*$/, "").trim();
        const vivants = this.vivants().filter(e => [e.nom, e.base, e.alias, e.modele].some(n => n && sansAccentsC(String(n)).replace(/\s+\d+$/, "").startsWith(sansAccentsC(nom)))).length;
        return vivants >= nombre;
      });
      if (tousLa) return inconnus;
    }
    Partie.d.dernierBlocEnnemis = cleBloc;
    for (let part of texte.split(/[;\n]+/)) {
      part = part.replace(/^\s*[-•*]\s*/, "").trim();
      if (!part) continue;
      let nombre = 1;
      const mN = part.match(/^(.*?)\s*[×x*]\s*(\d+)\s*$/i) || part.match(/^(\d+)\s+(.*)$/);
      if (mN) { if (/^\d+$/.test(mN[1])) { nombre = +mN[1]; part = mN[2]; } else { nombre = +mN[2]; part = mN[1]; } }
      const mNom = part.match(/^(.*?)\s*\((.*)\)\s*$/);   // « Klarg (Gobelours) »
      let nomPropre = null, modele = this.modele(part);
      if (!modele && mNom) {
        modele = this.modele(mNom[2]); nomPropre = mNom[1].trim();
        // « Nuée de vers ×2 (Swarm of Rot Grubs) » : le nombre est avant la parenthèse ; le nom français n'est alors pas un nom propre
        const mN2 = nomPropre.match(/^(.*?)\s*[×x*]\s*(\d+)$/i) || nomPropre.match(/^(\d+)\s+(.*)$/);
        if (mN2) { if (/^\d+$/.test(mN2[1])) { nombre = +mN2[1]; nomPropre = mN2[2]; } else { nombre = +mN2[2]; nomPropre = mN2[1]; } }
        if (modele && nombre > 1 && typeof Bestiaire !== "undefined" && Bestiaire.nomFrancais(modele.nom)) nomPropre = null;
      }
      if (!modele) { inconnus.push(part); continue; }
      let groupe = null;
      // Nom affiché en français (« Champion sahuagin 1 ») ; le nom anglais du profil reste reconnu (alias)
      const nomFr = !nomPropre && typeof Bestiaire !== "undefined" ? Bestiaire.nomFrancais(modele.nom) : null;
      // Nom français à double appellation (« Saurial (homme-lézard) ») : on garde celle que le MJ a écrite (« Homme-lézard »),
      // sinon il continue d'appeler ses ennemis autrement que l'application
      const ecrit = !nomPropre && nomFr && /\(/.test(nomFr) && variantesNom(nomFr).find(v => v === sansAccentsC(part)) ? part.trim().replace(/^./, c => c.toUpperCase()) : null;
      const base = nomPropre || ecrit || nomFr || modele.nom, numeroter = !nomPropre || nombre > 1;
      const baseDe = e => e.base || (e.nomPropre ? e.nom : e.modele);
      for (let i = 0; i < Math.min(nombre, 20); i++) {
        let nom = base;
        if (numeroter) {
          const memes = this.ennemis().filter(e => baseDe(e) === base);
          if (nombre > 1 || memes.length) {
            if (memes.length === 1 && memes[0].nom === base) { memes[0].nom = `${base} 1`; if (memes[0].alias) memes[0].alias = `${memes[0].alias.replace(/\s+\d+$/, "")} 1`; const k0 = ajoutes.indexOf(base); if (k0 >= 0) ajoutes[k0] = `${base} 1`; }
            let k = memes.length + 1; while (this.trouver(`${base} ${k}`)) k++;
            nom = `${base} ${k}`;
          }
        }
        // … et le nom que le MJ a écrit (« Ghast » pour « Blême ») : ses positions « Ghast 1 » désignent bien « Blême 1 »
        const alias = nomFr ? nom.replace(base, modele.nom)
          : !nomPropre && !/\(/.test(part) && sansAccentsC(part) !== sansAccentsC(base) ? nom.replace(base, part.trim()) : null;
        // Initiative : un seul jet par groupe de monstres identiques arrivés ensemble (Guide du maître)
        groupe ||= this.lancerInitiative({ modele: modele.nom });
        this.ennemis().push({ nom, base, ...(alias ? { alias } : {}), modele: modele.nom, nomPropre: !!nomPropre, pv: modele.pv, pvMax: modele.pv, ca: modele.ca, etats: [], initiative: groupe.total });
        ajoutes.push(nom);
      }
    }
    // Un allié qui trahit et se bat contre le groupe n'est plus un allié
    if (ajoutes.length) Partie.d.allies = this.allies().filter(a => !ajoutes.some(n => sansAccentsC(n) === sansAccentsC(a.nom)));
    if (ajoutes.length) {
      notifications.push(`⚔️ Ennemis : ${ajoutes.join(", ")}`);
      Partie.d.moralGroupe = false;
      const d = this.difficulte();
      if (d) {
        notifications.push(`📊 Rencontre ${d.niveau} pour votre groupe`);
        if (d.niveau === "mortelle") Partie.d.noteMJ = `Cette rencontre est MORTELLE pour le groupe (${d.ajuste} PX ajustés, seuil mortel ${d.seuils[3]}). Si ce n'est pas voulu, laisse une issue : fuite possible, renforts plus tard, ennemis qui hésitent ou négocient.${Partie.d.trame?.livre ? " Le livre est prévu pour un groupe de 4 ou 5 : ADAPTE-LA dès maintenant à ce groupe (moins d'ennemis, un adversaire qui reste en retrait, se rend ou fuit à mi-PV) sauf s'il s'agit de l'affrontement final de l'aventure, et pense à la montée de niveau prévue par le livre." : ""}`;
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
    else if (this.feuSousLEau(type)) { n = Math.floor(n / 2); note = " (sous l'eau : feu réduit de moitié)"; }
    else if (concerne(m.vulnerabilites)) { n *= 2; note = " (vulnérable : double)"; }
    const avant = e.pv;
    e.pv = Math.max(0, e.pv - n);
    const tenu = this.traitsAuxDegats(e, m, n, t);
    const reveil = n > 0 && e.pv > 0 ? this.reveiller(e.nom) : "";
    return { e, avant, n, note, texte: `${e.nom} : ${n} dégâts${note} → ${e.pv > 0 ? `${e.pv}/${e.pvMax} PV, ENCORE DEBOUT` : "0 PV, hors de combat"}${tenu}${reveil}` };
  },
  // ---------- Traits des monstres appliqués par l'application (avant, seul le MJ pouvait y penser) ----------
  trait(m, re) { return [...(m?.traits || [])].find(x => re.test(sansAccentsC(`${x.nom} : ${x.texte || ""}`))); },
  traitsAuxDegats(e, m, n, type) {
    if (!n) return "";
    // Régénération bloquée par le feu et l'acide (troll), les dégâts radiants (vampire)
    const regen = this.trait(m, /^(regeneration|regeneration \(.*\)) :/);
    if (regen && type && new RegExp(`degats[^.]*\\b${type}`).test(sansAccentsC(regen.texte))) e.regenBloquee = true;
    if (e.pv > 0) return "";
    // Zombi : il tient à 1 PV s'il réussit sa sauvegarde (sauf coup critique ou dégâts radiants)
    if (this.trait(m, /^(robustesse de la non-vie|undead fortitude|ferocite mort)/) && !/^radiant/.test(type) && !this.coupCritique) {
      const s = this.sauvegardeMonstre(e, "CON", 5 + n);
      if (s.reussi) { e.pv = 1; return ` MAIS ${e.nom} refuse de tomber et reste à 1 PV, ENCORE DEBOUT (Robustesse de la non-vie : ${s.texte})`; }
      return ` (Robustesse de la non-vie : ${s.texte})`;
    }
    // Sanglier : un petit coup ne suffit pas à l'abattre, une fois
    const tenace = this.trait(m, /(implacable|relentless)[\s\S]*(\d+) (degats|damage) (ou|or)/), seuil = tenace && +(sansAccentsC(tenace.texte).match(/(\d+) (?:degats|damage) (?:ou|or)/) || [])[1];
    if (seuil && n <= seuil && !e.implacableUtilise) { e.implacableUtilise = true; e.pv = 1; return ` MAIS ${e.nom} est implacable : il reste à 1 PV, ENCORE DEBOUT`; }
    if (regen && !e.regenBloquee && /ne meurt que/.test(sansAccentsC(regen.texte))) return ` (attention : ${e.nom} se relèvera avec sa régénération si personne ne le brûle avec du feu ou de l'acide)`;
    return "";
  },
  // Sommeil magique : des dégâts réveillent la créature
  reveiller(nom) {
    const fins = this.effets().filter(ef => ef.reveilDegats && sansAccentsC(ef.cible) === sansAccentsC(nom)).map(ef => this.finEffet(ef, /inconscient|endormi/.test(sansAccentsC(ef.etat)) ? "réveillé par les dégâts" : "blessé"));
    return fins.length ? " ; " + fins.join(" ; ") : "";
  },

  // Bonus d'un jet de sauvegarde (« Dex +6 » dans le SRD, sinon le modificateur)
  bonusSauvegarde(m, carac) {
    const abr = { FOR: "for", DEX: "dex", CON: "con", INT: "int", SAG: "sag", CHA: "cha" }[carac];
    const x = (m.sauvegardes || "").match(new RegExp(`\\b${abr}\\w*\\s*([+−-]\\s*\\d+)`, "i"));
    if (x) return +x[1].replace(/[−\s]/g, s => s === "−" ? "-" : "");
    return Math.floor(((m.caracs?.[carac] ?? 10) - 10) / 2);
  },
  // Renvoi des morts-vivants (canalisation divine du clerc) : sauvegarde ratée → il fuit une minute, ou il est détruit s'il est assez faible
  renvoyer(e, r) {
    const f = this.canalisation && ficheParNom(Partie.d.fiches || [], this.canalisation), niv = f && classesDeFiche(f).find(c => c.id === "clerc")?.niveau, m = this.modele(e.modele) || {};
    if (!niv || r.reussi || !/mort-vivant|undead/.test(sansAccentsC(m.type || ""))) return r;
    const fp = String(m.fp || "0").includes("/") ? 1 / +String(m.fp).split("/")[1] : +m.fp || 0, max = niv >= 17 ? 4 : niv >= 14 ? 3 : niv >= 11 ? 2 : niv >= 8 ? 1 : niv >= 5 ? .5 : -1;
    if (fp <= max) { e.pv = 0; return { ...r, texte: `${r.texte} → ${e.nom} est DÉTRUIT par la lumière divine (Destruction des morts-vivants)` }; }
    this.poserEtat(e, "Renvoyé"); this.ajouterEffet({ cible: e.nom, etat: "Renvoyé", lanceur: f.nom, finRound: (Partie.d.round || 0) + 10, reveilDegats: true });
    return { ...r, texte: `${r.texte} → ${e.nom} est RENVOYÉ : il fuit ${f.nom} pendant une minute (ou jusqu'à ce qu'il soit blessé) et ne peut pas attaquer` };
  },
  // [JS] Gobelin 1, Gobelin 2 | Dextérité | 13 [/JS]
  // [ATTAQUE] Gobelin 1 | Cimeterre | Varga | avantage [/ATTAQUE]
  // Dégâts infligés par le coup lui-même, lus dans le texte du profil. La liste brute contient AUSSI :
  // les variantes (« 5 (1d6+2), OU 6 (1d8+2) à deux mains »), le poison réservé à la sauvegarde ratée, les effets des tours suivants.
  // Tout additionner doublait les dégâts de nombreux monstres (gardes, gnolls, hobgobelins, araignées, mille-pattes…).
  degatsDuCoup(e, a, dist = null) {
    const liste = a.attaque?.degats || [];
    if (liste.length < 2) return liste;
    const norme = x => String(x).replace(/[−–]/g, "-").replace(/’/g, "'").replace(/\s+/g, "");
    const brut = String(a.texte || "").replace(/[−–]/g, "-").replace(/’/g, "'");
    let t = brut.slice(Math.max(0, brut.search(/touché\s*:|\bhit\s*:/i)));
    const garde = [];
    let fini = false;
    for (const dg of liste) {
      const motif = new RegExp(norme(dg.des).split("").map(c => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*"));
      const m = t.match(motif);
      if (!m) { if (!garde.length) garde.push(dg); continue; }
      const entre = t.slice(0, m.index).replace(/^\s*\)?/, "");
      t = t.slice(m.index + m[0].length);
      if (!garde.length) { garde.push(dg); continue; }
      // Après une sauvegarde ou une nouvelle phrase : effet séparé (sauvegarde créée par l'application, tours suivants…)
      if (fini || /jet de sauvegarde|saving throw/i.test(entre) || /[.;]\s+\S/.test(entre.replace(/\d+[.,]\d+/g, ""))) { fini = true; continue; }
      if (/(^|[\s,)])(ou|or)\s+[\d(]*\s*\(?\s*$/i.test(entre)) {
        // Variante : une seule des deux. À distance, nuée affaiblie, créature agrandie : la seconde ; sinon la première
        const apres = t.slice(0, 110), avant = entre;
        const seconde = (/à distance|at range|ranged/i.test(apres) && dist != null && dist > 1.5) || (/moitié de (son|ses)|half (of )?its|or fewer/i.test(apres) && e.pvMax && e.pv <= e.pvMax / 2)
          || (/agrandi|enlarged/i.test(apres) && /agrandi/i.test((e.etats || []).join(" ")));
        if (seconde) garde[garde.length - 1] = dg;
        continue;
      }
      garde.push(dg);
    }
    return garde;
  },
  attaque(texte) {
    const [qui, arme, cible, mode, special] = texte.split("|").map(x => (x || "").trim());
    const e = this.trouver(qui);
    if (!e && this.allieOuCree(qui)) return this.attaqueAllie(this.allieOuCree(qui), arme, cible, mode);
    if (!e) return { texte: `${qui} n'est pas dans la liste des ennemis : attaque ignorée.` };
    if (e.pv <= 0) return { texte: `${e.nom} est hors de combat : il ne peut pas attaquer.` };
    const m = this.modele(e.modele) || {};
    const actions = [...(m.actions || []), ...(m.reactions || []), ...(m.legendaires || [])].filter(a => a.attaque);
    // Le nom de l'attaque peut être donné en anglais (profil) ou en français (affichage)
    const fr = x => typeof Bestiaire !== "undefined" ? sansAccentsC(Bestiaire.attaqueFr(x.nom)) : "";
    const ar = sansAccentsC(arme);
    const a = actions.find(x => sansAccentsC(x.nom) === ar || fr(x) === ar) || actions.find(x => sansAccentsC(x.nom).includes(ar) || ar.includes(sansAccentsC(x.nom)) || (fr(x) && (fr(x).includes(ar) || ar.includes(fr(x)))));
    if (!a) return { texte: `${e.nom} n'a pas d'attaque « ${arme} » (attaques : ${actions.map(x => x.nom).join(", ") || "aucune"}).` };
    const f = ficheParNom(Partie.d.fiches || [], cible || "");
    const d20 = () => 1 + Math.floor(Math.random() * 20);
    let av = /desavantage/.test(sansAccentsC(mode)) ? -1 : /avantage/.test(sansAccentsC(mode)) ? 1 : 0;
    // (la cible peut aussi être un allié du groupe : Ned, un garde…)
    const al = !f && cible && !this.trouver(cible) ? this.allieOuCree(cible) : null, v = f || al;
    if (al && al.pv <= 0) return { texte: `${al.nom} est déjà à terre : ${e.nom} ne s'acharne pas sur lui, choisis une autre cible.` };
    // Grille : allonge et portée de l'attaque
    let dist = v && typeof Grille !== "undefined" ? Grille.entre(e.nom, v.nom) : null, approche = "";
    // Corps à corps un peu trop loin : le monstre s'approche d'abord, s'il lui reste assez de déplacement
    if (dist != null && !/portée \d/.test(a.texte)) {
      const al = Math.max(1.5, parseFloat(((a.texte.match(/allonge (\d+(?:,\d+)?) m/) || [])[1] || "1,5").replace(",", ".")));
      if (dist > al && special !== "sur-place") { const m2 = Grille.approcher(e.nom, v.nom); if (m2) {
        approche = ` ${e.nom} s'est d'abord approché de ${metresTexte(m2)}.`; dist = Grille.entre(e.nom, v.nom);
        const z = this.toucherZones(e); if (z.textes.length) approche += ` ${z.textes.join(" ; ")}.`;
        if (e.pv <= 0) return { texte: `${e.nom} s'approche de ${v.nom} et tombe avant de frapper : ${z.textes.join(" ; ")}`, touche: false, degats: 0, cible: v.nom };
      } }
    }
    const ldv = v && typeof Grille !== "undefined" ? Grille.ligneDeVue(e.nom, v.nom) : { vue: true, abri: 0 };
    if (!ldv.vue && (dist != null || ldv.etage)) return { texte: ldv.etage ? `${e.nom} et ${v.nom} ne sont pas au même étage (l'un des deux est sur une autre carte) : attaque IMPOSSIBLE.` : `${e.nom} ne voit pas ${v.nom} (mur ou porte fermée entre eux) : attaque IMPOSSIBLE.` };
    if (dist != null) {
      const allonge = parseFloat(((a.texte.match(/allonge (\d+(?:,\d+)?) m/) || [])[1] || "0").replace(",", "."));
      const portee = (a.texte.match(/portée (\d+(?:,\d+)?)\/(\d+(?:,\d+)?) m/) || []).slice(1).map(x => parseFloat(x.replace(",", ".")));
      // Nuée (« allonge 0 m ») : elle doit être sur sa cible ou juste à côté (avant, elle mordait à n'importe quelle distance)
      const nuee = !allonge && /allonge 0 m/.test(a.texte);
      if (nuee && !portee.length && dist > 1.5) return { texte: `${e.nom} est à ${metresTexte(dist)} de ${v.nom} : une nuée doit être au contact, attaque IMPOSSIBLE sans s'approcher d'abord.` };
      if (allonge && !portee.length && dist > allonge) return { texte: `${e.nom} est à ${metresTexte(dist)} de ${v.nom}, hors d'allonge (${metresTexte(allonge)}) : attaque IMPOSSIBLE sans s'approcher d'abord.` };
      if (portee.length && !(allonge && dist <= allonge)) {
        if (dist > portee[1]) return { texte: `${v.nom} est à ${metresTexte(dist)} de ${e.nom}, au-delà de la portée maximale (${metresTexte(portee[1])}) : attaque IMPOSSIBLE.` };
        if (dist > portee[0] && av >= 0) av = av > 0 ? 0 : -1;
      }
    }
    const garde = f ? this.sanctuaire(e, f) : ""; if (garde) return { texte: garde + ".", touche: false, degats: 0, cible: f.nom };
    const agathys = f && f.pvTemp > 0 && (dist == null || dist <= 1.5 || !/distance/.test(sansAccentsC(a.attaque.type || ""))) ? +(((f.etats || []).map(x => String(x).match(/^Armure d'Agathys \((\d+)\)/)).find(Boolean) || [])[1] || 0) : 0;
    const tirages = av ? [d20(), d20()] : [d20()];
    const naturel = av > 0 ? Math.max(...tirages) : av < 0 ? Math.min(...tirages) : tirages[0];
    const fleau = (e.etats || []).some(x => /^fleau/.test(sansAccentsC(x))) ? 1 + Math.floor(Math.random() * 4) : 0;
    const total = naturel + a.attaque.bonus - fleau;
    const ca = f ? (caDepuisFiche(f) ?? f.ca) + (dist != null ? ldv.abri : 0) : al ? al.ca + (dist != null ? ldv.abri : 0) : null;   // CA à jour (+2 derrière un obstacle bas)
    const touche = naturel === 20 || (naturel !== 1 && (ca == null || total >= ca));
    // (profils français : « Lance » est déjà le bon nom, à ne pas traduire comme la « lance » anglaise)
    const nomAttaque = typeof Bestiaire !== "undefined" && m.source ? Bestiaire.attaqueFr(a.nom) : a.nom;
    // Image miroir : l'attaque peut viser un des doubles
    const im = f && this.imageMiroir(f, e);
    if (im?.vise) {
      const ca2 = 10 + modificateur(f.caracs?.DEX ?? 10), t2 = naturel === 20 || (naturel !== 1 && total >= ca2);
      if (t2) this.majImages(f, im.n - 1);
      return { texte: `${e.nom} attaque ${f.nom} (${nomAttaque}) : ${im.texte}, un DOUBLE est visé : ${tirages.length > 1 ? `${tirages.join(" et ")} (${av > 0 ? "avantage" : "désavantage"}) → ` : ""}${naturel} + ${a.attaque.bonus} = ${total} contre CA ${ca2} → ${t2 ? `le double est détruit, il en reste ${im.n - 1}` : "RATÉ, le double tient bon"}. ${f.nom} n'est pas touché.${approche}`, touche: false, critique: false, degats: 0, cible: f.nom };
    }
    this.avCourant = av;
    // Style de combat Protection : un allié voisin peut imposer le désavantage AVANT de connaître le jet.
    // Les dés sont lancés mais cachés ; les joueurs décident, puis l'application révèle et applique.
    const prot = f && av >= 0 && typeof this.protecteur === "function" ? this.protecteur(f, e) : null;
    if (prot) {
      const bis = d20();
      const id = this.noterCoup({ enAttente: true, attaquant: e.nom, cible: f.nom, protecteur: prot.nom, arme: nomAttaque, action: a.nom, bonus: a.attaque.bonus,
        abri: dist != null ? ldv.abri : 0, special, tirages, av, bis, texteAction: a.texte,
        distance: /distance/.test(sansAccentsC(a.attaque.type || "")) && !/corps a corps/.test(sansAccentsC(a.attaque.type || "")) });
      return { texte: `${e.nom} attaque ${f.nom} (${nomAttaque}) : dé caché, ${prot.nom} peut s'interposer (Protection) ⟦PROTECTION ${id}⟧`, touche: false, enAttente: true, degats: 0, cible: f.nom };
    }
    let ligne = `${e.nom} attaque ${f?.nom || cible || "?"} (${nomAttaque}) : ${tirages.length > 1 ? `${tirages.join(" et ")} (${av > 0 ? "avantage" : "désavantage"}) → ` : ""}${naturel} + ${a.attaque.bonus}${fleau ? ` − ${fleau} (Fléau)` : ""} = ${total}${ca != null ? ` contre CA ${ca}` : ""}`;
    // Cible paralysée ou inconsciente au corps à corps : tout coup qui touche est critique
    const critique = naturel === 20 || (touche && special === "critique-auto");
    if (critique) ligne += naturel === 20 ? " → COUP CRITIQUE" : " → TOUCHÉ, CRITIQUE AUTOMATIQUE (cible neutralisée)";
    else if (naturel === 1) ligne += " → 1 naturel, RATÉ";
    else ligne += touche ? " → TOUCHÉ" : " → RATÉ";
    let degatsTotal = 0;
    if (touche) {
      // Chaque type de dégâts est réduit séparément par les résistances du personnage
      let apres = 0;
      const parts = [...this.degatsDuCoup(e, a, dist), ...(f ? this.degatsBonus(e, a, f) : [])].map(dg => {
        const n = lancerJetMJ({ nom: "dégâts", expr: dg.des }, critique);
        degatsTotal += n.total;
        apres += f ? this.reductionPJ(f, n.total, dg.type) : n.total;
        return `${n.total} dégâts ${dg.type}${dg.note ? ` (${dg.note})` : ""}`;
      });
      ligne += parts.length ? ` : ${parts.join(" + ")}` : "";
      // Réactions possibles des joueurs (Bouclier, Esquive instinctive…) : état de la fiche AVANT le coup
      if (f && typeof this.noterCoup === "function") this.noterCoup({ attaquant: e.nom, cible: f.nom, arme: nomAttaque, naturel, total, ca, critique, apres,
        distance: /distance/.test(sansAccentsC(a.attaque.type || "")) && !/corps a corps/.test(sansAccentsC(a.attaque.type || "")), avant: JSON.stringify(f) });
      if (f && degatsTotal) ligne += ` → ${this.degatsPJ(f, apres, "", critique).replace(/^(\S+ subit \d+ dégâts)/, "$1 au total")}${apres < degatsTotal ? " (résistance)" : ""}`;
      if (al && degatsTotal) ligne += ` → ${this.degatsAllie(al, degatsTotal, a.attaque.degats?.[0]?.type)}`;
    }
    if (agathys && touche) { const r = this.degats(e.nom, agathys, "froid", true); ligne += ` ; Armure d'Agathys : ${r?.texte || `${e.nom} subit ${agathys} dégâts de froid`}`; if (!(f.pvTemp > 0)) this.oterEtat(f, "Armure d'Agathys"); }
    // Effets en plus des dégâts (sauvegarde, à terre, poison…) : le MJ les applique
    const suite = touche && /sauvegarde|à terre|agripp|empoisonn|entrav/i.test(a.texte) ? " Effet supplémentaire à appliquer selon le texte de l'attaque." : "";
    return { texte: ligne + "." + approche + suite, touche, critique, degats: degatsTotal, cible: f?.nom };
  },

  // Meilleur endroit pour un sort de zone : le plus d'ennemis nommés, le moins d'alliés. → { cibles, note } ou null (pas de carte, une seule cible sans personne autour…)
  // Pour un monstre qui lance le sort, les rôles sont inversés : ses cibles sont les personnages.
  placerZone(f, s, noms) {
    const mechant = !(Partie.d.fiches || []).includes(f), cote = n => mechant ? ficheParNom(Partie.d.fiches || [], n) : this.trouver(n);
    try {
      const z = Telephones.zoneDe(s), { nom: carte, positions } = Grille.carte(); if (!z || (z.soi && z.f === "r") || !Grille.tactique(carte) || !Grille.pion(f.nom, positions || [])) return null;
      const vus = noms.map(n => cote(n)).filter(e => e && (mechant || e.pv > 0) && Grille.pion(e.nom, positions)); if (!vus.length) return null;
      const cel = n => Grille.celluleDe(Grille.pion(n, positions), carte), moi = cel(f.nom), voulus = new Set(vus.map(e => e.nom)), epargne = this.faconne(f, s) ? 1 + s.niveau : 0;
      const prudent = !mechant && /sans (toucher|blesser|bruler)|evit\w+ (mes|nos|les) (ami|alli|compagnon)/.test(Partie.d.derniereAction || "") ? 6 : 1.6;
      const gens = [...this.vivants().map(e => ({ n: e.nom, e: 1 })), ...(Partie.d.fiches || []).filter(x => !(x.etats || []).some(y => /^mort$/i.test(y))).map(x => ({ n: x.nom }))].filter(x => Grille.pion(x.n, positions)).map(x => ({ ...x, ...cel(x.n) }));
      const note = (t) => { const en = t.filter(x => cote(x.n)), a = t.filter(x => !cote(x.n) && x.n !== f.nom).length, moiDedans = t.some(x => x.n === f.nom); return en.reduce((k, x) => k + (voulus.has(x.n) ? 1 : mechant ? -0.05 /* le MJ a choisi ses cibles : l'application n'en rajoute que si la zone l'impose */ : 0.3), 0) - Math.max(0, a - epargne) * prudent - (moiDedans ? 4 : 0); };
      const R = z.t / 1.5, cand = new Map();
      if (z.soi) for (const g of gens.filter(x => voulus.has(x.n))) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) cand.set(`${g.c + a},${g.r + b}`, { c: g.c + a, r: g.r + b, p: 0 });
      else for (const g of gens.filter(x => voulus.has(x.n))) for (let y = Math.ceil(g.r - R); y <= g.r + R; y++) for (let x = Math.ceil(g.c - R); x <= g.c + R; x++) {
        const k = `${x},${y}`; if (cand.has(k) || x < 1 || y < 1) continue;
        cand.set(k, { c: x, r: y, p: note(gens.filter(q => z.f === "r" ? Math.hypot(q.c - x, q.r - y) <= R + .1 : Math.max(Math.abs(q.c - x), Math.abs(q.r - y)) <= R / 2)) });
      }
      let mieux = null;
      for (const q of [...cand.values()].sort((a, b) => b.p - a.p).slice(0, z.soi ? 40 : 24)) {
        const v = Telephones.calculerZone(f.nom, s.nom, q.c, q.r); if (!v || v.pb) continue;
        const t = v.touches.map(n => ({ n })), pt = note(t); if (!mieux || pt > mieux.pt + 1e-6) mieux = { pt, t: v.touches, c: q.c, r: q.r };
      }
      if (!mieux || !mieux.t.some(n => voulus.has(n))) return null;
      const dehors = [...voulus].filter(n => !mieux.t.includes(n)), enPlus = mieux.t.filter(n => !voulus.has(n) && !noms.some(x => sansAccentsC(x) === sansAccentsC(n)));
      return { centre: { c: mieux.c, r: mieux.r }, cibles: mieux.t, note: `${dehors.length ? ` (hors de la zone, trop loin des autres : ${dehors.join(", ")})` : ""}${enPlus.length ? ` (aussi dans la zone : ${enPlus.join(", ")})` : ""}` };
    } catch (e) { console.warn("Zone :", e); return null; }
  },
  // ---------- Force réduite, maximum de PV réduit, feu et sang : suivis par l'application ----------
  changerForce(f, n) {
    const av = f.caracs?.FOR ?? 10, ap = Math.max(0, av + n), d = modificateur(ap) - modificateur(av);
    f.caracs = { ...(f.caracs || {}), FOR: ap }; f.forcePerdue = Math.max(0, (f.forcePerdue || 0) - n);
    const maj = l => (l || []).map(x => /^(force|athletisme)/.test(sansAccentsC(x)) ? String(x).replace(/([+\-−])\s*(\d+)/, (_, s, v) => signe((s === "+" ? 1 : -1) * +v + d)) : x);
    if (d) { f.sauvegardes = maj(f.sauvegardes); f.competences = maj(f.competences); }
    f.etats = (f.etats || []).filter(x => !/^force reduite/.test(sansAccentsC(x)));
    if (f.forcePerdue > 0) f.etats.push(`Force réduite (−${f.forcePerdue})`);
    if (!ap) { f.pv = 0; f.etats = [...f.etats.filter(x => !/inconscient/i.test(x)), "Mort"]; f.causeMort = "Force réduite à 0 par une ombre"; return `Force de ${f.nom} réduite à 0 : ${f.nom} MEURT`; }
    return n < 0 ? `Force de ${f.nom} : ${av} → ${ap} (jusqu'au prochain repos)` : `${f.nom} retrouve sa Force (${ap})`;
  },
  reduireMax(f, n) {
    const av = f.pvMax || 0; f.pvMax = Math.max(0, av - n); f.pvMaxPerdu = (f.pvMaxPerdu || 0) + (av - f.pvMax); f.pv = Math.min(f.pv ?? 0, f.pvMax);
    f.etats = [...(f.etats || []).filter(x => !/^pv maximum reduits/.test(sansAccentsC(x))), `PV maximum réduits (−${f.pvMaxPerdu})`];
    if (!f.pvMax) { f.pv = 0; f.etats = [...f.etats.filter(x => !/inconscient/i.test(x)), "Mort"]; f.causeMort = "maximum de PV réduit à 0"; return `maximum de PV de ${f.nom} réduit à 0 : ${f.nom} MEURT`; }
    return `maximum de PV de ${f.nom} : ${av} → ${f.pvMax} (jusqu'au prochain repos long)`;
  },
  // Repos : la Force revient (court ou long), le maximum de PV aussi (long)
  recuperer(f, long) {
    const l = [];
    if (f.forcePerdue) l.push(this.changerForce(f, f.forcePerdue));
    if (long && f.pvMaxPerdu) { f.pvMax += f.pvMaxPerdu; delete f.pvMaxPerdu; f.etats = (f.etats || []).filter(x => !/^pv maximum reduits/.test(sansAccentsC(x))); l.push(`${f.nom} retrouve son maximum de PV (${f.pvMax})`); }
    return l;
  },
  enflammer(cr, des, dd = 0) {
    this.poserEtat(cr, "En feu"); this.ajouterEffet({ cible: cr.nom, etat: "En feu", brule: des, typeB: "feu", dd });
    return `${cr.nom} est EN FEU : ${des} dégâts au début de chacun de ses tours (une action pour l'éteindre : [ACTION] ${cr.nom} | Éteindre le feu)`;
  },
  // Dégâts qui reviennent à chaque tour, une fois par round
  bruler(nom) {
    const textes = [], jets = [], marque = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}`, meme = (a, b) => sansAccentsC(a || "") === sansAccentsC(b || "");
    for (const ef of [...this.effets()].filter(x => x.brule && meme(x.de || x.cible, nom) && x.fait !== marque)) {
      const cr = this.trouver(ef.cible) || ficheParNom(Partie.d.fiches || [], ef.cible), src = ef.de && this.trouver(ef.de);
      if (!cr || (cr.pv ?? 1) <= 0 || (ef.de && (!src || src.pv <= 0))) { this.finEffet(ef, "terminé"); if (cr) this.oterEtat(cr, ef.etat); continue; }
      ef.fait = marque; const n = lancerJetMJ({ nom: "dégâts", expr: ef.brule }).total;
      if ((Partie.d.fiches || []).includes(cr)) { textes.push(`${ef.etat} : ${this.degatsPJ(cr, ef.typeB ? this.reductionPJ(cr, n, ef.typeB) : n, "")}`); const jc = this.jetConcentration(cr, n); if (jc) jets.push(jc); }
      else textes.push(`${ef.etat} : ${this.degats(cr.nom, n, ef.typeB, true).texte}`);
      if (ef.max && (ef.bu = (ef.bu || 0) + n) >= ef.max) { this.finEffet(ef, "repue"); this.oterEtat(cr, ef.etat); textes.push(`${ef.de}, repue, se détache de ${cr.nom}`); }
    }
    return { textes, jets };
  },
  // ---------- Zones de sorts qui durent : Esprits gardiens (autour du lanceur), Rayon de lune, Brume mortelle, Nuage incendiaire, Fléau d'insectes, Tentacules noirs ----------
  RAYONS_ZONES: { "esprits gardiens": 4.5, "rayon de lune": 1.5, "brume mortelle": 6, "nuage incendiaire": 6, "fleau d'insectes": 6, "tentacules noirs": 3 },
  ouvrirZone(f, s, niv, cibles, des, l, centre = null) {
    const cle = sansAccentsC(s.nom).replace(/’/g, "'"), rayon = this.RAYONS_ZONES[cle] || this.RAYONS_ZONES[cle.replace(/d /, "d'")]; if (!rayon || !des) return "";
    const { nom: carte, positions } = Grille.carte(), aura = cle === "esprits gardiens", c = !aura && centre ? Grille.centreDe(centre.c, centre.r, carte) : !aura && cibles.map(x => Grille.pion(x, positions || [])).find(Boolean);
    if (!aura && !c) return "";
    const z = { lanceur: f.nom, ...((Partie.d.fiches || []).includes(f) ? {} : { ennemi: true }), sort: s.nom, rayon, aura, carte, ...(c ? { x: c.x, y: c.y } : {}), ...(!aura && centre ? { cc: centre.c, cr: centre.r } : {}), des, type: s.degats.type, moitie: !!s.moitie, carac: NOMS_CARAC_LONGS[sansAccentsC(s.sauvegarde)] || "DEX", dd: l.dd, faits: {}, sautes: aura ? [] : cibles.map(x => sansAccentsC((this.trouver(x) || {}).nom || x)) };
    Partie.d.zonesSort = [...(Partie.d.zonesSort || []).filter(x => !(x.lanceur === f.nom)), z];
    return aura ? `Esprits gardiens : pendant le sort, tout ennemi qui entre à ${metresTexte(rayon)} de ${f.nom} ou y commence son tour fait une sauvegarde de Sagesse DD ${l.dd} (${des} dégâts radiants, la moitié s'il réussit). L'application le fait toute seule, une fois par round et par ennemi : n'écris ni [JS] ni [DEGATS] pour ce sort` : `${s.nom} reste en place : l'application touche aussi les créatures qui y entrent ou y commencent leur tour`;
  },
  zonesActives() {
    const l = (Partie.d.zonesSort || []).filter(z => { if (z.ennemi) { const e = this.trouver(z.lanceur); return e && e.pv > 0 && e.concentration?.sort === z.sort; } const f = ficheParNom(Partie.d.fiches || [], z.lanceur); return f && (f.pv ?? 1) > 0 && (f.etats || []).some(e => sansAccentsC(e) === sansAccentsC(`Concentration : ${z.sort}`)); });
    if (Partie.d.zonesSort?.length !== l.length) Partie.d.zonesSort = l;
    return l;
  },
  // Créature dans une zone (début de son tour ou entrée) : une seule fois par round. → { textes, jets }
  toucherZones(cr) {
    const textes = [], jets = []; if (!cr || (cr.pv ?? 1) <= 0) return { textes, jets };
    const zones = this.zonesActives(); if (!zones.length) return { textes, jets };
    const { nom: carte, positions } = Grille.carte(), p = Grille.pion(cr.nom, positions || []), k = sansAccentsC(cr.nom), marque = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}`;
    const pj = (Partie.d.fiches || []).includes(cr);
    for (const z of zones) {
      if (z.carte !== carte || !p || z.faits[k] === marque || (z.aura && pj !== !!z.ennemi)) continue;
      // (même mesure qu'au lancement : la zone reste là où elle a été placée, pas sur la première cible — un allié épargné était touché au tour suivant)
      const q = z.cc != null && Grille.celluleDe(p, carte), d = z.aura ? Grille.entre(z.lanceur, cr.nom) : q ? Math.max(0, Math.hypot(q.c - z.cc, q.r - z.cr) * 1.5 - 0.15) : Grille.distance({ x: z.x, y: z.y }, p, carte);
      if (d == null || d > z.rayon + 0.01) continue;
      z.faits[k] = marque;
      if (z.sautes.includes(k)) { z.sautes = z.sautes.filter(x => x !== k); continue; }   // déjà touché au lancement
      const n = lancerJetMJ({ nom: "dégâts", expr: z.des }).total;
      if (pj) { textes.push(`${cr.nom} est dans la zone « ${z.sort} »`); jets.push(this.jetSauvegardePJ(cr, { carac: z.carac, dd: z.dd, degats: { type: z.type }, moitie: z.moitie }, z.sort, n)); continue; }
      const s = this.sauvegardeMonstre(cr, z.carac, z.dd, true), subi = s.reussi ? (z.moitie ? Math.floor(n / 2) : 0) : n;
      textes.push(`${z.sort} de ${z.lanceur} : ${s.texte}${subi ? ` ; ${this.degats(cr.nom, subi, z.type, true).texte}` : ""}`);
      if (cr.pv <= 0) break;
    }
    return { textes, jets };
  },
  // ---------- Image miroir : 3 doubles, comptés par l'application ----------
  imagesDe(f) { const x = (f?.etats || []).map(e => /^image miroir \((\d)/i.exec(e)).find(Boolean); return x ? +x[1] : 0; },
  majImages(f, n) {
    f.etats = (f.etats || []).filter(e => !/^image miroir/i.test(e));
    const ef = this.effets().find(x => sansAccentsC(x.cible) === sansAccentsC(f.nom) && /^image miroir/i.test(x.etat));
    if (n <= 0) { if (ef) Partie.d.effets = this.effets().filter(x => x !== ef); return; }
    const etat = `Image miroir (${n} double${n > 1 ? "s" : ""})`;
    f.etats.push(etat); if (ef) ef.etat = etat; else this.ajouterEffet({ cible: f.nom, etat, lanceur: f.nom, sort: "Image miroir", finRound: (Partie.d.round || 0) + 10 });
  },
  // → { n, vise, texte } : 6+ avec trois doubles, 8+ avec deux, 11+ avec un ; sans effet contre qui ne se fie pas à ses yeux
  imageMiroir(f, e) {
    const n = this.imagesDe(f); if (!n) return null;
    if (aEtat(e?.etats, "aveugle") || /vision (aveugle|lucide|parfaite)|blindsight|truesight/.test(sansAccentsC((e?.modele && this.modele(e.modele)?.sens) || ""))) return null;
    const seuil = { 3: 6, 2: 8, 1: 11 }[n] || 6, d = 1 + Math.floor(Math.random() * 20);
    return { n, vise: d >= seuil, texte: `Image miroir (d20 = ${d}, il fallait ${seuil} ou plus)` };
  },
  // ---------- Traits qui dépendent de la scène : charge, attaque surprise, attaque sournoise, soleil ----------
  estSurpris(f) { const s = Partie.d.surpris; return !!s && s.combat === (Partie.d.combatNo || 0) && (Partie.d.round || 0) <= 1 && s.noms.includes(f?.nom); },
  // Mètres parcourus en ligne droite vers la cible depuis le début de son tour
  elan(e, f) {
    const { nom: carte, positions } = Grille.carte(), k = sansAccentsC(e.nom), s = Partie.d.elans?.[k], p = Grille.pion(e.nom, positions || []), q = Grille.pion(f.nom, positions || []);
    if (!s || !p || !q || s.round !== (Partie.d.round || 0) || s.combat !== (Partie.d.combatNo || 0) || s.carte !== carte) return 0;
    const droit = Grille.distance(s, p, carte), marche = (Partie.d.mouvements || {})[k] || droit;
    return marche > droit + 1.6 ? 0 : Math.max(0, Grille.distance(s, q, carte) - Grille.distance(p, q, carte));
  },
  degatsBonus(e, a, f) {
    delete e.chargeDD;
    const m = this.modele(e.modele) || {}, l = [], round = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}`, dit = tr => sansAccentsC(tr.texte).replace(/’/g, "'");
    const charge = this.trait(m, /^(charge|bond agressif|trampling charge|pounce)/);
    if (charge && e.chargeFaite !== round) {
      const t = dit(charge), min = +((t.match(/deplace d.au moins (\d+(?:[.,]\d+)?) ?m/) || [])[1] || "").replace(",", ".") || +((t.match(/moves at least (\d+) f/) || [])[1] || 0) * 0.3;
      const avec = (t.match(/touche ensuite (?:avec )?(.*?) au meme tour/) || t.match(/hits it with (.*?) attack/) || [])[1] || "";
      const bonne = !avec || (sansAccentsC(a.nom).match(/[a-z]{4,}/g) || []).some(x => avec.includes(x.slice(0, 5)));
      if (min && bonne && this.elan(e, f) >= min - 0.1) {
        e.chargeFaite = round;
        const x = t.match(/\((\d+d\d+)\) degats (\w+) supplementaires/) || t.match(/extra \d+ \((\d+d\d+)\) (\w+) damage/);
        if (x) l.push({ des: x[1], type: a.attaque?.degats?.[0]?.type || x[2], note: "charge" });
        const dd = +((t.match(/sauvegarde de force dd (\d+)/) || t.match(/dc (\d+) strength/) || [])[1] || 0);
        if (dd) e.chargeDD = dd;
      }
    }
    const surprise = this.trait(m, /^(attaque surprise|surprise attack)/);
    if (surprise && this.estSurpris(f) && e.surpriseFaite !== round) {
      const x = dit(surprise).match(/\((\d+d\d+)\)/); e.surpriseFaite = round;
      if (x) l.push({ des: x[1], type: a.attaque?.degats?.[0]?.type || "", note: "attaque surprise" });
    }
    return l;
  },
  // Plein soleil : le MJ le dit avec [LUMIERE] soleil [/LUMIERE] ; il ne compte pas dans un coin sombre
  auSoleil(cr) {
    const s = Partie.d.soleil, { nom, positions } = Grille.carte();
    if (!s || s.carte !== (nom || "")) return false;
    try { const T = nom && Grille.aDisposition(nom) && Grille.terrain(nom), p = T && Grille.pion(cr.nom, positions || []); if (p) { const c = Grille.celluleDe(p, nom); return Grille.lumiereEn(T, c.c, c.r) !== "sombre"; } } catch { }
    return true;
  },
  craintSoleil(cr) {
    if (!cr) return false;
    if (cr.caracs) return (cr.capacites || []).some(c => /sensibilite au soleil|sunlight sensitivity/.test(sansAccentsC(c)));
    return !!this.trait(this.modele(cr.modele), /^(sensibilite au soleil|sensibilite a la lumiere|hypersensibilite au soleil|morsure du soleil|sunlight (sensitivity|hypersensitivity|weakness))/);
  },
  // Résistance d'un personnage à un type de dégâts (peuple, Rage)
  reductionPJ(f, n, type) {
    const t = sansAccentsC(type || "").replace(/s$/, "");
    const resist = [...(f.resistances || []), ...this.resistancesSort(f), ...((f.etats || []).some(e => /^rage$/i.test(e)) ? ["contondant", "perforant", "tranchant"] : [])].map(x => sansAccentsC(x).replace(/s$/, ""));
    return (t && resist.some(x => t.startsWith(x) || x.startsWith(t))) || this.feuSousLEau(type) ? Math.floor(n / 2) : n;
  },
  // Pour le MJ : liste des monstres disponibles et profils des ennemis présents
  contexte() {
    const lignes = [];
    if (typeof this.nettoyer === "function") this.nettoyer();
    const txtAllies = this.contexteAllies(); if (txtAllies) lignes.push(txtAllies);
    const ennemis = this.ennemis();
    const genes = [...this.vivants(), ...(Partie.d.fiches || [])].filter(x => this.craintSoleil(x)).map(x => x.nom);
    if (genes.length) lignes.push(`[SOLEIL] ${genes.join(", ")} : désavantage en plein soleil (appliqué par l'application). Scène actuelle : ${Partie.d.soleil && Partie.d.soleil.carte === (Grille.carte().nom || "") ? "EN PLEIN SOLEIL" : "pas en plein soleil"}. Si c'est faux, écris [LUMIERE] soleil [/LUMIERE] (dehors, en plein jour) ou [LUMIERE] jour [/LUMIERE] (intérieur éclairé, temps couvert).`);
    if (ennemis.length) {
      const d = this.difficulte();
      lignes.push(`[ENNEMIS EN JEU — suivis par l'application, ne change jamais toi-même leurs PV]${d ? ` Difficulté actuelle (Guide du maître) : ${d.niveau}.` : ""}`);
      ennemis.forEach(e => lignes.push(`- ${e.nom}${e.nomPropre || e.alias ? ` (profil ${e.modele})` : ""} : ${e.pv > 0 ? `${e.pv}/${e.pvMax} PV${e.pv <= e.pvMax / 2 ? ", EN SANG (« Bloodied »)" : ""}` : "hors de combat"}, CA ${e.ca}, initiative ${e.initiative ?? "?"}${e.etats?.length ? `, états : ${e.etats.join(", ")}` : ""}` +
        `${e.recharges && Object.values(e.recharges).includes(false) ? `, à recharger : ${Object.keys(e.recharges).filter(k => !e.recharges[k]).join(", ")}` : ""}${e.legendaires ? `, actions légendaires ${e.legendaires.reste}/${e.legendaires.max}` : ""}` +
        `${e.resistanceLegendaire != null ? `, Résistance légendaire ${e.resistanceLegendaire} restante(s)` : ""}` +
        `${e.usages && Object.keys(e.usages).length ? `, capacités par jour utilisées : ${Object.entries(e.usages).map(([k, v]) => `${k.replace(/\s*\(.*\)/, "")} ${v}×`).join(", ")}` : ""}` +
        `${e.sortsJour && Object.keys(e.sortsJour).length ? `, sorts par jour lancés : ${Object.entries(e.sortsJour).map(([k, v]) => `${k} ${v}×`).join(", ")}` : ""}` +
        `${e.emplacements ? `, emplacements restants : ${Object.entries(e.emplacements).map(([k, v]) => `niv ${k} ${v}`).join(", ")}` : ""}` +
        `${e.concentration ? `, se concentre sur ${e.concentration.nom}` : ""}`));
      const effets = (Partie.d.effets || []).map(ef => `- ${ef.cible} : ${ef.etat.toLowerCase()}${ef.sort ? ` (${ef.sort}${ef.lanceur ? ` de ${ef.lanceur}` : ""}${ef.conc ? ", tant qu'il se concentre" : ""})` : ""}` +
        `${ef.sauv ? `, sauvegarde de ${NOMS_CARACS[ef.sauv.carac]} DD ${ef.sauv.dd} à la fin de chacun de ses tours (lancée par l'application)` : ""}${ef.fin ? `, jusqu'au ${ef.fin.quand === "fin" ? "la fin" : "début"} du tour de ${ef.fin.de}`.replace("jusqu'au la", "jusqu'à la") : ""}${ef.finRound ? `, jusqu'au round ${ef.finRound}` : ""}`);
      if (effets.length) lignes.push(`[EFFETS EN COURS — l'application les termine elle-même]`, ...effets);
      const modeles = [...new Set(ennemis.filter(e => e.pv > 0).map(e => e.modele))].map(n => this.modele(n)).filter(Boolean);
      modeles.forEach(m => lignes.push(this.profil(m)));
    }
    return lignes.join("\n");
  },
  profil(m) {
    // Noms des profils anglais donnés en français (le moteur reconnaît les deux)
    const nomFr = n => typeof Bestiaire !== "undefined" && m.source ? Bestiaire.attaqueFr(n) : n;
    const texteFr = x => typeof Bestiaire !== "undefined" && m.source && !/spell|incant/i.test(x.nom || "") ? Bestiaire.traduireTexte(x.texte) : x.texte;
    const ent = l => (l || []).map(x => `${x.nom ? nomFr(x.nom) + ". " : ""}${texteFr(x)}`).join(" | ");
    return `[PROFIL ${m.nom} — ${m.source ? `profil officiel, ${m.source.replace(/^[0-9a-f]{8}-/, "").replace(/\.md$/, "").replace(/_+/g, " ")} (texte en partie en anglais : traduis-le en jouant)` : "SRD 5.1"}] ${m.type}. CA ${m.ca}${m.caDetail ? ` (${m.caDetail})` : ""}, PV ${m.pv} (${m.pvDes || ""}), vitesse ${m.vitesse}. ` +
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
  // Combat sous l'eau (Guide du maître) : attaquant sans vitesse de nage naturelle désavantagé au corps à corps,
  // sauf dague, javeline, épée courte, lance ou trident ; à distance, désavantage sauf arbalète, filet ou arme de jet
  // (javeline, lance, trident, fléchette). Les sorts ne sont pas concernés.
  nageur(cr) {
    if (!cr) return false;
    const m = cr.modele ? this.modele(cr.modele) : null;
    if (m) return /nage|swim/i.test(JSON.stringify(m.vitesse || m.vitesses || ""));
    return /triton|elfe de mer|kenku aquatique|homme-poisson|vitesse de nage/i.test(`${cr.peuple || ""} ${(cr.capacites || []).join(" ")} ${cr.vitesse || ""}`);
  },
  modSousLEau(attaquant, distance, arme) {
    if (!Partie.d.sousLEau || !arme) return null;
    const x = sansAccentsC(arme);
    if (this.sort(arme) || /\bsort\b|rayon|decharge|trait de feu|flamme sacree|projectile magique|arme spirituelle/.test(x)) return null;
    if (distance) return /arbalete|filet|javeline|fletchette|flechette|trident|\blance\b(?! d.arcon)|crossbow|net|javelin|dart|spear/.test(x) ? null : "sous l'eau : arme à distance inadaptée";
    if (this.nageur(attaquant)) return null;
    return /dague|javeline|epee courte|trident|\blance\b(?! d.arcon)|dagger|javelin|shortsword|spear/.test(x) ? null : "sous l'eau : arme inadaptée (sans vitesse de nage)";
  },
  // Sous l'eau, toute créature immergée résiste au feu
  feuSousLEau(type) { return !!Partie.d.sousLEau && /^feu/.test(sansAccentsC(type || "")); },
  modificateursAttaque(attaquant, cible, distance, arme = "") {
    const plus = [], moins = [];
    const a = attaquant?.etats, c = cible?.etats;
    const eau = this.modSousLEau(attaquant, distance, arme);
    if (eau) moins.push(eau);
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
    // Rayon traçant : la prochaine attaque contre la cible a l'avantage ; Moquerie cruelle : la prochaine attaque de la cible a le désavantage
    if ((c || []).some(x => /rayon tracant/.test(sansAccentsC(x)))) plus.push("Rayon traçant");
    if ((a || []).some(x => /^moquerie cruelle/.test(sansAccentsC(x)))) moins.push("Moquerie cruelle");
    if ((c || []).some(x => /^flou\b/.test(sansAccentsC(x)))) moins.push("cible floue (sort Flou)");
    if ((c || []).some(x => /^lueurs feeriques/.test(sansAccentsC(x)))) { plus.push("Lueurs féeriques"); const i = moins.indexOf("cible invisible"); if (i >= 0) moins.splice(i, 1); }
    if (cible?.nom && (a || []).some(x => sansAccentsC(x) === `coup au but (${sansAccentsC(cible.nom)})`)) plus.push("Coup au but");
    if ((c || []).some(x => /^protection contre le mal/.test(sansAccentsC(x))) && attaquant?.modele && /aberration|celeste|celestial|elementaire|elemental|\bfee\b|\bfey\b|fielon|fiend|mort-vivant|undead/.test(sansAccentsC(this.modele(attaquant.modele)?.type || ""))) moins.push("Protection contre le mal et le bien");
    // Esquiver : désavantage contre la cible (si elle n'est pas neutralisée) ; Aider : avantage à la prochaine attaque
    if (aEtat(c, "esquive") && !["paralyse", "etourdi", "inconscient", "petrifie", "neutralise", "entrave"].some(k => aEtat(c, k))) moins.push("cible qui esquive");
    if (aEtat(a, "aide")) plus.push("aidé par un allié");
    if ((a || []).some(x => /^cache\b/.test(sansAccentsC(x)))) plus.push("attaquant caché");
    if ((c || []).some(x => /^cache\b/.test(sansAccentsC(x)))) moins.push("cible cachée");
    // Traits du monstre : tactique de meute (loups, kobolds…), frénésie sanguinaire (sahuagins, requins…)
    const monstre = attaquant?.nom && this.trouver(attaquant.nom) === attaquant && this.modele(attaquant.modele);
    if (monstre && cible) {
      if (this.trait(monstre, /^(tactique de (meute|groupe)|pack tactics)/) && this.vivants().some(x => x !== attaquant && !["paralyse", "etourdi", "inconscient", "petrifie", "neutralise"].some(k => aEtat(x.etats, k)) && (Grille.entre(x.nom, cible.nom) ?? 99) <= 1.5)) plus.push("tactique de meute");
      if (!distance && cible.pvMax && cible.pv < cible.pvMax && this.trait(monstre, /^(frenesie sanguinaire|blood frenzy)/)) plus.push("frénésie sanguinaire");
    }
    if (monstre && cible && this.estSurpris(cible) && this.trait(monstre, /^(embuscade|ambusher)/)) plus.push("embuscade");
    if (attaquant && this.craintSoleil(attaquant) && this.auSoleil(attaquant)) moins.push("gêné par le soleil");
    // Obscurité : on ne voit pas la cible (désavantage) ; la cible ne voit pas l'attaquant (avantage)
    if (attaquant?.nom && cible?.nom && !aEtat(c, "invisible") && this.voit(attaquant, cible) === false) moins.push("cible dans le noir");
    if (attaquant?.nom && cible?.nom && !aEtat(a, "invisible") && this.voit(cible, attaquant) === false) plus.push("attaquant caché dans le noir");
    const critAuto = !distance && (aEtat(c, "paralyse") || aEtat(c, "inconscient"));
    return { av: plus.length && moins.length ? 0 : plus.length ? 1 : moins.length ? -1 : 0, raisons: [...plus, ...moins], critAuto, aide: aEtat(a, "aide") };
  },
  // Jets de sauvegarde : échec automatique de Force et Dextérité si neutralisé, désavantage si entravé (Dex) ou épuisé (3+)
  modificateursSauvegarde(creature, carac) {
    const e = creature?.etats;
    if (["FOR", "DEX"].includes(carac) && ["paralyse", "etourdi", "inconscient", "petrifie"].some(k => aEtat(e, k))) return { echecAuto: true, raisons: ["neutralisé"] };
    const moins = [];
    if (carac === "DEX" && aEtat(e, "entrave")) moins.push("entravé");
    if (niveauEpuisement(creature) >= 3) moins.push("épuisement");
    if (["FOR", "DEX"].includes(carac) && creature?.caracs && typeof penalitesArmure === "function" && penalitesArmure(creature).nonMaitrisee) moins.push("armure non maîtrisée");
    if (creature?.modele && this.trait(this.modele(creature.modele), /^(morsure du soleil|sunlight weakness)/) && this.auSoleil(creature)) moins.push("gêné par le soleil");
    const plus = carac === "DEX" && aEtat(e, "esquive") ? ["esquive"] : [];
    if (carac === "DEX" && (e || []).some(x => /^hate\b/.test(sansAccentsC(x)))) plus.push("Hâte");
    return { av: plus.length && moins.length ? 0 : plus.length ? 1 : moins.length ? -1 : 0, raisons: [...plus, ...moins] };
  },

  // Aura de protection : un paladin conscient de niveau 6+ ajoute son Charisme (minimum +1) aux sauvegardes à 3 m
  auraProtection(f) {
    let b = 0, de = "";
    for (const p of Partie.d.fiches || []) {
      const pal = classesDeFiche(p).find(c => c.id === "paladin");
      if (!(pal?.niveau >= 6) || (p.pv ?? 0) <= 0 || aEtat(p.etats, "inconscient")) continue;
      const d = p === f ? 0 : (typeof Grille !== "undefined" ? Grille.entre(p.nom, f.nom) : null);
      if (d == null || d > (pal.niveau >= 18 ? 9 : 3)) continue;
      const v = Math.max(1, modificateur(p.caracs?.CHA ?? 10));
      if (v > b) { b = v; de = p.nom; }
    }
    return b ? { bonus: b, de } : null;
  },

  // ================= Points de vie des personnages =================
  // Dégâts : PV temporaires d'abord, résistances (peuple, Rage), 0 PV, mort sur le coup, jets contre la mort, concentration
  degatsPJ(f, n, type = "", critique = false) {
    n = Math.max(0, Math.round(n));
    const t = sansAccentsC(type).replace(/s$/, "");
    let note = "";
    const resist = [...(f.resistances || []), ...this.resistancesSort(f), ...(aEtat(f.etats, "rage") ? ["contondant", "perforant", "tranchant"] : [])].map(x => sansAccentsC(x).replace(/s$/, ""));
    if (t && resist.some(x => t.startsWith(x) || x.startsWith(t))) { n = Math.floor(n / 2); note += " (résistance : moitié)"; }
    else if (this.feuSousLEau(type)) { n = Math.floor(n / 2); note += " (sous l'eau : feu réduit de moitié)"; }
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
    // Forme sauvage : la bête encaisse d'abord ; à 0 PV le druide reprend sa forme et subit le surplus
    if (f.forme) {
      const av = f.forme.pv, b = f.forme.nom;
      f.forme.pv = Math.max(0, av - reste);
      if (f.forme.pv > 0) {
        this.etatForme(f);
        const c = (f.etats || []).some(e => /concentration/i.test(e));
        return `${f.nom} (${b}) subit ${n} dégâts${type ? " " + type : ""}${note} : forme sauvage ${av} → ${f.forme.pv} PV${n > 0 ? this.reveiller(f.nom) : ""}${c ? ` ; il se concentre : sauvegarde de Constitution DD ${Math.max(10, Math.floor(n / 2))} (bouton 🎲 créé par l'application)` : ""}`;
      }
      reste -= av; this.finForme(f);
      note += ` (${av} encaissés par la forme sauvage : ${b} à 0 PV, ${f.nom} reprend sa forme normale)`;
    }
    const avant = f.pv;
    f.pv = Math.max(0, avant - reste);
    let texte = `${f.nom} subit ${n} dégâts${type ? " " + type : ""}${note} : ${avant} → ${f.pv} PV`;
    if (f.pv === 0) {
      if (reste - avant >= (f.pvMax || 0)) { f.etats = [...new Set([...(f.etats || []).filter(e => !/inconscient/i.test(e)), "Mort"])]; f.causeMort = `coup massif, ${reste - avant} dégâts de trop pour ${f.pvMax} PV maximum : mort sur le coup d'après les règles`; texte += ", MORT SUR LE COUP (dégâts restants ≥ PV maximum)"; }
      else if ((f.ressources?.["Endurance implacable"]?.reste || 0) > 0) { f.pv = 1; f.ressources["Endurance implacable"].reste--; texte += " → Endurance implacable : il reste à 1 PV !"; }
      else { f.etats = [...new Set([...(f.etats || []).filter(e => !/^rage$/i.test(e)), "Inconscient"])]; f.jetsMort = { succes: 0, echecs: 0 };
        // Tombé après avoir déjà joué ce round : son premier jet contre la mort attend son prochain tour (il partait tout de suite)
        { const o = this.acteur ? (this.ordreInitiative() || []).map(x => sansAccentsC(x.nom)) : [], i = o.indexOf(sansAccentsC(f.nom)), k = o.indexOf(sansAccentsC(this.acteur || ""));
          if (i >= 0 && k > i && !/^t/.test(this.marqueMort(1))) f.jetsMort.marque = this.marqueMort(1); } texte += ", INCONSCIENT (jets contre la mort à ses tours)"; }
      f.etats = (f.etats || []).filter(e => !/concentration/i.test(e) || f.pv > 0);
    } else if (n > 0) texte += this.reveiller(f.nom);
    if (f.pv > 0 && (f.etats || []).some(e => /concentration/i.test(e)))
      texte += ` ; il se concentre : sauvegarde de Constitution DD ${Math.max(10, Math.floor(n / 2))} (bouton 🎲 créé par l'application)`;
    return texte;
  },
  soinsPJ(f, n) {
    if ((f.etats || []).some(e => /^mort$/i.test(e))) return `${f.nom} est mort : les soins ne suffisent pas`;
    if (f.forme) {
      const av = f.forme.pv; f.forme.pv = Math.min(f.forme.pvMax, av + Math.max(0, Math.round(n))); this.etatForme(f);
      return `${f.nom} (${f.forme.nom}) récupère ${f.forme.pv - av} PV : forme sauvage ${av} → ${f.forme.pv}`;
    }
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
  // Repère « un jet contre la mort par round » ; groupe entier à terre ou combat fini : un jet par échange avec le MJ
  // (l'ancien repère comptait les actions des ennemis : avec plusieurs ennemis, plusieurs jets par round)
  marqueMort(prochain = 0) {
    const debout = (Partie.d.fiches || []).some(f => (f.pv ?? 1) > 0);
    return this.vivants().length && debout ? `r${Partie.d.combatNo || 0}.${Partie.d.round || 0}` : `t${(Partie.d.tours || 0) + prochain}`;
  },
  // Personnages à terre qui doivent lancer leur jet maintenant (boutons créés par l'application si le MJ les oublie)
  jetsMortDus() {
    return (Partie.d.fiches || []).filter(f => f.pv != null && f.pvMax && f.pv <= 0 && !(f.etats || []).some(e => /^mort|stable/i.test(e)) && f.jetsMort?.marque !== this.marqueMort(1));
  },
  jetMort(f, res) {
    // Mort ou stabilisé : plus de jet contre la mort ; conscient (PV > 0) : non plus
    if ((f.etats || []).some(e => /^mort/i.test(e))) return { bon: false, texte: `${f.nom} est mort`, pourMJ: `AUCUN EFFET : ${f.nom} est MORT (pas de jet contre la mort ; seule une magie comme Revigorer ou Rappel à la vie peut le ramener)` };
    if ((f.pv ?? 0) > 0) return { bon: true, texte: `${f.nom} est conscient`, pourMJ: `AUCUN EFFET : ${f.nom} a ${f.pv} PV, il n'a pas de jet contre la mort à faire` };
    if ((f.etats || []).some(e => /stable/i.test(e))) return { bon: true, texte: `${f.nom} est stable`, pourMJ: `AUCUN EFFET : ${f.nom} est déjà stabilisé (inconscient, il ne fait plus de jet contre la mort)` };
    const m = f.jetsMort ||= { succes: 0, echecs: 0 };
    // Un seul jet contre la mort par tour du personnage : tant qu'aucun ennemi n'a agi depuis le précédent, on le refuse
    // (le MJ en redemandait à la chaîne quand tout le groupe était à terre)
    const marque = this.marqueMort();
    if (m.marque === marque)
      return { bon: false, texte: `${f.nom} a déjà fait son jet contre la mort ce round`, pourMJ: `AUCUN EFFET : ${f.nom} a déjà fait son jet contre la mort pour ce tour ; le suivant viendra au début de son prochain tour, après celui des ennemis` };
    m.marque = marque;
    let texte;
    if (res.naturel === 20) { f.pv = 1; f.etats = (f.etats || []).filter(e => !/inconscient|stable/i.test(e)); delete f.jetsMort; (Partie.d.releves ||= {})[f.nom] = true; return { bon: true, texte: "20 naturel : il reprend 1 PV et se relève !", pourMJ: "20 naturel : il reprend 1 PV et se relève (déjà appliqué par l'application : pas de [SOINS])" }; }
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

  souffleDraconique(f, ciblesTxt) {
    const cap = (f.capacites || []).find(c => /^souffle draconique/i.test(c)) || "";
    const m = cap.match(/\(([^,()]+),\s*sauvegarde\s+(FOR|DEX|CON|INT|SAG|CHA)\s+DD\s*(\d+),\s*(\d+d\d+)/i);
    const niv = f.niveau || 1, prof = 2 + Math.floor((niv - 1) / 4);
    // Sans précision sur la fiche : le type vient de l'ascendance (« Drakéide (noir) » → acide)
    const couleur = (sansAccentsC(`${f.peuple || ""} ${f.sousRace || ""}`).match(/\b(noir|cuivre|bleu|bronze|airain|or|rouge|argent|blanc|vert)\b/) || [])[1];
    const parCouleur = { noir: "acide", cuivre: "acide", bleu: "foudre", bronze: "foudre", airain: "feu", or: "feu", rouge: "feu", argent: "froid", blanc: "froid", vert: "poison" };
    const type = (m ? m[1] : parCouleur[couleur] || "feu").trim().toLowerCase();
    const carac = m ? m[2].toUpperCase() : (/froid|poison/.test(type) ? "CON" : "DEX");
    const dd = m ? +m[3] : 8 + modificateur(f.caracs?.CON ?? 10) + prof;
    const des = `${niv >= 16 ? 5 : niv >= 11 ? 4 : niv >= 6 ? 3 : 2}d6`;
    const cibles = String(ciblesTxt || "").split(/\s*(?:,|;|&| et )\s*/).map(x => this.trouver(x.trim())).filter(Boolean);
    if (!cibles.length) return ` ; aucune cible ennemie nommée : écris [RESSOURCE] ${f.nom} | Souffle draconique | Cible 1, Cible 2 [/RESSOURCE] (sauvegarde ${carac} DD ${dd}, ${des} ${type})`;
    const r = lancerJetMJ({ nom: "dégâts", expr: des }), lignes = [`${des} = ${r.total} dégâts de ${type}, sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} (moitié en cas de réussite)`];
    for (const e of cibles) {
      const sv = this.sauvegardeMonstre(e, carac, dd);
      lignes.push(sv.texte, this.degats(e.nom, sv.reussi ? Math.floor(r.total / 2) : r.total, type, true).texte);
    }
    return " ; " + lignes.join(" ; ");
  },
  // ================= Ressources de classe =================
  // ================= Potions de soins : [POTION] Alma | Brokk | grande [/POTION] =================
  potion(texte) {
    const p = texte.split("|").map(x => x.trim()), f = ficheParNom(Partie.d.fiches || [], p[0] || "");
    if (!f) return { refus: true, texte: `Potion ignorée : « ${p[0]} » n'est pas un personnage joueur.` };
    const alP = p[1] && !ficheParNom(Partie.d.fiches || [], p[1]) && !/potion|grande|excellente|supreme/.test(sansAccentsC(p[1])) ? this.allieOuCree(p[1]) : null;
    const cible = alP || (p[1] && ficheParNom(Partie.d.fiches || [], p[1])) || f, reste = sansAccentsC(p.slice(1).join(" "));
    const sorte = x => /supreme/.test(x) ? 3 : /excellente|superieure/.test(x) ? 2 : /grande|majeure/.test(x) ? 1 : 0, est = o => /potions? (de |d')(soins?|guerison)/.test(sansAccentsC(o).replace(/’/g, "'"));
    const inv = f.inventaire || [], voulue = sorte(reste), toutes = inv.map((o, i) => ({ o: String(o), i })).filter(x => est(x.o));
    const x = toutes.find(y => sorte(sansAccentsC(y.o)) === voulue) || (voulue ? null : toutes.sort((a, b) => sorte(sansAccentsC(a.o)) - sorte(sansAccentsC(b.o)))[0]);
    if (!x) return { refus: true, texte: `${f.nom} n'a pas ${voulue ? "cette potion" : "de potion de soins"} dans son sac : rien n'est bu, son action est gardée. Dis-le et laisse-lui son tour.` };
    if ((cible.etats || []).some(e => /^mort$/i.test(e))) return { refus: true, texte: `${cible.nom} est mort : une potion de soins ne suffit pas (potion gardée).` };
    if ((f.pv ?? 1) <= 0) return { refus: true, texte: `${f.nom} est inconscient : il ne peut pas boire seul (un allié peut lui verser une potion).` };
    const d = cible !== f && this.vivants().length ? Grille.entre(f.nom, cible.nom) : null;
    if (d != null && d > 1.5) return { refus: true, texte: `${cible.nom} est à ${metresTexte(d)} de ${f.nom} : il faut être au contact pour lui faire boire une potion (potion gardée).` };
    if (!this.utiliserAction(f.nom)) return { refus: true, texte: `${f.nom} a déjà utilisé son action ce tour : boire ou donner une potion est IMPOSSIBLE (potion gardée).` };
    // « 2 potions de soins », « une potion de soins et une torche » : on n'en retire qu'une
    const seg = x.o.split(/(,| et )/), j = seg.findIndex(est), n = (seg[j].trim().match(/^(\d+|deux|trois|quatre|cinq)\s+(.*)$/i) || []), nb = { deux: 2, trois: 3, quatre: 4, cinq: 5 }[(n[1] || "").toLowerCase()] || +n[1] || 1;
    if (nb > 1) seg[j] = `${/^\s/.test(seg[j]) ? " " : ""}${nb - 1 > 1 ? `${nb - 1} ${n[2]}` : n[2].replace(/^(grande|excellente)?(s?\s*)potions/i, "$1$2potion")}`; else seg.splice(j ? j - 1 : 0, 2);
    const neuf = seg.join("").trim(); if (neuf) inv[x.i] = neuf; else inv.splice(x.i, 1);
    const k = sorte(sansAccentsC(x.o)), expr = ["2d4+2", "4d4+4", "8d4+8", "10d4+20"][k], nom = ["Potion de soins", "Grande potion de soins", "Potion de soins excellente", "Potion de soins suprême"][k];
    const debut = cible === f ? `${f.nom} boit : ${nom}` : `${f.nom} fait boire à ${cible.nom} : ${nom}`;
    // Vrais dés ou téléphone : le joueur lance lui-même sa potion
    let vrais = false; try { vrais = desPhysiques() || Telephones.lance(f.nom); } catch { }
    if (vrais && !alP) return { texte: debut, jet: { perso: f.nom, nom: `${nom}${cible === f ? "" : ` pour ${cible.nom}`}`, expr, potion: cible.nom } };
    const r = lancerJetMJ({ nom: "soins", expr });
    return { texte: `${debut} (${expr} = ${r.total}) ; ${alP ? this.soinsAllie(alP, r.total) : this.soinsPJ(cible, r.total)}` };
  },
  // ================= Forme sauvage du druide =================
  etatForme(f) {
    f.etats = (f.etats || []).filter(e => !/^forme (sauvage|animale)/i.test(e));
    if (f.forme) f.etats.push(`Forme sauvage : ${f.forme.nom} (${f.forme.pv}/${f.forme.pvMax} PV)`);
  },
  finForme(f) { delete f.forme; this.etatForme(f); return `${f.nom} reprend sa forme normale (${f.pv}/${f.pvMax} PV)`; },
  // Bêtes permises : FP 1/4 sans nage ni vol au niveau 2, FP 1/2 sans vol au niveau 4, FP 1 au niveau 8 ; Cercle de la lune : FP 1, puis niveau / 3
  formesPermises(f) {
    const n = classesDeFiche(f).find(c => c.id === "druide")?.niveau || 0, lune = this.aCapacite(f, /cercle de la lune|formes? du cercle/);
    const fp = x => String(x).includes("/") ? 1 / +String(x).split("/")[1] : +x, max = lune ? (n >= 6 ? Math.floor(n / 3) : 1) : n >= 8 ? 1 : n >= 4 ? 0.5 : 0.25;
    return { max, liste: MONSTRES.filter(m => /^b[eê]te/i.test(m.type) && fp(m.fp) <= max && (n >= 8 || !/vol/i.test(m.vitesse || "")) && (n >= 4 || !/nage/i.test(m.vitesse || ""))).sort((a, b) => fp(b.fp) - fp(a.fp) || b.pv - a.pv) };
  },
  chercherBete(texte, liste) {
    const t = ` ${sansAccentsC(texte).replace(/[^a-z]+/g, " ")} `, mot = m => sansAccentsC(m.nom).replace(/[^a-z]+/g, " ");
    return liste.filter(m => t.includes(` ${mot(m)} `)).sort((a, b) => b.nom.length - a.nom.length)[0]
      || liste.find(m => { const p = mot(m).split(" ")[0]; return p.length > 3 && !/^(petit|grand)$/.test(p) && !/geant/.test(mot(m)) && t.includes(` ${p} `); })
      || liste.find(m => { const p = mot(m).split(" ")[0]; return p.length > 3 && !/^(petit|grand)$/.test(p) && t.includes(` ${p} `); }) || null;
  },
  prendreForme(f, cible) {
    const { max, liste } = this.formesPermises(f), betes = MONSTRES.filter(m => /^b[eê]te/i.test(m.type)), exemples = liste.filter(x => !/nage/i.test(x.vitesse || "")).slice(0, 8).map(x => x.nom).join(", "), fp = max === 0.25 ? "1/4" : max === 0.5 ? "1/2" : max;
    for (const texte of [cible, Partie.d.derniereAction]) {
      if (!texte) continue;
      const m = this.chercherBete(texte, liste);
      const exacte = this.chercherBete(texte, betes);
      if (m && (!exacte || exacte === m || !sansAccentsC(texte).includes(sansAccentsC(exacte.nom)))) {
        f.forme = { nom: m.nom, pv: m.pv, pvMax: m.pv }; this.etatForme(f);
        const l = attaquesBete(m);
        return { texte: `${f.nom} prend la forme : ${m.nom} (${m.pv} PV de forme, CA ${m.ca}, vitesse ${m.vitesse} ; ${l.map(a => `${a.nom} ${signe(a.attaque)}, ${a.degats} ${a.type}`).join(" ; ") || "aucune attaque"}). Il garde son esprit et sa concentration, mais ne peut plus lancer de sort ; ses armes et son armure fusionnent avec la bête` };
      }
      if (exacte) return { refus: `${f.nom} ne peut pas encore devenir ${exacte.nom} (FP ${exacte.fp}, vitesse ${exacte.vitesse}) : à son niveau, FP ${fp} au plus. Formes possibles : ${exemples}` };
    }
    return { refus: `la bête choisie n'est pas claire. Demande au joueur laquelle : ${exemples}…` };
  },
  utiliserRessource(f, nom, n = 1, cible = null) {
    if (/forme (sauvage|animale)/i.test(nom) && /^(fin|retour|normale?|humain)/i.test(cible || "")) return f.forme ? { ok: true, texte: this.finForme(f) } : { ok: false, texte: `${f.nom} n'est pas transformé` };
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
    if (/imposition des mains/i.test(cle)) {
      // Cible qui n'est pas un personnage (prisonnier, PNJ, créature) : on ne soigne pas le paladin à sa place
      const creature = !autre && cible ? this.trouver(cible) : null, alI = !autre && cible && !creature ? this.allieOuCree(cible) : null;
      if (alI) effet = ` ; ${this.soinsAllie(alI, n)}`;
      else if (autre || !cible) effet = ` ; ${this.soinsPJ(autre || f, n)}`;
      else if (creature) {
        const av = Math.max(0, creature.pv || 0);
        creature.pv = Math.min(creature.pvMax || av + n, av + n);
        if (creature.pv > 0) creature.etats = (creature.etats || []).filter(x => !/inconscient|mourant|stabilis/i.test(sansAccentsC(x)));
        if (av <= 0 && creature.pv > 0) creature.etats = [...new Set([...(creature.etats || []), "Prisonnier"])];
        effet = ` ; ${creature.nom} récupère ${creature.pv - av} PV : ${av} → ${creature.pv} PV${av <= 0 && creature.pv > 0 ? " (reprend conscience en PRISONNIER : il ne compte plus comme ennemi actif)" : ""}`;
      } else effet = ` ; ${cible} récupère ${n} PV (le MJ raconte)`;
    }
    // Souffle draconique (drakéide) : sauvegarde de chaque cible, dégâts lancés une fois, moitié en cas de réussite
    if (/souffle draconique/i.test(cle)) effet = this.souffleDraconique(f, cible);
    if (/forme sauvage/i.test(cle)) {
      const p = this.prendreForme(f, cible);
      if (p.refus) { if (x.max < 99) x.reste += n; return { ok: false, texte: `Forme sauvage : ${p.refus} (aucune utilisation dépensée)` }; }
      effet = ` ; ${p.texte}`;
    }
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
    // Le MJ répond en plusieurs messages (dés, puis récit) : tant qu'aucun personnage n'a joué depuis, c'est TOUJOURS le même tour.
    // (avant, chaque réponse rendait ses attaques au monstre : il pouvait frapper plusieurs fois avant les joueurs)
    const peutAgir = (Partie.d.fiches || []).some(f => (f.pv ?? 1) > 0 && !(f.etats || []).some(x => /inconscient|paralys|etourdi|neutralis|petrifi|endormi|^mort/.test(sansAccentsC(x))));
    e.suiteDuTour = e.dernierTour != null && e.tourActe === (Partie.d.tourActe || 0) && peutAgir;
    if (e.suiteDuTour) return lignes;
    e.dernierTour = Partie.d.tours; e.attaquesCeTour = 0; e.actionsCeTour = 0; e.bonusCeTour = 0; e.sortNiveauCeTour = 0; e.sortCeTour = 0; e.tourActe = Partie.d.tourActe || 0;
    // À terre : il se relève en commençant son tour, pour la moitié de son déplacement (il restait au sol tout le combat, tous l'attaquaient avec avantage)
    if (e.pv > 0 && (e.etats || []).some(x => /^a terre/.test(sansAccentsC(x))) && !(e.etats || []).some(x => /entrav|agripp|empoign|paralys|etourdi|petrifi|inconscient|endormi|neutralis/.test(sansAccentsC(x)))) {
      e.etats = e.etats.filter(x => !/^a terre/.test(sansAccentsC(x)));
      const v = Grille.vitesse?.(e.nom) || 0, k = sansAccentsC(e.nom), B = (Partie.d.mouvements ||= {}); if (v) B[k] = (B[k] || 0) + v / 2;
      lignes.push(`${e.nom} se relève (moitié de son déplacement)`);
    }
    // Vampire au soleil : 20 dégâts radiants au début de son tour
    if (e.pv > 0 && this.trait(m, /^(hypersensibilite au soleil|sunlight hypersensitivity)/) && this.auSoleil(e)) { const r = this.degats(e.nom, 20, "radiants"); if (r) lignes.push(`le soleil brûle ${e.nom} : ${r.texte}`); }
    // Régénération (troll, vampire, oni) au début de son tour
    const regen = this.trait(m, /^regeneration/), soin = regen && +(sansAccentsC(regen.texte).match(/(?:recupere|regains) (\d+)/) || [])[1];
    if (soin && e.pv > 0) {
      if (e.regenBloquee) lignes.push(`${e.nom} ne se régénère pas ce tour-ci (feu, acide ou lumière sacrée)`);
      else if (e.pv < e.pvMax) { const av = e.pv; e.pv = Math.min(e.pvMax, e.pv + soin); lignes.push(`${e.nom} se régénère : ${av} → ${e.pv}/${e.pvMax} PV`); }
      e.regenBloquee = false;
    }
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
    lignes.push(...this.toucherZones(e).textes);
    if (this.effets().some(x => x.brule)) { const b = this.bruler(e.nom); lignes.push(...b.textes); this.jetsBrulure = [...(this.jetsBrulure || []), ...b.jets]; }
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
    // Vétéran : « s'il a dégainé une épée courte, il peut également porter une attaque d'Épée courte » ; grick : « si cette attaque touche, il peut effectuer une attaque de Bec »
    const enPlus = /(?:peut|can) (?:egalement|aussi|also) (?:porter|effectuer|make) (?:une|an?) (?:attaque|attack)|si cette attaque touche, il peut effectuer une attaque/.test(t) ? 1 : 0;
    return (total ? (nombres[total[1]] || +total[1]) : 2) + enPlus;
  },
  // « Trois attaques : une de Morsure et deux de Griffe » → { morsure: 1, griffe: 2 } (sinon le MJ enchaînait trois morsures)
  limiteAttaque(m, nom) {
    const am = (m.actions || []).find(x => /attaques multiples|multiattack/i.test(x.nom));
    if (!am) return 1;
    const t = sansAccentsC(am.texte).replace(/’/g, "'"), n = sansAccentsC(nom).replace(/\s*\(.*$/, "").replace(/s$/, "");
    const nombres = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, one: 1, two: 2, three: 3, four: 4 };
    let max = 0;
    for (const x of t.matchAll(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|one|two|three|four)\b((?:(?!\b(?:un|une|deux|trois|quatre|cinq|six|sept|huit|one|two|three|four)\b)[^.;:])*)/g)) if (x[2].includes(n)) max = Math.max(max, nombres[x[1]]);
    return max || Infinity;
  },
  coutLegendaire(nom) { const c = sansAccentsC(nom).match(/coute (\d+) actions?/); return c ? +c[1] : 1; },
  // Vérifie qu'un monstre peut faire cette action maintenant ; renvoie un message d'erreur sinon
  autoriser(e, action, legendaire) {
    const m = this.modele(e.modele) || {};
    // Neutralisé (endormi par Sommeil, paralysé, étourdi…) : ni action, ni réaction, ni action légendaire
    const neutre = ["inconscient", "paralyse", "etourdi", "petrifie", "neutralise"].find(k => aEtat(e.etats, k));
    if (neutre) return `${e.nom} est ${({ inconscient: "inconscient (endormi)", paralyse: "paralysé", etourdi: "étourdi", petrifie: "pétrifié", neutralise: "neutralisé" })[neutre]} : il ne peut pas agir, action IMPOSSIBLE`;
    if ((e.etats || []).some(x => /^renvoye/.test(sansAccentsC(x)))) return `${e.nom} est renvoyé par la lumière divine : il ne pense qu'à fuir, attaque IMPOSSIBLE`;
    if (legendaire) {
      const l = this.modele(e.modele)?.legendaires?.find(x => sansAccentsC(x.nom).includes(sansAccentsC(action.nom)) || sansAccentsC(action.nom).includes(sansAccentsC(x.nom)));
      const cout = this.coutLegendaire(l?.nom || action.nom);
      if (!e.legendaires) this.debutTour(e, false);
      if (!e.legendaires || e.legendaires.reste < cout) return `${e.nom} n'a plus d'action légendaire ce round : action IMPOSSIBLE`;
      e.legendaires.reste -= cout; return null;
    }
    // Capacité « (3/Day) » ou « (1/jour) » : comptée pour toute la rencontre
    const parJour = action.nom.match(/\((\d+)\s*\/\s*(?:day|jour)/i);
    if (parJour) {
      e.usages ||= {};
      const n = +parJour[1], deja = e.usages[action.nom] || 0, nomA = (typeof Bestiaire !== "undefined" ? Bestiaire.attaqueFr(action.nom) : action.nom).replace(/\s*\(.*\)/, "");
      if (deja >= n) return `${e.nom} a déjà utilisé ${nomA} ${n} fois aujourd'hui (${n}/jour) : action IMPOSSIBLE`;
      e.usages[action.nom] = deja + 1;
    }
    // Réaction du monstre : une par round
    if ((m.reactions || []).includes(action)) {
      if (this.reactionUtilisee(e.nom)) return `${e.nom} a déjà utilisé sa réaction ce round : IMPOSSIBLE`;
      this.utiliserReaction(e.nom);
    }
    if (/recharge/i.test(action.nom)) {
      e.recharges ||= {};
      if (e.recharges[action.nom] === false) return `${action.nom.replace(/\s*\(.*\)/, "")} n'est pas rechargé : ${e.nom} ne peut pas l'utiliser ce tour-ci`;
      e.recharges[action.nom] = false;
    }
    if (action.attaque && !legendaire && e.sortCeTour && !(m.reactions || []).includes(action) && !(m.traits || []).some(t => /magie de guerre|war magic/.test(sansAccentsC(t.nom)))) return `${e.nom} a lancé un sort avec son action ce tour : attaque IMPOSSIBLE`;
    if (action.attaque) {
      e.attaquesCeTour = (e.attaquesCeTour || 0) + 1;
      const max = (e.etats || []).some(x => /^lenteur/.test(sansAccentsC(x))) ? 1 : this.attaquesMultiples(m);
      if (e.attaquesCeTour === 1) e.parAttaque = {};
      const cleA = sansAccentsC(action.nom), limite = max > 1 ? this.limiteAttaque(m, action.nom) : Infinity;
      e.parAttaque ||= {}; e.parAttaque[cleA] = (e.parAttaque[cleA] || 0) + 1;
      if (e.attaquesCeTour <= max && e.parAttaque[cleA] > limite) {
        e.attaquesCeTour--; e.parAttaque[cleA]--;
        return `${e.nom} ne peut faire que ${limite} attaque${limite > 1 ? "s" : ""} « ${typeof Bestiaire !== "undefined" && m.source ? Bestiaire.attaqueFr(action.nom) : action.nom} » par tour : celle-ci est IMPOSSIBLE (il lui reste ses autres attaques)`;
      }
      if (e.attaquesCeTour > max) return `${e.nom} a déjà fait ${max} attaque${max > 1 ? "s" : ""} ce tour (Attaques multiples) : attaque IMPOSSIBLE${e.suiteDuTour ? ". Son tour est fini : donne [TOUR] au combattant suivant" : ""}`;
    } else if (!legendaire && !(m.reactions || []).includes(action) && (m.actions || []).includes(action)) {
      if (e.suiteDuTour && e.actionsCeTour) return `${e.nom} a déjà utilisé son action ce tour : action IMPOSSIBLE. Son tour est fini : donne [TOUR] au combattant suivant`;
      e.actionsCeTour = (e.actionsCeTour || 0) + 1;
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
    const suiteTxt = sansAccentsC(apres.slice(0, 260)).replace(/magiquement /g, "").replace(/['’]/g, " ");
    const autre = (suiteTxt.match(/^jet de sauvegarde de [a-z]+ dd \d+\s+(?:est|et se retrouve)\s+([a-z]+)/) || suiteTxt.match(/sous peine d etre\s+(charmee?|effrayee?|empoisonnee?|paralysee?|etourdie?|aveuglee?)/) || suiteTxt.match(/sous peine de tomber (inconsciente?)/) || suiteTxt.match(/et d etre (jetee? a terre)/) || [])[1] || "";
    Object.assign(etats, { inconscient: "Inconscient", inconsciente: "Inconscient" });
    const etat = Object.entries(etats).find(([k]) => etatTxt.startsWith(k))?.[1] || Object.entries(etats).find(([k]) => autre && autre.startsWith(k))?.[1] || null;
    return { carac: NOMS_CARAC_LONGS[sansAccentsC(s[1])], dd: +s[2], degats: deg ? { des: deg[2].replace(/\s/g, "").replace(/[−–]/g, "-"), type: deg[3] } : null,
      moitie: /moitie/.test(sansAccentsC(apres.slice(0, 400))), stabilise: /reduisent a 0[^.]{0,120}stabilis/.test(sansAccentsC(apres)), etat, repete: !!etat && /a la fin de chacun de ses tours/.test(sansAccentsC(apres.slice(0, 600))) };
  },
  // Jet de sauvegarde à faire lancer à un personnage (bouton 🎲 créé par l'application)
  // Bête (forme sauvage) qui touche : la cible peut tomber (loup, panthère…) ou être agrippée (crocodile, serpent constricteur…)
  effetMorsure(f, e, texte) {
    if (!f?.forme || !e || e.pv <= 0 || !texte) return "";
    const t = sansAccentsC(texte), dd = +((t.match(/sauvegarde de force dd (\d+)/) || [])[1] || 0);
    if (dd && /a terre/.test(t)) {
      const s = this.sauvegardeMonstre(e, "FOR", dd);
      if (this.immuniseEtat(e, "À terre")) return ` ; ${e.nom} ne peut pas être jeté à terre (immunité)`;
      if (!s.reussi) this.poserEtat(e, "À terre");
      return ` ; ${s.texte}${s.reussi ? "" : ` : ${e.nom} est jeté à terre`}`;
    }
    if (/agripp/.test(t) && !this.immuniseEtat(e, "Agrippé")) { this.poserEtat(e, "Agrippé"); return ` ; ${e.nom} est agrippé`; }
    return "";
  },
  jetSauvegardePJ(f, effet, source, degatsTotal) {
    const nom = NOMS_CARACS[effet.carac];
    const ligne = (f.sauvegardes || []).find(x => sansAccentsC(x).startsWith(sansAccentsC(nom)));
    const bete = beteDe(f), maitriseS = ligne ? bonusMaitrise(f.niveau || 1) : 0;
    const bonus = bete && /FOR|DEX|CON/.test(effet.carac) ? Math.max(this.bonusSauvegarde(bete, effet.carac), modificateur(bete.caracs?.[effet.carac] ?? 10) + maitriseS) : ligne ? +((ligne.match(/[+−-]\s*\d+/) || ["+0"])[0].replace(/[−\s]/g, s => s === "−" ? "-" : "")) : modificateur(f.caracs?.[effet.carac] ?? 10);
    return { perso: f.nom, nom: `Sauvegarde de ${nom} contre ${source} (DD ${effet.dd})`, expr: signe(bonus),
      effet: { ...effet, source, degatsTotal } };
  },
  // Résultat d'un jet de sauvegarde créé par l'application : dégâts (entiers ou moitié) et état
  appliquerEffet(f, j, res) {
    const e = j.effet, reussi = !res.echecAuto && res.total >= e.dd, parts = [];
    if (e.drain) {
      const t = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd}) : ${reussi ? `${f.nom} garde son maximum de PV` : this.reduireMax(f, e.drain)}`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    if (e.trappe) {
      const T = Grille.aDisposition(e.trappe.carte) ? Grille.terrain(e.trappe.carte) : null, o = T?.objets.find(x => x.id === e.trappe.id); if (reussi && o) Grille.poserTrappe(o, e.trappe.carte, "brisee");
      const t = `${reussi ? "RÉUSSI" : "RATÉ"} (DD ${e.dd}) : « ${e.trappe.nom} » ${reussi ? "cède, le passage est ouvert" : "tient bon"}`; return { bon: reussi, texte: t, pourMJ: t };
    }
    if (e.passage) {
      const s = reussi ? "" : Grille.forcerPassage(f, e.passage), t = `${reussi ? "RÉUSSI" : "RATÉ"} (DD ${e.dd}) : ${reussi ? `${f.nom} tient bon, ${e.passage.ennemi} ne passe pas` : s || `${f.nom} est bousculé`}`; return { bon: reussi, texte: t, pourMJ: t };
    }
    if (e.eteindre) {
      if (reussi) this.eteindre(ficheParNom(Partie.d.fiches || [], e.eteindre) || this.trouver(e.eteindre));
      const t = `${reussi ? "RÉUSSI" : "RATÉ"} (DD ${e.dd}) : ${e.eteindre} ${reussi ? "n'est plus en feu" : "brûle toujours"}`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    if (e.concentration) {
      if (!reussi) f.etats = (f.etats || []).filter(x => !/^concentration/i.test(x));
      const t = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd}) : ${f.nom} ${reussi ? "garde" : "perd"} sa concentration`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    // Sauvegarde répétée à la fin du tour : réussie, l'effet prend fin
    if (e.finEffet) {
      const ef = this.effets().find(x => x.id === e.finEffet);
      const t = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd}) : ${reussi ? (ef ? this.finEffet(ef, "sauvegarde réussie") : `${f.nom} est libéré`) : `${f.nom} reste ${(ef?.etat || "affecté").toLowerCase()}`}`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    if (e.cache) {
      if (reussi) { this.poserEtat(f, "Caché"); }
      return { bon: reussi, texte: reussi ? "Bien caché !" : "Repéré…", pourMJ: reussi ? `${f.nom} est CACHÉ : avantage à sa prochaine attaque, les ennemis ne savent plus où il est` : `${f.nom} ne réussit pas à se cacher` };
    }
    if (e.liberation) {
      const entrave = e.liberation === "Entravé";
      if (reussi) { if (entrave) this.degager(f); else this.oterPrise(f, this.prises(f)[0]); }
      const t = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd}) : ${f.nom} ${reussi ? (entrave ? "se dégage, il n'est plus entravé" : this.prises(f).length ? `se libère d'une prise, mais il est encore agrippé ${(this.prises(f)[0].match(/\((par [^,)]+)/i) || [])[1] || ""}` : "se libère de la prise") : entrave ? "reste entravé" : "reste agrippé"}`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    if (e.maintien) {
      const m = this.trouver(e.maintien);
      if (!reussi && m) this.oterEtat(m, "Agrippé");
      const t = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd}) : ${reussi ? `${f.nom} retient ${e.maintien}` : `${e.maintien} s'échappe de la prise de ${f.nom}`}`;
      return { bon: reussi, texte: t, pourMJ: t };
    }
    const pvAvant = f.pv;
    if (e.degatsTotal) {
      let n = reussi ? (e.moitie ? Math.floor(e.degatsTotal / 2) : 0) : e.degatsTotal;
      // Esquive totale (roublard et moine de niveau 7) : sauvegarde de Dextérité réussie = aucun dégât, ratée = la moitié
      if (e.carac === "DEX" && e.moitie && classesDeFiche(f).some(c => ["roublard", "moine"].includes(c.id) && c.niveau >= 7) && !aEtat(f.etats, "neutralise")) {
        n = reussi ? 0 : Math.floor(e.degatsTotal / 2); parts.push(`Esquive totale : ${reussi ? "aucun dégât" : "dégâts réduits de moitié"}`);
      }
      if (n) parts.push(this.degatsPJ(f, n, e.degats?.type || ""));
      // Venin d'araignée, de mille-pattes… : s'il fait tomber la cible à 0 PV, elle est stabilisée (texte du profil), pas mourante
      if (n && e.stabilise && (pvAvant ?? 0) > 0 && f.pv === 0) {
        f.etats = [...new Set([...(f.etats || []).filter(x => !/^mort$/i.test(x)), "Inconscient", "Stable"])]; delete f.jetsMort; delete f.causeMort;
        parts.push(`${f.nom} est stabilisé : ce venin paralyse sans tuer, pas de jet contre la mort`);
      }
    }
    // Piège qui fait tomber (plancher pourri, balcon) : le pion passe à l'étage du dessous
    if (!reussi && e.chute && typeof Grille !== "undefined") { const t = Grille.tomber(f.nom, e.chute); if (t) parts.push(t); }
    if (!reussi && e.etat) {
      this.poserEtat(f, e.etat); parts.push(`${f.nom} est ${e.etat.replace(/\s*\(.*\)/, "").toLowerCase()}`);
      // (inconscient, paralysé… : la concentration tombe tout de suite, et la table le voit)
      const perdue = (f.etats || []).find(x => /^concentration/i.test(x));
      if (perdue && ["paralyse", "etourdi", "inconscient", "petrifie", "neutralise"].some(k => aEtat([e.etat], k))) { f.etats = f.etats.filter(x => x !== perdue); parts.push(`${f.nom} perd sa concentration sur ${perdue.replace(/^concentration\s*:\s*/i, "")}`); }
      // Sort ou poison qui dure : suivi (concentration du lanceur, sauvegarde à la fin de chaque tour)
      if (e.sort || e.repete) {
        this.ajouterEffet({ cible: f.nom, etat: e.etat, lanceur: e.lanceur, sort: e.sort, conc: !!e.conc, ...(e.repete ? { sauv: { carac: e.carac, dd: e.dd } } : {}) });
        if (e.repete) parts.push(`il retentera sa sauvegarde à la fin de chacun de ses tours`);
      }
    }
    if (!reussi && e.pousse) parts.push(`${f.nom} est repoussé de 1,5 m par ${e.pousse}${Grille.pousser(f.nom, e.pousse) ? " (son pion est déjà déplacé)" : " (quelque chose le bloque : il ne bouge pas)"}`);
    const bilan = `${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${e.dd})${parts.length ? " : " + parts.join(" ; ") : reussi ? " : aucun effet" : ""}`;
    return { bon: reussi, texte: bilan, pourMJ: bilan, degatsSubis: Math.max(0, (pvAvant ?? 0) - (f.pv ?? 0)) };
  },
  // Sorts d'un monstre, lus dans son profil : à volonté, N/jour, ou emplacements par niveau (SRD)
  sortsDe(m) {
    if (m._sorts) return m._sorts;
    const res = { sorts: [], emplacements: {} };
    const textes = [...(m.traits || []), ...(m.actions || []), ...(m.bonus || [])].filter(x => /sort|spell|incant/i.test(sansAccentsC(x.nom || ""))).map(x => x.texte || "");
    const re = /(sorts mineurs \([aà] volont[eé]\)|[aàÀ] volont[eé]|at will|(\d+)\s*(?:er|re|e|ème|eme)? niveau \((\d+) emplacements?\)|(\d+)\s*\/\s*(?:day|jour)(?: each| chacun)?)\s*:\s*/gi;
    // DD des sauvegardes et bonus d'attaque des sorts : « DD 13 », « spell save DC 13 », « +5 au toucher », « +5 to hit »
    const tout = textes.join(" ");
    res.dd = +((tout.match(/\b(?:DD|DC)\b[^\d.]{0,40}?(\d+)/) || [])[1] || 0) || null;
    res.attaque = +(((tout.match(/([+-]\s*\d+)\s*(?:au toucher|pour toucher|to hit)/i) || [])[1] || "").replace(/\s/g, "")) || null;
    for (const brut of textes) {
      const t = brut.normalize("NFC");
      const marques = [...t.matchAll(re)];
      marques.forEach((mk, i) => {
        const fin = i + 1 < marques.length ? marques[i + 1].index : t.length;
        const type = mk[3] ? "emplacement" : mk[4] ? "jour" : "volonte";
        if (mk[3]) res.emplacements[+mk[2]] = +mk[3];
        for (let n of t.slice(mk.index + mk[0].length, fin).split(/,|;| and (?!good)| et (?!du bien|de l'eau|d'eau|le bien)/)) {
          n = n.replace(/\([^)]*\)|\*/g, "").replace(/\.\s*$/, "").trim();
          if (n && n.length < 45 && !/^(the|le|la|les)\s/i.test(n)) res.sorts.push({ nom: n, type, niveau: mk[2] ? +mk[2] : null, n: mk[4] ? +mk[4] : null });
        }
      });
    }
    m._sorts = res;
    return res;
  },
  // [CAPACITE] Prêtresse sahuagin | Hold Person | Varga [/CAPACITE] : sort du monstre, compté (N/jour, emplacements)
  sortMonstre(e, m, nomSort, ciblesTxt) {
    const r = this.sortMonstreCompte(e, m, nomSort);
    if (!r || !r.lance) return r;
    return this.effetSortMonstre(e, m, r, ciblesTxt);
  },
  sortMonstreCompte(e, m, nomSort) {
    const S = this.sortsDe(m);
    if (!S.sorts.length) return null;
    const fr = n => typeof Bestiaire !== "undefined" && Bestiaire.sortFr ? Bestiaire.sortFr(n) : n;
    const cle = x => sansAccentsC(x).replace(/[^a-z ]/g, "").trim(), v = cle(nomSort), vFr = cle(fr(nomSort));
    if (!v) return null;
    // Nom anglais demandé (« Magic Missile ») pour une liste en français (profil du SRD) : on compare aussi la traduction
    const s = S.sorts.find(x => cle(x.nom) === v || cle(fr(x.nom)) === v || cle(x.nom) === vFr || cle(fr(x.nom)) === vFr)
      || S.sorts.find(x => cle(x.nom).includes(v) || v.includes(cle(x.nom)) || cle(fr(x.nom)).includes(v) || v.includes(cle(fr(x.nom))));
    if (!s) return { texte: `${e.nom} ne connaît pas le sort « ${nomSort} » (ses sorts : ${S.sorts.map(x => fr(x.nom)).join(", ")}) : choisis-en un de sa liste.` };
    const nomA = fr(s.nom).charAt(0).toUpperCase() + fr(s.nom).slice(1);
    if (s.type === "jour") {
      e.sortsJour ||= {};
      const deja = e.sortsJour[s.nom] || 0;
      if (deja >= s.n) return { texte: `${e.nom} a déjà lancé ${nomA} ${s.n} fois aujourd'hui (${s.n}/jour) : sort IMPOSSIBLE.` };
      e.sortsJour[s.nom] = deja + 1;
      return { lance: s, niv: s.niveau, nomA, texte: `${e.nom} lance ${nomA} (${s.n - deja - 1}/${s.n} restant aujourd'hui)` };
    }
    if (s.type === "emplacement" && s.niveau > 0) {
      e.emplacements ||= { ...S.emplacements };
      const dispo = Object.keys(e.emplacements).map(Number).filter(n => n >= s.niveau && e.emplacements[n] > 0).sort((a, b) => a - b);
      if (!dispo.length) return { texte: `${e.nom} n'a plus d'emplacement de niveau ${s.niveau} ou plus : ${nomA} est IMPOSSIBLE.` };
      e.emplacements[dispo[0]]--;
      return { lance: s, niv: dispo[0], nomA, texte: `${e.nom} lance ${nomA} (emplacement de niveau ${dispo[0]}, il lui en reste ${e.emplacements[dispo[0]]} de ce niveau)` };
    }
    return { lance: s, niv: s.niveau, nomA, texte: `${e.nom} lance ${nomA} (à volonté)` };
  },
  // Effet du sort d'un monstre, d'après le SRD : sauvegardes des personnages (boutons 🎲), attaque de sort, concentration
  effetSortMonstre(e, m, r, ciblesTxt) {
    const S = this.sortsDe(m), srd = this.sort(r.nomA) || this.sort(r.lance.nom);
    const lignes = [r.texte], jets = [];
    const cibles = (ciblesTxt || "").split(/[,&;]| et /).map(x => ficheParNom(Partie.d.fiches || [], x.trim())).filter(Boolean);
    if (!srd) return { texte: lignes.concat("sort hors du SRD : applique son effet toi-même selon le profil ([JS], [DEGATS], [ETAT])").join(" ; ") + ".", jets };
    // Concentration : un seul sort à la fois ; ses effets s'arrêtent si elle est rompue
    if (srd.concentration) {
      if (e.concentration && e.concentration.sort !== srd.nom) lignes.push(`${e.concentration.nom} prend fin (un seul sort de concentration à la fois)`);
      e.concentration = { sort: srd.nom, nom: srd.nom.toLowerCase() };
      lignes.push(`${e.nom} se concentre sur ${srd.nom.toLowerCase()}`);
    }
    const part = this.sortParticulierMonstre(e, srd, r, cibles, ciblesTxt, S);
    if (part) return { texte: lignes.concat(part).join(" ; ") + ".", jets };
    // La zone du sort est vérifiée sur la carte : tous ceux qui sont dedans, et seulement eux (compagnons du monstre compris)
    let compagnons = [], centreM = null;
    if (srd.sauvegarde && cibles.length) {
      const z = this.placerZone(e, srd, cibles.map(f => f.nom));
      if (z) { centreM = z.centre; compagnons = z.cibles.map(n => this.trouver(n)).filter(x => x && x.pv > 0); cibles.splice(0, cibles.length, ...z.cibles.map(n => ficheParNom(Partie.d.fiches || [], n)).filter(Boolean)); if (z.note) lignes.push(z.note.trim().replace(/^\(|\)$/g, "").replace(/\) \(/g, " ; ")); }
    }
    const des = srd.degats && !/supplementaire/.test(sansAccentsC(srd.degats.type || "")) ? this.desDuSort(srd, r.niv || srd.niveau, { niveau: Math.max(1, Math.round(parseFloat(m.fp) || 1)) }) : null;
    // Zone qui reste en place (Esprits gardiens d'un prêtre, Rayon de lune d'un druide) : suivie comme celles des personnages
    if (srd.sauvegarde && S.dd && des) { const z = this.ouvrirZone(e, srd, r.niv || srd.niveau, cibles.map(f => f.nom), des, { dd: S.dd }, centreM); if (z) { lignes.push(z); if (/^esprits gardiens$/.test(sansAccentsC(srd.nom))) return { texte: lignes.join(" ; "), jets }; } }
    if (srd.sauvegarde && S.dd) {
      const carac = NOMS_CARAC_LONGS[sansAccentsC(srd.sauvegarde)], total = des ? lancerJetMJ({ nom: "dégâts", expr: des }).total : 0, etat = this.etatDuSort(srd), repete = !!etat && this.repeteDuSort(srd);
      lignes.push(`sauvegarde de ${srd.sauvegarde} DD ${S.dd}${des ? ` ; ${total} dégâts ${srd.degats.type} (${des})${srd.moitie ? ", la moitié en cas de réussite" : ""}` : ""}${etat ? ` ; en cas d'échec : ${etat.toLowerCase()}${repete ? " (nouvelle sauvegarde à la fin de chacun de ses tours)" : ""}` : ""}`);
      for (const x of compagnons) {
        const s = this.sauvegardeMonstre(x, carac, S.dd, true), n = s.reussi ? (srd.moitie ? Math.floor(total / 2) : 0) : total;
        lignes.push(`${s.texte}${n ? ` ; ${this.degats(x.nom, n, srd.degats.type, true).texte}` : ""}`);
        if (!s.reussi && etat && x.pv > 0 && !this.immuniseEtat(x, etat)) { this.poserEtat(x, etat); this.ajouterEffet({ cible: x.nom, etat, lanceur: e.nom, sort: srd.nom, conc: !!srd.concentration }); lignes.push(`${x.nom} est ${etat.toLowerCase()}`); }
      }
      if (cibles.length && (r.niv || 0) > 0) this.noterCoup({ sort: srd.nom, sauv: true, niv: r.niv, attaquant: e.nom, cible: "", arme: srd.nom, avant: "{}" });
      cibles.forEach(f => jets.push(this.jetSauvegardePJ(f, { carac, dd: S.dd, degats: des ? { type: srd.degats.type } : null, moitie: !!srd.moitie, etat, sort: srd.nom, lanceur: e.nom, conc: !!srd.concentration, repete }, srd.nom, total)));
      if (cibles.length) lignes.push(`${cibles.map(f => f.nom).join(", ")} ${cibles.length > 1 ? "doivent lancer leur" : "doit lancer sa"} sauvegarde (bouton 🎲 créé par l'application)`);
      else lignes.push(`indique les cibles en 3e champ de [CAPACITE] pour que l'application crée leurs sauvegardes`);
      if (!etat && !des) lignes.push(`autre effet à appliquer selon le sort : ${srd.texte.slice(0, 220)}…`);
    } else if (srd.attaque && S.attaque != null) {
      for (const f of cibles) {
        const t = 1 + Math.floor(Math.random() * 20), total = t + S.attaque, ca = caDepuisFiche(f) ?? f.ca, touche = t === 20 || (t !== 1 && total >= ca);
        const im = this.imageMiroir(f, e);
        if (im?.vise) {
          const ca2 = 10 + modificateur(f.caracs?.DEX ?? 10), t2 = t === 20 || (t !== 1 && total >= ca2); if (t2) this.majImages(f, im.n - 1);
          lignes.push(`attaque de sort contre ${f.nom} : ${im.texte}, un DOUBLE est visé : ${total} contre CA ${ca2} → ${t2 ? `le double est détruit, il en reste ${im.n - 1}` : "raté"} ; ${f.nom} n'est pas touché`); continue;
        }
        let l = `attaque de sort contre ${f.nom} : ${t} ${signe(S.attaque)} = ${total} contre CA ${ca} → ${t === 20 ? "COUP CRITIQUE" : touche ? "TOUCHÉ" : "RATÉ"}`;
        // (Bouclier, Esquive instinctive ou Contresort restent possibles contre une attaque de sort)
        const avantCoup = JSON.stringify(f);
        if (touche && !des) this.noterCoup({ sort: srd.nom, niv: r.niv || 0, attaquant: e.nom, cible: f.nom, arme: srd.nom, naturel: t, total, ca, critique: t === 20, apres: 0, distance: true, avant: avantCoup });
        if (touche && des) { const n = lancerJetMJ({ nom: "dégâts", expr: des }, t === 20).total; this.noterCoup({ sort: srd.nom, niv: r.niv || 0, attaquant: e.nom, cible: f.nom, arme: srd.nom, naturel: t, total, ca, critique: t === 20, apres: this.reductionPJ(f, n, srd.degats.type), distance: true, avant: avantCoup }); l += ` : ${n} dégâts ${srd.degats.type} → ${this.degatsPJ(f, this.reductionPJ(f, n, srd.degats.type), "", t === 20)}`; const jc = this.jetConcentration(f, n); if (jc) jets.push(jc); }
        lignes.push(l);
      }
      if (!cibles.length) lignes.push(`indique la cible en 3e champ de [CAPACITE] pour que l'application lance l'attaque`);
    } else lignes.push(`effet selon le SRD : ${srd.texte.slice(0, 260)}${srd.texte.length > 260 ? "…" : ""}`);
    return { texte: lignes.join(" ; ") + ".", jets };
  },
  // Sorts de monstre sans sauvegarde ni attaque, appliqués par l'application (avant : « effet selon le SRD », laissé au MJ)
  sortParticulierMonstre(e, srd, r, cibles, ciblesTxt, S) {
    const n = sansAccentsC(srd.nom), niv = r.niv || srd.niveau, amis = (ciblesTxt || "").split(/[,&;]| et /).map(x => this.trouver(x.trim())).filter(x => x && x.pv > 0);
    if (/^projectile magique$/.test(n)) {
      if (!cibles.length) return ["indique la cible en 3e champ de [CAPACITE]"];
      const nb = 3 + Math.max(0, niv - 1), touches = new Map();
      for (let k = 0; k < nb; k++) { const f = cibles[k % cibles.length], x = touches.get(f) || { n: 0, d: 0 }; x.n++; x.d += lancerJetMJ({ nom: "dégâts", expr: "1d4+1" }).total; touches.set(f, x); }
      return [`${nb} projectiles qui touchent toujours`, ...[...touches].map(([f, x]) => {
        this.noterCoup({ sort: srd.nom, projectile: true, niv, attaquant: e.nom, cible: f.nom, arme: srd.nom, naturel: 0, total: null, ca: null, critique: false, apres: this.reductionPJ(f, x.d, "force"), distance: true, avant: JSON.stringify(f) });
        return `${f.nom} : ${x.n} projectile${x.n > 1 ? "s" : ""}, ${x.d} dégâts de force → ${this.degatsPJ(f, this.reductionPJ(f, x.d, "force"))}`;
      })];
    }
    if (/^bouclier$/.test(n)) {
      this.poserEtat(e, "CA +5 : Bouclier"); this.ajouterEffet({ cible: e.nom, etat: "CA +5 : Bouclier", lanceur: e.nom, sort: srd.nom, fin: { quand: "debut", de: e.nom } });
      return [`CA ${this.caDe(e)} jusqu'au début de son prochain tour (réaction dépensée)`];
    }
    if (/^armure du mage$/.test(n)) { const q = amis[0] || e; this.poserEtat(q, "Armure du mage"); return [`CA de ${q.nom} : ${this.caDe(q)}`]; }
    if (/^invisibilite/.test(n)) {
      const q = amis[0] || e; this.poserEtat(q, "Invisible"); this.ajouterEffet({ cible: q.nom, etat: "Invisible", lanceur: e.nom, sort: srd.nom, conc: true });
      return [`${q.nom} devient invisible (attaques contre lui avec désavantage, les siennes avec avantage)`];
    }
    const pose = (q, etat, x = {}) => { this.poserEtat(q, etat); this.ajouterEffet({ cible: q.nom, etat, lanceur: e.nom, sort: srd.nom, conc: !!srd.concentration, ...x }); };
    if (/^bouclier de la foi$/.test(n)) { const q = amis[0] || e; pose(q, "CA +2 : Bouclier de la foi"); return [`CA de ${q.nom} : ${this.caDe(q)}`]; }
    if (/^peau d.ecorce$/.test(n)) { const q = amis[0] || e; pose(q, "Peau d'écorce"); return [`CA de ${q.nom} : ${this.caDe(q)} (16 au minimum)`]; }
    if (/^flou$/.test(n)) { pose(e, "Flou"); return [`désavantage aux attaques contre ${e.nom}`]; }
    if (/^image miroir$/.test(n)) { this.majImages(e, 3); return [`3 doubles de ${e.nom} : l'application vérifie à chaque coup si un double est touché à sa place`]; }
    if (/^sommeil$/.test(n)) {
      let reste = lancerJetMJ({ nom: "sommeil", expr: `${5 + 2 * Math.max(0, niv - 1)}d8` }).total; const total = reste, pris = [];
      for (const f of (cibles.length ? cibles : [...(Partie.d.fiches || [])]).filter(f => f.pv > 0 && !aEtat(f.etats, "inconscient")).sort((a, b) => a.pv - b.pv)) {
        if (/\b(elfe|demi-elfe)\b/.test(sansAccentsC(f.race || f.peuple || ""))) continue;   // ascendance féerique : pas de sommeil magique
        if (f.pv > reste) break; reste -= f.pv; pose(f, "Inconscient (sommeil magique)", { reveilDegats: true, finRound: (Partie.d.round || 0) + 10 }); pris.push(f.nom);
      }
      return [`${total} points de vie de créatures (en commençant par celles qui en ont le moins)`, pris.length ? `${pris.join(", ")} s'endort${pris.length > 1 ? "ent" : ""} : réveil si blessé, ou si un allié le secoue (une action)` : "personne ne s'endort"];
    }
    if (/^mot de pouvoir etourdissant$/.test(n)) { const f = cibles[0]; if (!f) return ["indique la cible en 3e champ de [CAPACITE]"]; if (f.pv > 150) return [`${f.nom} a plus de 150 PV : aucun effet`]; pose(f, "Étourdi", { sauv: { carac: "CON", dd: S.dd } }); return [`${f.nom} est étourdi (sauvegarde de Constitution DD ${S.dd} à la fin de chacun de ses tours)`]; }
    if (srd.soins?.des) {
      const q = amis[0] || e, tot = lancerJetMJ({ nom: "soins", expr: srd.soins.des }).total + (srd.soins.mod ? Math.max(0, ...["INT", "SAG", "CHA"].map(c => modificateur((this.modele(e.modele) || {}).caracs?.[c] ?? 10))) : 0), av = q.pv;
      q.pv = Math.min(q.pvMax, q.pv + tot); return [`${q.nom} récupère ${q.pv - av} PV → ${q.pv}/${q.pvMax} PV`];
    }
    return null;
  },
  // Réaction d'un ennemi qui connaît un sort : réaction libre, emplacement dispo, en état d'agir
  peutReagirSort(e, nom, min = 1) {
    if (!e || e.pv <= 0 || this.reactionUtilisee(e.nom) || (e.etats || []).some(x => /inconscient|paralys|etourdi|neutralis|petrifi|endormi|charme|surpris/i.test(sansAccentsC(x)))) return 0;
    const S = this.sortsDe(this.modele(e.modele) || {}), s = S.sorts.find(x => sansAccentsC(typeof Bestiaire !== "undefined" && Bestiaire.sortFr ? Bestiaire.sortFr(x.nom) : x.nom) === nom);
    if (!s || s.type !== "emplacement") return 0;
    const E = e.emplacements || S.emplacements; return Object.keys(E).map(Number).filter(n => n >= min && E[n] > 0).sort((a, b) => a - b)[0] || 0;
  },
  // Un mage touché de justesse lance Bouclier (réaction, un emplacement) : l'attaque rate
  bouclierEnnemi(e, total) {
    const ca = this.caDe(e); if (total < ca || total >= ca + 5 || (e.etats || []).some(x => /^ca \+5/.test(sansAccentsC(x)))) return "";
    if (!this.peutReagirSort(e, "bouclier")) return "";
    const r = this.sortMonstre(e, this.modele(e.modele) || {}, "Bouclier", ""); this.utiliserReaction(e.nom);
    return `RÉACTION de ${e.nom} : ${r.texte.replace(/\.$/, "")} : l'attaque (${total}) rate`;
  },
  // Contresort d'un ennemi (18 m, il voit le lanceur) contre un sort de niveau 3 ou plus. Rend le texte, et si le sort est annulé.
  contresortEnnemi(f, s, niv) {
    if (!s || niv < 3 || /^contresort$/.test(sansAccentsC(s.nom))) return null;
    for (const e of this.vivants()) {
      const n = this.peutReagirSort(e, "contresort", 3); if (!n) continue;
      const d = Grille.entre(e.nom, f.nom); if ((d != null && d > 18) || Grille.ligneDeVue(e.nom, f.nom)?.vue === false) continue;
      e.emplacements ||= { ...this.sortsDe(this.modele(e.modele) || {}).emplacements }; e.emplacements[n]--; this.utiliserReaction(e.nom);
      let jet = "", ok = n >= niv;
      if (!ok) { const m = this.modele(e.modele) || {}, b = Math.max(0, ...["INT", "SAG", "CHA"].map(c => modificateur(m.caracs?.[c] ?? 10))), t = 1 + Math.floor(Math.random() * 20); ok = t + b >= 10 + niv; jet = ` (test ${t} ${signe(b)} = ${t + b} contre DD ${10 + niv})`; }
      return { annule: ok, texte: `RÉACTION de ${e.nom} : Contresort (emplacement de niveau ${n})${jet} → ${ok ? `${s.nom} est ANNULÉ, aucun effet` : `ÉCHEC, ${s.nom} passe quand même`}` };
    }
    return null;
  },
  // Classe d'armure d'un ennemi, avec ses sorts de protection en cours
  caDe(e) {
    const a = (x) => (e.etats || []).some(y => sansAccentsC(y).startsWith(x)), m = this.modele(e.modele) || {};
    return Math.max(e.ca, a("armure du mage") ? +((m.caDetail || "").match(/(\d+) avec armure/) || [])[1] || 13 + modificateur(m.caracs?.DEX ?? 10) : 0, a("peau d ecorce") || a("peau d'ecorce") ? 16 : 0) + (a("ca +5") ? 5 : 0) + (a("ca +2") ? 2 : 0) - (a("lenteur") ? 2 : 0);
  },
  // [BOUSCULER] Gobelin 1 | Varga | à terre [/BOUSCULER] ou [BOUSCULER] Varga | Gobelin 1 | repousser [/BOUSCULER]
  // Athlétisme de l'attaquant contre Athlétisme ou Acrobaties de la cible (au choix de la cible) ; égalité : rien ne se passe
  bousculer(texte) {
    const [qui, cible, mode] = texte.split("|").map(x => (x || "").trim());
    const pjB = ficheParNom(Partie.d.fiches || [], qui || ""), cB = this.trouver(cible || "");
    if (pjB && cB && !/repouss/.test(sansAccentsC(mode)) && this.immuniseEtat(cB, "À terre")) return { texte: `${cB.nom} ne peut pas être jeté à terre (immunité). ${pjB.nom} garde son attaque : il peut le repousser ou faire autre chose.` };
    if (pjB && !this.utiliserAttaque(pjB.nom)) return { texte: `${pjB.nom} a déjà utilisé son action ce tour : bousculer est IMPOSSIBLE.` };
    const aTerre = !/repouss/.test(sansAccentsC(mode)), effetTxt = aTerre ? "jeté à terre" : "repoussé de 1,5 m";
    const d20 = () => 1 + Math.floor(Math.random() * 20);
    const bonusM = (m, comps, carac) => {
      const t = sansAccentsC(m.competences || "");
      let best = modificateur(m.caracs?.[carac] ?? 10);
      for (const c of comps) { const x = t.match(new RegExp(c + "\\s*([+-]\\s*\\d+)")); if (x) best = Math.max(best, +x[1].replace(/\s/g, "")); }
      return best;
    };
    const bonusPJ = (f, comp, carac) => { const l = (f.competences || []).find(x => sansAccentsC(x).startsWith(comp)); return l ? +((l.match(/[+-]\s*\d+/) || ["+0"])[0].replace(/\s/g, "")) : modificateur(f.caracs?.[carac] ?? 10); };
    const e = this.trouver(qui), fCible = ficheParNom(Partie.d.fiches || [], cible || "");
    if (e && fCible) {
      if (e.pv <= 0) return { texte: `${e.nom} est hors de combat.` };
      const m = this.modele(e.modele) || {}, b = bonusM(m, ["athletisme", "athletics"], "FOR"), r = d20(), total = r + b;
      const def = Math.max(bonusPJ(fCible, "athletisme", "FOR"), bonusPJ(fCible, "acrobaties", "DEX"));
      return { texte: `${e.nom} tente de bousculer ${fCible.nom} (${effetTxt}) : Athlétisme ${r} ${signe(b)} = ${total}. ${fCible.nom} résiste avec Athlétisme ou Acrobaties (DD ${total}).`,
        jets: [{ perso: fCible.nom, nom: `Athlétisme ou Acrobaties contre la bousculade de ${e.nom} (DD ${total})`, expr: signe(def),
          effet: { dd: total, carac: "FOR", source: `bousculade de ${e.nom}`, ...(aTerre ? { etat: "À terre" } : { pousse: e.nom }) } }] };
    }
    const fQui = ficheParNom(Partie.d.fiches || [], qui || ""), eCible = this.trouver(cible);
    if (fQui && eCible) {
      if (eCible.pv <= 0) return { texte: `${eCible.nom} est déjà hors de combat.` };
      const m = this.modele(eCible.modele) || {};
      const b = Math.max(bonusM(m, ["athletisme", "athletics"], "FOR"), bonusM(m, ["acrobaties", "acrobatics"], "DEX")), r = d20(), total = r + b;
      return { texte: `${fQui.nom} tente de bousculer ${eCible.nom} (${effetTxt}) : ${eCible.nom} résiste avec ${r} ${signe(b)} = ${total}. ${fQui.nom} doit faire plus (DD ${total + 1}).`,
        jets: [{ perso: fQui.nom, nom: `Athlétisme pour bousculer ${eCible.nom} (DD ${total + 1})`, expr: signe(bonusPJ(fQui, "athletisme", "FOR")),
          bousculade: { cible: eCible.nom, aTerre, dd: total + 1 } }] };
    }
    return { texte: `Bousculade ignorée : « ${qui} » et « ${cible} » doivent être un personnage et un ennemi en jeu.` };
  },
  // [CAPACITE] Dragon rouge adulte | Souffle de feu | Varga, Lorien [/CAPACITE]
  capacite(texte) {
    const [qui, nomCap, ciblesTxt, mode] = texte.split("|").map(x => (x || "").trim());
    const e = this.trouver(qui);
    if (!e) return { texte: `${qui} n'est pas dans la liste des ennemis : capacité ignorée.` };
    if (e.pv <= 0) return { texte: `${e.nom} est hors de combat.` };
    const m = this.modele(e.modele) || {};
    const toutes = [...(m.actions || []), ...(m.traits || []), ...(m.reactions || []), ...(m.legendaires || [])];
    const fr = x => typeof Bestiaire !== "undefined" && x.nom ? sansAccentsC(Bestiaire.attaqueFr(x.nom)).replace(/\s*\(.*\)/, "") : "";
    const nc = sansAccentsC(nomCap);
    const a = toutes.find(x => sansAccentsC(x.nom) === nc || (fr(x) && fr(x) === nc)) || toutes.find(x => x.nom && (sansAccentsC(x.nom).includes(nc) || nc.includes(sansAccentsC(x.nom).replace(/\s*\(.*\)/, "")) || (fr(x) && (fr(x).includes(nc) || nc.includes(fr(x))))));
    const nomAff = x => (typeof Bestiaire !== "undefined" ? Bestiaire.attaqueFr(x) : x).replace(/\s*\(.*\)/, "");
    // Sort du monstre (« Hold Person », « Incantation : Boule de feu ») : compté à part
    if (!a || /^(spellcasting|incantation|sorts?|sorts innes)$/.test(sansAccentsC(a.nom).replace(/\s*\(.*\)/, ""))) {
      const nomS = nomCap.replace(/^(spellcasting|incantation|sorts?( innés)?)\s*[:\-–]\s*/i, "");
      // Temps d'incantation : action, action bonus (Foulée brumeuse, Arme spirituelle…) ou réaction (Bouclier). Vérifié AVANT de dépenser l'emplacement.
      const connu = this.sortsDe(m).sorts.length ? this.sort(nomS) : null, tps = sansAccentsC(connu?.temps || ""), reac = /reaction/.test(tps), bonusS = /action bonus/.test(tps);
      if (reac && this.reactionUtilisee(e.nom)) return { texte: `${e.nom} a déjà utilisé sa réaction ce round : ${connu.nom} est IMPOSSIBLE.` };
      const lignes = this.sortsDe(m).sorts.length && !reac ? this.debutTour(e, false) : [];
      if (this.sortsDe(m).sorts.length && !reac) {
        if (!/legendaire/.test(sansAccentsC(mode)) && (bonusS ? e.bonusCeTour : e.actionsCeTour || e.attaquesCeTour)) return { texte: `${e.nom} a déjà utilisé son action${bonusS ? " bonus" : ""} ce tour : sort IMPOSSIBLE. Son tour est fini : donne [TOUR] au combattant suivant` };
        if (connu && (bonusS ? e.sortNiveauCeTour : e.bonusCeTour === "sort" && connu.niveau > 0)) return { texte: `${e.nom} a déjà lancé un sort ce tour : avec un sort en action bonus, l'autre sort doit être un sort mineur. ${connu.nom} est IMPOSSIBLE.` };
      }
      const sp = this.sortMonstre(e, m, nomS, ciblesTxt);
      if (sp) {
        if (/IMPOSSIBLE|ne connaît pas/.test(sp.texte)) return { texte: [...lignes, sp.texte].join(" ; ") };
        if (reac) this.utiliserReaction(e.nom); else if (bonusS) e.bonusCeTour = "sort"; else { e.actionsCeTour = (e.actionsCeTour || 0) + 1; e.sortCeTour = 1; if (connu?.niveau > 0) e.sortNiveauCeTour = 1; }
        return { texte: [...lignes, sp.texte].join(" ; "), jets: sp.jets || [] }; }
    }
    if (!a) return { texte: `${e.nom} n'a pas de capacité « ${nomCap} » (capacités : ${toutes.map(x => x.nom).filter(Boolean).join(", ")}).` };
    const legendaire = /legendaire/.test(sansAccentsC(mode)) || (m.legendaires || []).includes(a);
    const reaction = (m.reactions || []).includes(a);
    const lignes = reaction ? [] : this.debutTour(e, legendaire);
    const refus = this.autoriser(e, a, legendaire);
    if (refus) return { texte: [...lignes, refus].join(" ; ") };
    const effet = this.effetSauvegarde(a.texte);
    const jets = [];
    let detail = `${e.nom} utilise ${nomAff(a.nom)}`;
    if (effet) {
      const total = effet.degats ? lancerJetMJ({ nom: "dégâts", expr: effet.degats.des }).total : 0;
      if (effet.degats) detail += ` : ${total} dégâts ${effet.degats.type} (${effet.degats.des}) en cas d'échec${effet.moitie ? ", la moitié en cas de réussite" : ""}`;
      detail += ` — sauvegarde de ${NOMS_CARACS[effet.carac]} DD ${effet.dd}`;
      const cibles = (ciblesTxt || "").split(/[,&]| et /).map(x => ficheParNom(Partie.d.fiches || [], x.trim())).filter(Boolean);
      cibles.forEach(f => jets.push(this.jetSauvegardePJ(f, effet, nomAff(a.nom), total)));
      if (cibles.length) detail += ` : ${cibles.map(f => f.nom).join(", ")} ${cibles.length > 1 ? "doivent lancer leur" : "doit lancer sa"} sauvegarde`;
    }
    return { texte: [...lignes, detail + "."].join(" ; "), jets };
  },
});

// Source d'un profil (« GoS p. 241 » du bestiaire, ou « Ghosts of Saltmarsh » d'un livre) = livre joué ?
const CODES_LIVRES = { "dragon of icespire peak": "dip", "spelljammer academy": "sja" };
function memeSource(source, livre) {
  const s = sansAccentsC(source || ""), l = sansAccentsC(livre).replace(/^the /, "");
  if (!s) return false;
  if (s === l || s.startsWith(l)) return true;
  const code = CODES_LIVRES[l] || l.split(/\s+/).map(m => m[0]).join("");
  return s === code || s.startsWith(code + " ");
}
const ETATS_2024 = { poisoned: "Empoisonné", prone: "À terre", restrained: "Entravé", blinded: "Aveuglé", frightened: "Effrayé", charmed: "Charmé",
  stunned: "Étourdi", incapacitated: "Neutralisé", deafened: "Assourdi", paralyzed: "Paralysé", petrified: "Pétrifié" };
// Attaque d'un monstre : états, attaques multiples, actions légendaires, effets à sauvegarde
const attaqueSimple = Combat.attaque.bind(Combat);
Combat.attaque = function (texte) {
  const [qui, arme, cible, mode] = texte.split("|").map(x => (x || "").trim());
  const e = this.trouver(qui);
  if (!e || e.pv <= 0) return attaqueSimple(texte);
  const m = this.modele(e.modele) || {};
  const actions = [...(m.actions || []), ...(m.reactions || []), ...(m.legendaires || [])].filter(a => a.attaque);
  // Nom anglais du profil ou nom français affiché (« Dague » pour Dagger), comme dans l'attaque simple
  const fr = x => typeof Bestiaire !== "undefined" ? sansAccentsC(Bestiaire.attaqueFr(x.nom)) : "", ar = sansAccentsC(arme);
  const a = actions.find(x => sansAccentsC(x.nom) === ar || fr(x) === ar)
    || actions.find(x => sansAccentsC(x.nom).includes(ar) || ar.includes(sansAccentsC(x.nom)) || (fr(x) && (fr(x).includes(ar) || ar.includes(fr(x)))));
  // « [ATTAQUE] Mage | Trait de feu | Aelar » : c'est un de ses sorts, pas une arme (le tour du mage était perdu)
  if (!a && arme && this.sortsDe(m).sorts.length) { const sp = this.capacite(`${e.nom} | ${arme} | ${cible}`); if (!/ne connaît pas le sort|n'a pas de capacité/.test(sp.texte)) return { ...sp, touche: false }; }
  if (!a) return attaqueSimple(texte);
  const legendaire = /legendaire/.test(sansAccentsC(mode)) || (m.legendaires || []).includes(a);
  const f = ficheParNom(Partie.d.fiches || [], cible || "");
  // Personnage tombé à 0 PV : les ennemis ne l'achèvent pas (chaque coup compterait pour deux échecs contre la mort)
  if (f && (f.pv ?? 1) <= 0) return { texte: `${f.nom} est à terre, inconscient : ${e.nom} ne l'achève pas (attaque retenue)` };
  // Attaque d'opportunité : sa réaction, pas son tour
  const reaction = /reaction|opportunit|^action bonus$/.test(sansAccentsC(mode));
  const lignes = reaction ? [] : this.debutTour(e, legendaire);
  if (reaction) {
    const neutre = this.autoriser(e, { nom: a.nom }, false);
    if (neutre) return { texte: neutre };
  }
  if (e.pv <= 0) return { texte: [...lignes, `${e.nom} est tombé avant d'attaquer`].join(" ; ") };
  const refus = reaction ? null : this.autoriser(e, a, legendaire);
  if (refus) return { texte: [...lignes, refus].join(" ; ") };
  const distance = /a distance/.test(sansAccentsC(a.attaque.type)) && !/corps a corps/.test(sansAccentsC(a.attaque.type));
  const mods = this.modificateursAttaque(e, f, distance, `${a.nom} ${fr(a)}`);
  const avMJ = /desavantage/.test(sansAccentsC(mode)) ? -1 : /avantage/.test(sansAccentsC(mode)) ? 1 : 0;
  const sources = [avMJ, mods.av].filter(Boolean);
  const av = sources.includes(1) && sources.includes(-1) ? 0 : (sources[0] || 0);
  this.acteur = e.nom;
  const r = attaqueSimple(`${e.nom} | ${a.nom} | ${cible} | ${av > 0 ? "avantage" : av < 0 ? "désavantage" : ""} | ${mods.critAuto ? "critique-auto" : ""}`);
  this.acteur = null;
  const jets = [];
  if (r.touche && f) { const ef = this.effetsTouche(e, a, f, r.texte);
    // Effet déjà géré par l'application (ou cible tombée) : le MJ ne doit pas l'appliquer une seconde fois
    if (ef.texte || f.pv <= 0) r.texte = r.texte.replace(/ Effet supplémentaire à appliquer selon le texte de l'attaque\./, "");
    r.texte += ef.texte; jets.push(...ef.jets); }
  if (mods.raisons.length) r.texte += ` (${mods.raisons.join(", ")})`;
  if (mods.aide) this.consommerAide(e);
  this.consommerSuivante(e, f);
  if (r.touche && f && r.degats) { const jc = this.jetConcentration(f, r.degats); if (jc) jets.push(jc); }
  if (this.jetsBrulure?.length) { jets.push(...this.jetsBrulure); this.jetsBrulure = []; }
  return { ...r, texte: [...lignes, r.texte].join(" ; "), jets };
};

// Bond agressif, charge écrasante : la cible est tombée, le monstre l'attaque encore par une action bonus (morsure, sabots, piétinement)
Combat.attaqueBonus = function (e, f) {
  if (!e || e.pv <= 0 || !f || (f.pv ?? 1) <= 0 || !aEtat(f.etats, "aterre")) return null;
  const m = this.modele(e.modele) || {}, tr = this.trait(m, /^(charge|bond agressif|trampling charge|pounce)/); if (!tr) return null;
  const t = sansAccentsC(tr.texte), nom = (t.match(/attaque (?:de |d.)?([a-z ]+?) par une action bonus/) || t.match(/(?:make|makes) (?:one|another|a) (?:\w+ )?attack with its (\w+)/) || t.match(/make one (\w+) attack/) || [])[1]; if (!nom) return null;
  const a = (m.actions || []).find(x => x.attaque && (sansAccentsC(x.nom).includes(nom.trim()) || nom.includes(sansAccentsC(x.nom)) || (/hoov/.test(nom) && /hoov/i.test(x.nom)))); if (!a) return null;
  const round = `${Partie.d.combatNo || 0}.${Partie.d.round || 0}`; if (e.morsureFaite === round) return null;
  e.morsureFaite = round;
  const r = this.attaque(`${e.nom} | ${a.nom} | ${f.nom} | action bonus`);
  return { ...r, texte: `${/bond/.test(sansAccentsC(tr.nom)) ? "BOND" : "CHARGE"}, action bonus de ${e.nom} : ${r.texte}` };
};
// Effets d'une attaque de monstre qui touche (sauvegarde, agrippé, état 2024)
Combat.effetsTouche = function (e, a, f, ligne = "") {
  const out = { texte: "", jets: [] }, jets = out.jets;
  const tx = sansAccentsC(a.texte).replace(/’/g, "'"), nb = re => +((String(ligne).match(re) || [])[1] || 0);
  // Ponction de force (ombre) : Force réduite jusqu'au prochain repos ; à 0, c'est la mort
  const ponction = tx.match(/valeur de force[^.]{0,50}(?:reduite?|diminuee?) de (?:\d+ \()?(\d+d\d+)/) || tx.match(/strength score is reduced by (?:\d+ \()?(\d+d\d+)/);
  if (ponction && !(f.etats || []).some(x => /^mort$/i.test(x))) out.texte += ` ${this.changerForce(f, -lancerJetMJ({ nom: "ponction", expr: ponction[1] }).total)}.`;
  // Maximum de PV réduit (spectre, nécronte, âme-en-peine : sauvegarde ; vampire : d'office, et il se soigne)
  if (/maximum de points? de vie[^.]{0,60}reduit|hit point maximum is reduced/.test(tx)) {
    const s = tx.match(/sauvegarde de constitution dd (\d+)/) || tx.match(/dc (\d+) constitution/), necro = /degats necrotiques subis|necrotic damage taken/.test(tx);
    const n = necro ? nb(/(\d+) dégâts? nécrotiques?/) : nb(/subit (\d+) dégâts/);
    if (n && s) { jets.push(this.jetSauvegardePJ(f, { carac: "CON", dd: +s[1], drain: n }, `${a.nom} (vie absorbée)`, 0)); out.texte += ` ${f.nom} doit réussir une sauvegarde de Constitution DD ${s[1]} (sinon : maximum de PV réduit de ${n} jusqu'au repos long).`; }
    else if (n) { out.texte += ` ${this.reduireMax(f, n)}.`; if (/recupere autant|regains/.test(tx)) { const av = e.pv; e.pv = Math.min(e.pvMax, e.pv + n); if (e.pv > av) out.texte += ` ${e.nom} récupère ${e.pv - av} PV.`; } }
  }
  // La cible s'embrase (élémentaire du feu, magmatique) ; la strige reste accrochée et boit
  const feu = /embrase|ignites|catches fire/.test(tx) && (tx.match(/subit \d+ \((\d+d\d+)\) degats de feu/) || tx.match(/takes \d+ \((\d+d\d+)\) fire/));
  if (feu && (f.pv ?? 1) > 0) out.texte += ` ${this.enflammer(f, feu[1])}.`;
  const sang = /hemorragie|succion|blood loss|blood drain/.test(tx + sansAccentsC(a.nom)) && tx.match(/perdre \d+ \((\d+d\d+(?: ?\+ ?\d+)?)\)|loses \d+ \((\d+d\d+(?: ?\+ ?\d+)?)\)/);
  if (sang && (f.pv ?? 1) > 0) { const etat = `Sang bu par ${e.nom}`; this.poserEtat(f, etat); this.ajouterEffet({ cible: f.nom, etat, lanceur: e.nom, brule: (sang[1] || sang[2]).replace(/ /g, ""), typeB: "", de: e.nom, bu: 0, max: 10 }); out.texte += ` ${e.nom} reste accrochée à ${f.nom} : ${sang[1] || sang[2]} PV perdus au début de chacun de ses tours, jusqu'à 10 (une action la détache : [ACTION] ${f.nom} | Se libérer).`; }
  if ((f.pv ?? 1) <= 0) return out;   // déjà tombé sous le coup : pas de sauvegarde ni d'échec contre la mort en plus
  // Charge réussie : la cible peut être jetée à terre
  if (e.chargeDD) {
    const dd = e.chargeDD; delete e.chargeDD;
    // Déjà à terre : le fauve mord tout de suite
    if (aEtat(f.etats, "aterre")) { const b = this.attaqueBonus(e, f); if (b) { out.texte += ` ${b.texte}`; jets.push(...(b.jets || [])); } }
    else { jets.push(this.jetSauvegardePJ(f, { carac: "FOR", dd, etat: "À terre", charge: e.nom }, `charge de ${e.nom}`, 0)); out.texte += ` CHARGE : ${f.nom} doit réussir une sauvegarde de Force DD ${dd} (sinon : à terre).`; }
  }
  const effet = this.effetSauvegarde(a.texte);
  if (effet && (effet.etat || effet.degats)) {
    const total = effet.degats ? lancerJetMJ({ nom: "dégâts", expr: effet.degats.des }).total : 0;
    jets.push(this.jetSauvegardePJ(f, effet, typeof Bestiaire !== "undefined" ? Bestiaire.attaqueFr(a.nom) : a.nom, total));
    out.texte += ` ${f.nom} doit réussir une sauvegarde de ${NOMS_CARACS[effet.carac]} DD ${effet.dd}${effet.etat ? ` (sinon : ${effet.etat.toLowerCase()})` : ""}${effet.degats ? ` (${total} dégâts ${effet.degats.type} en cas d'échec)` : ""}.`;
  } else if (/touche\s*: (la cible|la creature) est entravee/.test(sansAccentsC(a.texte)) && !/agripp/.test(sansAccentsC(a.texte))) {
    // Toile d'araignée : la cible est entravée sans sauvegarde ; elle s'en libère avec une action
    const dd = (sansAccentsC(a.texte).match(/test de force dd (\d+)/) || [])[1];
    this.poserEtat(f, "Entravé");
    out.texte += ` ${f.nom} est entravé${dd ? ` (à son tour, il peut utiliser son action pour un test de Force DD ${dd} et se libérer)` : ""}.`;
  } else if (/agripp|grappl/.test(sansAccentsC(a.texte)) && !/sauvegarde|saving throw/.test(sansAccentsC(a.texte))) {
    const dd = (a.texte.match(/(?:évasion|escape)\s*(?:DD|DC)\s*(\d+)/i) || [])[1];
    this.poserEtat(f, `Agrippé (par ${e.nom}${dd ? `, évasion DD ${dd}` : ""})`);
    out.texte += ` ${f.nom} est agrippé${dd ? ` (évasion DD ${dd})` : ""}.`;
  } else {
    // Profils 2024 : « the target has the Poisoned condition until the start of the centipede's next turn » (sans sauvegarde)
    const cond = a.texte.match(/has the (\w+) condition(?:[^.]*?until the (start|end) of [^.]*?next turn)?/i);
    const etat = cond && !/saving throw|sauvegarde/i.test(a.texte.slice(0, cond.index)) && ETATS_2024[cond[1].toLowerCase()];
    if (etat) {
      this.poserEtat(f, etat);
      if (cond[2]) this.ajouterEffet({ cible: f.nom, etat, lanceur: e.nom, fin: { quand: cond[2].toLowerCase() === "start" ? "debut" : "fin", de: e.nom } });
      out.texte += ` ${f.nom} est ${etat.toLowerCase()}${cond[2] ? ` jusqu'au ${cond[2].toLowerCase() === "start" ? "début" : "fin"} du prochain tour de ${e.nom}` : ""}.`;
    }
  }
  return out;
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
    // Décharge agonisante (manifestation occulte) : + modificateur de Charisme aux dégâts de chaque rayon
    if (f && /decharge occulte/.test(sansAccentsC(s.nom)) && /decharge agonisante|agonizing blast/.test(sansAccentsC((f.capacites || []).join(" ")))) {
      const cha = modificateur(f.caracs?.CHA ?? 10);
      if (cha > 0) des += `+${cha}`;
    }
    // Évocation améliorée (magicien évocateur, niveau 10) : + modificateur d'Intelligence aux dégâts d'un sort d'évocation
    if (f && /evocation/.test(sansAccentsC(s.ecole || "")) && /evocation amelioree/.test(sansAccentsC((f.capacites || []).join(" ")))) {
      const int = modificateur(f.caracs?.INT ?? 10);
      if (int > 0) des += `+${int}`;
    }
    return des;
  },
  faconne(f, s) { return !!s && /evocation/.test(sansAccentsC(s.ecole || "")) && /faconneur de sorts|sculpt/.test(sansAccentsC((f.capacites || []).join(" "))); },
  paliersTour(f) { const n = f.niveau || 1; return n >= 17 ? 4 : n >= 11 ? 3 : n >= 5 ? 2 : 1; },
  sauvegardeMonstre(e, carac, dd, magie = false) {
    const m = this.modele(e.modele) || {}, b = this.bonusSauvegarde(m, carac);
    const mods = this.modificateursSauvegarde(e, carac);
    if (magie && !mods.echecAuto && this.trait(m, /^(resistance a la magie|magic resistance)/)) { mods.av = Math.min(1, mods.av + 1); mods.raisons = [...mods.raisons, "résistance à la magie"]; }
    if (mods.echecAuto) return { reussi: false, texte: `${e.nom} — sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} : RATÉE automatiquement (${mods.raisons.join(", ")})` };
    const t1 = 1 + Math.floor(Math.random() * 20), t2 = 1 + Math.floor(Math.random() * 20), d = mods.av < 0 ? Math.min(t1, t2) : mods.av > 0 ? Math.max(t1, t2) : t1, malus = ((e.etats || []).some(x => /^fleau/.test(sansAccentsC(x))) ? 1 + Math.floor(Math.random() * 4) : 0) + (carac === "DEX" && (e.etats || []).some(x => /^lenteur/.test(sansAccentsC(x))) ? 2 : 0), total = d + b - malus;
    let reussi = total >= dd, texteR = reussi ? "RÉUSSIE" : "RATÉE";
    const rl = (m.traits || []).find(x => /resistance legendaire/i.test(sansAccentsC(x.nom)));
    if (rl && e.resistanceLegendaire == null) e.resistanceLegendaire = +((sansAccentsC(rl.nom).match(/\((\d+)/) || [])[1] || 3);
    if (!reussi && rl && e.resistanceLegendaire > 0) { e.resistanceLegendaire--; reussi = true; texteR = `RATÉE, mais RÉUSSIE grâce à la Résistance légendaire (${e.resistanceLegendaire} restante${e.resistanceLegendaire > 1 ? "s" : ""})`; }
    return { reussi, texte: `${e.nom} — sauvegarde de ${NOMS_CARACS[carac]} DD ${dd} : ${mods.av ? `${t1} et ${t2} (${mods.av > 0 ? "avantage" : "désavantage"} : ${mods.raisons.join(", ")}) → ` : ""}${d} ${b >= 0 ? "+" : "−"} ${Math.abs(b)}${malus ? ` − ${malus}` : ""} = ${total} → ${texteR}` };
  },
  // Sauvegarde de concentration après des dégâts (bouton 🎲 pour le joueur)
  jetConcentration(f, degats) {
    const c = (f.etats || []).find(e => /^concentration/i.test(e));
    if (!c || (f.pv ?? 0) <= 0) return null;
    const dd = Math.max(10, Math.floor(degats / 2));
    return { ...this.jetSauvegardePJ(f, { carac: "CON", dd, degats: null, moitie: false, etat: null, concentration: true }, c.replace(/^concentration\s*:\s*/i, "la concentration sur "), 0),
      nom: `Sauvegarde de Constitution pour garder ${c.replace(/^concentration\s*:\s*/i, "")} (DD ${dd})` };
  },

  // Demandes qu'on sait impossibles avant d'appeler le MJ (il racontait la gorgée, puis l'application la refusait) : { k, texte } ou null
  refusAvantMJ(nom, texte) {
    const f = ficheParNom(Partie.d.fiches || [], nom || ""), t = sansAccentsC(texte || "").replace(/’/g, "'").trim(), enCombat = this.vivants().length > 0; if (!f || (enCombat && !this.tourEnCours(f.nom))) return null;
    if (/\b(boi[st]|avale|prends|utilise|donne|verse|fais boire)\b[^.]*\bpotions?\b/.test(t) && !/\b(ramasse|cherche|vole|poison|achete|sur|table|sol|cadavre|trouve\w*|demande)\b/.test(t) && (enCombat || /^je (bois|avale) (une|ma|la) potion( de (soins?|guerison))?[ .!]*$/.test(t)) && !(f.inventaire || []).some(o => /potion|elixir|philtre/.test(sansAccentsC(o))))
      return { k: "refus", texte: `${f.nom} n'a aucune potion dans son sac. Rien n'est dépensé : choisis autre chose.` };
    // Sort à attaque contre un ennemi que le lanceur ne voit pas ou qui est trop loin, quand c'est au joueur de toucher sa carte pour bouger
    const n = enCombat && Telephones.bougeSeul?.(f.nom) && /\b(lance|incante|utilise)\b/.test(t) && !/\b(parchemin|baguette)\b/.test(t) && typeof sortAnnonce === "function" && sortAnnonce(f, t), s = n && this.sort(n);
    if (s && (s.attaque || /^projectile magique$/.test(sansAccentsC(s.nom))) && !this.motifTour(f, s, t)) {
      const base = x => sansAccentsC(x).replace(/\s*\d+$/, ""), V = this.vivants(), vises = V.filter(e => t.includes(sansAccentsC(e.nom)) || (t.includes(base(e.nom)) && V.filter(x => base(x.nom) === base(e.nom)).length === 1));
      const pb = vises.map(e => Grille.porteeSort(f.nom, e.nom, this.porteeDuSort(s)));
      if (pb.length && pb.every(Boolean)) {
        const reste = Grille.resteDeplacement(f.nom) || 0, m = String(pb[0]).replace(/ — d'où il est,[\s\S]*$/, "").replace(/ : il (faut|doit) d'abord[\s\S]*$/, "");
        return { k: "bouger", texte: `${m[0].toUpperCase() + m.slice(1)}. ${reste >= 1.5 ? `Touche d'abord une case bleue de la carte (il te reste ${metresTexte(reste)}), puis renvoie ton sort.` : "Tu n'as plus de déplacement : choisis une autre action, ou finis ton tour."} Aucun emplacement dépensé.` };
      }
    }
    return null;
  },
  // Un bloc du MJ que l'application va refuser sans rien dépenser (potion absente, sort inconnu, plus d'emplacement, cible hors de vue) : le tour du personnage continue
  blocRefuse(type, champs, nom) {
    const f = ficheParNom(Partie.d.fiches || [], nom || ""); if (!f || !ficheParNom([f], champs[0] || "")) return false;
    if (type === "POTION") return !(f.inventaire || []).some(o => /potions? (de |d')(soins?|guerison)/.test(sansAccentsC(o).replace(/’/g, "'")));
    const s = this.sort(champs[1] || ""); if (!s) return false;
    const net = x => sansAccentsC(renommerSort(nomSort(x))).replace(/[’']/g, "'"), sus = [...(f.sorts || []), ...(f.sortsPrepares || [])].map(net); if (sus.length && !sus.includes(net(s.nom))) return true;
    if (this.motifTour(f, s)) return true;
    if (s.niveau > 0 && !/rituel/i.test(champs[4] || "") && this.motifSort(f, s.nom) === "plus d'emplacement") return true;
    const c = (champs[3] || "").split(/[,;&]| et /).map(x => x.trim()).filter(Boolean);
    return !/^personnelle \(rayon/i.test(s.portee || "") && !Partie.d.zoneTel && c.length > 0 && c.every(x => Grille.porteeSort(f.nom, x, this.porteeDuSort(s)));
  },
  // Règles du tour qui interdisent ce sort maintenant (dites au MJ avant qu'il raconte, et vérifiées au lancement)
  motifTour(f, s, texte = "") {
    const t = this.tourEnCours(f?.nom), tps = sansAccentsC(s?.temps || ""); if (!t || t.fini || !this.vivants().length || !s) return "";
    if ((f.etats || []).some(e => sansAccentsC(e) === sansAccentsC(`Concentration : ${s.nom}`))) return "";
    if (/^(bouclier|contresort|represailles infernales)$/.test(sansAccentsC(s.nom))) return "c'est une réaction, l'application la proposera au bon moment.";
    if (/reaction/.test(tps) || /accelere|metamagie|fougue/.test(sansAccentsC(texte))) return "";
    if (/minute|heure/.test(tps) && !/^1 action/.test(tps)) return `il demande ${s.temps} d'incantation, impossible en plein combat.`;
    const bonus = /bonus/.test(tps);
    if (bonus ? t.sortNiveau && !t.bonus : t.sortBonus && s.niveau > 0) return `un sort a déjà été lancé ce tour (${bonus ? t.sortNiveau : t.sortBonus}). Avec un sort en action bonus, l'autre sort du tour ne peut être qu'un tour de magie. ${bonus ? "Son action bonus" : "Son action"} lui reste.`;
    if (bonus ? t.bonus : this.actionsUtilisees(t) >= (t.actionsMax || 1)) return `il a déjà utilisé son ${bonus ? "action bonus" : "action"} ce tour.`;
    return "";
  },
  // « Au choix » (Orbe chromatique) : le type nommé par le joueur, sinon la foudre
  typeDuSort(s) {
    const t = s?.degats?.type || ""; if (!/au choix/i.test(t)) return t;
    return (String(Partie.d.derniereAction || "").match(/\b(acide|froid|feu|foudre|poison|tonnerre)\b/) || [])[1] || "foudre";
  },
  porteeDuSort(s) {
    if (!s) return ""; const p = s.portee || "", n = sansAccentsC(s.nom);
    if (!/^personnelle$/i.test(p.trim())) return p;
    return s.attaque === "contact" ? "contact" : s.attaque === "distance" || n === "flammes" || n === "detection des pensees" ? "9 m" : n === "mauvais oeil" ? "18 m" : p;
  },
  // [SORT] Lorien | Boule de feu | 3 | Gobelin 1, Gobelin 2 [| rituel] [/SORT]
  lancerSort(texte) {
    let [qui, nomSortDemande, nivTxt, ciblesTxt, option] = texte.split("|").map(x => (x || "").trim());
    let noteCibles = "";
    const f = ficheParNom(Partie.d.fiches || [], qui || "");
    if (!f) return { texte: `${qui} n'est pas un personnage joueur : sort ignoré.` };
    const s = this.sort(nomSortDemande);
    const lignes = [];
    // Connaissance du sort : liste de la fiche, sorts préparés (clerc, druide, magicien, paladin)
    // (un clerc, un druide ou un paladin prépare dans TOUTE la liste de sa classe : ses sorts préparés comptent comme connus)
    const nomsFiche = [...(f.sorts || []), ...(f.sortsPrepares || [])].map(x => sansAccentsC(renommerSort(nomSort(x))).replace(/[’']/g, "'"));
    const nomVoulu = sansAccentsC(s ? s.nom : renommerSort(nomSortDemande)).replace(/[’']/g, "'");
    const connu = !nomsFiche.length || nomsFiche.includes(nomVoulu);
    if (!connu) return { texte: `${f.nom} ne connaît pas le sort ${s ? s.nom : nomSortDemande} : lancement IMPOSSIBLE. Raconte-le et laisse le joueur choisir autre chose.` };
    const niveauSort = s ? s.niveau : /^\s*\d+\s*$/.test(nivTxt ?? "") ? Math.max(0, parseInt(nivTxt, 10)) : 1;
    const toujours = (f.sorts || []).some(x => sansAccentsC(renommerSort(nomSort(x))).replace(/[’']/g, "'") === nomVoulu && /toujours prepare|tour de magie/i.test(sansAccentsC(x)));
    if (niveauSort > 0 && f.sortsPrepares?.length && infoPreparation(f) && !toujours && !f.sortsPrepares.map(x => sansAccentsC(renommerSort(x)).replace(/[’']/g, "'")).includes(nomVoulu) && !/rituel/i.test(option || ""))
      return { texte: `${f.nom} n'a pas préparé ${s ? s.nom : nomSortDemande} aujourd'hui : lancement IMPOSSIBLE (sorts préparés : ${f.sortsPrepares.join(", ")}).` };
    if (f.forme && (classesDeFiche(f).find(c => c.id === "druide")?.niveau || 0) < 18) return { texte: `${f.nom} est en forme sauvage (${f.forme.nom}) : il ne peut pas lancer de sort. Aucun emplacement dépensé ; il peut reprendre sa forme normale (action bonus : [ACTION] ${f.nom} | Reprendre sa forme [/ACTION]).` };
    if (penalitesArmure(f).nonMaitrisee) return { texte: `${f.nom} porte une armure qu'il ne maîtrise pas : il ne peut pas lancer de sort.` };
    const neutralise = (f.etats || []).find(e => /paralys|etourdi|inconscient|petrifi|neutralis|endormi/i.test(sansAccentsC(e)));
    if (neutralise) return { texte: `${f.nom} est ${neutralise.toLowerCase()} : il ne peut pas lancer de sort. Aucun emplacement dépensé.` };
    // Marque du chasseur / Maléfice déjà actifs : on DÉPLACE la marque sur une nouvelle cible (action bonus, sans emplacement)
    if (s && /^(marque du chasseur|malefice)$/.test(sansAccentsC(s.nom)) && (f.etats || []).some(e => sansAccentsC(e) === sansAccentsC(`Concentration : ${s.nom}`))) {
      const cible = this.trouver(String(ciblesTxt || "").split(/[,;&]| et /)[0]?.trim() || "");
      // … seulement si l'ancienne cible est tombée ; sinon c'est un nouveau lancement (nouvel emplacement, règle officielle)
      const vieille = this.trouver(f.marque?.cible || "");
      if (cible && cible.nom !== f.marque?.cible && !(vieille && vieille.pv > 0)) {
        if (!this.utiliserAction(f.nom, "bonus")) return { texte: `${f.nom} a déjà utilisé son action bonus ce tour : déplacer ${s.nom} sur ${cible.nom} est IMPOSSIBLE maintenant.` };
        f.marque = { sort: s.nom, cible: cible.nom };
        return { texte: `${f.nom} déplace ${s.nom} sur ${cible.nom} (action bonus, aucun emplacement dépensé) : +1d6 dégâts à chacun de ses coups sur ${cible.nom}.` };
      }
    }
    // Sort lancé par une réaction (bouclier, contresort…) : une seule réaction par round
    const enReaction = /reaction/.test(sansAccentsC(s?.temps || ""));
    // « Je lance Bouclier » à son propre tour : ces sorts répondent à un événement, l'application les propose au bon moment
    if (enReaction && /^(bouclier|contresort|represailles infernales)$/.test(sansAccentsC(s.nom)) && this.tourEnCours(f.nom) && !this.tourEnCours(f.nom).fini && (Partie.d.derniereAction || "").startsWith(sansAccentsG(f.nom) + " :") && (Partie.d.derniereAction || "").includes(sansAccentsC(s.nom)))
      return { texte: `${s.nom} est une réaction : ${f.nom} ne peut pas le lancer d'avance à son tour. L'application le proposera ${/contresort/.test(sansAccentsC(s.nom)) ? "quand un ennemi lancera un sort" : "quand une attaque le touchera"}. Aucun emplacement ni action dépensés.` };
    if (enReaction && this.reactionUtilisee(f.nom)) return { texte: `${f.nom} a déjà utilisé sa réaction ce round : ${s.nom} est IMPOSSIBLE. Aucun emplacement dépensé.` };
    // Zone placée du doigt par le joueur : l'application connaît exactement ceux qu'elle touche (portée et murs déjà vérifiés)
    let centreZone = null;
    const zt = Partie.d.zoneTel, zonePlacee = !!(s && zt && zt.nom === f.nom && zt.sort === s.nom && zt.round === (Partie.d.round || 0) && zt.combat === (Partie.d.combatNo || 0));
    if (zonePlacee) { if (Number.isInteger(zt.c)) centreZone = { c: zt.c, r: zt.r }; ciblesTxt = zt.cibles.filter(c => this.trouver(c)?.pv > 0 || ficheParNom(Partie.d.fiches || [], c)).join(", "); delete Partie.d.zoneTel; }
    // « Personnelle » avec une attaque de sort : Caresse du vampire et Lame de feu frappent au contact, Flammes se lance à 9 m
    const porteeS = this.porteeDuSort(s);
    // Aura qui dure autour du lanceur (Esprits gardiens…) : on peut la lancer même si aucun ennemi n'est encore assez près
    if (s && /^personnelle \(rayon/i.test(s.portee || "") && !/instantan/i.test(s.duree || "")) {
      const pres = (ciblesTxt || "").split(/[,;&]| et /).map(x => x.trim()).filter(Boolean).filter(c => !Grille.porteeSort(f.nom, c, s.portee));
      ciblesTxt = pres.join(", ");
    }
    // Grille : chaque cible doit être à portée du sort
    if (s && !zonePlacee && typeof Grille !== "undefined") {
      const liste = (ciblesTxt || "").split(/[,;&]| et /).map(x => x.trim()).filter(Boolean);
      // (hors combat, un compagnon sur la même carte s'approche pour recevoir le sort : la Bénédiction était refusée à ceux restés dix pas derrière)
      const verdicts = liste.map(c => ({ c, pb: !this.vivants().length && ficheParNom(Partie.d.fiches || [], c) && !Grille.autreEtage?.(f.nom, ficheParNom(Partie.d.fiches || [], c).nom) ? null : Grille.porteeSort(f.nom, c, porteeS) }));
      const horsPortee = verdicts.filter(v => v.pb).map(v => v.pb);
      // Plusieurs cibles (bénédiction, projectile magique…) : on garde celles qu'il voit et qui sont à portée
      if (horsPortee.length && horsPortee.length < liste.length) {
        ciblesTxt = verdicts.filter(v => !v.pb).map(v => v.c).join(", ");
        noteCibles = ` (cibles retirées : ${horsPortee.map(x => String(x).replace(/ — d'où il est,[\s\S]*$/, "")).join(" ; ")})`;
      } else if (horsPortee.length) return { texte: `${f.nom} ne peut pas lancer ${s.nom} : ${horsPortee.join(" ; ")}. Aucun emplacement dépensé.` };
    }
    // Sort de zone visé par le MJ : l'application place la zone au mieux et vérifie qui est vraiment dedans (une boule de feu ne couvre pas tout le champ de bataille)
    if (s?.sauvegarde && !zonePlacee) {
      const z = this.placerZone(f, s, (ciblesTxt || "").split(/[,;&]| et /).map(x => x.trim()).filter(Boolean));
      if (z) { ciblesTxt = z.cibles.join(", "); noteCibles += z.note; centreZone = z.centre; }
    }
    // Plus d'emplacement assez haut : refusé AVANT de dépenser l'action (elle était perdue pour rien)
    // Métal brûlant : ré-appliqué aux tours suivants par une action bonus, sur le même objet chauffé (une autre cible = un nouveau sort)
    const metalB = !!s && /^metal brulant$/.test(sansAccentsC(s.nom)), cibleM = metalB ? (ciblesTxt || "").split(/[,;&]| et /)[0].trim() : "";
    const nomM = metalB ? this.trouver(cibleM)?.nom || ficheParNom(Partie.d.fiches || [], cibleM)?.nom || cibleM : "";
    const dejaActif = s && s.concentration && (/^(appel de la foudre|rayon de lune|trait ensorcele|caresse du vampire)$/.test(sansAccentsC(s.nom)) || metalB && !!nomM && f.metalChauffe === nomM) && (f.etats || []).some(e => sansAccentsC(e) === sansAccentsC(`Concentration : ${s.nom}`));
    if (metalB && this.trouver(cibleM) && this.sansMetal(this.trouver(cibleM)))
      return { texte: `${nomM} ne tient ni ne porte aucun objet en métal : ${s.nom} n'aurait aucun effet sur lui. Aucun emplacement ni action dépensés : ${f.nom} peut faire autre chose.` };
    if (niveauSort > 0 && !dejaActif && !(/rituel/i.test(option || "") && s?.rituel)) {
      const e = this.lireEmplacements(f), voulu = Math.max(niveauSort, parseInt(nivTxt, 10) || niveauSort);
      if (Object.keys(e.niveaux).length + (e.pacte ? 1 : 0) > 0 && !(e.pacte && e.pacte.reste > 0 && e.pacte.niveau >= niveauSort) && !Object.keys(e.niveaux).some(n => +n >= voulu && e.niveaux[n].reste > 0))
        return { texte: `${f.nom} n'a plus d'emplacement de sort de niveau ${voulu} ou plus : ${s ? s.nom : nomSortDemande} est IMPOSSIBLE (${f.emplacements}). Son action n'est pas dépensée.` };
    }
    if (enReaction) this.utiliserReaction(f.nom);
    else {
      const bonusSort = /bonus/.test(sansAccentsC(s?.temps || "")) || this.accelere === f.nom || (metalB && dejaActif), longSort = /minute|heure/.test(sansAccentsC(s?.temps || "")) && !/^1 action/.test(sansAccentsC(s?.temps || ""))   /* Croissance végétale : « 1 action ou 8 heures » */;
      // Incantation d'une minute ou plus : dix rounds de suite sans rien faire d'autre, donc pas en plein combat
      if (longSort && this.vivants().length && this.tourEnCours(f.nom))
        return { texte: `${s.nom} demande ${s.temps} d'incantation : IMPOSSIBLE en plein combat (${f.nom} devrait y passer toutes ses actions). Aucun emplacement ni action dépensés : il peut faire autre chose.` };
      // Un sort en action bonus : l'autre sort du même tour ne peut être qu'un tour de magie (règle déjà appliquée aux monstres)
      const tp = this.tourEnCours(f.nom);
      if (tp && !longSort && !dejaActif && (bonusSort ? tp.sortNiveau && !tp.bonus : tp.sortBonus && niveauSort > 0))
        return { texte: `${f.nom} a déjà lancé ${bonusSort ? tp.sortNiveau : tp.sortBonus} ce tour : avec un sort en action bonus, l'autre sort du tour ne peut être qu'un tour de magie. ${s ? s.nom : nomSortDemande} est IMPOSSIBLE ce tour-ci (aucun emplacement dépensé, son ${bonusSort ? "action bonus" : "action"} lui reste).` };
      if (!longSort && !this.utiliserAction(f.nom, bonusSort ? "bonus" : "action"))
        return { texte: `${f.nom} a déjà utilisé son ${bonusSort ? "action bonus" : "action"} ce tour : ${s ? s.nom : nomSortDemande} est IMPOSSIBLE maintenant (aucun emplacement dépensé). Il peut encore se déplacer${bonusSort ? " ou agir" : " ou utiliser son action bonus"}.` };
      if (tp && !longSort && !(metalB && dejaActif)) { if (bonusSort) tp.sortBonus = s ? s.nom : nomSortDemande; else if (niveauSort > 0 && !dejaActif) tp.sortNiveau = s ? s.nom : nomSortDemande; }
    }
    // Emplacement de sort (rituel : aucun, mais 10 minutes de plus)
    let niv = niveauSort;
    // Sort déjà actif qu'on réutilise à un tour suivant (Appel de la foudre, Rayon de lune, Trait ensorcelé) : une action, sans emplacement
    const relance = dejaActif;
    if (metalB) f.metalChauffe = nomM;
    if (relance) {
      niv = f.niveauConcentration || niveauSort;
      lignes.push(`${f.nom} utilise de nouveau ${s.nom}, déjà actif (son action${metalB ? " bonus" : ""}, aucun emplacement dépensé)`);
      if (/^trait ensorcele$/.test(sansAccentsC(s.nom))) {
        const c = this.trouver(String(ciblesTxt || "").split(/[,;&]| et /)[0]?.trim() || "");
        const n = lancerJetMJ({ nom: "dégâts", expr: "1d12" }).total;
        lignes.push(c ? this.degats(c.nom, n, "foudre", true).texte : `${String(ciblesTxt || "la cible").trim()} : ${n} dégâts de foudre (touché automatiquement)`);
        return { texte: lignes.join(" ; ") };
      }
    }
    if (niveauSort > 0 && !relance) {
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
    // Un mage ennemi peut contrer le sort (l'emplacement et l'action du joueur sont dépensés, comme dans les règles)
    const contre = !relance && !/rituel/i.test(option || "") && this.contresortEnnemi(f, s, niv);
    if (contre) { lignes.push(contre.texte); if (s) Partie.d.sortLance = { act: Partie.d.derniereAction || "", nom: s.nom }; if (contre.annule) return { texte: lignes.join(" ; ") + ".", jets: [] }; }
    if (s) Partie.d.sortLance = { act: Partie.d.derniereAction || "", nom: s.nom };
    // Concentration : un seul sort à la fois
    if (s?.concentration && !relance) {
      f.niveauConcentration = niv;
      const ancien = (f.etats || []).find(e => /^concentration/i.test(e));
      f.etats = [...(f.etats || []).filter(e => !/^concentration/i.test(e)), `Concentration : ${s.nom}`];
      if (ancien) lignes.push(`${ancien.replace(/^concentration\s*:\s*/i, "")} prend fin (un seul sort de concentration à la fois)`);
      // Marque du chasseur, Maléfice : la cible marquée reçoit 1d6 de plus à chaque coup (ajouté par l'application)
      if (/^(marque du chasseur|malefice)$/.test(sansAccentsC(s.nom))) {
        const cible = this.trouver(String(ciblesTxt || "").split(/[,;&]| et /)[0]?.trim() || "");
        if (cible) { f.marque = { sort: s.nom, cible: cible.nom }; lignes.push(`${cible.nom} est marqué par ${f.nom} : +1d6 dégâts à chacun de ses coups (ajouté par l'application)`); }
      }
    }
    if (!s) return { texte: [...lignes, `${nomSortDemande} n'est pas dans le SRD : décris toi-même son effet selon le Manuel des joueurs.`].join(" ; ") };
    const l = this.lanceur(f, s);
    const cibles = (ciblesTxt || "").split(/[,&]| et /).map(x => x.trim()).filter(Boolean);
    const jets = [];
    const des = this.desDuSort(s, niv, f);
    this.apresSort(f, s);
    { const t = this.sortAuto(f, s, niv, ciblesTxt, l) || this.sortAutoEnnemis(f, s, niv, cibles); if (t) return { texte: [...lignes, t].join(" ; ") + noteCibles + ".", jets }; }
    // Lumière : pas de sauvegarde sur un objet à soi ou à un allié (seulement s'il est porté par une créature hostile)
    if (/^lumiere$/.test(sansAccentsC(s.nom)) && !cibles.some(c => this.trouver(c))) return { texte: [...lignes, `${s.nom} : ${cibles.join(", ") || "l'objet touché"} éclaire pendant 1 heure (lumière vive sur 6 m, faible sur 6 m de plus)`].join(" ; "), jets };
    // Sort dont la zone reste en place : dégâts au début du tour ou à l'entrée des créatures, comptés par l'application
    const enPlace = this.ouvrirZone(f, s, niv, cibles, des, l, centreZone);
    if (enPlace) lignes.push(enPlace);
    if (enPlace && /^esprits gardiens$/.test(sansAccentsC(s.nom))) { /* rien au lancement : chaque ennemi est touché quand il entre ou commence son tour */ }
    else if (/projectile magique/i.test(sansAccentsC(s.nom))) {
      // Trois fléchettes (+1 par niveau au-delà du 1er), 1d4+1 chacune, qui touchent toujours
      const n = 3 + Math.max(0, niv - 1), touches = {};
      for (let k = 0; k < n; k++) { const c = cibles[k % Math.max(1, cibles.length)]; if (c) touches[c] = (touches[c] || 0) + lancerJetMJ({ nom: "dégâts", expr: "1d4+1" }).total; }
      Object.entries(touches).forEach(([c, total]) => {
        const e = this.trouver(c), pj = !e && ficheParNom(Partie.d.fiches, c);
        lignes.push(e ? this.degats(e.nom, total, "force", true).texte : pj ? this.degatsPJ(pj, total, "force") : `${c} : ${total} dégâts de force`);
      });
    } else if (s.attaque) {
      // Décharge occulte : un rayon par palier (1, 2, 3 ou 4), sur une même cible ou sur plusieurs
      // Rayon ardent : trois rayons (un de plus par niveau au-delà du 2), chacun avec son jet d'attaque
      const rayons = /decharge occulte/.test(sansAccentsC(s.nom)) ? this.paliersTour(f) : /^rayon ardent$/.test(sansAccentsC(s.nom)) ? 3 + Math.max(0, niv - 2) : 0;
      const liste = rayons ? Array.from({ length: rayons }, (_, k) => cibles[k % Math.max(1, cibles.length)] || cibles[0]) : cibles;
      liste.forEach((c, k) => jets.push({ perso: f.nom, nom: `Attaque de sort : ${s.nom}${rayons > 1 ? ` (rayon ${k + 1})` : ""}`, expr: signe(l.attaque), cible: c, sortDegats: des ? { expr: des, type: this.typeDuSort(s), sort: s.nom } : null }));
      lignes.push(`${s.nom} : jet d'attaque de sort ${signe(l.attaque)} contre ${cibles.join(", ") || "la cible"}${des ? ` (dégâts ${des} ${this.typeDuSort(s)} si ça touche)` : ""}`);
    } else if (s.sauvegarde) {
      const carac = NOMS_CARAC_LONGS[sansAccentsC(s.sauvegarde)], total = des ? lancerJetMJ({ nom: "dégâts", expr: des }).total : 0;
      lignes.push(`${s.nom} : sauvegarde de ${s.sauvegarde} DD ${l.dd}${des ? ` ; ${total} dégâts ${this.typeDuSort(s)} (${des})${s.moitie ? ", la moitié en cas de réussite" : metalB ? ", subis dans tous les cas (la sauvegarde évite seulement de lâcher l'objet)" : ""}` : ""}`);
      let affecte = false;
      // Façonneur de sorts (magicien évocateur, niveau 2) : jusqu'à 1 + niveau du sort alliés réussissent d'office et n'ont aucun dégât
      let epargnes = this.faconne(f, s) ? 1 + niv : 0;
      for (const c of cibles) {
        const e = this.trouver(c), pj = !e && ficheParNom(Partie.d.fiches, c);
        if (pj && pj !== f && epargnes > 0) { epargnes--; lignes.push(`${pj.nom} est épargné (Façonneur de sorts) : aucun dégât`); continue; }
        if (!e) affecte = true;
        if (e) {
          const r = this.sauvegardeMonstre(e, carac, l.dd, true);
          if (!r.reussi) affecte = true;
          lignes.push(r.texte);
          const n = r.reussi && !metalB ? (s.moitie ? Math.floor(total / 2) : 0) : total;
          if (n) lignes.push(this.degats(e.nom, n, this.typeDuSort(s), true).texte);
          if (metalB && !r.reussi && e.pv > 0) lignes.push(`${e.nom} lâche l'objet brûlant s'il le peut (une arme tombe à ses pieds) ; s'il s'agit de son armure, il a le désavantage à ses attaques et à ses tests jusqu'au prochain tour de ${f.nom}`);
          if (!r.reussi && e.pv > 0 && /^moquerie cruelle$/.test(sansAccentsC(s.nom))) {
            const etatM = "Moquerie cruelle (désavantage à sa prochaine attaque)"; this.poserEtat(e, etatM); this.ajouterEffet({ cible: e.nom, etat: etatM, lanceur: f.nom, sort: s.nom, fin: { quand: "fin", de: e.nom } });
            lignes.push(`${e.nom} aura le désavantage à sa prochaine attaque (compté par l'application)`);
          }
          // Murmures dissonants : l'ennemi fuit aussitôt avec sa réaction ; Vague tonnante : repoussé de 3 m. L'application déplace le pion.
          if (!r.reussi && e.pv > 0 && /^murmures dissonants$/.test(sansAccentsC(s.nom)) && !this.reactionUtilisee(e.nom)) {
            const fu = Grille.fuirDe?.(e.nom, f.nom);
            if (fu) { this.utiliserReaction(e.nom); lignes.push(`${e.nom} s'enfuit de ${metresTexte(fu.m)} loin de ${f.nom} avec sa réaction (pion déjà déplacé)`); jets.push(...fu.jets); }
          }
          if (!r.reussi && e.pv > 0 && /^vague tonnante$/.test(sansAccentsC(s.nom))) {
            const k = [1, 2].filter(() => Grille.pousser(e.nom, f.nom)).length;
            if (k) lignes.push(`${e.nom} est repoussé de ${metresTexte(k * 1.5)} (pion déjà déplacé, sans attaque d'opportunité)`);
          }
          const etat = !r.reussi && this.etatDuSort(s);
          if (etat && this.immuniseEtat(e, etat)) lignes.push(`${e.nom} est immunisé contre cet état (${etat.toLowerCase()}) : aucun effet`);
          else if (etat) {
            const repete = this.repeteDuSort(s);
            this.poserEtat(e, etat);
            this.ajouterEffet({ cible: e.nom, etat, lanceur: f.nom, sort: s.nom, conc: !!s.concentration, ...(repete ? { sauv: { carac, dd: l.dd } } : {}) });
            // Motif hypnotique : charmé ET neutralisé (vitesse 0) ; le moindre dégât le réveille
            if (/tant qu.elle est charmee par ce sort, la creature est neutralisee/.test(sansAccentsC(s.texte || "").replace(/[’']/g, "'"))) {
              const n = `Neutralisé (${s.nom})`; this.poserEtat(e, n); for (const x of [etat, n]) this.ajouterEffet({ cible: e.nom, etat: x, lanceur: f.nom, sort: s.nom, conc: !!s.concentration, reveilDegats: true });
              lignes.push(`${e.nom} est charmé et ne peut plus agir ni bouger tant que ${f.nom} se concentre (tout dégât le réveille)`); continue;
            }
            lignes.push(`${e.nom} est ${etat.toLowerCase()}${repete ? " (nouvelle sauvegarde à la fin de chacun de ses tours, suivie par l'application)" : ""}${s.concentration ? ` tant que ${f.nom} se concentre` : ""}`);
          } else if (!r.reussi && !des && (this._auto = this.echecAuto(e, f, s, l.dd))) lignes.push(this._auto);
          else if (!r.reussi && !des) { lignes.push(`${e.nom} subit l'effet du sort`); Partie.d.noteMJ = [Partie.d.noteMJ, `${s.nom} : applique son effet à ${e.nom} avec [ETAT].`].filter(Boolean).join(" "); }
        } else if (pj && !s.degats && pj !== f && this.etatDuSort(s) && Telephones.zoneDe(s)) {
          // Allié pris dans une zone gênante (Enchevêtrement, Toile d'araignée…) : il résiste comme les autres
          const etat = this.etatDuSort(s); jets.push(this.jetSauvegardePJ(pj, { carac, dd: l.dd, degats: null, etat, sort: s.nom, lanceur: f.nom, conc: !!s.concentration, repete: this.repeteDuSort(s) }, s.nom, 0));
        } else if (pj && !s.degats) lignes.push(`${pj.nom} accepte l'effet de ${s.nom} (pas de sauvegarde : ${pj.nom === f.nom ? "c'est son propre sort" : "sort lancé par un allié"})`);
        else if (pj) jets.push(this.jetSauvegardePJ(pj, { carac, dd: l.dd, degats: s.degats ? { type: this.typeDuSort(s) } : null, moitie: !!s.moitie, etat: null }, s.nom, total));
      }
      // Sort de concentration sans effet (toutes les cibles ont réussi, pas de dégâts) : rien à maintenir
      if (s.concentration && !s.degats && cibles.length && !affecte) {
        f.etats = (f.etats || []).filter(e => sansAccentsC(e) !== sansAccentsC(`Concentration : ${s.nom}`));
        lignes.push(`${s.nom} est sans effet : ${f.nom} n'a pas de concentration à maintenir`);
      }
    } else if (s.soins) {
      let expr = s.soins.des;
      if (s.parNiveau && niv > s.niveau) expr += `+${(niv - s.niveau) * +s.parNiveau.split("d")[0]}d${s.parNiveau.split("d")[1]}`;
      // Clerc du domaine de la Vie (Disciple de la Vie) : +2 + niveau du sort aux soins d'un sort de niveau 1 ou plus
      const disciple = niv > 0 && (/disciple de la vie|disciple of life/.test(sansAccentsC((f.capacites || []).join(" "))) || /vie/.test(sansAccentsC(f.sousClasse || "")) && /clerc/.test(sansAccentsC(f.classe || ""))) ? 2 + niv : 0;
      const bonus = (s.soins.mod ? l.mod : 0) + disciple, txtBonus = `${s.soins.mod ? signe(l.mod) : ""}${disciple ? `+${disciple} Disciple de la Vie` : ""}`;
      for (const c of cibles.length ? cibles : [f.nom]) {
        const pj = ficheParNom(Partie.d.fiches, c), r = lancerJetMJ({ nom: "soins", expr: expr + (bonus ? signe(bonus) : "") });
        lignes.push(pj ? `${s.nom} (${expr}${txtBonus} = ${r.total}) : ${this.soinsPJ(pj, r.total)}` : `${c} récupère ${r.total} PV`);
        if (!pj) { const e = this.trouver(c), al = !e && this.allieOuCree(c); if (e) e.pv = Math.min(e.pvMax, e.pv + r.total); else if (al) lignes[lignes.length - 1] = `${s.nom} (${expr}${txtBonus} = ${r.total}) : ${this.soinsAllie(al, r.total)}`; }
      }
    } else if (/^(stabilisation|epargner les mourants|spare the dying)$/.test(sansAccentsC(s.nom))) {
      // Stabilisation : une créature à 0 PV devient stable (plus de jets contre la mort)
      const pj = ficheParNom(Partie.d.fiches || [], (ciblesTxt || "").split(/[,&;]| et /)[0]?.trim() || "");
      if (pj && (pj.pv ?? 1) <= 0 && !(pj.etats || []).some(e => /^mort$/i.test(e))) {
        if (!(pj.etats || []).some(e => /stable/i.test(e))) pj.etats = [...(pj.etats || []), "Stable"];
        delete pj.jetsMort;
        lignes.push(`${pj.nom} est stabilisé : inconscient à 0 PV, il ne fait plus de jets contre la mort (il reprend 1 PV dans 1d4 heures ou s'il est soigné)`);
      } else lignes.push(`${s.nom} : aucun effet (${pj ? `${pj.nom} n'est pas à 0 PV ou est mort` : "la cible doit être une créature à 0 PV"})`);
    } else if (/^(sommeil|sleep)$/.test(sansAccentsC(s.nom))) {
      // Sommeil : 5d8 (+2d8 par niveau au-delà du 1er) de PV de créatures endormies, des PV actuels les plus bas aux plus hauts,
      // dans un rayon de 6 m du point visé (les cibles nommées, plus les autres ennemis à 6 m de la première). Pas de sauvegarde.
      const expr = `${5 + 2 * Math.max(0, niv - 1)}d8`, reserve0 = lancerJetMJ({ nom: "sommeil", expr }).total;
      const vues = new Set(), liste = [];
      const ajouter = cr => { if (cr && !vues.has(cr.nom)) { vues.add(cr.nom); liste.push(cr); } };
      for (const c of cibles) ajouter(this.trouver(c) || ficheParNom(Partie.d.fiches || [], c));
      const centre = liste[0]?.nom;
      if (centre && !zonePlacee && typeof Grille !== "undefined" && Grille.entre) for (const e of this.vivants()) { const d = Grille.entre(centre, e.nom); if (d != null && d <= 6) ajouter(e); }
      const endormi = cr => (cr.etats || []).some(x => /^inconscient|^mort$|^stable$/i.test(x)) || (cr.pv ?? 1) <= 0;
      const immunise = cr => {
        if (Partie.d.fiches?.includes(cr)) return /elfe/.test(sansAccentsC(cr.peuple || cr.race || "")) ? "ascendance féerique" : null;
        const m = this.modele(cr.modele) || {};
        if (/mort-vivant/i.test(m.type || "")) return "mort-vivant";
        if (/charm/i.test(sansAccentsC(m.immunitesEtats || ""))) return "immunisé contre l'état charmé";
        return /ascendance feerique/.test(sansAccentsC(JSON.stringify(m.traits || m.capacites || ""))) ? "ascendance féerique" : null;
      };
      let reserve = reserve0;
      const dorment = [], restent = [];
      for (const cr of liste.filter(cr => !endormi(cr)).sort((a, b) => (a.pv ?? 0) - (b.pv ?? 0))) {
        const imm = immunise(cr);
        if (imm) { restent.push(`${cr.nom} (${imm})`); continue; }
        if ((cr.pv ?? 0) > reserve) { restent.push(`${cr.nom} (${cr.pv} PV, trop pour les ${reserve} PV restants)`); reserve = 0; continue; }
        reserve -= cr.pv ?? 0;
        this.poserEtat(cr, "Inconscient");
        this.ajouterEffet({ cible: cr.nom, etat: "Inconscient", lanceur: f.nom, sort: s.nom, conc: false, reveilDegats: true, finRound: (Partie.d.round || 0) + 10 });
        dorment.push(cr.nom);
      }
      lignes.push(`${s.nom} (${expr} = ${reserve0} PV de créatures, sans jet de sauvegarde) : ${dorment.length ? `${dorment.join(", ")} ${dorment.length > 1 ? "s'endorment" : "s'endort"} (inconscient pendant 1 minute ; se réveille s'il subit des dégâts ou si quelqu'un le secoue par une action)` : "personne ne s'endort"}${restent.length ? ` ; restent éveillés : ${restent.join(", ")}` : ""}`);
    } else if (/^(marque du chasseur|malefice)$/.test(sansAccentsC(s.nom)) && f.marque?.sort === s.nom && lignes.some(x => /est marqué par/.test(x))) {
      /* la marque est posée et comptée par l'application : rien d'autre à appliquer */
    } else if (/^image miroir$/.test(sansAccentsC(s.nom))) {
      this.majImages(f, 3);
      lignes.push(`Image miroir : trois doubles entourent ${f.nom} pendant 1 minute (sans concentration). L'application lance le d20 de chaque attaque qui le vise, choisit s'il s'agit d'un double, et compte les doubles : ne les gère pas toi-même`);
    } else if (/^benediction$/.test(sansAccentsC(s.nom))) {
      // Bénédiction : +1d4 aux jets d'attaque et de sauvegarde des cibles (ajouté par l'application) tant que dure la concentration
      const benis = [];
      for (const c of (ciblesTxt || f.nom).split(/[,&;]| et /).map(x => x.trim()).filter(Boolean)) {
        const pj = ficheParNom(Partie.d.fiches, c);
        if (!pj) continue;
        this.poserEtat(pj, "Béni");
        this.ajouterEffet({ cible: pj.nom, etat: "Béni", lanceur: f.nom, sort: s.nom, conc: true });
        benis.push(pj.nom);
      }
      lignes.push(`${s.nom} : ${benis.join(", ") || "personne"} ${benis.length > 1 ? "ajoutent" : "ajoute"} 1d4 à ${benis.length > 1 ? "leurs" : "ses"} jets d'attaque et de sauvegarde tant que ${f.nom} se concentre (l'application lance le d4)`);
    } else {
      lignes.push(`${s.nom} (${s.ecole.toLowerCase()} niveau ${s.niveau}, portée ${s.portee}, durée ${s.duree}) : effet à appliquer selon le SRD — ${s.texte.length > 350 ? (s.texte.slice(0, 350).match(/^[\s\S]*[.!?](?=\s|$)/) || [s.texte.slice(0, 350) + "…"])[0] : s.texte}`);
    }
    lignes.push(...this.nettoyer());
    return { texte: lignes.join(" ; ") + noteCibles + ".", jets };
  },
});
// Les sauvegardes des monstres ([JS]) passent par la même fonction
Combat.sauvegardes = function (texte) {
  const [cibles, caracTxt, ddTxt] = texte.split("|").map(x => (x || "").trim());
  const carac = NOMS_CARAC_LONGS[sansAccentsC(caracTxt).split(" ")[0]] || "DEX";
  let dd = parseInt((ddTxt || "").replace(/\D/g, ""), 10) || 10;
  // Frappe étourdissante du moine (niveau 5) : DD de ki de la fiche, et l'application pose « Étourdi » jusqu'à la fin de son prochain tour
  const moine = carac === "CON" && this.ki ? ficheParNom(Partie.d.fiches || [], this.ki) : null, etourdit = (classesDeFiche(moine || {}).find(c => c.id === "moine")?.niveau || 0) >= 5;
  if (etourdit) dd = 8 + bonusMaitrise(moine.niveau || 1) + modificateur(moine.caracs?.SAG ?? 10);
  const etourdir = (e, r) => {
    if (!etourdit || r.reussi || e.pv <= 0) return r;
    if (this.immuniseEtat(e, "Étourdi")) return { ...r, texte: `${r.texte} : ${e.nom} est immunisé contre l'état étourdi` };
    this.poserEtat(e, "Étourdi"); this.ajouterEffet({ cible: e.nom, etat: "Étourdi", lanceur: moine.nom, fin: { quand: "fin", de: moine.nom }, apresRound: Partie.d.round || 0 });
    return { ...r, texte: `${r.texte} : ${e.nom} est ÉTOURDI jusqu'à la fin du prochain tour de ${moine.nom}` };
  };
  return cibles.split(/[,&]| et /).map(n => n.trim()).filter(Boolean).flatMap(n => {
    const liste = this.trouver(n) ? [this.trouver(n)] : this.vivants().filter(e => sansAccentsC(e.nom).startsWith(sansAccentsC(n)));
    return liste.map(e => etourdir(e, this.renvoyer(e, this.sauvegardeMonstre(e, carac, dd))));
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

// ================= Effets qui durent : concentration, sauvegardes répétées, durées, prises, Esquiver, Aider, obscurité =================
// Partie.d.effets = [{ id, cible, etat, lanceur, sort, conc, sauv: { carac, dd }, fin: { quand: "fin" | "debut", de }, finRound }]
const ETATS_TEXTE = { "jete a terre": "À terre", "jetee a terre": "À terre", "a terre": "À terre", "empoisonne": "Empoisonné", "paralyse": "Paralysé", "effraye": "Effrayé",
  "charme": "Charmé", "aveugle": "Aveuglé", "etourdi": "Étourdi", "entrave": "Entravé", "petrifie": "Pétrifié", "assourdi": "Assourdi", "inconscient": "Inconscient", "neutralise": "Neutralisé" };
const etatDepuisMot = mot => { const t = sansAccentsC(mot || "").replace(/(e?e?s?)$/, m => m); return Object.entries(ETATS_TEXTE).find(([k]) => t.startsWith(k))?.[1] || null; };
ETATS.esquive = /^esquive/; ETATS.aide = /^aide\b/;

Object.assign(Combat, {
  effets() { return (Partie.d.effets ||= []); },
  creature(nom) { return ficheParNom(Partie.d.fiches || [], nom || "") || this.trouver(nom || ""); },
  // Immunités du profil (une ombre ne peut être ni agrippée, ni jetée à terre, ni entravée…)
  immuniseEtat(cr, etat) {
    if (!cr?.modele) return /^(effray|charm)/.test(sansAccentsC(etat)) && (cr?.etats || []).some(x => /^heroisme/.test(sansAccentsC(x)) && /^effray/.test(sansAccentsC(etat)));
    const k = sansAccentsC(etat).split(" (")[0].replace(/e$/, "").trim(), l = sansAccentsC(this.modele(cr.modele)?.immunitesEtats || "");
    return k.length > 4 && l.split(/[,;]| et | and /).some(x => x.trim().replace(/e$/, "") === k);
  },
  // (« Agrippé (par Cthuul 1) » et « Agrippé (par Cthuul 3) » : deux prises, il faut se libérer des deux)
  prises(cr) { return (cr?.etats || []).filter(e => /^agripp/i.test(e)); },
  oterPrise(cr, etat) { cr.etats = (cr.etats || []).filter(e => e !== etat); },
  poserEtat(cr, etat) { if (this.immuniseEtat(cr, etat)) return; const qui = (/^agripp/i.test(etat) && etat.match(/\(par ([^,)]+)/i) || [])[1];
    if (qui) { cr.etats = [...(cr.etats || []).filter(e => !/^agripp/i.test(e) || ((e.match(/\(par ([^,)]+)/i) || [])[1] && sansAccentsC(e.match(/\(par ([^,)]+)/i)[1]) !== sansAccentsC(qui))), etat]; return; }
    const k = sansAccentsC(etat).split(" (")[0]; cr.etats = [...(cr.etats || []).filter(e => sansAccentsC(e).split(" (")[0] !== k), etat]; },
  oterEtat(cr, etat) { const k = sansAccentsC(etat).split(" (")[0]; cr.etats = (cr.etats || []).filter(e => sansAccentsC(e).split(" (")[0] !== k); },
  ajouterEffet(x) {
    // Un même état sur une même cible : le nouvel effet remplace l'ancien
    Partie.d.effets = this.effets().filter(e => !(sansAccentsC(e.cible) === sansAccentsC(x.cible) && sansAccentsC(e.etat) === sansAccentsC(x.etat)));
    const ef = { id: (Partie.d.idEffet = (Partie.d.idEffet || 0) + 1), creeTour: Partie.d.tours || 0, ...x };
    this.effets().push(ef);
    return ef;
  },
  finEffet(ef, raison) {
    Partie.d.effets = this.effets().filter(e => e.id !== ef.id);
    const cr = this.creature(ef.cible);
    if (cr && /^hate\b/.test(sansAccentsC(ef.etat)) && this.vivants().length) { this.poserEtat(cr, "Neutralisé (contrecoup de Hâte)"); this.ajouterEffet({ cible: cr.nom, etat: "Neutralisé (contrecoup de Hâte)", lanceur: ef.lanceur, fin: { quand: "fin", de: cr.nom } }); }
    if (cr && !this.effets().some(e => sansAccentsC(e.cible) === sansAccentsC(ef.cible) && sansAccentsC(e.etat) === sansAccentsC(ef.etat))) this.oterEtat(cr, ef.etat);
    return `fin de « ${ef.etat.replace(/\s*\(.*\)/, "")} » pour ${cr?.nom || ef.cible} (${raison})`;
  },
  // État d'un sort du SRD : « sous peine d'être paralysée », « pour ne pas être charmée »
  etatDuSort(s) {
    const t = sansAccentsC(s?.texte || "");
    for (const m of t.matchAll(/(?:sous peine d |pour ne pas |ou d |et d )etre\s+((?:a terre|jetee? a terre|[a-z]+))/g)) { const e = etatDepuisMot(m[1]); if (e) return e; }
    const m = t.match(/en cas d echec,? (?:la (?:cible|creature) )?est ([a-z]+)/);
    if (m && etatDepuisMot(m[1])) return etatDepuisMot(m[1]);
    const n = t.match(/en cas d echec,? elle se retrouve ([a-z]+)/); if (n && etatDepuisMot(n[1])) return etatDepuisMot(n[1]);   // Motif hypnotique
    return /tentez de charmer/.test(t) ? "Charmé" : null;
  },
  repeteDuSort(s) { return /a la fin de chacun de ses tours[^.]{0,120}(reiterer|refaire|retenter|nouveau jet|rejouer)/.test(sansAccentsC(s?.texte || "")); },

  // Concentration : les effets d'un lanceur qui ne se concentre plus prennent fin ; une prise s'arrête si celui qui agrippe est hors de combat
  nettoyer() {
    const textes = [];
    // Endormi, paralysé, étourdi… : incapable d'agir, on perd aussitôt sa concentration (même sans être blessé)
    for (const cr of [...(Partie.d.fiches || []), ...this.ennemis()]) {
      if (!["paralyse", "etourdi", "inconscient", "petrifie", "neutralise"].some(k => aEtat(cr.etats, k))) continue;
      const c = (cr.etats || []).find(e => /^concentration/i.test(e));
      if (c) { cr.etats = cr.etats.filter(e => !/^concentration/i.test(e)); textes.push(`${cr.nom} ne peut plus agir : sa concentration sur ${c.replace(/^concentration\s*:\s*/i, "")} est perdue`); }
      if (cr.concentration) { textes.push(`${cr.nom} ne peut plus agir : sa concentration sur ${cr.concentration.nom} est perdue`); delete cr.concentration; }
    }
    for (const ef of [...this.effets()]) {
      const cible = this.creature(ef.cible);
      if (!cible || (cible.pv ?? 1) <= 0 && this.trouver(ef.cible)) { Partie.d.effets = this.effets().filter(e => e.id !== ef.id); continue; }
      if (!ef.conc) continue;
      const l = this.creature(ef.lanceur);
      const garde = l && (this.trouver(ef.lanceur) ? l.pv > 0 && l.concentration?.sort === ef.sort
        : (l.etats || []).some(e => sansAccentsC(e) === sansAccentsC(`Concentration : ${ef.sort}`)));
      if (!garde) textes.push(this.finEffet(ef, `${ef.lanceur} ne se concentre plus sur ${ef.sort}`));
    }
    const hors = c => !c || (c.pv ?? 1) <= 0 || ["paralyse", "etourdi", "inconscient", "petrifie", "neutralise"].some(k => aEtat(c.etats, k));
    for (const cr of [...(Partie.d.fiches || []), ...this.ennemis()]) {
      for (const p of (cr.etats || []).filter(e => /^agripp/i.test(e) && /\(par ([^,)]+)/i.test(e))) {
        const qui = p.match(/\(par ([^,)]+)/i)[1].trim();
        if (hors(this.creature(qui))) { this.oterPrise(cr, p); textes.push(this.prises(cr).length ? `${qui} ne tient plus ${cr.nom}, mais il est encore agrippé` : `${cr.nom} n'est plus agrippé (${qui} ne peut plus le tenir)`); }
      }
    }
    return textes;
  },

  // Durée écrite par le MJ dans [ETAT] : « Effrayé (fin du prochain tour de Gobelin 1) », « Paralysé (sauvegarde Sagesse DD 13) », « Empoisonné (1 minute) »
  dureeEtat(cr, brut) {
    const m = brut.match(/^(.*?)\s*\((.*)\)\s*$/);
    if (!m) return null;
    const p = sansAccentsC(m[2]);
    const sauv = p.match(/(?:sauvegarde|js)\s+(?:de\s+)?(force|dexterite|constitution|intelligence|sagesse|charisme)\s+dd\s*(\d+)/);
    const fin = p.match(/(fin|debut) (?:du |de son )?(?:prochain )?tour(?: de (.+))?/);
    const rounds = p.match(/(\d+)\s*(round|tour|minute)/);
    if (!sauv && !fin && !rounds) return null;
    const etat = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    const x = { cible: cr.nom, etat };
    if (sauv) x.sauv = { carac: NOMS_CARAC_LONGS[sauv[1]], dd: +sauv[2] };
    if (fin) x.fin = { quand: fin[1], de: (fin[2] || "").trim() ? (this.creature(fin[2].trim())?.nom || fin[2].trim()) : cr.nom };
    if (rounds && !fin) x.finRound = (Partie.d.round || 0) + +rounds[1] * (rounds[2] === "minute" ? 10 : 1);
    this.ajouterEffet(x);
    return etat;
  },

  // Fins et débuts de tour entre le tour précédent et le nouveau, dans l'ordre d'initiative
  finsDeTour(ordreNoms, ancien, nouveau) {
    const textes = [], jets = [];
    const idx = n => ordreNoms.findIndex(x => sansAccentsC(x) === sansAccentsC(n));
    const i = idx(ancien), j = idx(nouveau);
    if (i >= 0 && j >= 0 && i !== j) {
      const finis = [];
      for (let k = i; k !== j; k = (k + 1) % ordreNoms.length) finis.push(ordreNoms[k]);
      const debuts = [...finis.slice(1), ordreNoms[j]];
      const meme = (a, b) => sansAccentsC(a || "") === sansAccentsC(b || "");
      for (const nom of finis) {
        for (const ef of [...this.effets()]) {
          // « Fin de son prochain tour » : un tour terminé dans la réponse même qui crée l'effet ne compte pas
          if (ef.fin?.quand === "fin" && meme(ef.fin.de, nom) && ef.creeTour !== (Partie.d.tours || 0) && (Partie.d.round || 0) > (ef.apresRound ?? -1)) { textes.push(this.finEffet(ef, `fin du tour de ${nom}`)); continue; }
          if (ef.acide && meme(ef.cible, nom)) {
            const n = lancerJetMJ({ nom: "dégâts", expr: ef.acide }).total, r = this.degats(ef.cible, n, "acide", true);
            this.finEffet(ef, "acide dissipé"); if (r) textes.push(`Fin du tour de ${ef.cible}, l'acide le ronge : ${r.texte}`); continue;
          }
          if (!ef.sauv || !meme(ef.cible, nom)) continue;
          const e = this.trouver(nom), f = !e && ficheParNom(Partie.d.fiches || [], nom);
          const source = ef.sort || ef.etat.toLowerCase();
          if (e && e.pv > 0) {
            const r = this.sauvegardeMonstre(e, ef.sauv.carac, ef.sauv.dd, !!ef.sort);
            textes.push(`Fin du tour de ${e.nom}, nouvelle sauvegarde contre ${source} : ${r.texte}${r.reussi ? " ; " + this.finEffet(ef, "sauvegarde réussie") : ` ; ${e.nom} reste ${ef.etat.toLowerCase()}`}`);
          } else if (f && (f.pv ?? 0) > 0) {
            jets.push({ ...this.jetSauvegardePJ(f, { carac: ef.sauv.carac, dd: ef.sauv.dd, finEffet: ef.id }, source, 0),
              nom: `Fin de ton tour : sauvegarde de ${NOMS_CARACS[ef.sauv.carac]} contre ${source} (DD ${ef.sauv.dd})` });
            textes.push(`Fin du tour de ${f.nom} : il retente sa sauvegarde contre ${source} (bouton 🎲 créé par l'application)`);
          }
        }
      }
      for (const nom of debuts) for (const ef of this.effets()) if (ef.heros && meme(ef.cible, nom)) { const h = ficheParNom(Partie.d.fiches || [], nom); if (h && (h.pv ?? 0) > 0 && (h.pvTemp || 0) < ef.heros) { h.pvTemp = ef.heros; textes.push(`Héroïsme : ${h.nom} a ${ef.heros} PV temporaires`); } }
      for (const nom of debuts) for (const ef of [...this.effets()]) if (ef.fin?.quand === "debut" && meme(ef.fin.de, nom)) textes.push(this.finEffet(ef, `début du tour de ${nom}`));
      if (this.effets().some(x => x.brule)) for (const nom of debuts) { const b = this.bruler(this.trouver(nom)?.nom || nom); textes.push(...b.textes); jets.push(...b.jets); }
      if (this.zonesActives().length) for (const nom of debuts) { const z = this.toucherZones(this.trouver(nom) || ficheParNom(Partie.d.fiches || [], nom)); textes.push(...z.textes); jets.push(...z.jets); }
    }
    for (const ef of [...this.effets()]) if (ef.finRound && (Partie.d.round || 0) >= ef.finRound) textes.push(this.finEffet(ef, "durée écoulée"));
    textes.push(...this.nettoyer());
    return { textes, jets };
  },

  // ---------- Obscurité : la grille connaît les zones sombres ; le groupe porte une lumière (12 m), comme pour le brouillard de la carte ----------
  visionNoir(cr) {
    if (!cr) return 0;
    const f = ficheParNom(Partie.d.fiches || [], cr.nom || "");
    if (f) return parseFloat(((f.sens || (typeof sensDePeuple === "function" ? sensDePeuple(f.peuple) : "")) || "").match(/noir (\d+)/)?.[1] || "0");
    const m = this.modele(cr.modele) || {}, s = sansAccentsC(m.sens || "");
    let best = 0;
    for (const x of s.matchAll(/(?:vision dans le noir|vision aveugle|vision veritable|perception des vibrations)\s*(\d+(?:,\d+)?)\s*m/g)) best = Math.max(best, parseFloat(x[1].replace(",", ".")));
    for (const x of s.matchAll(/(?:darkvision|blindsight|truesight|tremorsense)\s*(\d+)\s*(?:ft|pieds)/g)) best = Math.max(best, +x[1] * 0.3);
    return best;
  },
  // A voit-il B ? (null : pas de carte tactique pour en juger)
  voit(a, b) {
    if (typeof Grille === "undefined" || !a?.nom || !b?.nom) return null;
    try {
      const { nom, positions } = Grille.carte();
      if (!nom || !Grille.aDisposition(nom) || !positions?.length) return null;
      const T = Grille.terrain(nom), pb = Grille.pion(b.nom, positions);
      if (!T || !pb || !Grille.pion(a.nom, positions)) return null;
      const B = Grille.celluleDe(pb, nom);
      if (Grille.lumiereEn(T, B.c, B.r) !== "sombre") return true;
      if ((Partie.d.fiches || []).some(f => { const d = Grille.entre(f.nom, b.nom); return d != null && d <= 12; })) return true;   // éclairé par la lumière du groupe
      const d = Grille.entre(a.nom, b.nom);
      return d != null && d <= this.visionNoir(a);
    } catch (e) { return null; }
  },
  // Effets qui ne valent que pour la prochaine attaque : retirés dès qu'elle est lancée
  consommerSuivante(attaquant, cible) {
    let fait = false;
    for (const [cr, re] of [[cible, /rayon tracant/], [attaquant, /^moquerie cruelle/]]) if (cr && (cr.etats || []).some(x => re.test(sansAccentsC(x)))) {
      Partie.d.effets = this.effets().filter(x => !(sansAccentsC(x.cible) === sansAccentsC(cr.nom) && re.test(sansAccentsC(x.etat)))); cr.etats = cr.etats.filter(x => !re.test(sansAccentsC(x))); fait = true;
    }
    return fait;
  },
  consommerAide(cr) { for (const ef of this.effets().filter(e => sansAccentsC(e.cible) === sansAccentsC(cr.nom) && /^aide/i.test(e.etat))) this.finEffet(ef, "aide utilisée"); this.oterEtat(cr, "Aidé"); },

  // ---------- [ACTION] Varga | Esquiver ; Varga | Aider | Lorien ; Varga | Empoigner | Gobelin 1 ; Varga | Se libérer [/ACTION] ----------
  actionSpeciale(texte) {
    const [qui, quoi, cibleTxt] = texte.split("|").map(x => (x || "").trim());
    const cr = this.creature(qui), q = sansAccentsC(quoi).replace(/defense patiente/, "esquiver");
    if (!cr) return { texte: `Action ignorée : « ${qui} » n'est ni un personnage ni un ennemi en jeu.` };
    if ((cr.pv ?? 1) <= 0) return { texte: `${cr.nom} est hors de combat.` };
    if (/(repren|retrouv|quitt).*forme|forme (normale|humaine)|fin de (la )?forme/.test(q)) {
      const f = ficheParNom(Partie.d.fiches || [], cr.nom);
      if (!f?.forme) return { texte: `${cr.nom} n'est pas transformé.` };
      if (!this.utiliserAction(cr.nom, "bonus")) return { texte: `${cr.nom} a déjà utilisé son action bonus ce tour : il reste ${f.forme.nom}.` };
      return { texte: `${this.finForme(f)} (action bonus)` };
    }
    // Moine qui dépense un point de ki : Défense patiente, Pas du vent → action bonus
    const moine = !!this.ki && sansAccentsC(this.ki) === sansAccentsC(cr.nom);
    if (moine && /esquiv/.test(q)) {
      if (!this.utiliserAction(cr.nom, "bonus")) return { texte: `${cr.nom} a déjà utilisé son action bonus ce tour : Défense patiente est IMPOSSIBLE.` };
      this.poserEtat(cr, "Esquive"); this.ajouterEffet({ cible: cr.nom, etat: "Esquive", fin: { quand: "debut", de: cr.nom } });
      return { texte: `${cr.nom} se met en Défense patiente (action bonus) : il esquive jusqu'au début de son prochain tour (attaques contre lui avec désavantage) et garde son action.` };
    }
    if (/empoign|agripp|saisi/.test(q) && this.immuniseEtat(this.creature(cibleTxt), "Agrippé")) return this.opposer(cr, this.creature(cibleTxt), "prise");
    // Empoigner remplace une attaque, pas toute l'action Attaquer
    if (/esquiv|aid|empoign|agripp|saisi|liber|evad|echapp|prepar|pret/.test(q) && !(/empoign|agripp|saisi/.test(q) ? this.utiliserAttaque(cr.nom) : this.utiliserAction(cr.nom)))
      return { texte: `${cr.nom} a déjà utilisé son action ce tour : « ${quoi} » est IMPOSSIBLE. Il peut encore se déplacer ou utiliser son action bonus.` };
    if (/esquiv/.test(q)) {
      this.poserEtat(cr, "Esquive");
      this.ajouterEffet({ cible: cr.nom, etat: "Esquive", fin: { quand: "debut", de: cr.nom } });
      return { texte: `${cr.nom} esquive jusqu'au début de son prochain tour : les attaques contre lui ont un désavantage (s'il voit l'attaquant) et il a l'avantage aux sauvegardes de Dextérité.` };
    }
    if (/aid/.test(q)) {
      const allie = this.creature(cibleTxt);
      if (!allie) return { texte: `Aider : « ${cibleTxt} » introuvable.` };
      this.poserEtat(allie, `Aidé (par ${cr.nom})`);
      this.ajouterEffet({ cible: allie.nom, etat: `Aidé (par ${cr.nom})`, fin: { quand: "debut", de: cr.nom } });
      return { texte: `${cr.nom} aide ${allie.nom} : avantage à sa prochaine attaque (ou à son prochain test), avant le début du prochain tour de ${cr.nom}.` };
    }
    // Se désengager, Foncer, Se cacher : l'action, ou l'action bonus grâce à la Ruse du roublard (niveau 2)
    if (/desengag|fonc|cach/.test(q)) {
      const f = ficheParNom(Partie.d.fiches || [], cr.nom), ruse = f && classesDeFiche(f).some(c => c.id === "roublard" && c.niveau >= 2);
      const repli = f && /fonc/.test(q) && (f.etats || []).some(x => /^repli expeditif/.test(sansAccentsC(x)));
      const type = (ruse || moine || repli) && !this.tourEnCours(f.nom)?.bonus ? "bonus" : "action";
      // Le déplacement de ce message l'a déjà fait foncer (action déjà comptée) : le bloc du MJ dit la même chose, ce n'est pas une deuxième action
      if (/fonc/.test(q) && f && Grille.aFonce?.(f.nom)) return { texte: "" };
      if (!this.utiliserAction(cr.nom, type)) return { texte: `${cr.nom} a déjà utilisé son action ce tour : « ${quoi} » est IMPOSSIBLE.` };
      const avec = type === "bonus" ? ` (action bonus, ${ruse ? "Ruse" : repli ? "Repli expéditif" : "ki"})` : "";
      if (/desengag/.test(q)) { if (f) Partie.d.desengage = { nom: f.nom, round: Partie.d.round || 0, combat: Partie.d.combatNo || 0 }; return { texte: `${cr.nom} se désengage${avec} : ses déplacements ne provoquent pas d'attaque d'opportunité ce tour-ci` }; }
      if (/fonc/.test(q) && f) Partie.d.fonce = { nom: f.nom, round: Partie.d.round || 0, combat: Partie.d.combatNo || 0 };
      if (/fonc/.test(q)) return { texte: `${cr.nom} fonce${avec} : déplacement doublé ce tour-ci` };
      return f ? { texte: `${cr.nom} cherche à se cacher${avec}`, jets: [{ perso: f.nom, nom: "Discrétion pour se cacher", expr: signe(this.bonusComp(f, ["discretion"])), effet: { dd: 10, carac: "DEX", cache: true, source: "se cacher" } }] } : { texte: `${cr.nom} se cache${avec}` };
    }
    if (/prepar|pret/.test(q)) {
      cr.etats = (cr.etats || []).filter(e => !/^action preparee/.test(sansAccentsC(e)));
      const quoiFaire = (cibleTxt || "agir au bon moment").replace(/[()]/g, "").slice(0, 120), etat = `Action préparée : ${quoiFaire}`;
      this.poserEtat(cr, etat); this.ajouterEffet({ cible: cr.nom, etat, fin: { quand: "debut", de: cr.nom } });
      return { texte: `${cr.nom} se tient prêt : ${quoiFaire}. Dès que cela arrive (avant son prochain tour), il agit avec sa réaction` };
    }
    if (/empoign|agripp|saisi/.test(q)) return this.opposer(cr, this.creature(cibleTxt), "prise");
    if (/eteind|etouff/.test(q)) {
      const c = this.creature(cibleTxt) || cr, ef = this.effets().find(x => sansAccentsC(x.cible) === sansAccentsC(c.nom) && x.etat === "En feu"), f = ficheParNom(Partie.d.fiches || [], cr.nom);
      if (!ef && !(c.etats || []).includes("En feu")) return { texte: `${c.nom} n'est pas en feu.` };
      this.utiliserAction(cr.nom);
      if (!ef?.dd) { this.eteindre(c); return { texte: `${cr.nom} étouffe les flammes : ${c.nom} n'est plus en feu` }; }
      if (f) return { texte: `${f.nom} tente d'éteindre les flammes (Dextérité DD ${ef.dd}).`, jets: [{ perso: f.nom, nom: `Dextérité pour éteindre le feu (DD ${ef.dd})`, expr: signe(modificateur(f.caracs?.DEX ?? 10)), effet: { dd: ef.dd, carac: "DEX", eteindre: c.nom, source: "le feu" } }] };
      const b = modificateur(this.modele(cr.modele)?.caracs?.DEX ?? 10), d = 1 + Math.floor(Math.random() * 20), ok = d + b >= ef.dd; if (ok) this.eteindre(c);
      return { texte: `${cr.nom} tente d'éteindre les flammes (Dextérité DD ${ef.dd}) : ${d + b} → ${ok ? "RÉUSSI, il n'est plus en feu" : "RATÉ, il brûle toujours"}` };
    }
    const acc = this.effets().find(x => x.max && sansAccentsC(x.cible) === sansAccentsC(cr.nom));
    if (/liber|evad|echapp|detach|arrach/.test(q) && acc) { this.finEffet(acc, "arrachée"); this.oterEtat(cr, acc.etat); return { texte: `${cr.nom} arrache ${acc.de} : elle ne boit plus son sang` }; }
    if (/liber|evad|echapp/.test(q)) {
      const p = (cr.etats || []).find(e => /^agripp/i.test(e));
      // Entravé (Enchevêtrement, Toile d'araignée, filet…) : un test de Force contre le DD du sort ou de la créature
      if (!p && aEtat(cr.etats, "entrave")) {
        const ef = this.effets().find(x => sansAccentsC(x.cible) === sansAccentsC(cr.nom) && /^entrav/i.test(x.etat)), fL = ef && ficheParNom(Partie.d.fiches || [], ef.lanceur || ""), s = ef?.sort && this.sort(ef.sort);
        let dd = ef?.sauv?.dd || (fL && s && this.lanceur(fL, s)?.dd) || 0;
        if (!dd) for (const e of [this.trouver(ef?.lanceur || ""), ...this.vivants()].filter(Boolean)) { const m = this.modele(e.modele) || {}; if (ef?.sort && ef.lanceur === e.nom) dd = this.sortsDe(m)?.dd || 0; dd ||= +((sansAccentsC(JSON.stringify(m.actions || [])).match(/test de force dd (\d+)/) || [])[1] || 0); if (dd) break; }
        dd ||= 12;
        const f = ficheParNom(Partie.d.fiches || [], cr.nom);
        if (f) return { texte: `${f.nom} tente de se dégager (test de Force DD ${dd}).`, jets: [{ perso: f.nom, nom: `Force pour se dégager (DD ${dd})`, expr: signe(modificateur(beteDe(f)?.caracs?.FOR ?? f.caracs?.FOR ?? 10)), effet: { dd, carac: "FOR", liberation: "Entravé", source: "l'entrave" } }] };
        const b = modificateur(this.modele(cr.modele)?.caracs?.FOR ?? 10), d = 1 + Math.floor(Math.random() * 20), ok = d + b >= dd;
        if (ok) this.degager(cr);
        return { texte: `${cr.nom} tente de se dégager (test de Force DD ${dd}) : ${d} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${d + b} → ${ok ? `RÉUSSI, ${cr.nom} n'est plus entravé` : "RATÉ, toujours entravé"}` };
      }
      if (!p) return { texte: `${cr.nom} n'est ni agrippé ni entravé.` };
      const dd = +((p.match(/(?:evasion|évasion|escape)\s*(?:DD|DC)?\s*(\d+)/i) || [])[1] || 0);
      const qui2 = (p.match(/\(par ([^,)]+)/i) || [])[1]?.trim();
      const f = ficheParNom(Partie.d.fiches || [], cr.nom);
      if (f && dd) return { texte: `${f.nom} tente de se libérer (évasion DD ${dd}) : Athlétisme ou Acrobaties.`,
        jets: [{ perso: f.nom, nom: `Athlétisme ou Acrobaties pour se libérer (DD ${dd})`, expr: signe(this.bonusComp(f, ["athletisme", "acrobaties"])), effet: { dd, carac: "FOR", liberation: true, source: "la prise" } }] };
      return this.opposer(cr, qui2 ? this.creature(qui2) : null, "evasion");
    }
    // Chercher, Utiliser un objet, Parler… : rien à calculer. L'action est comptée, sans message d'erreur devant les joueurs
    this.utiliserAction(cr.nom);
    return { texte: "" };
  },
  eteindre(cr) { if (!cr) return; this.oterEtat(cr, "En feu"); Partie.d.effets = this.effets().filter(x => !(sansAccentsC(x.cible) === sansAccentsC(cr.nom) && x.etat === "En feu")); },
  // Action préparée (« j'attends que l'ogre s'approche et je le frappe ») : l'ennemi vient d'agir → l'attaque part toute seule, avec la réaction.
  // Le MJ oubliait de la déclencher. Sort ou autre geste : simple rappel au MJ.
  declencherPreparees(avant) {
    const jets = [], notes = [];
    for (const f of Partie.d.fiches || []) {
      const etat = (f.etats || []).find(e => /^action preparee/.test(sansAccentsC(e)));
      if (!etat || !(avant || []).includes(f.nom) || (f.pv ?? 1) <= 0 || this.reactionUtilisee(f.nom) || ["paralyse", "etourdi", "inconscient", "petrifie", "neutralise"].some(k => aEtat(f.etats, k))) continue;
      const t = sansAccentsC(etat).replace(/^action preparee\s*:\s*/, ""), round = Partie.d.round || 0;
      const nomme = this.vivants().filter(e => t.includes(sansAccentsC(e.nom)) || t.includes(sansAccentsC(e.nom).replace(/\s*\d+$/, "")));
      const agi = (nomme.length ? nomme : /ennemi|monstre|creature|quelqu.un|quelque chose|premier/.test(t) ? this.vivants() : []).filter(e => e.dernierTour === (Partie.d.tours || 0) || Partie.d.elans?.[sansAccentsC(e.nom)]?.tour === (Partie.d.tours || 0));
      if (!agi.length) continue;
      const bouge = e => Partie.d.elans?.[sansAccentsC(e.nom)]?.tour === (Partie.d.tours || 0), d = e => Grille.entre(f.nom, e.nom) ?? 1.5;
      const approche = /approch|avance|vient|portee|contact|passe|entre/.test(t), veut = agi.filter(e => !approche || bouge(e) || d(e) <= 1.5).sort((a, b) => d(a) - d(b))[0];
      if (!veut) continue;
      if (!/frapp|attaqu|poignard|tir|cogn|coup|fleche|epee|hache|transperc|taill/.test(t) || /\bsort\b|lance (boule|rayon|trait|eclair)/.test(t)) { notes.push(`${f.nom} avait préparé : « ${t} ». ${veut.nom} vient d'agir : si la condition est remplie, joue sa réaction maintenant.`); continue; }
      const armes = attaquesFiche(f).filter(a => a.nom !== "Mains nues").sort((a, b) => b.attaque - a.attaque), dite = armeDans(t), loin = a => ARMES.find(x => x.nom === a.nom)?.portee === "d";
      const a = armes.find(x => dite && x.nom === dite.nom) || (/\btir|fleche|carreau/.test(t) && armes.find(loin)) || (d(veut) <= 1.5 ? armes.find(x => !loin(x)) : approche && /frapp|cogn|epee|hache|masse|poignard|taill/.test(t) && armes.some(x => !loin(x)) ? null /* il attend le contact, il ne sort pas son arbalète */ : armes.find(loin)) || (d(veut) <= 1.5 ? { nom: "mains nues", attaque: calculerAttaque(f, "mains nues").attaque } : null);
      if (!a || (d(veut) > 1.5 && !loin(a))) continue;   // hors d'allonge : il attend encore
      jets.push({ perso: f.nom, nom: `Attaque (action préparée, réaction) : ${a.nom}`, expr: signe(a.attaque), cible: veut.nom });
      notes.push(`${f.nom} déclenche son action préparée contre ${veut.nom} (réaction, dé demandé par l'application)`);
    }
    return { jets, notes };
  },
  degager(cr) { this.oterEtat(cr, "Entravé"); Partie.d.effets = this.effets().filter(x => !(sansAccentsC(x.cible) === sansAccentsC(cr.nom) && /^entrav/i.test(x.etat))); },
  // Meilleur bonus parmi des compétences (personnage : sa fiche ; monstre : son profil)
  bonusComp(cr, comps) {
    const f = ficheParNom(Partie.d.fiches || [], cr.nom || "");
    const carac = c => /acrobat/.test(c) ? "DEX" : "FOR";
    if (f) return Math.max(...comps.map(c => { const l = (f.competences || []).find(x => sansAccentsC(x).startsWith(c)); return l ? +((l.match(/[+-]\s*\d+/) || ["+0"])[0].replace(/\s/g, "")) : modificateur(f.caracs?.[carac(c)] ?? 10); }));
    const m = this.modele(cr.modele) || {}, t = sansAccentsC(m.competences || "");
    const en = { athletisme: "athletics", acrobaties: "acrobatics" };
    return Math.max(...comps.map(c => { const x = t.match(new RegExp(`(?:${c}|${en[c]})\\s*([+-]\\s*\\d+)`)); return x ? +x[1].replace(/\s/g, "") : modificateur(m.caracs?.[carac(c)] ?? 10); }));
  },
  // Empoigner (Athlétisme contre Athlétisme ou Acrobaties) et s'en libérer (l'inverse) : l'application lance pour le monstre, le joueur lance son dé
  opposer(a, b, type) {
    if (!a || !b) return { texte: `${type === "prise" ? "Empoigner" : "Se libérer"} : il faut un personnage et un ennemi en jeu.` };
    const fa = ficheParNom(Partie.d.fiches || [], a.nom), fb = ficheParNom(Partie.d.fiches || [], b.nom);
    if (!!fa === !!fb) return { texte: `${type === "prise" ? "Empoigner" : "Se libérer"} : il faut un personnage et un ennemi.` };
    if (type === "prise" && this.immuniseEtat(b, "Agrippé")) return { texte: `${b.nom} ne peut pas être agrippé (immunité : son corps n'offre pas de prise). Empoigner est IMPOSSIBLE ; ${a.nom} garde son action et peut faire autre chose.` };
    const d20 = 1 + Math.floor(Math.random() * 20);
    const compsA = type === "prise" ? ["athletisme"] : ["athletisme", "acrobaties"], compsB = type === "prise" ? ["athletisme", "acrobaties"] : ["athletisme"];
    if (fa) {
      // Le personnage agit : l'ennemi se défend (le personnage doit faire plus, l'égalité garde la situation)
      const b2 = this.bonusComp(b, compsB), t = d20 + b2;
      return { texte: `${fa.nom} tente ${type === "prise" ? "d'empoigner" : "d'échapper à la prise de"} ${b.nom} : ${b.nom} oppose ${d20} ${signe(b2)} = ${t}. ${fa.nom} doit faire ${t + 1} ou plus.`,
        jets: [{ perso: fa.nom, nom: `${type === "prise" ? "Athlétisme pour empoigner" : "Athlétisme ou Acrobaties pour échapper à"} ${b.nom} (DD ${t + 1})`, expr: signe(this.bonusComp(fa, compsA)), opposition: { type, cible: b.nom, dd: t + 1 } }] };
    }
    // Le monstre agit : il lance son dé, le personnage résiste (l'égalité garde la situation : il lui faut au moins le total)
    if (b.pv <= 0) return { texte: `${b.nom} est hors de combat.` };
    const ba = this.bonusComp(a, compsA), t = d20 + ba;
    const effet = type === "prise" ? { dd: t, carac: "FOR", source: `la prise de ${a.nom}`, etat: `Agrippé (par ${a.nom})` } : { dd: t, carac: "FOR", source: `l'évasion de ${a.nom}`, maintien: a.nom };
    return { texte: `${a.nom} ${type === "prise" ? `tente d'empoigner ${fb.nom}` : `tente d'échapper à la prise de ${fb.nom}`} : ${d20} ${signe(ba)} = ${t}. ${fb.nom} résiste (DD ${t}).`,
      jets: [{ perso: fb.nom, nom: `${type === "prise" ? "Athlétisme ou Acrobaties contre la prise de" : "Athlétisme pour retenir"} ${a.nom} (DD ${t})`, expr: signe(this.bonusComp(fb, compsB)), effet }] };
  },
  // Résultat d'un jet d'opposition lancé par un joueur (bousculade, prise, évasion)
  resoudreOpposition(j, res) {
    const b = j.bousculade || j.opposition, cibleE = this.trouver(b.cible), reussi = !res.echecAuto && res.total >= b.dd;
    let t;
    if (j.bousculade) {
      if (reussi && cibleE && b.aTerre) this.poserEtat(cibleE, "À terre");
      t = reussi ? `${cibleE?.nom || b.cible} est ${b.aTerre ? "jeté à terre" : `repoussé de 1,5 m${cibleE && Grille.pousser(cibleE.nom, j.perso) ? " (son pion est déjà déplacé, sans attaque d'opportunité)" : " (quelque chose le bloque : il ne bouge pas)"}`}` : `${cibleE?.nom || b.cible} tient bon`;
      return { bon: reussi, texte: reussi ? "Réussi !" : "Raté…", pourMJ: `bousculade ${reussi ? "RÉUSSIE" : "RATÉE"} (DD ${b.dd}) : ${t}` };
    }
    const f = ficheParNom(Partie.d.fiches || [], j.perso);
    if (b.type === "prise") { if (reussi && cibleE) this.poserEtat(cibleE, `Agrippé (par ${f?.nom || j.perso})`); t = reussi ? `${b.cible} est agrippé (vitesse 0)` : `${b.cible} lui échappe`; }
    else { if (reussi && f) this.oterEtat(f, "Agrippé"); t = reussi ? `${f?.nom || j.perso} se libère de ${b.cible}` : `${b.cible} le retient`; }
    return { bon: reussi, texte: reussi ? "Réussi !" : "Raté…", pourMJ: `${b.type === "prise" ? "empoigner" : "se libérer"} ${reussi ? "RÉUSSI" : "RATÉ"} (DD ${b.dd}) : ${t}` };
  },

  // ---------- Mémoire des ennemis qui survivent (nommés ou en fuite) jusqu'au prochain repos long ----------
  memoriserSurvivants() {
    const s = (Partie.d.survivants ||= {});
    for (const e of this.ennemis().filter(x => x.pv > 0 && (x.nomPropre || (x.etats || []).some(t => /en fuite|rendu/i.test(t))))) {
      s[e.nomPropre ? sansAccentsC(e.nom) : "modele:" + sansAccentsC(e.modele)] = { pv: e.pv, usages: e.usages, sortsJour: e.sortsJour, emplacements: e.emplacements, resistanceLegendaire: e.resistanceLegendaire };
    }
    // Les effets portés par des ennemis ou lancés par eux s'arrêtent avec le combat
    Partie.d.effets = this.effets().filter(ef => !this.trouver(ef.cible) && !(ef.conc && this.trouver(ef.lanceur)));
    for (const f of Partie.d.fiches || []) f.etats = (f.etats || []).filter(t => !/^(agripp|esquive|aide)/i.test(sansAccentsC(t)));
  },
  restaurerSurvivant(e) {
    const s = Partie.d.survivants || {}, k = e.nomPropre ? sansAccentsC(e.nom) : "modele:" + sansAccentsC(e.modele), m = s[k];
    if (!m) return false;
    Object.assign(e, Object.fromEntries(Object.entries(m).filter(([, v]) => v != null)));
    delete s[k];
    return true;
  },
});

// Ajout d'ennemis : un ennemi qui revient garde ses blessures et ses capacités dépensées
const ajouterSansMemoire = Combat.ajouter.bind(Combat);
Combat.ajouter = function (texte, notifications) {
  const avant = new Set(this.ennemis().map(e => e.nom));
  const r = ajouterSansMemoire(texte, notifications);
  for (const e of this.ennemis().filter(x => !avant.has(x.nom))) if (this.restaurerSurvivant(e)) notifications?.push(`🩸 ${e.nom} revient avec ${e.pv}/${e.pvMax} PV et ses capacités déjà dépensées`);
  return r;
};

// Dégâts infligés à un ennemi : sauvegarde de concentration (DD 10 ou moitié des dégâts), fin des prises et des sorts à 0 PV
const degatsSansConcentration = Combat.degats.bind(Combat);
Combat.degats = function (nom, quantite, type, magique) {
  const r = degatsSansConcentration(nom, quantite, type, magique);
  if (!r) return r;
  const e = r.e;
  if (e.concentration && r.n > 0) {
    if (e.pv <= 0) { r.texte += ` ; ${e.nom} perd sa concentration sur ${e.concentration.nom}`; delete e.concentration; }
    else {
      const dd = Math.max(10, Math.floor(r.n / 2)), s = this.sauvegardeMonstre(e, "CON", dd);
      r.texte += ` ; concentration sur ${e.concentration.nom} : ${s.texte}${s.reussi ? "" : ` → ${e.nom} PERD sa concentration`}`;
      if (!s.reussi) delete e.concentration;
    }
  }
  const fins = this.nettoyer();
  if (fins.length) r.texte += " ; " + fins.join(" ; ");
  return r;
};

// ================= Tour d'un personnage : déplacement, action et action bonus, en plusieurs messages =================
// Partie.d.tourPJ = { nom, attaques, autres (actions autres qu'Attaquer), bonus, actionsMax (2 avec Fougue), fini }
Object.assign(Combat, {
  tourEnCours(nom) { const t = Partie.d.tourPJ; return t && sansAccentsC(t.nom) === sansAccentsC(nom || "") ? t : null; },
  parAction(nom) { const f = ficheParNom(Partie.d.fiches || [], nom || ""); return f && typeof attaquesParAction === "function" ? Math.max(1, attaquesParAction(f)) : 1; },
  actionsUtilisees(t) { return (t.autres || 0) + (t.attaques ? Math.ceil(Math.min(t.attaques, this.parAction(t.nom) * (t.actionsMax || 1)) / this.parAction(t.nom)) : 0); },
  // Une action (ou action bonus) autre qu'une attaque : refusée si elle est déjà utilisée ce tour
  utiliserAction(nom, type = "action") {
    const t = this.tourEnCours(nom);
    if (!t) return true;
    if (type === "bonus") { if (t.bonus) return false; t.bonus = true; return true; }
    if (this.actionsUtilisees(t) >= (t.actionsMax || 1)) return false;
    t.autres = (t.autres || 0) + 1;
    return true;
  },
  // Bousculer ou empoigner : une des attaques de l'action Attaquer (un guerrier de niveau 5 peut encore frapper ensuite)
  utiliserAttaque(nom) {
    const t = this.tourEnCours(nom); if (!t) return true;
    // (le coup en action bonus du moine est compté dans « attaques » : on ne dépasse jamais les attaques de l'action Attaquer)
    if ((t.attaques || 0) >= this.parAction(nom) * Math.max(0, (t.actionsMax || 1) - (t.autres || 0))) return false;
    t.attaques = (t.attaques || 0) + 1; return true;
  },
  // Attaques permises ce tour : celles de l'action Attaquer (×2 avec Fougue), +1 avec l'action bonus
  attaquesPermises(nom) {
    const t = this.tourEnCours(nom);
    if (!t) return Infinity;
    const hate = (ficheParNom(Partie.d.fiches || [], nom)?.etats || []).some(x => /^hate\b/.test(sansAccentsC(x))) ? 1 : 0;
    return hate + this.parAction(nom) * Math.max(0, (t.actionsMax || 1) - (t.autres || 0)) + (t.deluge ? 2 : t.bonus || !this.attaqueBonusPossible(nom) ? 0 : 1);
  },
  // Attaque en action bonus possible ? Deux armes légères (combat à deux armes), moine (arts martiaux), dons et capacités qui l'accordent
  attaqueBonusPossible(nom) {
    const f = ficheParNom(Partie.d.fiches || [], nom || "");
    if (!f) return true;
    const capa = sansAccentsC([...(f.capacites || []), f.classe || "", ...(f.dons || [])].join(" "));
    if (/moine|arts martiaux|frenesie|expert en armes d'hast|maitre des armes d'hast|maitre-arbaletrier|maitre arbaletrier/.test(capa)) return true;
    const txt = sansAccentsC((f.inventaire || []).join(" ; "));
    const n = (txt.match(/dague|epee courte|hachette|cimeterre|marteau leger|serpe/g) || []).length + (/(\d+|deux|2) (dagues|hachettes)/.test(txt) ? 1 : 0);
    return n >= 2;
  },
  resumeTour(nom) {
    const t = this.tourEnCours(nom);
    if (!t) return null;
    const reste = typeof Grille !== "undefined" && Grille.resteDeplacement ? Grille.resteDeplacement(t.nom) : null;
    const par = this.parAction(t.nom), utilisees = this.actionsUtilisees(t);
    const attaquesRestantes = t.attaques && t.attaques % par && utilisees <= (t.actionsMax || 1) ? par - (t.attaques % par) : 0;
    return { nom: t.nom, action: utilisees < (t.actionsMax || 1), attaquesRestantes, bonus: !t.bonus, reste };
  },
  contexteTour() {
    const r = Partie.d.tourPJ && this.resumeTour(Partie.d.tourPJ.nom);
    if (!r) return "";
    const m = r.reste != null ? `${String(r.reste).replace(".", ",")} m de déplacement` : "son déplacement";
    return `[TOUR EN COURS — ${r.nom}] il lui reste : ${r.action ? "son ACTION" : r.attaquesRestantes ? `${r.attaquesRestantes} attaque(s) de son action Attaquer` : "plus d'action"}, ${r.bonus ? "son action bonus (si un pouvoir le permet)" : "plus d'action bonus"}, ${m}. Son tour ne finit que quand il a utilisé son action et n'annonce plus rien, ou quand il dit qu'il a fini.`;
  },
});


// ================= Réactions des joueurs à une attaque de monstre =================
// L'application lance les attaques des monstres tout de suite ; pendant que la table regarde les dés,
// un personnage touché peut encore réagir : Bouclier, Esquive instinctive, Parade de projectiles, Représailles infernales.
Object.assign(Combat, {
  noterCoup(c) { const id = this.coups.length + 1; this.coups.push({ id, ...c }); return id; },
  viderCoups() { Partie.d.coups = []; },
  protectionsEnAttente() { return this.coups.filter(c => c.enAttente); },
  // Allié voisin de la cible, bouclier au bras, style Protection, réaction libre, qui voit l'attaquant
  protecteur(f, e) {
    for (const p of Partie.d.fiches || []) {
      if (sansAccentsC(p.nom) === sansAccentsC(f.nom) || (p.pv ?? 0) <= 0) continue;
      if ((p.etats || []).some(x => /inconscient|paralys|etourdi|neutralis|petrifi|mort|endormi/i.test(sansAccentsC(x)))) continue;
      if (!(p.capacites || []).some(c => /style de combat\W+protection|^protection\s*[:—–-].*(desavantage|bouclier)/.test(sansAccentsC(c)))) continue;
      if (typeof bouclierPorte === "function" && !bouclierPorte(p)) continue;
      if (this.reactionUtilisee(p.nom) || this.coups.some(c => c.enAttente && c.protecteur === p.nom)) continue;
      if (typeof Grille === "undefined") continue;
      const d = Grille.entre(p.nom, f.nom);
      if (d == null || d > 1.5) continue;
      const v = Grille.ligneDeVue(p.nom, e.nom);
      if (v && v.vue === false) continue;
      return p;
    }
    return null;
  },
  // Les joueurs ont décidé : on révèle le dé (le plus bas des deux si le protecteur s'interpose) et on applique
  resoudreProtection(id, protege) {
    const c = this.coups.find(x => x.id === id);
    if (!c || !c.enAttente) return null;
    const f = ficheParNom(Partie.d.fiches || [], c.cible), e = this.trouver(c.attaquant) || { nom: c.attaquant };
    if (protege && this.reactionUtilisee(c.protecteur)) protege = false;
    if (protege) this.utiliserReaction(c.protecteur);
    const [t1, t2] = c.tirages;
    const des = protege ? (c.av > 0 ? [t1] : [t1, c.bis]) : c.tirages;
    const naturel = protege ? (c.av > 0 ? t1 : Math.min(t1, c.bis)) : (c.av > 0 ? Math.max(t1, t2) : t1);
    const total = naturel + c.bonus;
    const ca = f ? (caDepuisFiche(f) ?? f.ca) + (c.abri || 0) : null;
    const touche = naturel === 20 || (naturel !== 1 && (ca == null || total >= ca));
    const critique = naturel === 20 || (touche && c.special === "critique-auto");
    let ligne = `${c.attaquant} attaque ${c.cible} (${c.arme}) : `;
    if (protege) ligne += `${c.protecteur} s'interpose avec son bouclier (Protection, sa réaction) → ${c.av > 0 ? "l'avantage est annulé" : "désavantage"} : `;
    else ligne += `${c.protecteur} ne s'interpose pas : `;
    ligne += `${des.length > 1 ? `${des.join(" et ")} (${protege ? "désavantage" : "avantage"}) → ` : ""}${naturel} + ${c.bonus} = ${total}${ca != null ? ` contre CA ${ca}` : ""}`;
    if (critique) ligne += naturel === 20 ? " → COUP CRITIQUE" : " → TOUCHÉ, CRITIQUE AUTOMATIQUE (cible neutralisée)";
    else if (naturel === 1) ligne += " → 1 naturel, RATÉ";
    else ligne += touche ? " → TOUCHÉ" : " → RATÉ";
    const jets = [];
    Object.assign(c, { enAttente: false, naturel, total, ca, critique, apres: 0, avant: f ? JSON.stringify(f) : "{}", protege });
    if (touche && f) {
      const m = this.modele(e.modele) || {};
      const a = [...(m.actions || []), ...(m.reactions || []), ...(m.legendaires || [])].find(x => x.nom === c.action);
      let degatsTotal = 0, apres = 0;
      const parts = (a ? this.degatsDuCoup(e, a, typeof Grille !== "undefined" ? Grille.entre(e.nom, f.nom) : null).concat((this.avCourant = c.protege ? 0 : c.av, this.degatsBonus(e, a, f))) : []).map(dg => {
        const n = lancerJetMJ({ nom: "dégâts", expr: dg.des }, critique);
        degatsTotal += n.total; apres += this.reductionPJ(f, n.total, dg.type);
        return `${n.total} dégâts ${dg.type}${dg.note ? ` (${dg.note})` : ""}`;
      });
      c.apres = apres;
      ligne += parts.length ? ` : ${parts.join(" + ")}` : "";
      this.acteur = e.nom;
      if (degatsTotal) ligne += ` → ${this.degatsPJ(f, apres, "", critique).replace(/^(\S+ subit \d+ dégâts)/, "$1 au total")}${apres < degatsTotal ? " (résistance)" : ""}`;
      this.acteur = null;
      ligne += ".";
      if (a) { const ef = this.effetsTouche(e, a, f, ligne); ligne += ef.texte; jets.push(...ef.jets); }
      if (degatsTotal) { const jc = this.jetConcentration(f, apres); if (jc) jets.push(jc); }
    } else ligne += ".";
    c.texteFinal = ligne;
    if (typeof Journal !== "undefined" && Journal.ajouter) try { Journal.ajouter(`⚙️ ${ligne}`); } catch {}
    return { texte: ligne, jets, cible: c.cible };
  },
  // Remplace les attaques cachées par leur résultat (ou par « en attente »)
  texteProtections(t, masque = false) {
    let r = String(t || "");
    for (const c of this.coups.filter(x => x.protecteur)) {
      const marque = `${c.attaquant} attaque ${c.cible} (${c.arme}) : dé caché, ${c.protecteur} peut s'interposer (Protection) ⟦PROTECTION ${c.id}⟧`;
      if (!r.includes(marque)) continue;
      r = r.split(marque).join(c.texteFinal ? c.texteFinal : masque ? marque.replace(/\s*⟦PROTECTION \d+⟧/, "") : marque);
    }
    return r;
  },

  connaitSort(f, nom) {
    const n = sansAccentsC(nom);
    const liste = [...(f.sorts || []), ...(f.sortsPrepares || [])].map(x => sansAccentsC(renommerSort(nomSort(x))).replace(/[’']/g, "'"));
    if (!liste.includes(n)) return false;
    // Lanceur qui prépare (magicien) : le sort doit être préparé
    if (f.sortsPrepares?.length && infoPreparation(f) && !f.sortsPrepares.map(x => sansAccentsC(renommerSort(x))).includes(n)
      && !(f.sorts || []).some(x => sansAccentsC(renommerSort(nomSort(x))) === n && /toujours prepare/i.test(sansAccentsC(x)))) return false;
    return true;
  },
  // Pourquoi ce sort ne peut pas être lancé maintenant ("" si rien ne l'empêche) : même règle sur la TV et les téléphones
  motifSort(f, nom) {
    try {
      const m = Telephones.vueMagie(f), n = sansAccentsC(renommerSort(nom)), s = m && m.sorts.find(x => sansAccentsC(renommerSort(x.n)) === n || (x.a && sansAccentsC(x.a) === n));
      if (!s) return "";
      if (f.forme && (classesDeFiche(f).find(c => c.id === "druide")?.niveau || 0) < 18) return "forme sauvage";
      if (m.bloc) return "impossible";
      if (s.np && !s.r) return "pas préparé";
      if (s.v > 0 && !s.sans && m.limite && !(s.r && !m.combat) && !m.emp.some(([k, r]) => k >= s.v && r > 0) && !(m.pacte && m.pacte[1] > 0 && m.pacte[0] >= s.v)) return "plus d'emplacement";
      if (m.combat && s.np) return "pas préparé";
      if (m.combat && s.t === "a" && m.noAction) return "action utilisée";
      if (m.combat && s.t === "b" && m.noBonus) return "action bonus utilisée";
      if (s.t === "r" && m.noReaction) return "réaction utilisée";
      if (m.combat && s.o && s.p != null) { const c = (Telephones.vueCombat(f).cibles || []).filter(x => x.e); if (c.length && c.every(x => x.g || x.m || x.d > s.p)) return "hors de portée"; }
    } catch { }
    return "";
  },
  // Ce qu'il reste à un personnage en combat (barre toujours visible sur la TV et les téléphones)
  economie(f) {
    if (!this.vivants().length || (f.pv ?? 1) <= 0) return null;
    const r = this.resumeTour(f.nom);
    return { t: r ? 1 : 0, ...(r ? { a: r.action ? 1 : 0, n: r.attaquesRestantes || 0, b: r.bonus ? 1 : 0, m: r.reste } : {}), r: this.reactionUtilisee(f.nom) ? 0 : 1 };
  },
  emplacementLibre(f) {
    const e = this.lireEmplacements(f);
    return (e.pacte?.reste > 0) || Object.values(e.niveaux).some(x => x.reste > 0);
  },
  deNom(n) { return /^[aeiouyhâàéèêîôû]/i.test(n) ? `d'${n}` : `de ${n}`; },
  aCapacite(f, re) { return (f.capacites || []).some(c => re.test(sansAccentsC(c))); },
  // Réactions proposées pour les coups de cette réponse (une réaction par personnage et par round)
  reactionsPossibles() {
    const offres = [], vus = new Set();
    // Contresort : n'importe quel lanceur du groupe à 18 m qui voit le monstre, contre un sort de niveau 1 ou plus
    // (trop tard dès qu'une sauvegarde contre ce sort a été lancée)
    const lance = c => c.sauv && typeof guide !== "undefined" && guide.jets.some(j => j.resultat && j.effet?.lanceur === c.attaquant && j.effet.sort === c.sort);
    for (const c of this.coups) if (c.sort && c.niv > 0 && !lance(c) && !c.reagi && !c.refus?.contresort && this.trouver(c.attaquant)?.pv > 0) for (const f of Partie.d.fiches || []) {
      if ((f.pv ?? 0) <= 0 || f.forme || this.reactionUtilisee(f.nom) || !this.connaitSort(f, "Contresort") || (f.etats || []).some(e => /inconscient|paralys|etourdi|neutralis|petrifi|mort|endormi/i.test(sansAccentsC(e)))) continue;
      const E = this.lireEmplacements(f), niv = [...Object.entries(E.niveaux).filter(([n, x]) => +n >= 3 && x.reste > 0).map(([n]) => +n), ...(E.pacte?.reste > 0 && E.pacte.niveau >= 3 ? [E.pacte.niveau] : [])].sort((a, b) => a - b)[0]; if (!niv) continue;
      const d = Grille.entre(f.nom, c.attaquant); if ((d != null && d > 18) || Grille.ligneDeVue(f.nom, c.attaquant)?.vue === false) continue;
      if (!vus.has(`${f.nom}|contre|${c.attaquant}|${c.sort}`)) { vus.add(`${f.nom}|contre|${c.attaquant}|${c.sort}`); offres.push({ coup: c.id, perso: f.nom, type: "contresort", libelle: `🚫 ${f.nom} : Contresort (${niv >= c.niv ? "annule" : `tente d'annuler, DD ${10 + c.niv},`} ${c.sort} ${this.deNom(c.attaquant)})` }); }
    }
    for (const c of this.coups) {
      if (c.sauv) continue;
      const f = ficheParNom(Partie.d.fiches || [], c.cible);
      if (!f || c.reagi || c.enAttente || this.coups.some(x => x.enAttente && x.cible === c.cible)) continue;
      const av = JSON.parse(c.avant);
      if ((av.pv ?? 0) <= 0 || (av.etats || []).some(e => /inconscient|paralys|etourdi|neutralis|petrifi|mort/i.test(sansAccentsC(e)))) continue;
      if (this.reactionUtilisee(f.nom)) continue;
      const cle = t => `${f.nom}|${t}`;
      const ajoute = (type, libelle) => { if (!c.refus?.[type] && !vus.has(cle(type))) { vus.add(cle(type)); offres.push({ coup: c.id, perso: f.nom, type, libelle }); } };
      if (c.naturel !== 20 && c.ca != null && c.total < c.ca + 5 && this.connaitSort(f, "Bouclier") && this.emplacementLibre(f))
        ajoute("bouclier", `🛡️ ${f.nom} : Bouclier (CA ${c.ca} → ${c.ca + 5}, l'attaque ${this.deNom(c.attaquant)} rate)`);
      if (c.projectile && c.apres > 0 && this.connaitSort(f, "Bouclier") && this.emplacementLibre(f)) ajoute("bouclier", `🛡️ ${f.nom} : Bouclier (les projectiles magiques ${this.deNom(c.attaquant)} ne font aucun dégât)`);
      if (c.apres > 0 && !c.projectile && this.aCapacite(f, /esquive instinctive|esquive surnaturelle/))
        ajoute("esquive", `🤸 ${f.nom} : Esquive instinctive (dégâts ${this.deNom(c.attaquant)} divisés par 2)`);
      if (c.apres > 0 && c.distance && this.aCapacite(f, /parade de projectiles/))
        ajoute("parade", `✋ ${f.nom} : Parade de projectiles (moins de dégâts ${this.deNom(c.attaquant)})`);
      if (c.apres > 0 && this.connaitSort(f, "Représailles infernales") && this.emplacementLibre(f) && this.trouver(c.attaquant)?.pv > 0)
        ajoute("represailles", `🔥 ${f.nom} : Représailles infernales contre ${c.attaquant}`);
    }
    return offres;
  },
  // Le joueur préfère garder sa réaction : elle n'est plus proposée pour les coups de cette réponse
  refuserReaction(perso, type) { if (type === "contresort") { this.coups.filter(c => c.sort).forEach(c => { (c.refus ||= {}).contresort = true; }); return; }
    this.coups.filter(c => sansAccentsC(c.cible) === sansAccentsC(perso)).forEach(c => { (c.refus ||= {})[type] = true; }); },
  // Applique la réaction : la fiche revient à son état d'avant le coup, puis les coups de cette réponse sont rejoués
  contresort(c, nom) {
    const f = ficheParNom(Partie.d.fiches || [], nom), e = this.trouver(c.attaquant); if (!f || !e) return null;
    const r = this.lancerSort(`${f.nom} | Contresort | 3 | ${e.nom}`); if (!this.reactionUtilisee(f.nom)) return { texte: r.texte };
    const niv = +((r.texte.match(/emplacement de niveau (\d+)/) || [])[1] || 3);
    this.coups.filter(x => x.sort === c.sort && x.attaquant === c.attaquant).forEach(x => { x.reagi = true; });
    let jet = "";
    if (niv < c.niv) {
      const l = this.lanceur(f, this.sort("Contresort")), b = modificateur(f.caracs?.[l.carac || CARAC_LANCEUR[classesDeFiche(f)[0]?.id]] ?? 10), d = 1 + Math.floor(Math.random() * 20);
      jet = ` (test ${d} ${signe(b)} = ${d + b} contre DD ${10 + c.niv})`;
      if (d + b < 10 + c.niv) return { texte: `RÉACTION — ${f.nom} lance Contresort${jet} : ÉCHEC, ${c.sort} ${this.deNom(c.attaquant)} passe quand même.` };
    }
    // Attaque de sort déjà appliquée : la victime revient à son état d'avant, puis ses autres coups sont rejoués
    const jets = [], retour = [];
    for (const x of this.coups.filter(y => y.sort === c.sort && y.attaquant === c.attaquant && !y.sauv)) {
      const v = ficheParNom(Partie.d.fiches || [], x.cible); if (!v) continue;
      const suivants = this.coups.filter(y => y.cible === x.cible && y.id > x.id && !y.enAttente && !y.sauv && y.avant && !(y.sort === c.sort && y.attaquant === c.attaquant));
      // (celui qui contre vient de dépenser un emplacement et sa réaction : on garde cette dépense)
      const garde = v === f ? { emplacements: v.emplacements } : {}; Object.keys(v).forEach(k => delete v[k]); Object.assign(v, JSON.parse(x.avant), garde);
      for (const y of suivants) if (y.apres > 0) { this.degatsPJ(v, y.apres, "", y.critique); const jc = this.jetConcentration(v, y.apres); if (jc) jets.push(jc); }
      retour.push(`${v.nom} : ${v.pv} PV`);
    }
    if (e.concentration?.sort === c.sort) e.concentration = null;
    Partie.d.effets = this.effets().filter(x => !(x.sort === c.sort && sansAccentsC(x.lanceur || "") === sansAccentsC(e.nom)));
    return { texte: `RÉACTION — ${f.nom} lance Contresort (emplacement de niveau ${niv})${jet} : ${c.sort} ${this.deNom(e.nom)} est ANNULÉ, aucun effet, aucune sauvegarde${retour.length ? ` (${retour.join(", ")})` : ""}.`, annule: { lanceur: e.nom, sort: c.sort }, jets };
  },
  appliquerReaction(idCoup, type, perso) {
    const c = this.coups.find(x => x.id === idCoup);
    if (type === "contresort") return c ? this.contresort(c, perso) : null;
    const f = c && ficheParNom(Partie.d.fiches || [], c.cible);
    if (!c || !f) return null;
    if (this.reactionUtilisee(f.nom)) return { texte: `${f.nom} a déjà utilisé sa réaction ce round.` };
    if (type === "represailles") {
      const r = this.lancerSort(`${f.nom} | Représailles infernales | 1 | ${c.attaquant}`);
      this.coups.filter(x => x.cible === c.cible).forEach(x => x.reagi = true);
      return { texte: `RÉACTION de ${f.nom} : ${r.texte}`, cible: f.nom, jets: r.jets || [] };
    }
    const suivants = this.coups.filter(x => x.cible === c.cible && x.id >= c.id && !x.enAttente && x.avant);
    const avantPV = f.pv;
    const actuel = JSON.stringify(f), remettre = j => { Object.keys(f).forEach(k => delete f[k]); Object.assign(f, JSON.parse(j)); };
    remettre(c.avant);
    let note = "";
    if (type === "bouclier") {
      const r = this.lancerSort(`${f.nom} | Bouclier | 1 | ${f.nom}`);
      if (!this.reactionUtilisee(f.nom)) { remettre(actuel); return { texte: r.texte }; }
      this.poserEtat(f, "CA +5 : Bouclier");
      this.ajouterEffet({ cible: f.nom, etat: "CA +5 : Bouclier", lanceur: f.nom, sort: "Bouclier", fin: { quand: "debut", de: f.nom } });
      note = `${f.nom} lance Bouclier en réaction (un emplacement de niveau 1 ou plus dépensé) : CA +5 jusqu'au début de son prochain tour`;
    } else {
      this.utiliserReaction(f.nom);
      if (type === "esquive") note = `${f.nom} utilise Esquive instinctive : les dégâts ${this.deNom(c.attaquant)} sont divisés par deux`;
      if (type === "parade") {
        const moine = classesDeFiche(f).find(x => x.id === "moine")?.niveau || f.niveau || 1;
        const red = lancerJetMJ({ nom: "parade", expr: `1d10+${modificateur(f.caracs?.DEX ?? 10) + moine}` }).total;
        c.reduction = red;
        note = `${f.nom} utilise Parade de projectiles : dégâts réduits de ${red}`;
      }
    }
    // On rejoue les coups (le premier avec la réaction, les suivants avec la nouvelle CA)
    const issues = [], jets = [];
    for (const x of suivants) {
      x.reagi = true;
      if (x.projectile) { if (type === "bouclier") issues.push(`projectiles magiques ${this.deNom(x.attaquant)} : RATÉ`); else { issues.push(`projectiles magiques : TOUCHÉ → ${this.degatsPJ(f, x.apres, "", false)}`); const jc = this.jetConcentration(f, x.apres); if (jc) jets.push(jc); } continue; }
      const ca = type === "bouclier" ? x.ca + 5 : x.ca;
      const touche = x.naturel === 20 || (x.naturel !== 1 && x.total >= ca);
      if (!touche) { issues.push(`${x.attaquant} (${x.total} contre CA ${ca}) : RATÉ`); continue; }
      let n = x.apres;
      if (x === c && type === "esquive") n = Math.floor(n / 2);
      if (x === c && type === "parade") n = Math.max(0, n - (c.reduction || 0));
      const t = n > 0 ? this.degatsPJ(f, n, "", x.critique) : `${f.nom} ne subit aucun dégât`;
      issues.push(`${x.attaquant} (${x.total} contre CA ${ca}) : TOUCHÉ → ${t}`);
      if (n > 0) { const jc = this.jetConcentration(f, n); if (jc) jets.push(jc); }
    }
    return { texte: `RÉACTION — ${note}. Résultat corrigé : ${issues.join(" ; ")} (${f.nom} : ${avantPV} → ${f.pv} PV).`, cible: f.nom, jets, rejoue: true, toutRate: issues.every(t => /RATÉ$/.test(t)) };
  },
});

Object.defineProperty(Combat, "coups", { get() { return (Partie.d.coups ||= []); }, set(v) { Partie.d.coups = v; }, configurable: true });

// ================= Sorts sans dégâts appliqués par l'application (avant : « effet à appliquer selon le SRD », laissé au MJ) =================
Object.assign(Combat, {
  // Un état posé par un sort, avec sa durée
  poserSort(cible, etat, f, s, x = {}) { this.poserEtat(cible, etat); this.ajouterEffet({ cible: cible.nom, etat, lanceur: f.nom, sort: s.nom, conc: !!s.concentration, ...x }); },
  banni(nom) { const c = this.trouver(nom) || ficheParNom(Partie.d.fiches || [], nom); return !!c && (c.etats || []).some(e => /bannissement/.test(sansAccentsC(e))); },
  effetSort(cr, sort) { return this.effets().find(x => sansAccentsC(x.cible) === sansAccentsC(cr?.nom || "") && sansAccentsC(x.sort || "") === sansAccentsC(sort)); },
  // Le sort prend fin sur cette cible ; si son lanceur se concentrait dessus, il arrête
  finSortSur(cr, sort) {
    const ef = this.effetSort(cr, sort); if (!ef) return;
    this.finEffet(ef, "sort terminé");
    const l = ef.conc && ficheParNom(Partie.d.fiches || [], ef.lanceur); if (l && !this.effets().some(x => x.sort === ef.sort && x.lanceur === ef.lanceur)) l.etats = (l.etats || []).filter(e => sansAccentsC(e) !== sansAccentsC(`Concentration : ${ef.sort}`));
  },
  // Attaquer (ou lancer un autre sort) met fin à Invisibilité et à Sanctuaire ; Coup au but sert une fois
  apresAttaque(f) { for (const s of ["Invisibilité", "Sanctuaire", "Coup au but"]) this.finSortSur(f, s); },
  apresSort(f, s) { if (!/^invisibilite$/.test(sansAccentsC(s.nom))) this.finSortSur(f, "Invisibilité"); if (s.degats || (s.sauvegarde && !/^sanctuaire$/.test(sansAccentsC(s.nom)))) this.finSortSur(f, "Sanctuaire"); },
  resistancesSort(cr) {
    const l = [], e = (cr?.etats || []).map(x => sansAccentsC(x));
    if (e.some(x => /^(peau de pierre|protection contre les armes)/.test(x))) l.push("contondant", "perforant", "tranchant");
    for (const x of e) { const m = x.match(/^protection contre l.energie \((\w+)\)/); if (m) l.push(m[1]); } return l;
  },
  // Sorts bénéfiques ou sans sauvegarde : renvoie le texte, ou null (le MJ applique alors l'effet)
  sortAuto(f, s, niv, ciblesTxt, l) {
    const n = sansAccentsC(s.nom), noms = String(ciblesTxt || "").split(/[,&;]| et /).map(x => x.trim()).filter(Boolean), pjs = noms.map(x => ficheParNom(Partie.d.fiches || [], x)).filter(Boolean), inconnu = noms.length && !pjs.length && !/^(soi|lui|elle|moi)(-meme)?$/i.test(sansAccentsC(noms[0]));
    const q = pjs[0] || f, max = (k, plus = 1) => (pjs.length ? pjs : [f]).slice(0, k + Math.max(0, niv - s.niveau) * plus), tant = s.concentration ? ` tant que ${f.nom} se concentre` : "", dix = s.concentration ? {} : { finRound: this.vivants().length ? (Partie.d.round || 0) + 10 : 0 }, act = Partie.d.derniereAction || "";
    const perso = /^personnelle/.test(sansAccentsC(s.portee || ""));
    if (inconnu && !perso) return null;   // un PNJ, un monstre ou un objet : le MJ décide
    const ca = c => `CA ${caDepuisFiche(c) ?? c.ca}`;
    if (n === "bouclier de la foi") { this.poserSort(q, "Bouclier de la foi", f, s); return `${s.nom} : ${q.nom} a +2 à la CA${tant} (${ca(q)})`; }
    if (n === "armure du mage") { if (armurePortee(q)) return `${s.nom} : aucun effet, ${q.nom} porte déjà une armure`; this.poserEtat(q, "Armure du mage"); return `${s.nom} : ${q.nom} est protégé pendant 8 heures (${ca(q)})`; }
    if (n === "peau d ecorce") { this.poserSort(q, "Peau d'écorce", f, s); return `${s.nom} : la CA de ${q.nom} ne descend pas sous 16${tant} (${ca(q)})`; }
    if (n === "hate") { this.poserSort(q, "Hâte", f, s); return `${s.nom} : ${q.nom} a sa vitesse doublée (${metresTexte(Grille.vitesse(q.nom))}), +2 à la CA (${ca(q)}), l'avantage aux sauvegardes de Dextérité et une attaque de plus par tour${tant} ; quand le sort s'arrête, il perd son tour suivant`; }
    if (n === "invisibilite" || n === "invisibilite supreme") { const t = n === "invisibilite" ? max(1) : [q]; for (const c of t) this.poserSort(c, "Invisible", f, s); return `${s.nom} : ${t.map(c => c.nom).join(", ")} ${t.length > 1 ? "sont invisibles" : "est invisible"}${tant}${n === "invisibilite" ? ", jusqu'à sa prochaine attaque ou son prochain sort" : ", même en attaquant"}`; }
    if (n === "flou") { this.poserSort(f, "Flou", f, s); return `${s.nom} : désavantage aux attaques contre ${f.nom}${tant}`; }
    if (n === "grande foulee") { const t = max(1); for (const c of t) this.poserEtat(c, "Grande foulée"); return `${s.nom} : +3 m de vitesse pendant 1 heure pour ${t.map(c => `${c.nom} (${metresTexte(Grille.vitesse(c.nom))})`).join(", ")}`; }
    if (n === "repli expeditif") { this.poserSort(f, "Repli expéditif", f, s); if (this.vivants().length) Partie.d.fonce = { nom: f.nom, round: Partie.d.round || 0, combat: Partie.d.combatNo || 0 }; return `${s.nom} : ${f.nom} fonce tout de suite (déplacement doublé), puis peut Foncer par une action bonus à chacun de ses tours${tant}`; }
    if (n === "heroisme") { const t = max(1), pt = Math.max(1, l?.mod || 1); for (const c of t) { this.poserSort(c, "Héroïsme", f, s, { heros: pt }); c.pvTemp = Math.max(c.pvTemp || 0, pt); this.oterEtat(c, "Effrayé"); } return `${s.nom} : ${t.map(c => c.nom).join(", ")} ne peut pas être effrayé et reçoit ${pt} PV temporaires au début de chacun de ses tours${tant}`; }
    if (n === "peau de pierre") { this.poserSort(q, "Peau de pierre", f, s); return `${s.nom} : ${q.nom} résiste aux dégâts contondants, perforants et tranchants des attaques non magiques${tant}`; }
    if (n === "protection contre les armes") { this.poserSort(f, "Protection contre les armes", f, s, { fin: { quand: "fin", de: f.nom } }); return `${s.nom} : ${f.nom} résiste aux dégâts contondants, perforants et tranchants des armes jusqu'à la fin de son prochain tour`; }
    if (n === "protection contre l energie") { const t = (act.match(/\b(acide|feu|flammes?|froid|glace|foudre|eclairs?|tonnerre)\b/) || [])[1]; if (!t) return null; const type = /feu|flamme/.test(t) ? "feu" : /froid|glace/.test(t) ? "froid" : /foudre|eclair/.test(t) ? "foudre" : t; this.poserSort(q, `Protection contre l'énergie (${type})`, f, s); return `${s.nom} : ${q.nom} résiste aux dégâts de ${type}${tant}`; }
    if (n === "protection contre le mal et le bien") { this.poserSort(q, "Protection contre le mal et le bien", f, s); return `${s.nom} : les aberrations, célestes, élémentaires, fées, fiélons et morts-vivants ont le désavantage à leurs attaques contre ${q.nom}, et ne peuvent ni le charmer ni l'effrayer${tant}`; }
    if (n === "vol") { const t = max(1); for (const c of t) this.poserSort(c, "En vol", f, s); return `${s.nom} : ${t.map(c => c.nom).join(", ")} ${t.length > 1 ? "volent" : "vole"} à 18 m${tant} (chute si le sort s'arrête en l'air)`; }
    if (n === "pattes d araignee") { this.poserSort(q, "Pattes d'araignée", f, s); return `${s.nom} : ${q.nom} grimpe aux murs et aux plafonds sans ralentir${tant}`; }
    if (n === "sanctuaire") { const dd = l?.dd || 10; this.poserSort(q, `Sanctuaire (Sagesse DD ${dd})`, f, s, { ...dix }); return `${s.nom} : tout ennemi qui veut attaquer ${q.nom} doit d'abord réussir une sauvegarde de Sagesse DD ${dd} (lancée par l'application), jusqu'à ce que ${q.nom} attaque`; }
    if (n === "assistance") { this.poserSort(q, "Assistance (+1d4 à un test)", f, s); return `${s.nom} : ${q.nom} ajoute 1d4 à son prochain test de caractéristique (dé lancé avec le test)`; }
    if (n === "resistance") { this.poserSort(q, "Résistance (+1d4 à une sauvegarde)", f, s); return `${s.nom} : ${q.nom} ajoute 1d4 à sa prochaine sauvegarde (dé lancé avec la sauvegarde)`; }
    if (n === "simulacre de vie") { const v = lancerJetMJ({ nom: "PV temporaires", expr: "1d4+4" }).total + 5 * Math.max(0, niv - 1); f.pvTemp = Math.max(f.pvTemp || 0, v); return `${s.nom} : ${f.nom} a ${f.pvTemp} PV temporaires (1 heure)`; }
    if (n === "armure d agathys") { const v = 5 * niv; f.pvTemp = Math.max(f.pvTemp || 0, v); this.poserEtat(f, `Armure d'Agathys (${v})`); return `${s.nom} : ${f.nom} a ${f.pvTemp} PV temporaires ; tant qu'il en reste, qui le frappe au corps à corps subit ${v} dégâts de froid`; }
    if (n === "guerison") { const v = 70 + 10 * Math.max(0, niv - 6); for (const x of ["Aveuglé", "Assourdi"]) this.oterEtat(q, x); return `${s.nom} : ${this.soinsPJ(q, v)}`; }
    if (n === "restauration partielle") {
      const t = ["Paralysé", "Aveuglé", "Empoisonné", "Assourdi"], dit = t.find(x => act.includes(sansAccentsC(x).slice(0, 6))), e = [dit, ...t].find(x => x && (q.etats || []).some(y => sansAccentsC(y).startsWith(sansAccentsC(x)))); if (!e) return null;
      for (const ef of [...this.effets()].filter(x => sansAccentsC(x.cible) === sansAccentsC(q.nom) && sansAccentsC(x.etat).startsWith(sansAccentsC(e)))) this.finEffet(ef, s.nom); q.etats = (q.etats || []).filter(y => !sansAccentsC(y).startsWith(sansAccentsC(e))); return `${s.nom} : ${q.nom} n'est plus ${e.toLowerCase()}`;
    }
    return null;
  },
  // Sorts qui visent des ennemis sans sauvegarde
  sortAutoEnnemis(f, s, niv, cibles) {
    const n = sansAccentsC(s.nom), e = cibles.map(c => this.trouver(c)).filter(x => x && x.pv > 0); if (!e.length) return null;
    if (n === "coup au but") { this.poserSort(f, `Coup au but (${e[0].nom})`, f, s); return `${s.nom} : ${f.nom} aura l'avantage à sa prochaine attaque contre ${e[0].nom}`; }
    if (n === "couleurs dansantes") {
      const expr = `${6 + 2 * Math.max(0, niv - 1)}d10`, tot = lancerJetMJ({ nom: "couleurs", expr }).total; let r = tot; const pris = [];
      for (const x of e.filter(x => !aEtat(x.etats, "aveugle") && !aEtat(x.etats, "inconscient") && !this.immuniseEtat(x, "Aveuglé")).sort((a, b) => a.pv - b.pv)) { if (x.pv > r) break; r -= x.pv; pris.push(x.nom); this.poserSort(x, "Aveuglé", f, s, { fin: { quand: "fin", de: f.nom } }); }
      return `${s.nom} (${expr} = ${tot} PV de créatures, sans sauvegarde) : ${pris.length ? `${pris.join(", ")} ${pris.length > 1 ? "sont aveuglés" : "est aveuglé"} jusqu'à la fin du prochain tour de ${f.nom}` : "personne n'est aveuglé"}`;
    }
    return null;
  },
  // Ennemi qui rate sa sauvegarde contre un sort sans dégâts : renvoie le texte, ou null
  echecAuto(e, f, s, dd) {
    const n = sansAccentsC(s.nom), tant = s.concentration ? ` tant que ${f.nom} se concentre` : "", act = Partie.d.derniereAction || "";
    if (n === "fleau") { this.poserSort(e, "Fléau (−1d4)", f, s); return `${e.nom} retire 1d4 à ses attaques et à ses sauvegardes${tant} (dé lancé par l'application)`; }
    if (n === "lueurs feeriques") { this.poserSort(e, "Lueurs féeriques", f, s); return `${e.nom} brille : avantage aux attaques contre lui, et il ne peut plus être invisible${tant}`; }
    if (n === "graisse" || n === "tempete de neige") { if (this.immuniseEtat(e, "À terre")) return `${e.nom} ne peut pas être jeté à terre (immunité)`; this.poserEtat(e, "À terre"); return `${e.nom} glisse et tombe à terre`; }
    if (n === "injonction") {
      if (/mort-vivant|undead/.test(sansAccentsC(this.modele(e.modele)?.type || ""))) return `${e.nom} est un mort-vivant : aucun effet`;
      if (/\b(a terre|couche|rampe|prostern|genou)/.test(act) && !this.immuniseEtat(e, "À terre")) this.poserEtat(e, "À terre");
      this.poserSort(e, "Neutralisé (Injonction)", f, s, { fin: { quand: "fin", de: e.nom } }); return `${e.nom} obéit à l'ordre et perd son prochain tour`;
    }
    if (n === "lenteur") { this.poserSort(e, "Lenteur", f, s, { sauv: { carac: "SAG", dd } }); return `${e.nom} est ralenti${tant} : vitesse réduite de moitié, −2 à la CA et aux sauvegardes de Dextérité, une seule attaque par tour, pas de réaction (nouvelle sauvegarde à la fin de chacun de ses tours)`; }
    if (n === "bannissement") { this.poserSort(e, "Neutralisé (Bannissement)", f, s); return `${e.nom} disparaît sur un autre plan${tant} : il ne peut ni agir ni être attaqué, et revient au même endroit à la fin du sort`; }
    return null;
  },
  // Sanctuaire : l'ennemi doit réussir une sauvegarde pour attaquer. Renvoie le texte du refus, ou ""
  sanctuaire(e, f) {
    const m = (f?.etats || []).map(x => String(x).match(/^Sanctuaire \(Sagesse DD (\d+)\)/)).find(Boolean); if (!m) return "";
    const r = this.sauvegardeMonstre(e, "SAG", +m[1], true); return r.reussi ? "" : `${e.nom} veut attaquer ${f.nom}, protégé par Sanctuaire : ${r.texte}. Il ne peut pas l'attaquer (il peut choisir une autre cible à son prochain coup)`;
  },
});
