// Habillage « Table 3D » : carte plein écran, figurines vues de dessus, portrait du monstre qui surgit
// ou du personnage dont c'est le tour, cartes du groupe hors combat, récit en sous-titre.
// Habillage « figurines » de la table (chargé par index.html).
(() => {
  if (typeof Carte === "undefined" || typeof Partie === "undefined") return;
  const H = window.Habillage = { tour: "", init: [], apparition: null, connus: null, minuterie: null };
  const $h = id => document.getElementById(id);
  const sa = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hash = t => { let h = 7; for (const ch of t || "") h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const groupe = t => !t || /^(groupe|tous|tout le monde)$/i.test(t);

  // ---------- Couleurs des figurines ----------
  const CLASSES = [[/guerri|barbare/, "#8a2a24"], [/paladin/, "#b08a3a"], [/magicien|ensorcel|sorcier|occult/, "#2b3f8a"], [/clerc/, "#8c8678"], [/moine/, "#a8642a"],
                   [/rodeu|druide/, "#2f5b4a"], [/roublard|voleur/, "#33333a"], [/barde/, "#7a2e6b"], [/artificier/, "#8a6a2a"]];
  const CHEVEUX = ["#1e1914", "#6b4a2a", "#d8b25a", "#8c8678", "#7a2e1a", "#3a2a1a"];
  const PEAUX = ["#e6c9a8", "#d7b48f", "#b98a62", "#8a5a3a", "#9bab7c"];
  const couleurPJ = f => { const c = sa(f?.classe); for (const [re, col] of CLASSES) if (re.test(c)) return col; return `hsl(${hash(f?.nom) % 360} 40% 34%)`; };
  const cheveux = nom => CHEVEUX[hash(nom) % CHEVEUX.length];
  const peau = (nom, f) => /orque|orc/.test(sa(f?.peuple || f?.race || f?.espece || "")) ? "#9bab7c" : PEAUX[(hash(nom) >> 3) % PEAUX.length];
  const MONSTRES = { aberration: "#5d6b4a", mortvivant: "#cfc6b4", bete: "#7a5a3a", dragon: "#9a2a1a", vase: "#5a9a4a", plante: "#3f6b2a", fielon: "#6b1a1a",
                     elementaire: "#c46a2a", artificiel: "#7a7468", geant: "#8a6a4a", fee: "#6a4a8a", celeste: "#c9b77a", monstrueuse: "#6b4a3a", humanoide: "#7a4a3a" };
  function genre(m, nom) {
    const t = sa(m?.type || "") + " " + sa(nom);
    if (/aberration|nothic|beholder|tyrann/.test(t)) return "aberration";
    if (/mort-vivant|mort vivant|squelette|zombi|goule|spectre|vampire|liche|ombre|wight|ghoul|skeleton|zombie/.test(t)) return "mortvivant";
    if (/dragon|wyrm|wyvern|kobold dragon/.test(t)) return "dragon";
    if (/vase|ooze|gelee|pudding|cube/.test(t)) return "vase";
    if (/bete|beast|loup|ours|rat|araignee|chauve|sanglier|wolf|bear|spider|nuee/.test(t)) return "bete";
    if (/monstruosit|monstrueuse/.test(t)) return "monstrueuse";
    for (const k of ["plante", "fielon", "elementaire", "artificiel", "geant", "fee", "celeste"]) if (t.includes(k)) return k;
    return "humanoide";
  }
  const modeleDe = e => (typeof Combat !== "undefined" && Combat.modele(e?.modele || e?.nom)) || null;

  // ---------- Figurines sur la carte (canvas) ----------
  function relief(c, x, y, r, fort = 1) {
    const g = c.createRadialGradient(x - r * .4, y - r * .45, r * .05, x, y, r * 1.05);
    g.addColorStop(0, `rgba(255,255,255,${.42 * fort})`); g.addColorStop(.45, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(0,0,0,${.5 * fort})`);
    return g;
  }
  function rond(c, x, y, r, couleur, ombre = true) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = couleur; c.fill();
    if (ombre) { c.fillStyle = relief(c, x, y, r); c.fill(); }
  }
  function ovale(c, x, y, rx, ry, couleur, ombre = true) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = couleur; c.fill();
    if (ombre) { c.fillStyle = relief(c, x, y, Math.max(rx, ry)); c.fill(); }
  }
  function figurine(c, x, y, R, p, f, actif, places = []) {
    const ennemi = p.type === "ennemi", pj = p.type === "pj";
    const anneau = ennemi ? "#e0573c" : pj ? "#5b8fd6" : "#6fbf6a";
    c.save();
    if (actif) { c.shadowColor = "#ffd27a"; c.shadowBlur = R * 1.2; c.lineWidth = R * .16; c.strokeStyle = "#d8b25a"; c.beginPath(); c.arc(x, y, R * 1.42, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0; }
    c.beginPath(); c.ellipse(x + R * .2, y + R * .26, R * 1.02, R * .96, 0, 0, Math.PI * 2); c.fillStyle = "rgba(0,0,0,.55)"; c.fill();
    const s = c.createRadialGradient(x - R * .35, y - R * .35, R * .1, x, y, R);
    s.addColorStop(0, "#5a4a36"); s.addColorStop(1, "#1a130c");
    c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fillStyle = s; c.fill();
    c.lineWidth = Math.max(2, R * .14); c.strokeStyle = anneau; c.stroke();
    const k = ennemi || (!pj && !f) ? genre(modeleDe(p), p.nom) : null;
    if (k && k !== "humanoide") {
      const col = MONSTRES[k] || "#6b4a3a";
      if (k === "aberration") { rond(c, x, y + R * .04, R * .68, col); ovale(c, x, y - R * .08, R * .34, R * .28, "#efe6d6"); rond(c, x, y - R * .08, R * .15, "#c2301a", false); rond(c, x, y - R * .08, R * .06, "#120604", false); }
      else if (k === "bete" || k === "dragon") {
        if (k === "dragon") { c.fillStyle = "#5a1a10"; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(x + sx * R * .2, y - R * .1); c.lineTo(x + sx * R * .95, y - R * .45); c.lineTo(x + sx * R * .8, y + R * .35); c.closePath(); c.fill(); } }
        ovale(c, x, y + R * .12, R * .36, R * .62, col); rond(c, x, y - R * .5, R * .27, col);
        c.fillStyle = "#1e1914"; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(x + sx * R * .1, y - R * .7); c.lineTo(x + sx * R * .26, y - R * .9); c.lineTo(x + sx * R * .27, y - R * .6); c.fill(); }
      } else if (k === "vase") { c.globalAlpha = .85; rond(c, x, y, R * .74, col); c.globalAlpha = 1; rond(c, x - R * .2, y - R * .2, R * .12, "rgba(255,255,255,.35)", false); }
      else if (k === "mortvivant") { ovale(c, x, y + R * .14, R * .58, R * .36, "#5a5448"); rond(c, x, y - R * .06, R * .32, col); rond(c, x - R * .11, y - R * .1, R * .07, "#120f0c", false); rond(c, x + R * .11, y - R * .1, R * .07, "#120f0c", false); }
      else { ovale(c, x, y + R * .12, R * .62, R * .4, col); rond(c, x, y - R * .05, R * .32, "#2a1a14"); if (k === "fielon") { c.fillStyle = "#e8dcc0"; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(x + sx * R * .15, y - R * .3); c.lineTo(x + sx * R * .32, y - R * .62); c.lineTo(x + sx * R * .3, y - R * .22); c.fill(); } } }
    } else {
      const corps = pj ? couleurPJ(f) : ennemi ? (MONSTRES.humanoide) : "#4a6a3a";
      c.lineCap = "round"; c.lineWidth = R * .13; c.strokeStyle = "#cfc6b4";
      c.beginPath(); c.moveTo(x + R * .55, y + R * .12); c.lineTo(x + R * .98, y - R * .72); c.stroke();
      ovale(c, x, y + R * .12, R * .62, R * .4, corps);
      rond(c, x - R * .56, y + R * .1, R * .17, corps); rond(c, x + R * .56, y + R * .1, R * .17, corps);
      rond(c, x, y - R * .05, R * .32, ennemi ? "#3a2a1a" : cheveux(p.nom));
    }
    c.restore();
    // Nom et points de vie
    const police = Math.max(13, R * .62);
    c.font = `600 ${police}px Georgia, serif`; c.textBaseline = "middle"; c.textAlign = "center";
    const l = c.measureText(p.nom).width + police;
    const touche = yy => places.some(q => Math.abs(q.x - x) < (q.l + l) / 2 + 2 && Math.abs(q.y - yy) < police * 1.5);
    let hy = y + R * 1.12 + police * .75;
    if (touche(hy)) hy = y - R * 1.15 - police * .75;
    if (touche(hy)) hy = y + R * 1.12 + police * 2.3;
    places.push({ x, y: hy, l });
    c.fillStyle = "rgba(11,9,7,.86)"; c.beginPath(); c.roundRect ? c.roundRect(x - l / 2, hy - police * .72, l, police * 1.44, police * .4) : c.rect(x - l / 2, hy - police * .72, l, police * 1.44); c.fill();
    c.fillStyle = actif ? "#f3e3bd" : "#efe6d6"; c.fillText(p.nom, x, hy + 1);
    const alF = !pj && !ennemi && typeof Combat !== "undefined" && Combat.allie?.(p.nom); if (alF && alF.pvMax > 0) f = alF;
    if (f && f.pvMax > 0 && (pj || alF)) {
      const ratio = Math.max(0, Math.min(1, f.pv / f.pvMax)), bl = Math.max(l, R * 2), by = hy + police * .85;
      c.fillStyle = "rgba(0,0,0,.75)"; c.fillRect(x - bl / 2, by, bl, Math.max(4, R * .14));
      c.fillStyle = couleurPV(ratio); c.fillRect(x - bl / 2, by, bl * ratio, Math.max(4, R * .14));
    }
    c.textAlign = "start";
  }

  // Brouillard fondu : une image d'une case par pixel (opaque où personne n'est allé, à moitié où l'on ne voit plus),
  // agrandie avec lissage puis floutée : les bords deviennent des dégradés au lieu de marches d'escalier
  function brouillardDoux(c, canvas, nom, vis) {
    const { T, vu, deja } = vis, e = Grille.echelle(nom), k = canvas.width / e.W, px = e.cx * k, py = e.cy * k;
    const m = document.createElement("canvas"); m.width = T.cols; m.height = T.rows;
    const mc = m.getContext("2d"), data = mc.createImageData(T.cols, T.rows);
    for (let i = 0; i < T.cols * T.rows; i++) {
      const a = vu.has(i) ? 0 : deja[i] ? 125 : 255;
      data.data[i * 4] = 8; data.data[i * 4 + 1] = 6; data.data[i * 4 + 2] = 5; data.data[i * 4 + 3] = a;
    }
    mc.putImageData(data, 0, 0);
    const x0 = (e.pxOx - e.cx) * k, y0 = (e.pxOy - e.cy) * k;   // la colonne 0 est la marge avant la case 1
    c.save();
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    c.filter = `blur(${Math.max(2, Math.min(px, py) * .45)}px)`;
    c.drawImage(m, x0, y0, T.cols * px, T.rows * py);
    c.filter = "none";
    // Bords de la carte : on prolonge le noir pour que le flou ne laisse pas de liseré clair
    c.restore();
  }

  // La carte est dessinée en entier hors écran, puis l'écran montre un cadrage centré sur le groupe
  // (les pions visibles et quelques cases autour), à la forme de la zone d'affichage.
  H.cadrage = true;
  Carte.dessiner = async function (canvas, nom, positions, fiches = [...(Partie.d?.fiches || []), ...(Partie.d?.ennemis || [])]) {
    if (!nom || nom === "aucune") { H.dernierDessin = [nom, positions, fiches]; H.nomCarte = "aucune"; this.sansCarte(canvas); majTitre(); return; }
    let img;
    try { img = await this.charger(nom); }
    catch { delete this.images[nom]; img = await this.charger(MJ.CARTES_DISPONIBLES[0]); }
    const largeur = Math.min(img.naturalWidth, 1920), ratio = largeur / img.naturalWidth;
    const off = document.createElement("canvas");
    off.width = largeur; off.height = Math.round(img.naturalHeight * ratio);
    const c = off.getContext("2d");
    c.drawImage(img, 0, 0, off.width, off.height);
    if (!positions.length) positions = [{ nom: "Groupe", x: 50, y: 50, type: "pj" }];
    const pas = typeof Grille !== "undefined" ? Grille.dessiner(c, off, nom) : null;
    H.dernierDessin = [nom, positions, fiches];
    let vis = null;
    if (typeof Grille !== "undefined") {
      const brume = Grille.brumeActive(), b0 = Grille.brumeActive;
      Grille.brumeActive = () => false;   // le brouillard case par case est remplacé par un brouillard fondu
      try { vis = Grille.dessinerLieux(c, off, nom, positions); } finally { Grille.brumeActive = b0; }
      if (vis && brume) brouillardDoux(c, off, nom, vis);
      if (Grille.dessinerTour) Grille.dessinerTour(c, off, nom, positions.filter(p => !vis || Grille.pionVisible(nom, p, vis)), vis);
    }
    if (vis) positions = positions.filter(p => Grille.pionVisible(nom, p, vis));
    const places = [];
    const R = pas ? Math.max(12, Math.min(off.width / 40, pas * .5)) : Math.max(14, off.width / 65);
    const tour = H.init.length && !groupe(H.tour) ? H.tour : "";
    for (const p of [...positions].sort((a, b) => a.y - b.y)) {
      const x = (p.x / 100) * off.width, y = (p.y / 100) * off.height;
      figurine(c, x, y, R, p, ficheParNom(fiches, p.nom), !!tour && memeNom(p.nom, tour), places);
    }
    // Cadrage
    let x0 = 0, y0 = 0, w = off.width, h = off.height;
    // Forme de la ZONE d'affichage (le cadre), pas du canevas : le canevas prend la forme de la dernière image dessinée,
    // et sa forme reprise d'une fois sur l'autre enfermait la carte dans une bande étroite (carte en hauteur, puis toutes les suivantes)
    const boite = canvas.parentElement, sb = boite && getComputedStyle(boite), bord = parseFloat(getComputedStyle(canvas).borderLeftWidth) || 0;
    const cw = boite?.clientWidth ? boite.clientWidth - parseFloat(sb.paddingLeft) - parseFloat(sb.paddingRight) - 2 * bord : canvas.clientWidth;
    const ch = boite?.clientHeight ? boite.clientHeight - parseFloat(sb.paddingTop) - parseFloat(sb.paddingBottom) - 2 * bord : canvas.clientHeight;
    if (H.cadrage && positions.length && cw > 0 && ch > 0) {
      const xs = positions.map(p => p.x / 100 * off.width), ys = positions.map(p => p.y / 100 * off.height);
      const marge = (pas || off.width / 30) * 7;
      let ax = Math.min(...xs) - marge, bx = Math.max(...xs) + marge, ay = Math.min(...ys) - marge, by = Math.max(...ys) + marge * 1.1;
      const forme = cw / ch;
      if ((bx - ax) / (by - ay) < forme) { const d = (by - ay) * forme - (bx - ax); ax -= d / 2; bx += d / 2; }
      else { const d = (bx - ax) / forme - (by - ay); ay -= d / 2; by += d / 2; }
      // Le cadrage garde la forme de l'écran (pas de bandes noires) : s'il dépasse la carte, on le réduit,
      // tant que les pions visibles et une case autour restent dans l'image ; sinon on montre toute la hauteur ou la largeur.
      const s = Math.min(1, off.width / (bx - ax), off.height / (by - ay));
      const m1 = (pas || off.width / 30) * 1.2;
      const tient = (Math.max(...xs) - Math.min(...xs) + 2 * m1) <= (bx - ax) * s && (Math.max(...ys) - Math.min(...ys) + 2 * m1) <= (by - ay) * s;
      if (tient) { w = (bx - ax) * s; h = (by - ay) * s; }
      else { w = Math.min(off.width, bx - ax); h = Math.min(off.height, by - ay); }
      const cx = (ax + bx) / 2, cy = (ay + by) / 2;
      x0 = Math.max(0, Math.min(off.width - w, cx - w / 2)); y0 = Math.max(0, Math.min(off.height - h, cy - h / 2));
    }
    canvas.width = Math.round(w); canvas.height = Math.round(h);
    canvas.getContext("2d").drawImage(off, x0, y0, w, h, 0, 0, canvas.width, canvas.height);
    H.nomCarte = nom;
    majTitre();
  };

  // ---------- Modèles en pied pour le portrait (SVG) ----------
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <radialGradient id="h-relief" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <linearGradient id="h-socle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a36"/><stop offset="1" stop-color="#17110b"/></linearGradient>
    <radialGradient id="h-oeil" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#e2d3b8"/><stop offset="1" stop-color="#a08c6a"/></radialGradient>
    <radialGradient id="h-iris" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#ffb070"/><stop offset=".45" stop-color="#d23a1c"/><stop offset="1" stop-color="#4a0d06"/></radialGradient>
    <linearGradient id="h-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2dccd"/><stop offset=".5" stop-color="#8f8778"/><stop offset="1" stop-color="#3e3a33"/></linearGradient>
  </defs></svg>`;
  const socle = acc => `<ellipse cx="100" cy="252" rx="86" ry="14" fill="#000" opacity=".6"/><path d="M16 236 L16 244 Q100 268 184 244 L184 236 Z" fill="url(#h-socle)"/>
    <ellipse cx="100" cy="236" rx="84" ry="15" fill="#3a3024" stroke="${acc}" stroke-width="2"/>`;
  function modeleSVG(k, col, acc, tete = "#d7b48f", poil = "#1e1914") {
    let corps;
    if (k === "aberration") corps = `<path d="M70 232 Q62 214 66 196 M130 232 Q140 214 134 196" stroke="#2f3a24" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="M48 206 Q34 130 72 88 Q100 64 128 88 Q166 130 152 206 Q100 222 48 206 Z" fill="${col}"/><path d="M48 206 Q34 130 72 88 Q100 64 128 88 Q166 130 152 206 Q100 222 48 206 Z" fill="url(#h-relief)"/>
      <path d="M64 112 Q40 150 30 196 M136 112 Q160 150 170 196" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/>
      <path d="M30 196 l-10 12 M30 196 l-2 15 M30 196 l8 12 M170 196 l10 12 M170 196 l2 15 M170 196 l-8 12" stroke="#1b1f14" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="100" cy="118" r="30" fill="#1f2618"/><circle cx="100" cy="117" r="26" fill="url(#h-oeil)"/><circle cx="101" cy="118" r="13" fill="url(#h-iris)"/>
      <circle cx="101" cy="118" r="5.5" fill="#120604"/><circle cx="94" cy="109" r="4.5" fill="#fff" opacity=".9"/>
      <path d="M80 160 L86 168 L92 160 L98 169 L104 160 L110 169 L116 160 L120 166" stroke="#e9dcc0" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`;
    else if (k === "bete" || k === "dragon") corps = `${k === "dragon" ? `<path d="M90 110 L20 40 L40 120 Z M110 110 L180 40 L160 120 Z" fill="#5a1a10"/>` : ""}
      <path d="M40 228 L46 180 M70 230 L72 186 M130 230 L128 186 M160 228 L154 180" stroke="${col}" stroke-width="12" stroke-linecap="round"/>
      <ellipse cx="100" cy="168" rx="70" ry="38" fill="${col}"/><ellipse cx="100" cy="168" rx="70" ry="38" fill="url(#h-relief)"/>
      <path d="M150 150 Q176 110 168 92" stroke="${col}" stroke-width="22" stroke-linecap="round" fill="none"/>
      <ellipse cx="166" cy="88" rx="26" ry="18" fill="${col}"/><ellipse cx="166" cy="88" rx="26" ry="18" fill="url(#h-relief)"/>
      <path d="M150 74 L146 52 L160 70 M172 70 L180 50 L182 72" fill="#1e1914" stroke="#1e1914" stroke-width="3"/><circle cx="174" cy="84" r="3.5" fill="#ffcf6b"/>`;
    else if (k === "vase") corps = `<path d="M30 232 Q20 170 60 140 Q70 90 110 96 Q160 100 162 150 Q190 180 172 232 Z" fill="${col}" opacity=".85"/>
      <path d="M30 232 Q20 170 60 140 Q70 90 110 96 Q160 100 162 150 Q190 180 172 232 Z" fill="url(#h-relief)"/><circle cx="80" cy="140" r="9" fill="#fff" opacity=".35"/><circle cx="120" cy="180" r="14" fill="#c9d8a8" opacity=".3"/>`;
    else {
      const mv = k === "mortvivant", arme = mv ? "#8f8778" : "#cfc6b4";
      corps = `${mv ? "" : `<path d="M66 96 Q46 170 52 230 L148 230 Q154 170 134 96 Z" fill="${col}" opacity=".55"/><path d="M66 96 Q46 170 52 230 L148 230 Q154 170 134 96 Z" fill="#000" opacity=".35"/>`}
      <path d="M86 178 L82 226 M114 178 L118 226" stroke="#2a2219" stroke-width="16" stroke-linecap="round"/><path d="M74 230 L92 230 M108 230 L126 230" stroke="#17110b" stroke-width="9" stroke-linecap="round"/>
      <path d="M68 96 Q100 82 132 96 L128 186 L72 186 Z" fill="${mv ? "#5a5448" : col}"/><path d="M68 96 Q100 82 132 96 L128 186 L72 186 Z" fill="url(#h-relief)"/><path d="M72 170 L128 170 L128 180 L72 180 Z" fill="#3a2a1a"/><rect x="95" y="168" width="10" height="14" rx="2" fill="#d8b25a"/>
      <path d="M86 104 L114 104 L112 140 L88 140 Z" fill="url(#h-metal)" opacity="${mv ? .3 : .85}"/>
      <path d="M68 98 Q58 124 56 152" stroke="${mv ? "#cfc6b4" : col}" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="M132 98 Q146 120 150 142" stroke="${mv ? "#cfc6b4" : col}" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="M150 150 L166 40" stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"/><path d="M162 46 Q192 40 196 70 Q178 66 160 74 Z" fill="${arme}"/>
      <path d="M92 84 L108 84 L106 94 L94 94 Z" fill="${mv ? "#cfc6b4" : tete}"/><circle cx="100" cy="70" r="20" fill="${mv ? "#e8e0cc" : tete}"/><circle cx="100" cy="70" r="20" fill="url(#h-relief)"/>
      ${mv ? `<circle cx="93" cy="68" r="5" fill="#120f0c"/><circle cx="107" cy="68" r="5" fill="#120f0c"/><path d="M92 82 L108 82" stroke="#120f0c" stroke-width="2"/>`
           : `<path d="M80 66 Q100 34 120 66 Q110 54 100 54 Q90 54 80 66 Z" fill="${poil}"/><circle cx="93" cy="69" r="2" fill="#1e1914"/><circle cx="107" cy="69" r="2" fill="#1e1914"/>`}`;
    }
    return `<svg viewBox="0 0 200 262" class="h-modele" aria-hidden="true">${socle(acc)}${corps}</svg>`;
  }

  // ---------- Éléments ajoutés à l'écran ----------
  function installer() {
    const carte = document.querySelector(".grille .carte");
    if (!carte || $h("hPortrait")) return;
    carte.insertAdjacentHTML("beforeend", `${DEFS}
      <div class="h-titre" id="hTitre"></div>
      <div class="h-init" id="hInit" hidden></div>
      <div class="h-groupe" id="hGroupe" hidden></div>
      <div class="h-portrait" id="hPortrait" hidden></div>`);
    document.body.classList.add("habillage-3d");
  }
  function majTitre() {
    // Nouvelle campagne (pas encore de scène) : pas de titre, même si l'ancienne carte est encore en mémoire
    const n = Partie.d?.dernier ? (H.nomCarte || Partie.d.dernier.nomCarte) : null, t = $h("hTitre");
    if (!t) return;
    const decor = n === "aucune" && typeof Decors !== "undefined" ? Decors.nom(Partie.d?.dernier?.decor) : "";
    t.innerHTML = n && n !== "aucune" ? `<div class="nom">${esc(typeof Grille !== "undefined" ? Grille.titreCarte(n) : n)}</div>` : decor ? `<div class="nom">${esc(decor)}</div>` : "";
  }
  function stat(n, v) { return `<div class="stat"><div class="n">${n}</div><div class="v">${esc(v)}</div></div>`; }
  const etatEnnemi = e => { const r = e.pv / e.pvMax; return e.pv <= 0 ? "K.O." : r > .66 ? "En forme" : r > .33 ? "Blessé" : "Mal en point"; };
  const vitesseTexte = (f, m) => {
    if (f && typeof Grille !== "undefined" && Grille.vitesse) { try { return metresTexte(Grille.vitesse(f.nom)); } catch {} }
    return ((m?.vitesse || "").split(",")[0] || "").trim();
  };
  // ── Images de portrait (assets/portraits/…) : facultatives, le dessin SVG sert de secours ──
  // Joueur  : pj/<nom>, classes/<classe>_<race>, classes/<classe>
  // Monstre : monstres/<nom>, monstres/<premier mot du nom>, types/<type de créature>
  const EXT_PORTRAITS = ["jpg", "png", "jpeg", "webp"];
  const imagesPortraits = new Map();   // chemin sans extension → url | null | Promise
  const slug = t => sa(t).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function sonderImage(base) {
    if (imagesPortraits.has(base)) return imagesPortraits.get(base);
    // Portrait peint par Gemini à la création du personnage (gardé sur l'appareil)
    const p = base.startsWith("gen:") ? (typeof Portraits !== "undefined" ? Portraits.url(base.slice(4)).catch(() => null) : Promise.resolve(null)) : new Promise(res => {
      let i = 0;
      const essai = () => {
        if (i >= EXT_PORTRAITS.length) return res(null);
        const url = `${base}.${EXT_PORTRAITS[i++]}`, im = new Image();
        im.onload = () => res(url); im.onerror = essai; im.src = url;
      };
      essai();
    });
    imagesPortraits.set(base, p); p.then(u => imagesPortraits.set(base, u));
    return p;
  }
  // url si on sait déjà qu'une image existe, null si aucune, undefined si on ne sait pas encore
  function imageConnue(cands) {
    for (const c of cands) {
      const v = imagesPortraits.get(c);
      if (typeof v === "string") return v;
      if (v !== null) return undefined;
    }
    return null;
  }
  async function premiereImage(cands) { for (const c of cands) { const u = await sonderImage(c); if (u) return u; } return null; }
  const CLASSES_PORTRAIT = [[/barbare/, "barbare"], [/paladin/, "paladin"], [/guerri|chevalier/, "guerrier"], [/magicien/, "magicien"], [/clerc/, "clerc"],
    [/roublard|voleur/, "roublard"], [/rodeu/, "rodeur"], [/barde/, "barde"], [/druide/, "druide"], [/moine/, "moine"], [/ensorcel/, "ensorceleur"],
    [/occult|sorcier/, "occultiste"], [/artificier/, "artificier"]];
  const TYPES_PORTRAIT = [[/aberration/, "aberration"], [/nuee|swarm/, "nuee"], [/^bete|beast/, "bete"], [/celeste|celestial/, "celeste"],
    [/artificiel|construct/, "artificiel"], [/dragon/, "dragon"], [/elementaire|elemental/, "elementaire"], [/^fee\b|\bfey\b/, "fee"], [/fielon|fiend/, "fielon"],
    [/geant|giant/, "geant"], [/humanoide|humanoid/, "humanoide"], [/monstruosit|monstrueuse|monstrosity/, "monstruosite"], [/vase|ooze/, "vase"],
    [/plante|plant/, "plante"], [/mort-vivant|mort vivant|undead/, "mortvivant"]];
  function typePortrait(m, nom) {
    const t = sa(m?.type || "").split(/,| de taille /)[0];
    if (t) for (const [re, k] of TYPES_PORTRAIT) if (re.test(t)) return k;
    const g = genre(m, nom);
    return g === "monstrueuse" ? "monstruosite" : g;
  }
  // Peuple de la fiche (champ « peuple » : « Nain des collines », « Pied-léger », « Drakéide (rouge) »…) → clés d'image, du plus précis au plus large
  function peuplesPortrait(p) {
    const s = sa(p);
    if (!s) return [];
    if (/^humain/.test(s)) return ["humain"];
    if (/drow|elfe noir/.test(s)) return ["drow", "elfe"];
    if (/^(pied-leger|robuste)/.test(s)) return ["halfelin-" + slug(s), "halfelin"];
    const d = s.match(/^drakeide\s*\(([^)]+)\)/);
    if (d) return ["drakeide-" + slug(d[1]), "drakeide"];
    const k = slug(s.replace(/\(.*\)/, "")).replace(/^demi-orque$/, "demi-orc");
    const large = { "haut-elfe": "elfe", "elfe-des-bois": "elfe" }[k] || (/^(nain|gnome|halfelin|elfe)-/.test(k) ? k.split("-")[0] : null);
    return large && large !== k ? [k, large] : [k];
  }
  function candidatsPJ(f) {
    const R = "assets/portraits/", c = [], cl = (CLASSES_PORTRAIT.find(([re]) => re.test(sa(f.classe))) || [])[1];
    if (f.portrait) c.push("gen:" + f.portrait);
    if (f.nom) c.push(R + "pj/" + slug(f.nom));
    if (cl) {
      for (const r of peuplesPortrait(f.peuple || f.race || f.espece)) c.push(`${R}classes/${cl}_${r}`);
      c.push(R + "classes/" + cl);
    }
    return c;
  }
  function candidatsMonstre(m, nom) {
    const R = "assets/portraits/", c = [], vus = new Set();
    const ajoute = x => { if (x && !vus.has(x)) { vus.add(x); c.push(R + "monstres/" + x); } };
    // Le nom exact donné par le MJ d'abord (« Chef de guerre orc », profil Orc → son propre portrait s'il existe)
    const exact = slug(String(nom || "").replace(/(?:\s*#?\d+|\s+[ivx]+)$/i, "").replace(/\s*\(.*\)/, ""));
    if (exact) { ajoute(ALIAS_PORTRAITS[exact]); ajoute(exact); }
    for (const n of [m?.nom, String(nom || "").replace(/(?:\s*#?\d+|\s+[ivx]+)$/i, "")]) {
      if (!n) continue;
      ajoute(slug(n)); ajoute(slug(n.replace(/\(.*\)/, "")));
      const p = n.match(/\(([^)]+)\)/); if (p) ajoute(slug(p[1]));
    }
    const sansNumero = String(nom || "").replace(/(?:\s*#?\d+|\s+[ivx]+)$/i, "");
    for (const n of [m?.nom, sansNumero, sansNumero.replace(/\s*\(.*\)/, "")]) if (n) { const sl = slug(n), p1 = sl.split("-")[0]; ajoute(ALIAS_PORTRAITS[sl]); ajoute(p1); ajoute(ALIAS_PORTRAITS[p1]); }
    // Noms à la française (« Prêtresse sahuagin ») : on essaie aussi chaque mot du nom
    for (const n of [m?.nom, nom]) if (n) for (const w of slug(n).split("-")) if (w.length > 3 && !/^(geant|geante|jeune|adulte|grand|grande|petit|petite|chef|des|dans)$/.test(w)) ajoute(ALIAS_PORTRAITS[w] || w);
    const k = typePortrait(m, nom);
    c.push(R + "types/" + k);
    if (k === "nuee") c.push(R + "types/bete");
    return c;
  }
  // Ordre d'initiative : celui du MJ, sinon (réponse sans [INITIATIVE]) celui calculé par l'application pendant un combat
  const ordreInit = a => a?.initiative?.length ? a.initiative
    : typeof Combat !== "undefined" && Partie.d && Combat.vivants().length ? (Combat.ordreInitiative() || []).map(x => x.nom) : [];
  H.candidatsMonstre = candidatsMonstre;   // (utile pour vérifier les portraits)
  // Visage d'un personnage ou d'un ennemi (pastilles : initiative, « a la parole ») : url si déjà connue, sinon null ;
  // l'image est cherchée en arrière-plan et l'affichage est redessiné quand elle arrive.
  const visagesEnCours = new Set();
  H.visage = function (nom) {
    if (!nom || !Partie.d) return null;
    const f = ficheParNom(Partie.d.fiches || [], nom);
    const e = !f && ficheParNom(Partie.d.ennemis || [], nom);
    const cands = f ? candidatsPJ(f) : e ? candidatsMonstre(modeleDe(e), e.nom) : null;
    if (!cands) return null;
    const u = imageConnue(cands);
    if (u) return u;
    // Personnage sans portrait peint : l'emblème de sa classe (comme sur les cartes du groupe)
    if (u === null && f) return iconeClasse(f);
    if (u === undefined && !visagesEnCours.has(nom)) {
      visagesEnCours.add(nom);
      premiereImage(cands).then(x => { visagesEnCours.delete(nom); if (x) try { H.maj(); window.majParler?.(); } catch {} });
    }
    return null;
  };
  // Noms anglais des profils officiels (bestiaire privé) → image du monstre SRD équivalent
  const ALIAS_PORTRAITS = { "vampire-spawn": "vampirien", "rejeton-vampirique": "vampirien", "goblin-boss-archer": "goblin-boss", "chef-gobelin": "goblin-boss",
    "chef-de-guerre-orc": "orc-war-chief", "orc-warchief": "orc-war-chief", "nuee-dos": "swarm-of-bones", "nuee-dossements": "swarm-of-bones", cyclope: "cyclops",
    dauphin: "dolphin", "lion-de-mer": "sea-lion", "chevalier-de-la-mort": "death-knight", "demi-liche": "demilich", "crane-enflamme": "flameskull", "chacal-garou": "jackalwere",
    "jeune-kraken": "juvenile-kraken", "demon-gueule": "maw-demon", "peryton-monstrueux": "monstrous-peryton", "slaad-rouge": "red-slaad", "requin-a-carapace": "shell-shark",
    "alchimiste-squelette": "skeletal-alchemist", "colosse-squelettique": "skeletal-juggernaut", "nuee-de-vers-putrides": "swarm-of-rot-grubs", "kobold-aile": "winged-kobold",
    "matriarche-harpie": "harpy-matriarch", "chef-de-meute-gnoll": "gnoll-pack-lord", "serpent-corail-geant": "giant-coral-snake", "anguille-de-mer-geante": "giant-sea-eel",
    "murene-blanche-geante": "giant-white-moray-eel", "capitaine-pirate": "pirate-captain", "second-pirate": "pirate-first-mate", "maitre-dequipage-pirate": "pirate-bosun",
    "magicien-de-pont-pirate": "pirate-deck-wizard", "ascete-noye": "drowned-ascetic", "assassin-noye": "drowned-assassin", "lame-noyee": "drowned-blade", "maitre-noye": "drowned-master",
    barde: "bard", amphisbene: "amphisbaena", "bandit-captain": "capitaine-bandit", "pirate-admiral": "pirate-captain", "vampirate-captain": "pirate-captain",
    lizardfolk: "saurial", merfolk: "thalasseen", skeleton: "squelette", zombie: "zombi", ghoul: "goule", ghost: "fantome",
    specter: "spectre", wraith: "ame-en-peine", shark: "requin", octopus: "pieuvre", crab: "crabe", thug: "malfrat", guard: "garde", veteran: "veteran",
    scout: "eclaireur", "sea-hag": "guenaude-marine", "lizardfolk-sovereign": "lizard-queen", "lizard-king": "lizard-queen", "reine-lezard": "lizard-queen", "roi-lezard": "lizard-queen", "lizardfolk-geomancer": "lizardfolk-shaman", "chaman-saurial": "lizardfolk-shaman", lizardfolk: "saurial", "minotaur-living-crystal-statue": "crystal-minotaur", "clockwork-iron-cobra": "iron-cobra", clockwork: "iron-cobra",
    "statue-de-jade": "jade-statue", "statue-de-jade-vampirique": "vampiric-jade-statue", "golem-de-cristal": "crystal-minotaur", "minotaure-de-cristal": "crystal-minotaur",
    "animated-armor": "armure-animee", "flying-sword": "epee-volante", "rug-of-smothering": "tapis-etrangleur", "shield-guardian": "garde-anime",
    "flesh-golem": "golem-de-chair", "stone-golem": "golem-de-pierre", "iron-golem": "golem-de-fer", "blink-dog": "chien-esquiveur", "sprite": "esprit-follet",
    "dryad": "dryade", "green-hag": "guenaude-verte", "unicorn": "licorne", "water-elemental": "elementaire-de-leau", "air-elemental": "elementaire-de-lair",
    "magma-mephit": "mephite-magmatique", "invisible-stalker": "traqueur-invisible", shrieker: "criard", treant: "sylvanien", "shambling-mound": "tertre-errant", "violet-fungus": "thallophyte-violette", "gray-ooze": "vase-grise",
    "black-pudding": "pouding-noir", "ochre-jelly": "gelee-ocre", "gelatinous-cube": "cube-gelatineux", "awakened-tree": "arbre-eveille", myconid: "myconid-adult",
    "young-black-dragon": "jeune-dragon-noir", "young-bronze-dragon": "jeune-dragon-de-bronze", "adult-bronze-dragon": "dragon-de-bronze-adulte",
    "ancient-bronze-dragon": "dragon-de-bronze-venerable", "adult-green-dragon": "dragon-vert-adulte", "storm-giant": "geant-des-tempetes", storm: "geant-des-tempetes", "sahuagin-priest": "sahuagin-priestess", "sahuagin-warrior": "sahuagin", "guenaude-des-mers": "guenaude-marine", "baron-sahuagin": "sahuagin-baron",
    "champion-sahuagin": "sahuagin-champion", "pretresse-sahuagin": "sahuagin-priestess", "grande-pretresse-sahuagin": "sahuagin-high-priestess",
    "pretre-du-kraken": "kraken-priest", "pretre-kraken": "kraken-priest", "sergent-koalinth": "koalinth-sergeant", "chasseur-locathah": "locathah-hunter",
    "rejeton-des-profondeurs": "deep-scion", "merfolk": "thalasseen", "homme-poisson": "thalasseen", priest: "pretre", cultist: "sectateur", commoner: "roturier", goblin: "gobelin", hobgoblin: "hobgobelin", bugbear: "gobelours", kobold: "kobold" };
  const imgPortrait = (url, alt) => `<img class="h-image" src="${url}" alt="${esc(alt)}">`;

  function portrait(cible) {
    const el = $h("hPortrait");
    if (!cible) { el.hidden = true; el.dataset.cle = ""; return; }
    const cle = `${cible.kind}|${cible.e?.nom || cible.f?.nom}|${cible.e?.pv ?? cible.f?.pv}|${cible.f?.caracs ? caDepuisFiche(cible.f) : ""}|${cible.n || 1}`;
    if (el.dataset.cle === cle && !el.hidden) return;
    let acc, sur, nom, sous, stats, svg, fond, cands = [];
    if (cible.f) {
      const f = cible.f;
      acc = "#d8b25a"; fond = "h-or"; sur = "À TOI DE JOUER"; nom = f.nom;
      sous = [f.peuple || f.race || f.espece, f.classe ? `${f.classe}${f.niveau ? " niveau " + f.niveau : ""}` : ""].filter(Boolean).join(" · ");
      stats = stat("PV", `${f.pv}/${f.pvMax}`) + stat("CA", (f.caracs && caDepuisFiche(f)) || f.ca || "—") + stat("VITESSE", vitesseTexte(f) || "—");
      svg = modeleSVG("humanoide", couleurPJ(f), acc, peau(f.nom, f), cheveux(f.nom));
      cands = candidatsPJ(f);
    } else {
      const e = cible.e, m = modeleDe(e), k = genre(m, e.nom);
      acc = "#e0573c"; fond = "h-braise";
      sur = cible.kind === "apparition" ? (cible.n > 1 ? `${cible.n} CRÉATURES SURGISSENT` : "UNE CRÉATURE SURGIT") : "TOUR DE L'ADVERSAIRE";
      nom = cible.kind === "apparition" ? (e.base || (typeof Bestiaire !== "undefined" && Bestiaire.nomFrancais(m?.nom)) || m?.nom || e.nom.replace(/\s+\d+$/, "")) : e.nom;
      const type = (m?.type || "").split(",")[0];
      sous = [type ? type[0].toUpperCase() + type.slice(1) : "", m?.fp != null ? `FP ${m.fp}` : ""].filter(Boolean).join(" · ");
      stats = stat("CA", e.ca ?? m?.ca ?? "?") + (cible.kind === "apparition" ? stat("PV", m?.pv ?? e.pvMax ?? "?") : stat("ÉTAT", etatEnnemi(e))) + stat("VITESSE", vitesseTexte(null, m) || "—");
      svg = modeleSVG(k, MONSTRES[k] || "#6b4a3a", acc);
      cands = candidatsMonstre(m, e.nom);
    }
    const connue = imageConnue(cands);
    if (connue) svg = imgPortrait(connue, nom);
    el.className = "h-portrait"; el.style.setProperty("--acc", acc);
    el.innerHTML = `<div class="fond ${fond}"></div><div class="modele">${svg}</div>
      <div class="infos"><div class="sur" style="color:${acc}">${sur}</div><div class="nom">${esc(nom)}</div><div class="sous">${esc(sous)}</div><div class="stats">${stats}</div></div>`;
    el.dataset.cle = cle; el.hidden = false;
    el.classList.remove("entree"); void el.offsetWidth; el.classList.add("entree");
    if (connue === undefined) premiereImage(cands).then(url => {
      if (!url || el.dataset.cle !== cle || el.hidden) return;
      const zone = el.querySelector(".modele");
      if (zone) { zone.innerHTML = imgPortrait(url, nom); zone.classList.add("apparait"); }
    });
  }
  const ICONES_CLASSE = [[/barbare/, "barbare"], [/guerri|paladin|chevalier/, "guerrier"], [/magicien/, "magicien"], [/clerc/, "clerc"], [/roublard|voleur/, "roublard"],
    [/rodeu/, "rodeur"], [/barde/, "barde"], [/druide/, "druide"], [/moine/, "moine"], [/ensorcel/, "ensorceleur"], [/occult|sorcier/, "occultiste"], [/artificier/, "artificier"]];
  const iconeClasse = f => { const c = sa(f?.classe); for (const [re, n] of ICONES_CLASSE) if (re.test(c)) return `assets/theme/classe_${n}.png`; return null; };
  function bustier(f) {
    if (f.portrait) {
      const u = imageConnue(["gen:" + f.portrait]);
      if (u) return `<img src="${u}" alt="" class="portrait-buste">`;
      if (u === undefined) sonderImage("gen:" + f.portrait).then(x => { if (x) try { H.maj(); } catch {} });
    }
    const ic = iconeClasse(f);
    if (ic) return `<img src="${ic}" alt="" class="icone-classe">`;
    return `<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M8 96 Q10 62 48 58 Q86 62 88 96 Z" fill="${couleurPJ(f)}"/><path d="M8 96 Q10 62 48 58 Q86 62 88 96 Z" fill="url(#h-relief)"/>
      <circle cx="48" cy="38" r="20" fill="${peau(f.nom, f)}"/><circle cx="48" cy="38" r="20" fill="url(#h-relief)" opacity=".7"/>
      <path d="M27 36 Q48 4 69 36 Q60 24 48 24 Q36 24 27 36 Z" fill="${cheveux(f.nom)}"/></svg>`;
  }
  function cartesGroupe(visible) {
    const el = $h("hGroupe"), fiches = (Partie.d.fiches || []).filter(f => f.pvMax > 0);
    if (!visible || !fiches.length) { el.hidden = true; return; }
    const parle = typeof orateur !== "undefined" ? orateur : null;
    el.innerHTML = `<div class="titre">LE GROUPE</div>` + fiches.map(f => {
      const r = Math.max(0, Math.min(1, f.pv / f.pvMax)), actif = parle && memeNom(f.nom, parle) && fiches.length > 1;
      const badges = [actif ? "AU MICRO" : "", ...(f.etats || []).slice(0, 2).map(x => String(x).toUpperCase())].filter(Boolean);
      return `<button type="button" class="carte-pj ${actif ? "actif" : ""} ${f.pv <= 0 ? "ko" : ""}" data-nom="${esc(f.nom)}" title="Donner la parole à ${esc(f.nom)}"><div class="buste">${bustier(f)}</div>
        <div class="corps"><div class="nom">${esc(f.nom)}</div><div class="sous">${esc([f.classe, f.niveau ? "niv. " + f.niveau : ""].filter(Boolean).join(" · "))}</div>
        <div class="barre-pv"><span style="width:${r * 100}%;background:${couleurPV(r)}"></span></div><div class="pv">${f.pv} / ${f.pvMax} PV</div></div>
        ${badges.length ? `<div class="badges">${badges.map(b => `<span>${esc(b)}</span>`).join("")}</div>` : ""}</button>`;
    }).join("");
    el.hidden = false;
  }
  function ruban(combat) {
    const el = $h("hInit");
    if (!combat || !H.init.length) { el.hidden = true; return; }
    const tous = [...(Partie.d.fiches || []), ...(Partie.d.ennemis || [])];
    // Beaucoup de combattants : jetons plus petits, pour que les derniers ne soient plus coupés au bord
    const k = Math.max(.5, Math.min(1, 7.5 / H.init.length)); el.style.gap = `${(.7 * k).toFixed(2)}vw`;
    el.innerHTML = `<span class="titre">INITIATIVE</span>` + H.init.map(n => {
      const f = ficheParNom(tous, n), pj = !!ficheParNom(Partie.d.fiches || [], n), actif = memeNom(n, H.tour);
      const r = f && f.pvMax > 0 ? Math.max(0, Math.min(1, f.pv / f.pvMax)) : 1;
      return `<div class="jeton ${pj ? "pj" : "ennemi"} ${actif ? "actif" : ""} ${f && f.pv <= 0 ? "ko" : ""}" style="zoom:${k.toFixed(2)}" title="${esc(n)}">
        <div class="rond">${(v => v ? `<img src="${v}" alt="">` : esc(n.trim()[0] || "?"))(H.visage(n))}</div><div class="mini"><span style="width:${r * 100}%;background:${pj ? couleurPV(r) : "#e0573c"}"></span></div><div class="n">${esc(n.split(" ")[0] + ((n.match(/\s(\d+)$/) || [])[1] ? " " + n.match(/\s(\d+)$/)[1] : ""))}</div></div>`;
    }).join("");
    el.hidden = false;
  }
  H.maj = function () {
    if (!Partie.d) return;
    installer();
    const vivants = (Partie.d.ennemis || []).filter(e => e.pv > 0);
    const combat = H.init.length > 0 || vivants.length > 0;
    let cible = null;
    if (H.apparition) cible = H.apparition;
    else if (H.init.length && !groupe(H.tour)) {
      const f = ficheParNom(Partie.d.fiches || [], H.tour);
      const e = !f && ficheParNom(Partie.d.ennemis || [], H.tour);
      cible = f ? { kind: "joueur", f } : e ? { kind: "ennemi", e } : null;
    }
    document.body.classList.toggle("h-combat", combat && H.init.length > 0);
    portrait(cible);
    // « Il te reste » : déplacement, action, action bonus, réaction, toujours visibles sous le personnage qui joue
    const zr = document.querySelector("#hPortrait .infos");
    if (zr) {
      let d = zr.querySelector(".h-reste"); const h = cible?.f && typeof htmlEconomie === "function" ? htmlEconomie(cible.f) : "";
      if (!d && h) { d = document.createElement("div"); d.className = "h-reste"; zr.append(d); }
      if (d && d.innerHTML !== h) d.innerHTML = h;
    }
    cartesGroupe(!cible && !combat);
    ruban(combat);
    majTitre();
  };

  // ---------- Branchements sur l'application (sans la modifier) ----------
  const orig = { guide: window.afficherGuide, groupe: window.afficherGroupe };
  if (orig.guide) window.afficherGuide = function (aides, ...reste) {
    const r = orig.guide.call(this, aides, ...reste);
    H.tour = aides?.tour || ""; H.init = ordreInit(aides);
    H.maj(); return r;
  };
  if (orig.groupe) window.afficherGroupe = function (...args) {
    const r = orig.groupe.apply(this, args);
    const vivants = (Partie.d.ennemis || []).filter(e => e.pv > 0);
    const noms = new Set(vivants.map(e => e.nom));
    if (H.connus) {
      const nouveaux = vivants.filter(e => !H.connus.has(e.nom));
      if (nouveaux.length) {
        const fp = e => { const v = String(modeleDe(e)?.fp ?? 0); return v.includes("/") ? +v.split("/")[0] / +v.split("/")[1] : +v || 0; };
        const premier = [...nouveaux].sort((a, b) => fp(b) - fp(a))[0], m = modeleDe(premier);
        const memes = nouveaux.filter(e => (modeleDe(e)?.nom || e.nom) === (m?.nom || premier.nom));
        H.apparition = { kind: "apparition", e: premier, n: memes.length };
        clearTimeout(H.minuterie);
        H.minuterie = setTimeout(() => { H.apparition = null; H.maj(); }, 12000);
      }
    }
    H.connus = noms;
    if (!vivants.length) H.apparition = null;
    H.maj(); return r;
  };
  if (window.choisirOrateur) { const o = window.choisirOrateur; window.choisirOrateur = function (...a) { const r = o.apply(this, a); try { H.maj(); } catch {} return r; }; }

  // La barre du bas doit tenir sur une ligne, quelle que soit la police (Cinzel plus large sur certains appareils) :
  // on réduit son texte pas à pas jusqu'à ce qu'aucun bouton ne déborde
  let barreEnAttente = false;
  function ajusterBarre() {
    barreEnAttente = false;
    const barre = document.querySelector(".habillage-3d .barre");
    if (!barre) return;
    let k = 1;
    barre.style.setProperty("--k-barre", "1");
    const trop = () => barre.scrollWidth > barre.clientWidth + 1 || [...barre.querySelectorAll("button")].some(b => b.offsetParent && b.scrollWidth > b.clientWidth + 1);
    while (trop() && k > 0.6) { k -= 0.04; barre.style.setProperty("--k-barre", k.toFixed(2)); }
  }
  H.ajusterBarre = () => { if (!barreEnAttente) { barreEnAttente = true; requestAnimationFrame(ajusterBarre); } };
  new MutationObserver(H.ajusterBarre).observe(document.querySelector(".barre") || document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", H.ajusterBarre);
  // Fenêtre agrandie ou rétrécie (panneau, télé, rotation) : le cadrage de la carte est refait à la nouvelle forme du cadre
  // (sinon l'ancienne image, faite pour un cadre en hauteur, reste une bande étroite au milieu d'un cadre large)
  let minuterieCadre = null, formeCadre = 0;
  const surRedimension = () => {
    clearTimeout(minuterieCadre);
    minuterieCadre = setTimeout(() => {
      const b = $h("canvas")?.parentElement; if (!b || !b.clientWidth || !b.clientHeight) return;
      const forme = b.clientWidth / b.clientHeight;
      if (Math.abs(forme - formeCadre) / (formeCadre || 1) > 0.03) { formeCadre = forme; H.redessiner(); }
    }, 300);
  };
  window.addEventListener("resize", surRedimension);
  if (typeof ResizeObserver !== "undefined") setTimeout(() => { const c = $h("canvas"); if (c?.parentElement) new ResizeObserver(surRedimension).observe(c.parentElement); }, 0);
  document.fonts?.ready?.then(H.ajusterBarre);
  H.redessiner = () => { const d = H.dernierDessin; if (d) Carte.dessiner($h("canvas"), d[0], d[1], d[2]).catch(() => {}); };
  // Un réglage changé s'applique tout de suite : on redessine la carte et la bande d'aide
  document.addEventListener("click", ev => {
    if (!ev.target.closest?.("#reglages")) return;
    setTimeout(() => {
      try {
        if (typeof tdt !== "undefined" && tdt.actif && typeof tourDeTableActive === "function" && !tourDeTableActive()) annulerTdt(false);
        if (typeof afficherGuide === "function") afficherGuide(Partie.d?.dernier?.aides);
        if (typeof afficherGroupe === "function") afficherGroupe();
        H.redessiner();
      } catch {}
    }, 60);
  }, true);
  document.addEventListener("click", ev => {
    const b = ev.target.closest?.(".carte-pj[data-nom]");
    if (b && typeof choisirOrateur === "function") choisirOrateur(b.dataset.nom);
  });


  // ---------- Pause et « passer » pour la voix du MJ ----------
  H.enPause = false;
  function majBoutonsVoix() {
    const b = $h("hPause");
    if (b) { b.textContent = H.enPause ? "Reprendre" : "Pause"; b.classList.toggle("en-pause", H.enPause); }
  }
  H.pause = function () {
    const ctx = Son.ctx;
    if (!H.enPause) {
      if (ctx && ctx.state === "running") ctx.suspend();
      if ("speechSynthesis" in window && speechSynthesis.speaking) speechSynthesis.pause();
      H.enPause = true;
    } else {
      if (ctx && ctx.state === "suspended") ctx.resume();
      if ("speechSynthesis" in window) speechSynthesis.resume();
      H.enPause = false;
    }
    majBoutonsVoix();
  };
  H.passer = function () {
    const fin = Son.derniere?.surSegment;
    Son.arreterVoix();
    if (Son.ctx && Son.ctx.state === "suspended") Son.ctx.resume();
    H.enPause = false; majBoutonsVoix();
    try { fin && fin(-1); } catch {}
  };
  const jouerOrig = Son.jouerScene.bind(Son);
  Son.jouerScene = function (...a) { H.enPause = false; majBoutonsVoix(); return jouerOrig(...a); };
  const LIBELLES = { rejouer: "Répéter", annuler: "Annuler", ecrire: "Écrire", ouvrirFiches: "Fiches", ouvrirCarnet: "Carnet", ouvrirAide: "Aide", ouvrirMenu: "Menu", ouvrirReglages: "Réglages" };
  function installerLibelles() {
    for (const [id, t] of Object.entries(LIBELLES)) { const b = $h(id); if (b) b.textContent = t; }
    const sansEmoji = () => { const b = $h("parler"); if (b && !b.classList.contains("ecoute")) b.textContent = b.textContent.replace(/^\S*🎙\S*\s*/u, ""); };
    if (window.majParler && !window.majParler.habille) { const o = window.majParler; window.majParler = function (...a) { const r = o.apply(this, a); sansEmoji(); return r; }; window.majParler.habille = true; }
    sansEmoji();
  }
  function installerBoutonsVoix() {
    const ref = $h("rejouer");
    if (!ref || $h("hPause")) return;
    ref.insertAdjacentHTML("afterend", `<button type="button" id="hPause" title="Mettre la voix du MJ en pause"></button><button type="button" id="hPasser" title="Passer la narration">Passer</button>`);
    $h("hPause").addEventListener("click", H.pause);
    $h("hPasser").addEventListener("click", H.passer);
    majBoutonsVoix();
  }
  // Touches multimédia de la télécommande
  document.addEventListener("keydown", ev => {
    if (ev.key === "MediaPlayPause" || ev.key === "MediaPause" || ev.key === "MediaPlay") { ev.preventDefault(); H.pause(); }
    else if (ev.key === "MediaTrackNext" || ev.key === "MediaFastForward") { ev.preventDefault(); H.passer(); }
  });

  // Changement de campagne (nouvelle ou chargée) : on oublie la carte, l'initiative et le tour de l'ancienne
  const reinitialiser = () => {
    H.nomCarte = null; H.dernierDessin = null;
    const a = Partie.d?.dernier?.aides; H.tour = a?.tour || ""; H.init = ordreInit(a);
    H.connus = new Set((Partie.d?.ennemis || []).filter(e => e.pv > 0).map(e => e.nom));
    H.apparition = null;
    H.maj(); majTitre();
  };
  for (const m of ["nouvelle", "ouvrir"]) {
    const f = Partie[m];
    if (typeof f === "function") Partie[m] = function (...args) { const r = f.apply(this, args); try { reinitialiser(); } catch (e) { console.warn(e); } return r; };
  }

  const demarrer = () => {
    installerBoutonsVoix(); installerLibelles();
    installer();
    H.connus = new Set((Partie.d?.ennemis || []).filter(e => e.pv > 0).map(e => e.nom));
    const a = Partie.d?.dernier?.aides; H.tour = a?.tour || ""; H.init = ordreInit(a);
    H.maj();
    const d = Partie.d?.dernier;
    if (d?.nomCarte) Carte.dessiner($h("canvas"), d.nomCarte, d.positions || []).catch(() => {});
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();
