// Bestiaire privé : profils de monstres hors SRD, tirés
//  1) des fiches de monstres présentes dans les livres d'aventure (annexes « >## Nom … **Armor Class** … »),
//  2) des bestiaires importés (fichier CSV exporté d'un outil comme 5etools), chiffrés comme les livres.
// Rien de tout cela n'est publié en clair : les livres et bestiaires restent sur l'appareil (IndexedDB)
// ou chiffrés avec la clé Gemini (assets/livres/*.bin).
// Les profils sont convertis au format de web/monstres.js (SRD) pour que les combats les gèrent pareil.

const Bestiaire = {
  index: new Map(),          // nom sans accents → { modele, priorite }
  compte: { livres: 0, importes: 0 },

  cle(nom) { return (nom || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").replace(/\s+/g, " ").trim(); },
  trouver(nom) {
    const n = this.cle(nom).replace(/\s*(#?\d+|[ivx]+)$/, "").trim();
    if (!n) return null;
    const direct = this.index.get(n) || this.index.get(n.replace(/s$/, ""));
    if (direct) return direct.modele;
    // « Kobold Warriors », « the nothic »
    const sansArticle = n.replace(/^(the|le|la|les|un|une) /, "");
    return (this.index.get(sansArticle) || this.index.get(sansArticle.replace(/s$/, "")))?.modele || null;
  },
  ajouter(modele, priorite) {
    if (!modele?.nom || !(modele.pv > 0)) return false;
    const k = this.cle(modele.nom), deja = this.index.get(k);
    if (deja && deja.priorite > priorite) return false;
    this.index.set(k, { modele, priorite });
    return true;
  },
  vider() { this.index.clear(); this.compte = { livres: 0, importes: 0 }; },
  // Noms des profils cités dans un texte (récit, passage du livre) : pour les proposer au MJ
  citesDans(texte, max = 12) {
    const t = " " + this.cle(texte).replace(/[^a-z0-9' -]+/g, " ") + " ";
    const res = [];
    for (const [k, v] of this.index) {
      if (k.length < 4 || !t.includes(" " + k + " ") && !t.includes(" " + k + "s ")) continue;
      res.push(v.modele);
      if (res.length >= max) break;
    }
    return res;
  },

  // ---------- Conversion d'un profil anglais (CSV ou livre) vers le format du jeu ----------
  DEGATS: { acid: "acide", bludgeoning: "contondants", cold: "froid", fire: "feu", force: "force", lightning: "foudre", necrotic: "nécrotiques",
            piercing: "perforants", poison: "poison", psychic: "psychiques", radiant: "radiants", slashing: "tranchants", thunder: "tonnerre" },
  ETATS: { prone: "À terre", poisoned: "Empoisonné", paralyzed: "Paralysé", frightened: "Effrayé", charmed: "Charmé", blinded: "Aveuglé", stunned: "Étourdi",
           restrained: "Entravé", petrified: "Pétrifié", deafened: "Assourdi", grappled: "Agrippé", incapacitated: "Neutralisé", unconscious: "Inconscient",
           invisible: "Invisible", exhaustion: "Épuisement" },
  TYPES: { aberration: "aberration", beast: "bête", celestial: "céleste", construct: "artificiel", dragon: "dragon", elemental: "élémentaire", fey: "fée",
           fiend: "fiélon", giant: "géant", humanoid: "humanoïde", monstrosity: "créature monstrueuse", ooze: "vase", plant: "plante", undead: "mort-vivant", swarm: "nuée" },
  TAILLES: { tiny: "TP", small: "P", medium: "M", large: "G", huge: "TG", gargantuan: "Gig" },
  metres(pieds) { const m = Math.round(pieds * 0.3 * 100) / 100; return `${String(m).replace(".", ",")} m`; },
  // « reach 5 ft. » → « allonge 1,5 m », « range 80/320 ft. » → « portée 24/96 m », « 30 feet » → « 9 m »
  convertirDistances(t) {
    return (t || "")
      .replace(/reach (\d+) ?ft\.?/gi, (_, a) => `allonge ${this.metres(+a)}`)
      .replace(/range (\d+)\/(\d+) ?ft\.?/gi, (_, a, b) => `portée ${this.metres(+a).replace(" m", "")}/${this.metres(+b)}`)
      .replace(/range (\d+) ?ft\.?/gi, (_, a) => `portée ${this.metres(+a).replace(" m", "")}/${this.metres(+a)}`)
      .replace(/(\d+(?:\.\d+)?)[- ]?(?:ft\.?|feet|foot)(?![a-z])/gi, (_, a) => this.metres(+a));
  },
  traduireDegats(t) { return (t || "").replace(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\b/gi, m => this.DEGATS[m.toLowerCase()]).replace(/from nonmagical attacks/gi, "des attaques non magiques").replace(/\bthat aren't silvered\b/gi, "non argentées"); },
  traduireEtats(t) { return (t || "").replace(/\b(prone|poisoned|paralyzed|frightened|charmed|blinded|stunned|restrained|petrified|deafened|grappled|incapacitated|unconscious|invisible|exhaustion)\b/gi, m => this.ETATS[m.toLowerCase()]); },
  // Paragraphes « Nom. Texte » → [{ nom, texte }] ; les paragraphes sans nom complètent le précédent
  elements(texte) {
    const res = [];
    for (const p of (texte || "").split(/\n\s*\n|\n(?=\*\*\*)/).map(x => x.replace(/\*\*\*|\*\*/g, "").replace(/\s+/g, " ").trim()).filter(Boolean)) {
      const m = /^([A-Z][^.:]{0,70}?(?:\([^)]{0,40}\))?)\.\s+(.*)$/.exec(p);
      if (m && !/^(At will|\d+\/day|Cantrips|\d+(st|nd|rd|th) level)/i.test(m[1])) res.push({ nom: m[1].trim(), texte: m[2] });
      else if (res.length) res[res.length - 1].texte += " " + p;
      else res.push({ nom: "", texte: p });
    }
    return res.map(x => ({ nom: x.nom.replace(/^Legendary Resistance/i, "Résistance légendaire"), texte: this.resumeSauvegarde(this.convertirDistances(x.texte)) }));
  },
  // Effet à sauvegarde : ajoute en tête un résumé en français, que le moteur de combat sait lire
  // 2024 : « Constitution Saving Throw: DC 13 … Failure: 17 (5d6) Necrotic damage. Success: Half damage. »
  // 2014 : « must succeed on a DC 13 Constitution saving throw or take 17 (5d6) necrotic damage …, or half as much damage on a successful one »
  resumeSauvegarde(t) {
    const CAR = { strength: "Force", dexterity: "Dextérité", constitution: "Constitution", intelligence: "Intelligence", wisdom: "Sagesse", charisma: "Charisme" };
    const s = /\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:?\*?\s*DC (\d+)/i.exec(t) || (x => x && Object.assign([x[0], x[2], x[1]], { index: x.index }))(/DC (\d+) (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(t));
    if (!s) return t;
    const apres = t.slice(s.index, s.index + 700);
    const echec = (apres.match(/Failure:\*?\s*([^]*?)(?:\*?Success:|\*?Failure or Success:|$)/i) || [])[1] || apres;
    const deg = /(\d+)\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)\)\s*([A-Za-z]+) damage/i.exec(echec);
    const etats = { prone: "jeté à terre", poisoned: "empoisonné", paralyzed: "paralysé", frightened: "effrayé", charmed: "charmé", blinded: "aveuglé", stunned: "étourdi",
                    restrained: "entravé", petrified: "pétrifié", deafened: "assourdi" };
    const et = /(?:knocked )?\b(prone|poisoned|paralyzed|frightened|charmed|blinded|stunned|restrained|petrified|deafened)\b/i.exec(echec.slice(0, 300));
    const moitie = /half (?:as much )?damage/i.test(apres);
    let r = `[jet de sauvegarde de ${CAR[s[1].toLowerCase()]} DD ${s[2]}`;
    if (deg) r += ` : ${deg[1]} (${deg[2]}) dégâts ${this.DEGATS[deg[3].toLowerCase()] || deg[3]}${moitie ? ", moitié en cas de réussite" : ""}`;
    if (et) r += ` ; sous peine d'être ${etats[et[1].toLowerCase()]}`;
    return `${r}] ${t}`;
  },
  attaqueDe(texte) {
    const m = /(Melee or Ranged|Melee|Ranged)\s+(?:Weapon |Spell )?Attack(?: Roll)?:?\*?\s*\+?\s*(\d+)/i.exec(texte);
    if (!m) return null;
    const type = /or ranged/i.test(m[1]) ? "au corps à corps ou à distance" : /ranged/i.test(m[1]) ? "à distance" : "au corps à corps";
    const apres = texte.slice(texte.search(/Hit:/i) >= 0 ? texte.search(/Hit:/i) : m.index);
    const re = /(\d+)\s*\((\d+d\d+(?:\s*[+−–-]\s*\d+)?)\)\s*([A-Za-z]+) damage/gi, degats = [];
    let x, fin = 0;
    while ((x = re.exec(apres))) {
      const entre = apres.slice(fin, x.index);
      // dégâts en plus (« plus 4 (1d8) necrotic ») oui ; alternative (« or 6 (1d10 + 3) if used with two hands ») non
      if (degats.length && (!/\b(plus|and)\b/i.test(entre) || /\bor\b/i.test(entre))) { fin = re.lastIndex; continue; }
      degats.push({ moyenne: +x[1], des: x[2].replace(/\s/g, "").replace(/[−–]/g, "-"), type: this.DEGATS[x[3].toLowerCase()] || x[3].toLowerCase() });
      fin = re.lastIndex;
    }
    // Dégâts fixes : « Hit: 1 Piercing damage »
    const fixe = !degats.length && /Hit:\*?\s*(\d+) ([A-Za-z]+) damage/i.exec(apres);
    if (fixe) degats.push({ moyenne: +fixe[1], des: fixe[1], type: this.DEGATS[fixe[2].toLowerCase()] || fixe[2].toLowerCase() });
    return { type, bonus: +m[2], degats };
  },
  convertir(r, source) {
    const n = v => parseInt(String(v ?? "").replace(/[^\d-]/g, ""), 10);
    const caracs = { FOR: n(r.Strength) || 10, DEX: n(r.Dexterity) || 10, CON: n(r.Constitution) || 10, INT: n(r.Intelligence) || 10, SAG: n(r.Wisdom) || 10, CHA: n(r.Charisma) || 10 };
    const pv = n((String(r.HP || "").match(/\d+/) || [])[0]);
    const pvDes = (String(r.HP || "").match(/\(([^)]+)\)/) || [])[1]?.replace(/\s/g, "") || "";
    const ca = n((String(r.AC || "").match(/\d+/) || [])[0]);
    const caDetail = (String(r.AC || "").match(/\(([^)]+)\)/) || [])[1] || "";
    const crTxt = String(r.CR || "").trim(), fp = (crTxt.match(/^[\d/]+/) || ["0"])[0];
    const px = n((crTxt.match(/XP\s*([\d ,.  ]+)/i) || [])[1] || "0") || 0;
    const types = String(r.Type || "").replace(/\b([A-Za-z]+)\b/, m => this.TYPES[m.toLowerCase()] || m);
    const actions = this.elements(r.Actions), bonus = this.elements(r["Bonus Actions"]).map(x => ({ ...x, nom: `${x.nom} (action bonus)` }));
    // Attaques multiples : le jeu compte les attaques d'après « effectue N attaques »
    for (const a of actions) {
      if (!/^multiattack/i.test(a.nom)) continue;
      const mots = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
      const k = (a.texte.match(/makes (one|two|three|four|five|six|seven|eight|\d+)\b/i) || [])[1];
      a.nom = "Attaques multiples";
      a.texte = `Effectue ${k ? mots[k.toLowerCase()] || +k : 2} attaques. ${a.texte}`;
    }
    const avecAttaque = l => l.map(x => { const at = this.attaqueDe(x.texte); return at ? { ...x, attaque: at } : x; });
    // Actions légendaires : « Peut entreprendre N actions légendaires » et « (coûte 2 actions) »
    let legendaires = this.elements(r["Legendary Actions"]);
    if (legendaires.length) {
      const brut = String(r["Legendary Actions"]);
      const nb = (brut.match(/can take (\d+) legendary actions/i) || brut.match(/Legendary Action Uses:?\s*(\d+)/i) || [])[1] || 3;
      legendaires = legendaires.map(x => ({ ...x, nom: x.nom.replace(/\(Costs (\d+) Actions?\)/i, "(coûte $1 actions)") }));
      if (legendaires[0].nom === "" || /legendary action/i.test(legendaires[0].texte)) legendaires[0] = { nom: "", texte: `Peut entreprendre ${nb} actions légendaires. ${legendaires[0].texte}` };
      else legendaires.unshift({ nom: "", texte: `Peut entreprendre ${nb} actions légendaires.` });
    }
    const m = {
      nom: String(r.Name || "").trim(),
      type: `${types} de taille ${this.TAILLES[String(r.Size || "").toLowerCase().split(/[ ,]/)[0]] || r.Size || "M"}, ${r.Alignment || ""}`.replace(/, $/, ""),
      caracs, ca, caDetail, pv, pvDes, fp, px,
      vitesse: this.convertirDistances(String(r.Speed || "30 ft.")).replace(/\bfly\b/gi, "vol").replace(/\bswim\b/gi, "nage").replace(/\bclimb\b/gi, "escalade").replace(/\bburrow\b/gi, "creusement").replace(/\(hover\)/gi, "(vol stationnaire)"),
      sens: this.convertirDistances(String(r.Senses || "")).replace(/darkvision/gi, "vision dans le noir").replace(/blindsight/gi, "vision aveugle").replace(/truesight/gi, "vision véritable").replace(/tremorsense/gi, "perception des vibrations").replace(/passive Perception/gi, "Perception passive"),
      langues: r.Languages || "—",
      source,
    };
    const opt = (cle, v) => { if (v && String(v).trim()) m[cle] = String(v).trim(); };
    opt("sauvegardes", String(r["Saving Throws"] || "").replace(/\bStr\b/g, "For").replace(/\bWis\b/g, "Sag"));
    opt("competences", r.Skills);
    opt("vulnerabilites", this.traduireDegats(r["Damage Vulnerabilities"]));
    opt("resistances", this.traduireDegats(r["Damage Resistances"]));
    opt("immunites", this.traduireDegats(r["Damage Immunities"]));
    opt("immunitesEtats", this.traduireEtats(r["Condition Immunities"]));
    const traits = this.elements(r.Traits);
    if (traits.length) m.traits = traits;
    const toutes = avecAttaque([...actions, ...bonus]);
    if (toutes.length) m.actions = toutes;
    const reactions = avecAttaque(this.elements(r.Reactions));
    if (reactions.length) m.reactions = reactions;
    if (legendaires.length) m.legendaires = avecAttaque(legendaires);
    return m;
  },

  // ---------- Fiches des livres d'aventure (Markdown) ----------
  // >## Nom / >*Medium Undead, Neutral Evil* / >- **Armor Class** 14 / tableau des caractéristiques / >### Actions / >***Nom.*** texte
  depuisMarkdown(md, titre) {
    const lignes = md.split(/\r?\n/), res = [];
    for (let i = 0; i < lignes.length; i++) {
      const debut = /^>\s*##\s+(.+?)\s*$/.exec(lignes[i]);
      if (!debut) continue;
      const bloc = [];
      for (let j = i + 1; j < lignes.length && /^>/.test(lignes[j]) && !/^>\s*##\s/.test(lignes[j]); j++) bloc.push(lignes[j].replace(/^>\s?/, ""));
      const texte = bloc.join("\n");
      if (!/\*\*Armor Class\*\*/.test(texte)) continue;
      const champ = nom => (texte.match(new RegExp(`\\*\\*${nom}\\*\\*\\s*(.+)`, "i")) || [])[1]?.trim() || "";
      const r = { Name: debut[1].replace(/\*/g, "") };
      const ligneType = (bloc.find(l => /^\*[^*].*\*\s*$/.test(l.trim())) || "").replace(/\*/g, "").trim();
      const tm = /^(Tiny|Small|Medium|Large|Huge|Gargantuan)(?: or \w+)?\s+(.+?),\s*(.+)$/i.exec(ligneType);
      if (tm) { r.Size = tm[1]; r.Type = tm[2]; r.Alignment = tm[3]; }
      r.AC = champ("Armor Class"); r.HP = champ("Hit Points"); r.Speed = champ("Speed");
      const table = bloc.filter(l => /^\|\s*\d+/.test(l.trim()));
      if (table.length) {
        const v = table[0].split("|").map(x => x.trim()).filter(Boolean).map(x => parseInt(x, 10));
        [r.Strength, r.Dexterity, r.Constitution, r.Intelligence, r.Wisdom, r.Charisma] = v;
      }
      r["Saving Throws"] = champ("Saving Throws"); r.Skills = champ("Skills"); r.Senses = champ("Senses"); r.Languages = champ("Languages");
      r["Damage Vulnerabilities"] = champ("Damage Vulnerabilities") || champ("Vulnerabilities");
      r["Damage Resistances"] = champ("Damage Resistances") || champ("Resistances");
      const imm = champ("Damage Immunities"), immMix = champ("Immunities");
      r["Damage Immunities"] = imm || (immMix.includes(";") ? immMix.split(";")[0] : (/poison|fire|cold|necrotic|psychic|acid|lightning|thunder|radiant|force|bludgeoning|piercing|slashing/i.test(immMix) ? immMix : ""));
      r["Condition Immunities"] = champ("Condition Immunities") || (immMix.includes(";") ? immMix.split(";")[1] : "");
      r.CR = champ("Challenge");
      // Sections : traits (avant « ### Actions »), puis actions, actions bonus, réactions, actions légendaires
      const corps = texte.split(/\n(?=### )/);
      const sous = { "": "Traits", actions: "Actions", "bonus actions": "Bonus Actions", reactions: "Reactions", "legendary actions": "Legendary Actions", "mythic actions": "Mythic Actions" };
      for (const partie of corps) {
        const h = /^### (.+)/.exec(partie), cle = h ? h[1].trim().toLowerCase() : "";
        const dest = sous[cle];
        if (!dest) continue;
        let contenu = h ? partie.slice(h[0].length) : partie;
        if (!h) { const k = contenu.lastIndexOf("___"); contenu = k >= 0 ? contenu.slice(k + 3) : ""; }   // traits : après la dernière ligne « ___ »
        r[dest] = contenu.replace(/^\s*-\s.*$/gm, "").replace(/^\|.*$/gm, "").trim();
      }
      res.push(r);
    }
    let n = 0;
    for (const r of res) if (this.ajouter(this.convertir(r, titre), 3)) n++;
    this.compte.livres += n;
    return n;
  },

  // ---------- Bestiaires importés (CSV avec les colonnes Name, Source, AC, HP, Strength…, Traits, Actions…) ----------
  SOURCES_AVENTURES: ["IDRotF", "PaBTSO", "CRCotN", "QftIS", "VEoR", "WBtW", "DSotDQ", "GoS", "DoSI", "SjA", "KftGV", "HotB", "DIP", "LoX", "LMoP", "VNotEE", "SatO"],
  prioriteSource(s) { return this.SOURCES_AVENTURES.includes(s) ? 2.5 : s === "MM'25" ? 2 : s === "MPMM" ? 1.5 : /'24|'25/.test(s) ? 1.4 : 1; },
  depuisLignes(lignes, titre) {
    let n = 0;
    for (const r of lignes) if (r && r.Name && this.ajouter(this.convertir(r, r.Source ? `${r.Source}${r.Page ? " p. " + r.Page : ""}` : titre), this.prioriteSource(r.Source))) n++;
    this.compte.importes += n;
    return n;
  },
  // CSV simple (guillemets, retours à la ligne dans les champs) → [{ colonne: valeur }]
  parserCSV(texte) {
    const lignes = [];
    let champ = "", ligne = [], guillemets = false;
    texte = texte.replace(/^﻿/, "");
    for (let i = 0; i < texte.length; i++) {
      const c = texte[i];
      if (guillemets) {
        if (c === '"') { if (texte[i + 1] === '"') { champ += '"'; i++; } else guillemets = false; }
        else champ += c;
      } else if (c === '"') guillemets = true;
      else if (c === ",") { ligne.push(champ); champ = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && texte[i + 1] === "\n") i++; ligne.push(champ); champ = ""; if (ligne.some(x => x !== "")) lignes.push(ligne); ligne = []; }
      else champ += c;
    }
    if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne); }
    const [entete, ...donnees] = lignes;
    return donnees.map(l => Object.fromEntries(entete.map((h, k) => [h.trim(), l[k] ?? ""])));
  },
};
