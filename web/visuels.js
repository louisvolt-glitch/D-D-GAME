// Illustrations animées de l'aide (SVG + CSS, sans fichier externe : marche hors ligne sur la télé)
const VISUELS = (() => {
  const OR = "#d8b25a", TEXTE = "#efe6d6", DOUX = "#a89a85", BORD = "#4a3c2b", VERT = "#7fc97f", ROUGE = "#e07a6a", BLEU = "#7fb2e0";
  const style = document.createElement("style");
  style.textContent = `
  .visuel { margin:.8em 0 1em; padding:.6em .8em .4em; background:#16120e; border:2px solid ${BORD}; border-radius:.8vw; }
  .visuel svg { width:100%; height:auto; display:block; font-family:Georgia, serif; }
  .visuel figcaption { font-size:.85em; color:${DOUX}; text-align:center; margin-top:.3em; }
  @keyframes v-apparait { 0%,8% { opacity:0; transform:scale(.4) rotate(-90deg); } 18%,100% { opacity:1; transform:scale(1) rotate(0); } }
  @keyframes v-garde { 0%,35% { filter:none; } 45%,100% { filter:drop-shadow(0 0 6px ${OR}); } }
  @keyframes v-ecarte { 0%,35% { opacity:1; } 45%,100% { opacity:.25; } }
  @keyframes v-barre { 0%,38% { stroke-dashoffset:120; } 48%,100% { stroke-dashoffset:0; } }
  @keyframes v-texte { 0%,50% { opacity:0; } 60%,100% { opacity:1; } }
  .v-de { transform-box:fill-box; transform-origin:center; animation:v-apparait 6s ease-out infinite; }
  .v-de.v-fixe { animation:none; }
  .v-garde { animation:v-garde 6s infinite; } .v-ecarte { animation:v-ecarte 6s infinite; }
  .v-barre { stroke-dasharray:120; animation:v-barre 6s infinite; } .v-resultat { animation:v-texte 6s infinite; }
  @keyframes v-fleche { 0% { stroke-dashoffset:300; } 40%,100% { stroke-dashoffset:0; } }
  .v-tir { stroke-dasharray:300; animation:v-fleche 4s ease-in infinite; }
  @keyframes v-pulse { 0%,100% { opacity:.55; } 50% { opacity:.85; } }
  .v-flamme { animation:v-pulse 1.6s ease-in-out infinite; }
  @keyframes v-case { 0%,100% { opacity:.25; } 50% { opacity:1; } }
  @keyframes v-pas { from { opacity:0; transform:translateY(.4em); } to { opacity:1; transform:none; } }
  .v-jet { opacity:0; animation:v-pas .4s forwards; }
  @keyframes v-rebond { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-8px); } }
  .v-rebond { animation:v-rebond 1.2s ease-in-out infinite; }
  @keyframes v-roule { 0%,70%,100% { transform:rotate(0); } 80% { transform:rotate(-14deg); } 90% { transform:rotate(10deg); } }
  .v-roule { transform-box:fill-box; transform-origin:center; animation:v-roule 3s ease-in-out infinite; }
  @keyframes v-curseur { 0%,20% { transform:translateX(0); } 25%,45% { transform:translateX(180px); } 50%,70% { transform:translateX(360px); } 75%,95% { transform:translateX(540px); } 100% { transform:translateX(0); } }
  .v-curseur { animation:v-curseur 8s ease-in-out infinite; filter:drop-shadow(0 0 6px ${OR}); }
  @keyframes v-fuit { 0%,20% { transform:translateX(0); } 55%,100% { transform:translateX(120px); } }
  .v-fuit { animation:v-fuit 4s ease-in-out infinite; }
  @keyframes v-ao { 0%,40% { opacity:0; } 50%,100% { opacity:1; } }
  .v-ao { animation:v-ao 4s infinite; }
  @keyframes v-eclat { 0%,100% { filter:drop-shadow(0 0 2px ${OR}); } 50% { filter:drop-shadow(0 0 16px ${OR}); } }
  .v-eclat { animation:v-eclat 1.4s ease-in-out infinite; }
  @keyframes v-souffle { 0%,10% { opacity:0; } 30%,100% { opacity:.75; } }
  .v-souffle { animation:v-souffle 6s infinite; }
  @keyframes v-coup { 0%,15% { opacity:0; transform:translateY(10px); } 25%,100% { opacity:1; transform:none; } }
  .v-coup { animation:v-coup 7s infinite; }
  @keyframes v-coup2 { 0%,35% { opacity:0; } 45%,100% { opacity:1; } }
  .v-coup2 { animation:v-coup2 7s infinite; }
  @keyframes v-chaine { 0%,55% { opacity:1; stroke-dashoffset:0; } 65%,100% { opacity:0; stroke-dashoffset:60; } }
  .v-chaine { animation:v-chaine 7s infinite; }
  @keyframes v-lie { 0%,58% { opacity:1; } 66%,100% { opacity:0; } }
  @keyframes v-libre { 0%,62% { opacity:0; } 70%,100% { opacity:1; } }
  .v-lie { animation:v-lie 7s infinite; } .v-libre { animation:v-libre 7s infinite; }
  `;
  document.head.appendChild(style);

  // Un d20 (hexagone et triangle intérieur) avec son chiffre
  const d20 = (x, y, n, couleur, cls = "", delai = 0) => `
    <g class="v-de ${cls}" style="animation-delay:${delai}s">
      <polygon points="${[0, 60, 120, 180, 240, 300].map(a => `${x + 42 * Math.sin(a * Math.PI / 180)},${y - 42 * Math.cos(a * Math.PI / 180)}`).join(" ")}" fill="#2a221a" stroke="${couleur}" stroke-width="3"/>
      <polygon points="${x},${y - 26} ${x + 24},${y + 15} ${x - 24},${y + 15}" fill="none" stroke="${couleur}" stroke-width="1.5" opacity=".6"/>
      <text x="${x}" y="${y + 9}" text-anchor="middle" font-size="26" font-weight="bold" fill="${TEXTE}">${n}</text>
    </g>`;
  const figure = (svg, legende) => `<figure class="visuel">${svg}<figcaption>${legende}</figcaption></figure>`;

  return {
    // ---------- Avantage / désavantage ----------
    avantage: figure(`<svg viewBox="0 0 760 210">
      <text x="190" y="28" text-anchor="middle" font-size="22" fill="${VERT}" font-weight="bold">⬆️ AVANTAGE</text>
      ${d20(130, 100, 6, BORD, "v-ecarte", 0)}${d20(250, 100, 17, VERT, "v-garde", .15)}
      <line class="v-barre" x1="95" y1="65" x2="165" y2="135" stroke="${ROUGE}" stroke-width="5"/>
      <text class="v-resultat" x="190" y="185" text-anchor="middle" font-size="20" fill="${TEXTE}">on garde le meilleur : <tspan fill="${VERT}" font-weight="bold">17</tspan></text>
      <line x1="380" y1="20" x2="380" y2="195" stroke="${BORD}" stroke-width="2"/>
      <text x="570" y="28" text-anchor="middle" font-size="22" fill="${ROUGE}" font-weight="bold">⬇️ DÉSAVANTAGE</text>
      ${d20(510, 100, 6, ROUGE, "v-garde", 0)}${d20(630, 100, 17, BORD, "v-ecarte", .15)}
      <line class="v-barre" x1="595" y1="65" x2="665" y2="135" stroke="${ROUGE}" stroke-width="5"/>
      <text class="v-resultat" x="570" y="185" text-anchor="middle" font-size="20" fill="${TEXTE}">on garde le pire : <tspan fill="${ROUGE}" font-weight="bold">6</tspan></text>
    </svg>`, "Les mêmes deux dés : avec l'avantage on garde 17, avec le désavantage on garde 6."),

    // ---------- Portée, contact et abri sur la grille ----------
    portee: (() => {
      const c = 30, cases = [], X = i => 20 + i * c, L = [2.5, 4.5];
      for (let i = 0; i < 24; i++) for (let j = 0; j < 9; j++) cases.push(`<rect x="${X(i)}" y="${X(j)}" width="${c}" height="${c}" fill="none" stroke="#2c241b"/>`);
      return figure(`<svg viewBox="0 0 760 340">
        ${cases.join("")}
        <circle cx="${X(L[0])}" cy="${X(L[1])}" r="${16 * c}" fill="${OR}" opacity=".07"/><circle cx="${X(L[0])}" cy="${X(L[1])}" r="${16 * c}" fill="none" stroke="${OR}" stroke-dasharray="6 5" stroke-width="2"/>
        <text x="${X(19.2)}" y="${X(0.75)}" font-size="15" fill="${OR}">portée normale :</text><text x="${X(19.2)}" y="${X(1.45)}" font-size="15" fill="${OR}">24 m (16 cases)</text>
        <text x="${X(19.2)}" y="${X(7.6)}" font-size="15" fill="${VERT}">au-delà, jusqu'à 96 m :</text><text x="${X(19.2)}" y="${X(8.3)}" font-size="15" fill="${VERT}">désavantage</text>
        <rect x="${X(13)}" y="${X(3)}" width="${c}" height="${3 * c}" fill="#6b5a43" stroke="${OR}"/>
        <text x="${X(13.5)}" y="${X(2.6)}" text-anchor="middle" font-size="14" fill="${TEXTE}">muret</text>
        <line class="v-tir" x1="${X(L[0])}" y1="${X(L[1])}" x2="${X(14.5)}" y2="${X(4.5)}" stroke="${TEXTE}" stroke-width="3"/>
        <rect x="${X(1)}" y="${X(3)}" width="${3 * c}" height="${3 * c}" fill="${ROUGE}" opacity=".12" stroke="${ROUGE}" stroke-dasharray="4 4"/>
        <circle cx="${X(L[0])}" cy="${X(L[1])}" r="13" fill="${BLEU}"/><text x="${X(L[0])}" y="${X(L[1]) + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#111">L</text>
        <text x="${X(L[0])}" y="${X(0.6)}" text-anchor="middle" font-size="14" fill="${BLEU}">Lorien (arc)</text>
        <circle cx="${X(3.5)}" cy="${X(5.5)}" r="13" fill="${ROUGE}"/><text x="${X(3.5)}" y="${X(5.5) + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#111">G</text>
        <text x="${X(0.3)}" y="${X(7.2)}" font-size="14" fill="${ROUGE}">si un ennemi est au contact :</text><text x="${X(0.3)}" y="${X(7.9)}" font-size="14" fill="${ROUGE}">désavantage au tir</text>
        <circle cx="${X(14.5)}" cy="${X(4.5)}" r="13" fill="${ROUGE}"/><text x="${X(14.5)}" y="${X(4.5) + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#111">G</text>
        <text x="${X(9.6)}" y="${X(7.2)}" font-size="15" fill="${ROUGE}">derrière le muret :</text><text x="${X(9.6)}" y="${X(7.9)}" font-size="15" fill="${ROUGE}">demi-abri, CA 15 + 2 = 17</text>
      </svg>`, "Une case = 1,50 m. Le gobelin du muret est dans la portée normale de l'arc de Lorien, mais son abri lui donne +2 à la CA.");
    })(),

    // ---------- Lumière et vision dans le noir ----------
    lumiere: figure(`<svg viewBox="0 0 760 300">
      <defs><radialGradient id="v-torche"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset=".5" stop-color="#ffb347" stop-opacity=".3"/><stop offset=".5" stop-color="#c88a3a" stop-opacity=".18"/><stop offset="1" stop-color="#c88a3a" stop-opacity="0"/></radialGradient></defs>
      <rect x="0" y="0" width="760" height="300" fill="#07060a"/>
      <circle class="v-flamme" cx="170" cy="150" r="160" fill="url(#v-torche)"/>
      <circle cx="170" cy="150" r="80" fill="none" stroke="#ffcf7a" stroke-dasharray="5 5"/><circle cx="170" cy="150" r="160" fill="none" stroke="#c88a3a" stroke-dasharray="5 5"/>
      <text x="170" y="62" text-anchor="middle" font-size="14" fill="#ffcf7a">lumière vive 6 m</text>
      <text x="345" y="42" font-size="14" fill="#c88a3a">lumière faible : 6 m de plus</text>
      <circle cx="170" cy="150" r="14" fill="${BLEU}"/><text x="170" y="155" text-anchor="middle" font-size="13" font-weight="bold" fill="#111">🔥</text>
      <text x="170" y="185" text-anchor="middle" font-size="14" fill="${BLEU}">Varga, torche</text>
      <circle cx="235" cy="225" r="14" fill="${BLEU}"/><text x="235" y="230" text-anchor="middle" font-size="13" font-weight="bold" fill="#111">N</text>
      <circle cx="235" cy="225" r="240" fill="none" stroke="${VERT}" stroke-width="2" stroke-dasharray="2 6"/>
      <text x="300" y="262" font-size="14" fill="${VERT}">Nain : vision dans le noir 18 m</text>
      <circle cx="430" cy="110" r="14" fill="${ROUGE}" opacity=".85"/><text x="430" y="115" text-anchor="middle" font-size="13" font-weight="bold" fill="#111">G</text>
      <text x="455" y="105" font-size="14" fill="${TEXTE}">vu par le nain, pas par Varga</text>
      <circle cx="660" cy="170" r="14" fill="${ROUGE}" opacity=".35"/><text x="660" y="175" text-anchor="middle" font-size="13" font-weight="bold" fill="#111">G</text>
      <text x="660" y="205" text-anchor="middle" font-size="14" fill="${DOUX}">invisible pour tous</text>
      <text x="660" y="225" text-anchor="middle" font-size="14" fill="${DOUX}">→ il tire avec l'avantage</text>
    </svg>`, "Au-delà de la torche, seuls ceux qui voient dans le noir distinguent les ennemis, et seulement dans leur rayon."),

    // ---------- Jets contre la mort ----------
    mort: (() => {
      const jets = [[12, "✔ succès", VERT, 1, 0], [1, "1 : deux échecs !", ROUGE, 1, 2], [15, "✔ succès", VERT, 2, 2], [20, "20 : debout avec 1 PV", OR, 0, 0]];
      return figure(`<svg viewBox="0 0 760 230">
        <text x="380" y="28" text-anchor="middle" font-size="18" fill="${TEXTE}">Varga est à 0 PV : au début de chacun de ses tours, un d20 sans bonus</text>
        ${jets.map(([n, t, c, s, e], i) => `<g class="v-jet" style="animation-delay:${.5 + i * 1.2}s">
          <g transform="translate(0,0)">${d20(110 + i * 180, 100, n, c).replace('class="v-de ', 'class="')}</g>
          <text x="${110 + i * 180}" y="166" text-anchor="middle" font-size="16" fill="${c}">${t}</text>
          <text x="${110 + i * 180}" y="194" text-anchor="middle" font-size="17">${i === 3 ? `<tspan fill="${OR}">sauvé !</tspan>` : `<tspan fill="${VERT}">${"●".repeat(s)}${"○".repeat(3 - s)}</tspan>  <tspan fill="${ROUGE}">${"●".repeat(e)}${"○".repeat(3 - e)}</tspan>`}</text>
        </g>`).join("")}
        <text x="380" y="222" text-anchor="middle" font-size="14" fill="${DOUX}">vert : succès (3 = stabilisé) · rouge : échecs (3 = mort)</text>
      </svg>`, "Exemple : un succès, puis un 1 qui compte double, un autre succès… et un 20 naturel qui le relève.");
    })(),

    // ---------- Modificateur de caractéristique ----------
    modificateur: (() => {
      const vals = [], w = 46, x0 = 35;
      for (let v = 6; v <= 20; v++) {
        const x = x0 + (v - 6) * w, m = Math.floor((v - 10) / 2), sel = v === 17;
        vals.push(`<rect x="${x}" y="70" width="${w - 4}" height="44" rx="6" fill="${sel ? "#4a3a1c" : "#2a221a"}" stroke="${sel ? OR : BORD}" stroke-width="${sel ? 3 : 1.5}"/>
          <text x="${x + w / 2 - 2}" y="99" text-anchor="middle" font-size="18" fill="${TEXTE}">${v}</text>`);
        if (v % 2 === 0) vals.push(`<rect x="${x}" y="128" width="${(v === 20 ? 1 : 2) * w - 4}" height="34" rx="6" fill="none" stroke="${m < 0 ? ROUGE : m > 0 ? VERT : DOUX}" stroke-width="1.5"/>
          <text x="${x + (v === 20 ? w / 2 : w) - 2}" y="151" text-anchor="middle" font-size="18" font-weight="bold" fill="${m < 0 ? ROUGE : m > 0 ? VERT : DOUX}">${m >= 0 ? "+" + m : "−" + -m}</text>`);
      }
      const xs = x0 + 11 * w + w / 2 - 2;
      return figure(`<svg viewBox="0 0 760 220">
        <text x="20" y="40" font-size="17" fill="${DOUX}">valeur</text><text x="20" y="200" font-size="17" fill="${DOUX}">modificateur = (valeur − 10) ÷ 2, arrondi vers le bas</text>
        ${vals.join("")}
        <g class="v-rebond"><polygon points="${xs - 10},42 ${xs + 10},42 ${xs},62" fill="${OR}"/></g>
        <text x="${xs}" y="24" text-anchor="middle" font-size="17" fill="${OR}" font-weight="bold">Force 17 → +3</text>
      </svg>`, "Chaque paire de valeurs donne le même modificateur : 16 et 17 donnent tous les deux +3.");
    })(),

    // ---------- Les sept dés ----------
    des: (() => {
      const poly = (cx, cy, r, n, rot = 0) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return `${cx + r * Math.sin(a)},${cy - r * Math.cos(a)}`; }).join(" ");
      const des = [["d4", 3, 0, "dague"], ["d6", 4, 45, "épée courte, boule de feu"], ["d8", 4, 0, "épée longue, soins"], ["d10", 5, 0, "hallebarde, PV du guerrier"], ["d12", 5, 36, "hache à 2 mains"], ["d20", 6, 0, "réussir, ou rater"], ["d100", 0, 0, "deux d10, de 1 à 100"]];
      return figure(`<svg viewBox="0 0 760 200">${des.map(([nom, n, rot, usage], i) => {
        const cx = 60 + i * 107, cy = 78, c = i === 5 ? OR : TEXTE;
        const forme = n ? `<polygon points="${poly(cx, cy, 38, n, rot)}" fill="#2a221a" stroke="${c}" stroke-width="3"/>` : `<polygon points="${poly(cx - 14, cy, 26, 5)}" fill="#2a221a" stroke="${c}" stroke-width="2.5"/><polygon points="${poly(cx + 14, cy + 4, 26, 5)}" fill="#2a221a" stroke="${c}" stroke-width="2.5"/>`;
        return `<g class="v-roule" style="animation-delay:${i * .35}s">${forme}<text x="${cx}" y="${cy + 7}" text-anchor="middle" font-size="${n ? 19 : 15}" font-weight="bold" fill="${c}">${nom}</text></g>
          <text x="${cx}" y="150" text-anchor="middle" font-size="13" fill="${DOUX}">${usage.split(", ")[0]}</text>${usage.includes(", ") ? `<text x="${cx}" y="168" text-anchor="middle" font-size="13" fill="${DOUX}">${usage.split(", ")[1]}</text>` : ""}`;
      }).join("")}</svg>`, "Les sept dés de D&D : le nombre après le « d » est le nombre de faces.");
    })(),

    // ---------- Le tour de combat ----------
    tour: (() => {
      const ordre = [["Lorien", 19, BLEU], ["Gobelin 1", 16, ROUGE], ["Varga", 12, BLEU], ["Gobelin 2", 7, ROUGE]];
      const boites = [["🏃", "Déplacement", "jusqu'à sa vitesse (9 m)"], ["⚔️", "Action", "attaquer, sort, foncer…"], ["✨", "Action bonus", "si un pouvoir le permet"], ["🛡️", "Réaction", "1 par round, à tout moment"]];
      return figure(`<svg viewBox="0 0 760 300">
        <text x="20" y="28" font-size="17" fill="${DOUX}">Ordre d'initiative (d20 + Dextérité), du plus haut au plus bas :</text>
        ${ordre.map(([n, init, c], i) => `<rect x="${30 + i * 180}" y="45" width="150" height="56" rx="10" fill="#2a221a" stroke="${c}" stroke-width="2"/>
          <text x="${105 + i * 180}" y="70" text-anchor="middle" font-size="17" fill="${c}" font-weight="bold">${n}</text><text x="${105 + i * 180}" y="92" text-anchor="middle" font-size="14" fill="${DOUX}">initiative ${init}</text>
          ${i < 3 ? `<text x="${190 + i * 180}" y="80" text-anchor="middle" font-size="20" fill="${DOUX}">›</text>` : ""}`).join("")}
        <rect class="v-curseur" x="26" y="41" width="158" height="64" rx="12" fill="none" stroke="${OR}" stroke-width="4"/>
        <text x="380" y="128" text-anchor="middle" font-size="14" fill="${DOUX}">quand tout le monde a joué : fin du round (6 secondes), on recommence</text>
        <text x="20" y="165" font-size="17" fill="${TEXTE}">Pendant son tour, chacun a :</text>
        ${boites.map(([ic, t, d], i) => `<g class="v-jet" style="animation-delay:${.3 + i * .4}s"><rect x="${20 + i * 185}" y="180" width="170" height="96" rx="10" fill="#2a221a" stroke="${i === 3 ? VERT : BORD}" stroke-width="2"/>
          <text x="${105 + i * 185}" y="214" text-anchor="middle" font-size="24">${ic}</text><text x="${105 + i * 185}" y="242" text-anchor="middle" font-size="16" font-weight="bold" fill="${i === 3 ? VERT : OR}">${t}</text>
          <text x="${105 + i * 185}" y="264" text-anchor="middle" font-size="12.5" fill="${DOUX}">${d}</text></g>`).join("")}
      </svg>`, "Le cadre doré passe d'une créature à l'autre dans l'ordre d'initiative ; à son tour, chacune a un déplacement, une action et peut-être une action bonus, dans l'ordre qu'elle veut.");
    })(),

    // ---------- Attaque d'opportunité ----------
    opportunite: (() => {
      const c = 40, X = i => 20 + i * c, cases = [];
      for (let i = 0; i < 18; i++) for (let j = 0; j < 6; j++) cases.push(`<rect x="${X(i)}" y="${X(j)}" width="${c}" height="${c}" fill="none" stroke="#2c241b"/>`);
      const pion = (x, y, t, col) => `<circle cx="${x}" cy="${y}" r="15" fill="${col}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#111">${t}</text>`;
      return figure(`<svg viewBox="0 0 760 280">
        ${cases.join("")}
        <rect x="${X(2)}" y="${X(1)}" width="${3 * c}" height="${3 * c}" fill="${BLEU}" opacity=".1" stroke="${BLEU}" stroke-dasharray="4 4"/>
        ${pion(X(3.5), X(2.5), "V", BLEU)}<text x="${X(3.5)}" y="${X(0.6)}" text-anchor="middle" font-size="14" fill="${BLEU}">allonge de Varga</text>
        <g class="v-fuit">${pion(X(4.5), X(2.5), "G", ROUGE)}</g>
        <text class="v-ao" x="${X(5.6)}" y="${X(1.6)}" font-size="17" font-weight="bold" fill="${OR}">⚔️ attaque d'opportunité !</text>
        <rect x="${X(10)}" y="${X(1)}" width="${3 * c}" height="${3 * c}" fill="${BLEU}" opacity=".1" stroke="${BLEU}" stroke-dasharray="4 4"/>
        ${pion(X(11.5), X(2.5), "V", BLEU)}
        <g class="v-fuit">${pion(X(12.5), X(2.5), "G", ROUGE)}</g>
        <text class="v-ao" x="${X(13.6)}" y="${X(1.6)}" font-size="16" fill="${VERT}">se désengage : rien</text>
        <text x="${X(4.5)}" y="${X(5.3)}" text-anchor="middle" font-size="15" fill="${TEXTE}">il quitte l'allonge sans précaution</text>
        <text x="${X(12.5)}" y="${X(5.3)}" text-anchor="middle" font-size="15" fill="${TEXTE}">il a pris l'action Se désengager</text>
      </svg>`, "Quitter l'allonge d'un ennemi provoque une attaque d'opportunité (sa réaction), sauf si on se désengage.");
    })(),

    // ---------- Opposition : empoigner, bousculer ----------
    opposition: figure(`<svg viewBox="0 0 760 230">
      <text x="190" y="30" text-anchor="middle" font-size="18" fill="${BLEU}" font-weight="bold">Varga empoigne</text>
      <text x="570" y="30" text-anchor="middle" font-size="18" fill="${ROUGE}" font-weight="bold">l'ogre résiste</text>
      ${d20(190, 95, 15, BLEU)}${d20(570, 95, 12, ROUGE, "", .2)}
      <text x="190" y="165" text-anchor="middle" font-size="18" fill="${TEXTE}">Athlétisme : 15 + 6 = <tspan font-weight="bold" fill="${BLEU}">21</tspan></text>
      <text x="570" y="165" text-anchor="middle" font-size="18" fill="${TEXTE}">Athlétisme : 12 + 5 = <tspan font-weight="bold" fill="${ROUGE}">17</tspan></text>
      <text x="380" y="102" text-anchor="middle" font-size="30" fill="${DOUX}">contre</text>
      <text class="v-resultat" x="380" y="205" text-anchor="middle" font-size="19" fill="${OR}" font-weight="bold">21 &gt; 17 : l'ogre est agrippé (vitesse 0)</text>
      <text class="v-resultat" x="380" y="226" text-anchor="middle" font-size="14" fill="${DOUX}">en cas d'égalité, rien ne change</text>
    </svg>`, "Empoigner, bousculer, se libérer : chacun lance son dé, le plus haut total l'emporte. L'application lance le dé du monstre."),

    // ---------- Coup critique ----------
    critique: figure(`<svg viewBox="0 0 760 210">
      <g class="v-eclat">${d20(110, 100, 20, OR, "v-fixe")}</g>
      <text x="110" y="172" text-anchor="middle" font-size="16" fill="${OR}" font-weight="bold">20 naturel</text>
      <text x="230" y="108" text-anchor="middle" font-size="32" fill="${DOUX}">→</text>
      <text x="300" y="60" font-size="17" fill="${DOUX}">dégâts normaux de l'épée longue :</text>
      <text x="300" y="92" font-size="24" fill="${TEXTE}">1d8 + 3</text>
      <text x="300" y="140" font-size="17" fill="${OR}">coup critique : on double les DÉS, pas le +3</text>
      <text class="v-resultat" x="300" y="176" font-size="26" fill="${OR}" font-weight="bold">2d8 + 3</text>
      <text class="v-resultat" x="440" y="176" font-size="17" fill="${DOUX}">(ex. 6 + 5 + 3 = 14)</text>
    </svg>`, "Un 20 sur le dé d'attaque touche toujours et double les dés de dégâts (Attaque sournoise et Châtiment compris)."),

    // ---------- Zone d'effet et sauvegarde ----------
    zone: (() => {
      const c = 36, X = i => 20 + i * c, cases = [];
      for (let i = 0; i < 20; i++) for (let j = 0; j < 7; j++) cases.push(`<rect x="${X(i)}" y="${X(j)}" width="${c}" height="${c}" fill="none" stroke="#2c241b"/>`);
      const pj = (i, j, t, ok, txt) => `<circle cx="${X(i)}" cy="${X(j)}" r="13" fill="${BLEU}"/><text x="${X(i)}" y="${X(j) + 5}" text-anchor="middle" font-size="13" font-weight="bold" fill="#111">${t}</text>
        <text class="v-resultat" x="${X(i)}" y="${X(j) - 20}" text-anchor="middle" font-size="14" font-weight="bold" fill="${ok ? VERT : ROUGE}" stroke="#111" stroke-width="3" paint-order="stroke">${txt}</text>`;
      return figure(`<svg viewBox="0 0 760 280">
        ${cases.join("")}
        <polygon class="v-souffle" points="${X(2)},${X(3.5)} ${X(8)},${X(0.5)} ${X(8)},${X(6.5)}" fill="url(#v-feu)" opacity=".75"/>
        <defs><linearGradient id="v-feu"><stop offset="0" stop-color="#ffdd77"/><stop offset=".5" stop-color="#ff8a3a"/><stop offset="1" stop-color="#c0392b" stop-opacity=".2"/></linearGradient></defs>
        <circle cx="${X(1.5)}" cy="${X(3.5)}" r="22" fill="${ROUGE}"/><text x="${X(1.5)}" y="${X(3.5) + 6}" text-anchor="middle" font-size="18">🐉</text>
        ${pj(4.5, 3.5, "V", false, "raté : 24")}${pj(7, 2.2, "L", true, "réussi : 12")}${pj(7, 5.3, "N", false, "raté : 24")}${pj(11, 3.5, "M", true, "hors du cône")}
        <text x="${X(12.8)}" y="${X(1)}" font-size="15" fill="${TEXTE}">Souffle de feu : cône de 9 m</text>
        <text x="${X(12.8)}" y="${X(1.6)}" font-size="15" fill="${TEXTE}">sauvegarde de Dextérité DD 13</text>
        <text x="${X(12.8)}" y="${X(6.1)}" font-size="15" fill="${DOUX}">dégâts lancés une seule fois (24),</text>
        <text x="${X(12.8)}" y="${X(6.7)}" font-size="15" fill="${DOUX}">la moitié en cas de réussite</text>
      </svg>`, "Une zone touche tout le monde dedans ; chacun fait sa sauvegarde contre les mêmes dégâts.");
    })(),

    // ---------- États ----------
    etats: (() => {
      const e = [["⬇️", "À terre", "désavantage à ses attaques"], ["🤼", "Agrippé", "vitesse 0"], ["🙈", "Aveuglé", "désavantage, on le touche mieux"], ["😱", "Effrayé", "ne peut pas approcher sa peur"], ["🤢", "Empoisonné", "désavantage aux attaques et tests"], ["🕸️", "Entravé", "vitesse 0, on le touche mieux"], ["🧊", "Paralysé", "tout coup au contact est critique"], ["💤", "Inconscient", "à terre, coups critiques au contact"]];
      return figure(`<svg viewBox="0 0 760 210">${e.map(([ic, n, d], i) => {
        const x = 15 + (i % 4) * 185, y = 10 + Math.floor(i / 4) * 100;
        return `<g class="v-jet" style="animation-delay:${i * .25}s"><rect x="${x}" y="${y}" width="175" height="88" rx="10" fill="#2a221a" stroke="${BORD}" stroke-width="2"/>
          <text x="${x + 30}" y="${y + 40}" text-anchor="middle" font-size="26">${ic}</text><text x="${x + 58}" y="${y + 38}" font-size="17" font-weight="bold" fill="${OR}">${n}</text>
          <text x="${x + 87}" y="${y + 70}" text-anchor="middle" font-size="12" fill="${DOUX}">${d}</text></g>`;
      }).join("")}</svg>`, "Les états les plus fréquents en combat, résumés.");
    })(),

    // ---------- Concentration rompue ----------
    concentration: figure(`<svg viewBox="0 0 760 250">
      <circle cx="140" cy="100" r="34" fill="${ROUGE}"/><text x="140" y="107" text-anchor="middle" font-size="16" font-weight="bold" fill="#111">Prêtresse</text>
      <circle cx="620" cy="100" r="34" fill="${BLEU}"/><text x="620" y="107" text-anchor="middle" font-size="16" font-weight="bold" fill="#111">Varga</text>
      <text x="620" y="160" text-anchor="middle" font-size="17" fill="${TEXTE}" class="v-lie">🧊 paralysé</text>
      <text x="620" y="160" text-anchor="middle" font-size="17" font-weight="bold" fill="${VERT}" class="v-libre">libre !</text>
      <path class="v-chaine" d="M176,100 Q380,40 584,100" fill="none" stroke="${OR}" stroke-width="5" stroke-dasharray="14 8"/>
      <text x="380" y="36" text-anchor="middle" font-size="15" fill="${OR}" class="v-lie">Immobilisation de personne (concentration)</text>
      <text class="v-coup" x="140" y="40" text-anchor="middle" font-size="26" font-weight="bold" fill="${ROUGE}">−12 PV</text>
      <g class="v-coup2">${d20(150, 200, 7, ROUGE, "v-fixe")}<text x="205" y="193" font-size="16" fill="${TEXTE}">sauvegarde de Constitution de la prêtresse :</text><text x="205" y="217" font-size="16" fill="${TEXTE}">DD 10 (ou la moitié des dégâts) → <tspan fill="${ROUGE}" font-weight="bold">raté, le sort cesse</tspan></text></g>
    </svg>`, "Blessée, la prêtresse rate sa sauvegarde de concentration : son sort cesse et Varga est libéré."),

    // ---------- Sauvegarde à la fin de chaque tour ----------
    repetee: figure(`<svg viewBox="0 0 760 190">
      <line x1="40" y1="70" x2="720" y2="70" stroke="${BORD}" stroke-width="4"/>
      ${[["Round 1", "paralysé par un sort", "🧊", ROUGE, ""], ["fin de son tour", "sauvegarde : 8 → raté", "🎲", ROUGE, "toujours paralysé"], ["fin de son tour suivant", "sauvegarde : 16 → réussi", "🎲", VERT, "libéré !"]].map(([t, d, ic, c, r], i) =>
        `<g class="v-jet" style="animation-delay:${.4 + i * 1.3}s"><circle cx="${110 + i * 270}" cy="70" r="24" fill="#2a221a" stroke="${c}" stroke-width="3"/><text x="${110 + i * 270}" y="79" text-anchor="middle" font-size="22">${ic}</text>
        <text x="${110 + i * 270}" y="125" text-anchor="middle" font-size="16" font-weight="bold" fill="${OR}">${t}</text><text x="${110 + i * 270}" y="148" text-anchor="middle" font-size="15" fill="${c}">${d}</text>
        <text x="${110 + i * 270}" y="172" text-anchor="middle" font-size="14" fill="${DOUX}">${r}</text></g>`).join("")}
      <text x="380" y="26" text-anchor="middle" font-size="16" fill="${TEXTE}">« peut refaire sa sauvegarde à la fin de chacun de ses tours »</text>
    </svg>`, "L'application crée ce jet à la fin de chaque tour de la cible, jusqu'à ce qu'elle réussisse ou que l'effet cesse."),


    // ---------- Règles de chaque classe ----------
    // Sorts connus ou sorts préparés
    connusPrepares: (() => {
      const carte = (x, y, w, h, txt, coul, cls = "", delai = 0, fond = "#2a221a") => `<g class="${cls}" style="animation-delay:${delai}s">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fond}" stroke="${coul}" stroke-width="2"/>
        <text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="${w < 90 ? 10.5 : 12}" fill="${TEXTE}">${txt}</text></g>`;
      const connus = ["Soins", "Marque du chasseur", "Alarme"].map((t, i) => carte(14 + i * 118, 70, 112, 50, t, VERT)).join("");
      const liste = ["Soins", "Bénédiction", "Injonction", "Sanctuaire", "Mot de guérison", "Protection", "Détection", "Arme spir.", "Aide", "Silence", "Cécité", "Restauration"];
      const lit = [0, 2, 4, 7, 8];
      const prepares = liste.map((t, i) => carte(396 + (i % 4) * 90, 62 + Math.floor(i / 4) * 44, 86, 36, t, lit.includes(i) ? OR : BORD,
        lit.includes(i) ? "v-eclat" : "", 0, lit.includes(i) ? "#3a2e1a" : "#1d1813")).join("");
      return figure(`<svg viewBox="0 0 760 300">
        <text x="185" y="30" text-anchor="middle" font-size="19" font-weight="bold" fill="${VERT}">📕 IL CONNAÎT</text>
        <text x="185" y="52" text-anchor="middle" font-size="13" fill="${DOUX}">barde · ensorceleur · occultiste · rôdeur</text>
        ${connus}
        <g class="v-coup">${carte(129, 150, 112, 50, "+ 1 nouveau", VERT, "", 0, "#1f2a1c")}</g>
        <text x="185" y="225" text-anchor="middle" font-size="14" fill="${TEXTE}">un nouveau sort en <tspan font-weight="bold">montant de niveau</tspan></text>
        <text x="185" y="250" text-anchor="middle" font-size="14" fill="${DOUX}">liste courte, toujours la même chaque jour</text>
        <line x1="380" y1="15" x2="380" y2="285" stroke="${BORD}" stroke-width="2"/>
        <text x="575" y="30" text-anchor="middle" font-size="19" font-weight="bold" fill="${BLEU}">📖 IL PRÉPARE</text>
        <text x="575" y="52" text-anchor="middle" font-size="13" fill="${DOUX}">clerc · druide · magicien (dans son grimoire) · paladin</text>
        ${prepares}
        <text x="575" y="225" text-anchor="middle" font-size="14" fill="${TEXTE}">toute la liste de sa classe ; <tspan fill="${OR}" font-weight="bold">les sorts en or</tspan> sont préparés</text>
        <text x="575" y="250" text-anchor="middle" font-size="14" fill="${DOUX}">il change son choix après chaque <tspan font-weight="bold" fill="${TEXTE}">repos long</tspan> (bouton 📖)</text>
      </svg>`, "À gauche, une petite liste fixe qui grandit avec les niveaux ; à droite, une grande liste où l'on choisit chaque jour.");
    })(),

    // Combien de sorts préparer
    preparation: (() => {
      const boite = (x, y, w, txt, coul) => `<rect x="${x}" y="${y}" width="${w}" height="40" rx="8" fill="#2a221a" stroke="${coul}" stroke-width="2"/>
        <text x="${x + w / 2}" y="${y + 26}" text-anchor="middle" font-size="15" fill="${TEXTE}">${txt}</text>`;
      const ligne = (y, titre, a, b, n) => `<text x="20" y="${y - 12}" font-size="15" fill="${OR}" font-weight="bold">${titre}</text>
        ${boite(20, y, 150, a, BLEU)}<text x="185" y="${y + 27}" font-size="22" fill="${TEXTE}">+</text>
        ${boite(210, y, 150, b, BLEU)}<text x="375" y="${y + 27}" font-size="22" fill="${TEXTE}">=</text>
        ${Array.from({ length: n }, (_, i) => `<rect class="v-jet" style="animation-delay:${.4 + i * .25}s" x="${405 + i * 36}" y="${y + 4}" width="30" height="32" rx="5" fill="#3a2e1a" stroke="${OR}" stroke-width="2"/>`).join("")}
        <text x="${412 + n * 36}" y="${y + 27}" font-size="15" fill="${TEXTE}" font-weight="bold">${n} sorts</text>`;
      return figure(`<svg viewBox="0 0 760 250">
        ${ligne(45, "🌿 Druide (ou clerc) niveau 4, Sagesse 18", "Sagesse +4", "niveau 4", 8)}
        ${ligne(125, "📚 Magicien niveau 3, Intelligence 16", "Intelligence +3", "niveau 3", 6)}
        ${ligne(205, "🛡️ Paladin niveau 4, Charisme 15", "Charisme +2", "niveau 4 ÷ 2 = 2", 4)}
      </svg>`, "Le nombre de sorts préparés : modificateur de la caractéristique magique + niveau (la moitié du niveau pour le paladin), au moins 1.");
    })(),

    // Ce que rendent les repos
    repos: (() => {
      const liste = (x, items, coul) => items.map((t, i) => `<text class="v-jet" style="animation-delay:${.3 + i * .2}s" x="${x}" y="${92 + i * 26}" font-size="15" fill="${TEXTE}"><tspan fill="${coul}">●</tspan> ${t}</text>`).join("");
      return figure(`<svg viewBox="0 0 760 290">
        <text class="v-rebond" x="40" y="44" font-size="30">⏱️</text>
        <text x="85" y="40" font-size="20" font-weight="bold" fill="${BLEU}">Repos court</text><text x="85" y="62" font-size="14" fill="${DOUX}">1 heure de pause</text>
        ${liste(45, ["dés de vie pour se soigner", "ki du moine", "emplacements de pacte (occultiste)", "Second souffle, Fougue (guerrier)", "Forme sauvage (druide)", "Canalisation divine (clerc, paladin)", "Inspiration bardique (dès le niveau 5)"], BLEU)}
        <line x1="380" y1="15" x2="380" y2="275" stroke="${BORD}" stroke-width="2"/>
        <text class="v-rebond" x="410" y="44" font-size="30">🌙</text>
        <text x="455" y="40" font-size="20" font-weight="bold" fill="${OR}">Repos long</text><text x="455" y="62" font-size="14" fill="${DOUX}">8 heures, une fois par jour</text>
        ${liste(415, ["tous les points de vie", "tous les emplacements de sorts", "la moitié des dés de vie", "Rage (barbare)", "points de sorcellerie", "Imposition des mains (paladin)", "📖 préparer d'autres sorts"], OR)}
      </svg>`, "Un repos long rend aussi tout ce que rend un repos court.");
    })(),

    // Châtiment divin
    chatiment: (() => {
      const d8 = (x, y, n, delai) => `<g class="v-coup2" style="animation-delay:${delai}s"><polygon points="${x},${y - 30} ${x + 26},${y} ${x},${y + 30} ${x - 26},${y}" fill="#2a221a" stroke="${OR}" stroke-width="3"/>
        <text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="bold" fill="${TEXTE}">${n}</text></g>`;
      return figure(`<svg viewBox="0 0 760 240">
        <text x="95" y="28" text-anchor="middle" font-size="15" fill="${DOUX}">1. l'attaque touche</text>
        ${d20(95, 95, 18, VERT, "v-fixe")}<text x="95" y="165" text-anchor="middle" font-size="15" fill="${VERT}" font-weight="bold">touché !</text>
        <text x="300" y="28" text-anchor="middle" font-size="15" fill="${DOUX}">2. il dépense un emplacement</text>
        <circle cx="255" cy="95" r="16" fill="${BLEU}"/><circle cx="300" cy="95" r="16" fill="${BLEU}"/>
        <circle class="v-ecarte" cx="345" cy="95" r="16" fill="${BLEU}"/><circle cx="345" cy="95" r="16" fill="none" stroke="${BLEU}" stroke-width="2"/>
        <text x="300" y="140" text-anchor="middle" font-size="14" fill="${TEXTE}">emplacements de niveau 1</text>
        <text x="560" y="28" text-anchor="middle" font-size="15" fill="${DOUX}">3. dégâts radiants en plus</text>
        ${d8(520, 95, 6, 0)}${d8(600, 95, 3, .3)}
        <text class="v-resultat" x="560" y="165" text-anchor="middle" font-size="17" fill="${OR}" font-weight="bold">+2d8 = +9 radiants</text>
        <text x="380" y="210" text-anchor="middle" font-size="14" fill="${TEXTE}">emplacement niv. 1 : 2d8 · niv. 2 : 3d8 · niv. 3 : 4d8 · 5d8 au maximum · +1d8 contre morts-vivants et fiélons</text>
      </svg>`, "Le Châtiment divin n'est pas un sort : on le décide après avoir touché, et il ne coûte pas d'action.");
    })(),

    // Magie de pacte de l'occultiste
    pacte: (() => {
      const rang = (x, y, niv, n, coul, cls = "") => `<text x="${x}" y="${y + 6}" font-size="15" fill="${TEXTE}">niv. ${niv}</text>` +
        Array.from({ length: n }, (_, i) => `<circle class="${cls}" cx="${x + 70 + i * 34}" cy="${y}" r="13" fill="${coul}"/>`).join("");
      return figure(`<svg viewBox="0 0 760 230">
        <text x="185" y="30" text-anchor="middle" font-size="18" font-weight="bold" fill="${BLEU}">📚 Magicien niveau 5</text>
        ${rang(70, 75, 1, 4, BLEU)}${rang(70, 115, 2, 3, BLEU)}${rang(70, 155, 3, 2, BLEU)}
        <text x="185" y="205" text-anchor="middle" font-size="14" fill="${DOUX}">9 emplacements, rendus par un repos long</text>
        <line x1="380" y1="15" x2="380" y2="215" stroke="${BORD}" stroke-width="2"/>
        <text x="575" y="30" text-anchor="middle" font-size="18" font-weight="bold" fill="${VERT}">😈 Occultiste niveau 5</text>
        ${rang(470, 115, 3, 2, VERT, "v-flamme")}
        <text x="575" y="170" text-anchor="middle" font-size="14" fill="${TEXTE}">2 emplacements, <tspan font-weight="bold">tous du niveau 3</tspan></text>
        <text x="575" y="205" text-anchor="middle" font-size="14" fill="${DOUX}">rendus par un <tspan fill="${VERT}" font-weight="bold">repos court</tspan></text>
      </svg>`, "L'occultiste a peu d'emplacements, mais toujours au plus haut niveau, et il les récupère après chaque repos court.");
    })(),

    // Marque du chasseur / Maléfice
    marque: figure(`<svg viewBox="0 0 760 200">
      <circle cx="90" cy="95" r="34" fill="${VERT}"/><text x="90" y="101" text-anchor="middle" font-size="15" font-weight="bold" fill="#111">Rôdeuse</text>
      <line class="v-tir" x1="128" y1="95" x2="600" y2="95" stroke="${OR}" stroke-width="4"/>
      <circle cx="650" cy="95" r="40" fill="${ROUGE}"/><text x="650" y="101" text-anchor="middle" font-size="15" font-weight="bold" fill="#111">Crocodile</text>
      <text class="v-eclat" x="650" y="45" text-anchor="middle" font-size="26">🎯</text>
      <text x="380" y="70" text-anchor="middle" font-size="15" fill="${DOUX}">chaque coup sur la cible marquée</text>
      <text class="v-resultat" x="380" y="140" text-anchor="middle" font-size="19" fill="${TEXTE}">arc 1d8 + 4  <tspan fill="${OR}" font-weight="bold">+ 1d6 de la Marque</tspan></text>
      <text x="380" y="180" text-anchor="middle" font-size="14" fill="${DOUX}">sort de concentration (1 heure) ; si la cible tombe, la marque passe à une autre en action bonus</text>
    </svg>`, "Marque du chasseur (rôdeur) et Maléfice (occultiste, dégâts nécrotiques) : +1d6 à chaque coup qui touche la cible."),


    // Lire « niv. 1 : 2/4 » sur la fiche
    lireEmplacements: (() => {
      const rang = (y, niv, reste, max, coul) => `<text x="40" y="${y + 6}" font-size="17" fill="${TEXTE}">niv. ${niv}</text>` +
        Array.from({ length: max }, (_, i) => `<circle cx="${130 + i * 42}" cy="${y}" r="15" fill="${i < reste ? coul : "none"}" stroke="${coul}" stroke-width="2.5"/>`).join("") +
        `<text x="${130 + max * 42 + 10}" y="${y + 6}" font-size="17" fill="${OR}" font-weight="bold">${reste}/${max}</text>`;
      return figure(`<svg viewBox="0 0 760 200">
        <text x="40" y="34" font-size="17" fill="${DOUX}">Sur la fiche : « Emplacements : niv. 1 : 2/4 · niv. 2 : 3/3 »</text>
        ${rang(80, 1, 2, 4, BLEU)}${rang(130, 2, 3, 3, VERT)}
        <text x="470" y="86" font-size="15" fill="${TEXTE}">2 restants sur 4 (2 déjà utilisés)</text>
        <text x="470" y="136" font-size="15" fill="${TEXTE}">tous disponibles</text>
        <text x="380" y="185" text-anchor="middle" font-size="15" fill="${DOUX}">🌙 Repos long : tous les emplacements reviennent (4/4 et 3/3)</text>
      </svg>`, "Cercle plein : emplacement disponible ; cercle vide : déjà dépensé.");
    })(),

  };
})();
