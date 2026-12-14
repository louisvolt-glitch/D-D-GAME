// =====================================================================
// Dés 3D : un vrai lancer animé à chaque jet de dés.
// Modèle « Dungeons And Dragons Dice Set » de JayDesigns3D (https://sketchfab.com/JayDesigns),
// licence CC-BY-4.0 ; dés séparés et convertis en binaire compact dans assets/des/ (voir LICENCE.txt).
// Rendu WebGL 1 maison (aucune bibliothèque) pour rester léger sur la TV.
// =====================================================================
const Des3D = (() => {
  const TYPES = { 4: "d4", 6: "d6", 8: "d8", 10: "d10", 12: "d12", 20: "d20", 100: "d10" };
  let manifeste = null, gl = null, prog = null, couche = null, cv = null, ombre = null, ctxOmbre = null, badges = null;
  const modeles = {};
  let file = Promise.resolve();

  const actif = () => typeof Reglages === "undefined" || Reglages.lire().des3d !== false;

  // ---------- Chargement ----------
  async function lireManifeste() {
    if (!manifeste) manifeste = fetch("assets/des/des.json").then(r => { if (!r.ok) throw new Error("des.json"); return r.json(); });
    try { return await manifeste; } catch (e) { manifeste = null; throw e; }
  }
  function modele(type) {
    if (!modeles[type]) modeles[type] = (async () => {
      const m = (await lireManifeste())[type];
      const r = await fetch(`assets/des/${type}.bin`);
      if (!r.ok) throw new Error(type);
      const buf = await r.arrayBuffer();
      if (!initGL()) throw new Error("WebGL indisponible");
      const parties = m.parties.map(p => {
        const tampon = (cible, donnees) => { const b = gl.createBuffer(); gl.bindBuffer(cible, b); gl.bufferData(cible, donnees, gl.STATIC_DRAW); return b; };
        return { corps: p.corps, ni: p.ni,
          pos: tampon(gl.ARRAY_BUFFER, new Int16Array(buf, p.pos, p.n * 4)),
          nor: tampon(gl.ARRAY_BUFFER, new Int8Array(buf, p.nor, p.n * 4)),
          idx: tampon(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(buf, p.idx, p.ni)) };
      });
      return { parties, faces: m.faces, valeurs: m.valeurs || null, roulis: m.roulis || null };
    })().catch(e => { delete modeles[type]; throw e; });
    return modeles[type];
  }

  // ---------- WebGL ----------
  function initGL() {
    if (gl) return true;
    couche = document.createElement("div");
    couche.className = "des3d";
    couche.innerHTML = `<canvas class="des3d-ombre"></canvas><canvas class="des3d-gl"></canvas><div class="des3d-badges"></div>`;
    document.body.appendChild(couche);
    ombre = couche.querySelector(".des3d-ombre"); cv = couche.querySelector(".des3d-gl"); badges = couche.querySelector(".des3d-badges");
    ctxOmbre = ombre.getContext("2d");
    gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: !!window.DES3D_DEBUG }) || cv.getContext("experimental-webgl");
    if (!gl) { couche.remove(); couche = null; return false; }
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
      attribute vec4 aPos; attribute vec4 aNor;
      uniform mat4 uMVP; uniform mat3 uRot;
      varying vec3 vN;
      void main() { vN = uRot * aNor.xyz; gl_Position = uMVP * vec4(aPos.xyz, 1.0); }`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec3 vN; uniform float uNum; uniform float uAlpha;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        vec3 L = normalize(vec3(-0.45, 0.55, 0.75)), H = normalize(L + vec3(0.0, 0.0, 1.0));
        float dif = max(dot(n, L), 0.0), spec = pow(max(dot(n, H), 0.0), 48.0), rim = pow(1.0 - max(n.z, 0.0), 2.5);
        vec3 c = vec3(0.17, 0.16, 0.19) * (0.32 + 0.95 * dif) + vec3(0.6) * spec + vec3(0.55, 0.42, 0.22) * rim * 0.35;
        if (uNum > 0.5) c = vec3(1.0, 0.47, 0.13) * (0.8 + 0.3 * dif) + vec3(0.25) * spec;
        gl_FragColor = vec4(c, uAlpha);
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    prog.aPos = gl.getAttribLocation(prog, "aPos"); prog.aNor = gl.getAttribLocation(prog, "aNor");
    prog.uMVP = gl.getUniformLocation(prog, "uMVP"); prog.uRot = gl.getUniformLocation(prog, "uRot");
    prog.uNum = gl.getUniformLocation(prog, "uNum"); prog.uAlpha = gl.getUniformLocation(prog, "uAlpha");
    return true;
  }
  function taille() {
    const r = window.devicePixelRatio || 1, W = Math.round(innerWidth * r), H = Math.round(innerHeight * r);
    for (const c of [cv, ombre]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    return { W, H, r };
  }

  // ---------- Quaternions ----------
  const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qAxe = (ax, ang) => { const l = Math.hypot(...ax) || 1, s = Math.sin(ang / 2); return [ax[0] / l * s, ax[1] / l * s, ax[2] / l * s, Math.cos(ang / 2)]; };
  // Rotation qui amène le vecteur u sur v
  function qVers(u, v) {
    const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    if (d < -0.9999) return qAxe(Math.abs(u[0]) < 0.9 ? [0, -u[2], u[1]] : [-u[2], 0, u[0]], Math.PI);
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = [c[0], c[1], c[2], 1 + d], l = Math.hypot(...q);
    return q.map(x => x / l);
  }
  function qMat3([x, y, z, w]) {
    return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w),
      2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w),
      2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  }

  // ---------- Dessin d'un dé ----------
  function dessinerDe(m, x, y, s, q, alpha, W, H) {
    const R = qMat3(q);
    // Projection orthographique : x vers la droite, y vers le haut, z vers l'œil (repère direct, chiffres à l'endroit)
    const sx = 2 * s / W, sy = 2 * s / H, sz = -0.5;
    const mvp = new Float32Array([
      R[0] * sx, R[1] * sy, R[2] * sz, 0,
      R[3] * sx, R[4] * sy, R[5] * sz, 0,
      R[6] * sx, R[7] * sy, R[8] * sz, 0,
      2 * x / W - 1, 1 - 2 * y / H, 0, 1]);
    gl.uniformMatrix4fv(prog.uMVP, false, mvp);
    gl.uniformMatrix3fv(prog.uRot, false, new Float32Array(R));
    gl.uniform1f(prog.uAlpha, alpha);
    for (const p of m.parties) {
      gl.uniform1f(prog.uNum, p.corps ? 0 : 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, p.pos); gl.vertexAttribPointer(prog.aPos, 4, gl.SHORT, true, 8, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, p.nor); gl.vertexAttribPointer(prog.aNor, 4, gl.BYTE, true, 4, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.idx);
      gl.drawElements(gl.TRIANGLES, p.ni, gl.UNSIGNED_SHORT, 0);
    }
  }

  // ---------- Animation d'un lancer ----------
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  async function animer(liste) {
    const des = liste.slice(0, 6);
    const charges = await Promise.race([
      Promise.all(des.map(d => modele(TYPES[d.f] || "d6"))),
      attendre(2500).then(() => null)]);
    if (!charges) return;           // modèle trop long à charger : on ne fait pas attendre la table
    let { W, H, r } = taille();
    // Point d'arrivée : là où le grand résultat va s'afficher
    const t = document.getElementById("toastDe")?.getBoundingClientRect();
    const cx = (t && t.width ? t.left + t.width / 2 : innerWidth / 2) * r, cy = (t && t.height ? t.top + t.height / 2 : innerHeight / 2) * r;
    const s = Math.min(W, H) * 0.085, ecart = s * 2.5;
    const etats = des.map((d, i) => {
      const m = charges[i];
      // Face finale tournée vers les joueurs : la bonne valeur pour le d20, une face au hasard sinon
      let k = m.valeurs ? m.valeurs.indexOf(d.v) : -1;
      if (k < 0) k = Math.floor(Math.random() * m.faces.length);
      // Rotation dans le plan pour que le chiffre se lise à l'endroit (connue pour le d20)
      const roulis = m.roulis ? m.roulis[k] * Math.PI / 180 + (Math.random() - 0.5) * 0.3 : (Math.random() - 0.5) * 0.9;
      const cible = qMul(qAxe([0, 0, 1], roulis), qVers(m.faces[k], [0, 0, 1]));
      const xf = cx + (i - (des.length - 1) / 2) * ecart + (Math.random() - 0.5) * s * 0.4, yf = cy + (Math.random() - 0.5) * s * 0.5;
      const x0 = xf - W * (0.32 + Math.random() * 0.1), y0 = yf + H * (0.42 + Math.random() * 0.1);
      const dx = xf - x0, dy = yf - y0, axe = [dy, dx, (Math.random() - 0.5) * Math.hypot(dx, dy) * 0.6];  // roule dans le sens du lancer
      return { d, m, cible, xf, yf, x0, y0, axe, tours: (3 + Math.random() * 2.5) * Math.PI * 2, duree: 1250 + i * 140 + Math.random() * 150, pose: false };
    });
    couche.classList.add("visible"); badges.innerHTML = "";
    gl.useProgram(prog);
    gl.enableVertexAttribArray(prog.aPos); gl.enableVertexAttribArray(prog.aNor);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // Bruit des dés sur la table, au moment où ils partent
    try { if (typeof Son !== "undefined") Son.desLances(etats.length); } catch {}
    const debut = performance.now(), fin = Math.max(...etats.map(e => e.duree));
    let alphaGlobal = 1;
    const image = maintenant => {
      ({ W, H } = taille());
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      ctxOmbre.clearRect(0, 0, W, H);
      for (const e of etats) {
        const u = Math.min(1, (maintenant - debut) / e.duree);
        const av = 1 - Math.pow(1 - u, 3);                                   // glisse puis ralentit
        const x = e.x0 + (e.xf - e.x0) * av, y = e.y0 + (e.yf - e.y0) * av;
        const h = u > 0.82 ? 0 : Math.abs(Math.sin(Math.PI * 3.1 * Math.pow(u, 0.72))) * Math.exp(-3.2 * u); // rebonds
        const q = qMul(qAxe(e.axe, e.tours * Math.pow(1 - u, 2.2)), e.cible); // roule puis se pose sur la face finale
        const echelle = s * (1 + 0.55 * h);
        ctxOmbre.save(); ctxOmbre.globalAlpha = 0.55 * alphaGlobal * (1 - 0.5 * h);
        ctxOmbre.filter = `blur(${Math.round(s * (0.12 + 0.4 * h))}px)`;
        ctxOmbre.fillStyle = "#000"; ctxOmbre.beginPath();
        ctxOmbre.ellipse(x + s * (0.25 + 1.1 * h), y + s * (0.35 + 1.3 * h), s * 0.95, s * 0.7, 0, 0, Math.PI * 2); ctxOmbre.fill(); ctxOmbre.restore();
        dessinerDe(e.m, x, y, echelle, q, alphaGlobal, W, H);
        if (u >= 1 && !e.pose) {
          e.pose = true;
          const b = document.createElement("div");
          b.className = "des3d-valeur" + (e.d.f === 20 && e.d.v === 20 ? " critique" : e.d.f === 20 && e.d.v === 1 ? " echec" : "");
          b.textContent = e.d.v;
          b.style.left = `${e.xf / r}px`; b.style.top = `${(e.yf - s * 1.45) / r}px`;
          badges.appendChild(b);
        }
      }
    };
    await new Promise(res => {
      const boucle = m => { image(m); if (m - debut < fin) requestAnimationFrame(boucle); else res(); };
      requestAnimationFrame(boucle);
    });
    await attendre(window.DES3D_PAUSE || 650);
    // Le résultat s'affiche ; les dés s'effacent doucement
    (async () => {
      const t0 = performance.now();
      await new Promise(res => {
        const f = m => { alphaGlobal = Math.max(0, 1 - (m - t0) / 450); image(t0 + fin + 1e6); badges.style.opacity = alphaGlobal;
          if (alphaGlobal > 0) requestAnimationFrame(f); else res(); };
        requestAnimationFrame(f);
      });
      couche.classList.remove("visible"); badges.innerHTML = ""; badges.style.opacity = 1;
    })();
  }

  return {
    // liste : [{ f: 20, v: 17 }, { f: 6, v: 4 }…] ; la promesse se résout quand les dés sont posés
    lancer(liste) {
      if (!actif() || !liste?.length) return Promise.resolve();
      const p = file.then(() => animer(liste)).catch(e => console.warn("Dés 3D :", e));
      file = p; return p;
    },
    // Préchargement du d20 (le plus utilisé) pendant que la table s'installe
    precharger() { if (actif()) modele("d20").catch(() => {}); }
  };
})();
setTimeout(() => Des3D.precharger(), 4000);
