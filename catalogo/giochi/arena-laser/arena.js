// Arena laser - MG4 Games. Laser game in prima persona: si "colpisce" con raggi di luce, niente sangue.
// 1-2 giocatori a schermo diviso contro avversari del computer. three.js r160 (MIT), grafica fatta solo di codice.
import * as THREE from './three.module.min.js';

const P = window.MG4Pad;
const host = window.MG4Host || null;
const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
  it: { title: 'Arena <span>laser</span>', sub: 'Laser game in prima persona · 1 o 2 giocatori', map: 'Arena', bots: 'Avversari', diff: 'Bravura', time: 'Durata', start: 'Inizia',
        easy: 'Principianti', normal: 'Normali', hard: 'Esperti', min: 'min', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
        ctrl: 'Levetta sinistra: muoviti · destra: guarda · RT o A: spara · B: scatto · Start: menu', tagged: 'COLPITO!', res: 'Classifica',
        again: 'A: menu', bot: 'Bot', you: 'G', maps: ['Neon', 'Fortezza'] },
  en: { title: 'Laser <span>arena</span>', sub: 'First person laser tag · 1 or 2 players', map: 'Arena', bots: 'Opponents', diff: 'Skill', time: 'Length', start: 'Start',
        easy: 'Beginners', normal: 'Normal', hard: 'Experts', min: 'min', hint: 'D-pad: choose · A: start · hold B to exit',
        ctrl: 'Left stick: move · right: look · RT or A: fire · B: dash · Start: menu', tagged: 'TAGGED!', res: 'Results',
        again: 'A: menu', bot: 'Bot', you: 'P', maps: ['Neon', 'Fortress'] },
  es: { title: 'Arena <span>láser</span>', sub: 'Láser tag en primera persona · 1 o 2 jugadores', map: 'Arena', bots: 'Rivales', diff: 'Habilidad', time: 'Duración', start: 'Empezar',
        easy: 'Principiantes', normal: 'Normales', hard: 'Expertos', min: 'min', hint: 'Cruceta: elegir · A: empezar · mantén B para salir',
        ctrl: 'Palanca izquierda: moverse · derecha: mirar · RT o A: disparar · B: esprint · Start: menú', tagged: '¡TOCADO!', res: 'Clasificación',
        again: 'A: menú', bot: 'Bot', you: 'J', maps: ['Neón', 'Fortaleza'] },
  de: { title: 'Laser-<span>Arena</span>', sub: 'Lasertag in der Ich-Perspektive · 1 oder 2 Spieler', map: 'Arena', bots: 'Gegner', diff: 'Können', time: 'Dauer', start: 'Start',
        easy: 'Anfänger', normal: 'Normal', hard: 'Profis', min: 'Min.', hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden',
        ctrl: 'Linker Stick: bewegen · rechter: schauen · RT oder A: feuern · B: Sprint · Start: Menü', tagged: 'GETROFFEN!', res: 'Ergebnis',
        again: 'A: Menü', bot: 'Bot', you: 'S', maps: ['Neon', 'Festung'] },
  fr: { title: 'Arène <span>laser</span>', sub: 'Laser game à la première personne · 1 ou 2 joueurs', map: 'Arène', bots: 'Adversaires', diff: 'Niveau', time: 'Durée', start: 'Commencer',
        easy: 'Débutants', normal: 'Normaux', hard: 'Experts', min: 'min', hint: 'Croix : choisir · A : commencer · maintenez B pour quitter',
        ctrl: 'Stick gauche : bouger · droit : regarder · RT ou A : tirer · B : sprint · Start : menu', tagged: 'TOUCHÉ !', res: 'Classement',
        again: 'A : menu', bot: 'Bot', you: 'J', maps: ['Néon', 'Forteresse'] },
  pl: { title: 'Arena <span>laserowa</span>', sub: 'Laser tag z perspektywy pierwszej osoby · 1 lub 2 graczy', map: 'Arena', bots: 'Rywale', diff: 'Poziom', time: 'Czas', start: 'Start',
        easy: 'Początkujący', normal: 'Normalni', hard: 'Eksperci', min: 'min', hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść',
        ctrl: 'Lewa gałka: ruch · prawa: rozglądanie · RT lub A: strzał · B: zryw · Start: menu', tagged: 'TRAFIONY!', res: 'Wyniki',
        again: 'A: menu', bot: 'Bot', you: 'G', maps: ['Neon', 'Twierdza'] },
  tr: { title: 'Lazer <span>arenası</span>', sub: 'Birinci şahıs lazer oyunu · 1 veya 2 oyuncu', map: 'Arena', bots: 'Rakipler', diff: 'Beceri', time: 'Süre', start: 'Başla',
        easy: 'Acemi', normal: 'Normal', hard: 'Uzman', min: 'dk', hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut',
        ctrl: 'Sol çubuk: hareket · sağ: bakış · RT veya A: ateş · B: atılma · Start: menü', tagged: 'VURULDUN!', res: 'Sıralama',
        again: 'A: menü', bot: 'Bot', you: 'O', maps: ['Neon', 'Kale'] },
  pt: { title: 'Arena <span>laser</span>', sub: 'Laser tag na primeira pessoa · 1 ou 2 jogadores', map: 'Arena', bots: 'Adversários', diff: 'Perícia', time: 'Duração', start: 'Começar',
        easy: 'Principiantes', normal: 'Normais', hard: 'Peritos', min: 'min', hint: 'Cruzeta: escolher · A: começar · mantém B para sair',
        ctrl: 'Manípulo esquerdo: mover · direito: olhar · RT ou A: disparar · B: arranque · Start: menu', tagged: 'ATINGIDO!', res: 'Classificação',
        again: 'A: menu', bot: 'Bot', you: 'J', maps: ['Néon', 'Fortaleza'] }
});

// Grafica pensata per il Mali-T880 dell'auto (tetto 30 fps): niente luci vere oltre a sole e cielo,
// neon fatti con materiali che brillano da soli, pozze di luce finte sul pavimento, pochi disegni per fotogramma.
const MAPS = [
  { kind: 'neon', size: 46, floor: 0x1c1745, wall: 0x4a3fa0, glow: 0xff4fd8, glow2: 0x3df2ff,
    top: 0x05031a, fog: 0x1f1446, bot: 0x0c0920, sun: [0.3, 0.35, -0.8], sunCol: 0xffb8f0, sunSize: 2500,
    hemi: [0xb8b0ff, 0x302850, 2.0], light: [0xd8c8ff, 1.4],
    boxes: [[0, 0, 6, 6, 3], [-20, -20, 8, 3, 2.5], [20, 20, 8, 3, 2.5], [-20, 20, 3, 8, 2.5], [20, -20, 3, 8, 2.5],
            [0, -28, 12, 2, 2], [0, 28, 12, 2, 2], [-30, 0, 2, 12, 2], [30, 0, 2, 12, 2], [-10, 12, 3, 3, 4], [12, -10, 3, 3, 4]] },
  { kind: 'fort', size: 50, floor: 0x5a6670, wall: 0x7a8890, glow: 0x3df2ff, glow2: 0xffb860,
    top: 0x0e2c44, fog: 0x3a6a78, bot: 0x0a1820, sun: [-0.6, 0.2, 0.7], sunCol: 0xffc890, sunSize: 500,
    hemi: [0xbfe0ff, 0x3a4a50, 1.8], light: [0xffd0a0, 2.2],
    boxes: [[0, 0, 14, 3, 3], [0, 0, 3, 14, 3], [-28, -28, 10, 10, 4], [28, 28, 10, 10, 4], [-28, 28, 6, 6, 2], [28, -28, 6, 6, 2],
            [-14, 0, 2, 8, 2.5], [14, 0, 2, 8, 2.5], [0, -36, 18, 2, 2], [0, 36, 18, 2, 2], [-38, 0, 2, 18, 2], [38, 0, 2, 18, 2]] }
];
const COLORS = [0x3df2ff, 0xffd23f, 0xff4fd8, 0x7cff5c, 0xff7a3c, 0xb06cff, 0xff4f6a];

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let SCALE = Math.min(1, (window.devicePixelRatio || 1) * 0.8);
renderer.setPixelRatio(SCALE);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.autoClear = false;
document.body.prepend(renderer.domElement);

let scene, map, actors = [], humans = [], cams = [], bolts = [], fx = [], state = 'menu', row = 0, holdB = 0, left = 0, menuCam, hudEls = [];
const opt = { map: 0, bots: 0, diff: 1, time: 0 };

// ------------------------------------------------------------------ utilità grafiche
const ANISO = Math.min(4, renderer.capabilities.getMaxAnisotropy());
const keep = o => { o.userData.keep = true; return o; };
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function smooth(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { return vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3 + 9) * 0.15; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}

// texture disegnate su canvas (una volta sola, restano in memoria tra una pista e l'altra)
const TEX = {};
function canvasTex(key, w, h, draw, repeat) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (TEX[key] = t);
}
function dots(g, w, h, n, lo, hi, size, rnd) {
  for (let i = 0; i < n; i++) { const v = Math.round(lo + rnd() * (hi - lo)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * h, size, size); }
}
// cubo con spigoli arrotondati (mantiene le coordinate texture per faccia)
function roundBox(w, h, d, r) {
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2]; r = Math.min(r, Math.min(...half) * 0.999);
  const LV = half.map(H => [-H, -H + r * 0.29, -(H - r), 0, H - r, H - r * 0.29, H]);
  const v = new THREE.Vector3(), c = new THREE.Vector3(), q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    q[0] = p.getX(i); q[1] = p.getY(i); q[2] = p.getZ(i);
    for (let a = 0; a < 3; a++) q[a] = LV[a][Math.round((q[a] + 0.5) * 6)];
    v.set(q[0], q[1], q[2]);
    c.set(clamp(v.x, -(half[0] - r), half[0] - r), clamp(v.y, -(half[1] - r), half[1] - r), clamp(v.z, -(half[2] - r), half[2] - r));
    const dv = v.clone().sub(c), l = dv.length();
    if (l > 1e-6) { dv.divideScalar(l); v.copy(c).addScaledVector(dv, r); n.setXYZ(i, dv.x, dv.y, dv.z); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
// deforma una sfera low-poly per farne chiome, cespugli e rocce
function lumpy(g, amt, seed, flat) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + (hash2(Math.round(x * 40) + seed, Math.round(y * 40) * 7 + Math.round(z * 40) * 13) - 0.5) * amt;
    p.setXYZ(i, x * f, y * f, z * f);
  }
  if (flat) g.computeVertexNormals();
  return g;
}
// unisce più pezzi in una geometria sola (meno disegni per fotogramma), con colore per pezzo
const _c = new THREE.Color();
function merge(parts) {
  const P = [], Nn = [], C = [], U = []; let uv = true;
  for (const [g0, m, col] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    if (!t) uv = false;
    _c.set(col ?? 0xffffff);
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i)); Nn.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(_c.r, _c.g, _c.b);
      U.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
    }
    g.dispose(); g0.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return out;
}
function disposeScene(s) {
  s.traverse(o => {
    if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
    const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (!x.userData.keep) x.dispose(); });
  });
  if (s.environment) s.environment.dispose();
}

// cielo: sfumatura alto/orizzonte/basso con sole (o luna) e alone
function skyMat(def, sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(def.top) }, hor: { value: new THREE.Color(def.fog) }, bot: { value: new THREE.Color(def.bot) },
      sd: { value: sunDir }, sc: { value: new THREE.Color(def.sunCol) }, ss: { value: def.sunSize } },
    vertexShader: 'varying vec3 vd; void main(){ vd = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, hor, bot, sc, sd; uniform float ss; varying vec3 vd;\n' +
      'void main(){ vec3 d = normalize(vd); float y = d.y;\n' +
      ' vec3 c = y > 0.0 ? mix(hor, top, pow(min(1.0, y * 1.5), 0.55)) : mix(hor, bot, min(1.0, -y * 5.0));\n' +
      ' float s = max(dot(d, normalize(sd)), 0.0);\n' +
      ' c += sc * (min(1.0, pow(s, ss) * 3.0) + pow(s, 12.0) * 0.28 + pow(s, 3.0) * 0.08);\n' +
      ' gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false
  });
}
function haze(c, hor, t) { return new THREE.Color(c).lerp(new THREE.Color(hor), t); }
// catena di montagne (o di palazzi) all'orizzonte: segue la telecamera come il cielo
function ridge(R, n, hFn, cTop, cBot, order) {
  const pos = [], col = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, h = hFn(a), x = Math.cos(a) * R, z = Math.sin(a) * R;
    pos.push(x, -60, z, x, h, z); col.push(cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b);
    if (i < n) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
  m.renderOrder = order; return m;
}
function skyline(R, seed, def) {
  const r = mulberry(seed), pos = [], col = [], win = [], wcol = [], n = 150;
  const c1 = haze(0x0c1226, def.fog, 0.25), c2 = haze(0x161d38, def.fog, 0.3);
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, h = 14 + Math.pow(r(), 2) * 70, c = r() < 0.5 ? c1 : c2;
    const x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R;
    pos.push(x0, -60, z0, x1, -60, z1, x0, h, z0, x1, -60, z1, x1, h, z1, x0, h, z0);
    for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    for (let k = 0, m = Math.floor(h / 6); k < m; k++) if (r() < 0.45) {
      const t = r(), y = 2 + r() * (h - 4), wc = r() < 0.75 ? [1, 0.78, 0.45] : [0.6, 0.75, 1];
      win.push(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t); wcol.push(...wc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
  m.renderOrder = -2;
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(win, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wcol, 3));
  const w = new THREE.Points(wg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, depthTest: false }));
  w.renderOrder = -1;
  return [m, w];
}


// coordinate texture "in metri" per le scatole (la texture non si stira sulle facce lunghe)
function boxUV(g, tile) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) uv.setXY(i, x / tile, z / tile);
    else if (ax >= az) uv.setXY(i, z / tile, y / tile);
    else uv.setXY(i, x / tile, y / tile);
  }
  return g;
}
const C = c => '#' + new THREE.Color(c).getHexString();

// pavimento: piastrelle (neon) o lastre di pietra (fortezza); la seconda texture è la parte che brilla
function texFloor(kind) {
  const r = mulberry(31);
  const map = canvasTex('floor-' + kind, 256, 256, (g, w, h) => {
    if (kind === 'neon') {
      g.fillStyle = '#2a2560'; g.fillRect(0, 0, w, h); dots(g, w, h, 4000, 30, 60, 1, r);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const gr = g.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
        g.fillStyle = gr; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        g.fillStyle = 'rgba(10,8,30,0.9)'; g.fillRect(i * 64, j * 64, 64, 2); g.fillRect(i * 64, j * 64, 2, 64);
      }
    } else {
      g.fillStyle = '#8a949a'; g.fillRect(0, 0, w, h);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const v = 120 + Math.round(r() * 40), o = j % 2 ? 32 : 0;
        for (const dx of [0, -256]) { g.fillStyle = `rgb(${v},${v + 6},${v + 10})`; g.fillRect(i * 64 + o + 2 + dx, j * 64 + 2, 60, 60); }
      }
      dots(g, w, h, 6000, 90, 170, 1, r);
      g.strokeStyle = 'rgba(40,46,50,0.5)';
      for (let i = 0; i < 10; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 20; y += (r() - 0.5) * 20; g.lineTo(x, y); } g.stroke(); }
    }
  }, true);
  const emi = canvasTex('floorE-' + kind, 256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    if (kind === 'neon') { g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 2, w, 2); g.fillRect(2, 0, 2, h); }
    else { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(0, 126, w, 3); }
  }, true);
  return [map, emi];
}
// pannelli dei muri: metallo con bulloni e strisce di pericolo (neon) o mattoni di pietra (fortezza)
function texWall(kind) {
  const r = mulberry(37);
  const map = canvasTex('wall-' + kind, 256, 256, (g, w, h) => {
    if (kind === 'neon') {
      g.fillStyle = '#5a5296'; g.fillRect(0, 0, w, h); dots(g, w, h, 3000, 70, 110, 1, r);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const gr = g.createLinearGradient(0, j * 128, 0, j * 128 + 128); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
        g.fillStyle = gr; g.fillRect(i * 128 + 4, j * 128 + 4, 120, 120);
        g.fillStyle = 'rgba(20,16,50,0.9)'; g.fillRect(i * 128, j * 128, 128, 4); g.fillRect(i * 128, j * 128, 4, 128);
        g.fillStyle = 'rgba(200,200,230,0.6)'; for (const [x, y] of [[12, 12], [116, 12], [12, 116], [116, 116]]) g.fillRect(i * 128 + x, j * 128 + y, 4, 4);
      }
      g.fillStyle = '#1a1830'; g.fillRect(0, 226, w, 30);
      g.fillStyle = '#f0c030'; for (let x = -30; x < w; x += 28) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 14, 256); g.lineTo(x + 28, 228); g.lineTo(x + 14, 228); g.fill(); }
    } else {
      g.fillStyle = '#5a6268'; g.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
        const v = 105 + Math.round(r() * 45), o = j % 2 ? 36 : 0;
        g.fillStyle = `rgb(${v},${v + 8},${v + 12})`; g.fillRect(i * 72 + o + 2, j * 32 + 2, 68, 28);
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(i * 72 + o + 2, j * 32 + 2, 68, 4);
      }
      dots(g, w, h, 5000, 70, 160, 1, r);
    }
  }, true);
  const emi = canvasTex('wallE-' + kind, 256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    if (kind === 'neon') { g.fillStyle = '#fff'; g.fillRect(0, 60, w, 5); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 56, w, 13); }
  }, true);
  return [map, emi];
}
const texGlow = () => canvasTex('glow', 128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const texBlob = () => canvasTex('blob', 128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.7)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
// alone allungato per le pozze di luce sotto i muretti
const texPool = () => canvasTex('pool', 128, 128, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) { const a = i / 24; g.fillStyle = `rgba(255,255,255,${0.05 * (1 - a) * (1 - a)})`; const m = 20 + a * 44; g.fillRect(64 - m, 64 - m, m * 2, m * 2); }
});

function buildMap(m) {
  if (scene) disposeScene(scene);
  scene = new THREE.Scene();
  const kind = m.kind, s = m.size, rnd = mulberry(5 + MAPS.indexOf(m));
  scene.fog = new THREE.Fog(m.fog, 45, 170);
  renderer.setClearColor(m.fog);
  const sunDir = new THREE.Vector3(...m.sun).normalize();
  scene.add(new THREE.HemisphereLight(m.hemi[0], m.hemi[1], m.hemi[2]));
  const d = new THREE.DirectionalLight(m.light[0], m.light[1]); d.position.copy(sunDir).multiplyScalar(60); scene.add(d);

  // cielo con stelle e città lontana (neon) o montagne al tramonto (fortezza)
  const sky = new THREE.Group(), sm = skyMat(m, sunDir);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), sm); dome.renderOrder = -3; sky.add(dome);
  if (kind === 'neon') {
    const st = [], sc = [];
    for (let i = 0; i < 600; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 + 0.08, rnd() - 0.5).normalize().multiplyScalar(450), b = 0.5 + rnd() * 0.5; st.push(v.x, v.y, v.z); sc.push(b, b * 0.9, b); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, depthTest: false }));
    stars.renderOrder = -2.5; sky.add(stars);
    sky.add(...skyline(430, 41, m));
  } else {
    sky.add(ridge(440, 160, a => 30 + fbm(Math.cos(a) * 3 + 2, Math.sin(a) * 3) * 80, haze(0x26404c, m.fog, 0.35), haze(0x26404c, m.fog, 0.8), -2.5));
    sky.add(ridge(415, 160, a => 10 + fbm(Math.cos(a) * 5 + 7, Math.sin(a) * 5) * 36, haze(0x1d3038, m.fog, 0.25), haze(0x1d3038, m.fog, 0.7), -2));
  }
  scene.add(sky);
  const envScene = new THREE.Scene(), envBall = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), sm); envScene.add(envBall);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(envScene, 0, 0.1, 100).texture; pm.dispose(); envBall.geometry.dispose();

  // pavimento (più grande dell'arena: oltre i muri si vede il terreno nella nebbia)
  const [fMap, fEmi] = texFloor(kind);
  const fg = new THREE.PlaneGeometry(s * 2, s * 2); fg.rotateX(-Math.PI / 2);
  const fu = fg.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * s * 2 / 16, fu.getY(i) * s * 2 / 16);
  scene.add(new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ map: fMap, emissiveMap: fEmi, emissive: kind === 'neon' ? m.glow2 : m.glow, emissiveIntensity: kind === 'neon' ? 0.55 : 0.35 })));
  const og = new THREE.PlaneGeometry(1000, 1000); og.rotateX(-Math.PI / 2); og.translate(0, -0.05, 0);
  scene.add(new THREE.Mesh(og, new THREE.MeshLambertMaterial({ color: kind === 'neon' ? 0x0e0b26 : 0x2a3a34 })));

  // muri perimetrali, pilastri e ostacoli: una geometria per i pannelli e una per tutte le parti luminose
  const [wMap, wEmi] = texWall(kind);
  const solid = [], glow = [], metal = [];
  for (const [x, z, w, dpt] of [[0, -s - 0.5, s * 2 + 2, 1], [0, s + 0.5, s * 2 + 2, 1], [-s - 0.5, 0, 1, s * 2], [s + 0.5, 0, 1, s * 2]]) {
    solid.push([boxUV(new THREE.BoxGeometry(w, 5, dpt).translate(x, 2.5, z), 8)]);
    glow.push([new THREE.BoxGeometry(w + 0.04, 0.16, dpt + 0.1), M(x, 5, z), m.glow]);
  }
  for (let k = -s; k <= s; k += 16) for (const [x, z] of [[k, -s], [k, s], [-s, k], [s, k]]) {
    metal.push([new THREE.CylinderGeometry(0.55, 0.7, 6.5, 12), M(x, 3.25, z), kind === 'neon' ? 0x2a2440 : 0x4a5258]);
    glow.push([new THREE.TorusGeometry(0.62, 0.07, 6, 16), M(x, 1.2, z, Math.PI / 2), m.glow2], [new THREE.TorusGeometry(0.58, 0.07, 6, 16), M(x, 5.4, z, Math.PI / 2), m.glow2]);
    glow.push([new THREE.SphereGeometry(0.35, 10, 8), M(x, 6.7, z), m.glow2]);
  }
  map = { def: m, boxes: [] };
  const pools = [];
  for (const [x, z, w, dp, h] of m.boxes) {
    solid.push([boxUV(roundBox(w, h, dp, 0.18).translate(x, h / 2, z), 4)]);
    for (const sz of [-1, 1]) glow.push([new THREE.BoxGeometry(w + 0.1, 0.1, 0.12), M(x, h + 0.01, z + sz * dp / 2), m.glow]);
    for (const sx of [-1, 1]) glow.push([new THREE.BoxGeometry(0.12, 0.1, dp + 0.1), M(x + sx * w / 2, h + 0.01, z), m.glow]);
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) glow.push([new THREE.BoxGeometry(0.08, h * 0.8, 0.08), M(x + cx * (w / 2 + 0.01), h * 0.42, z + cz * (dp / 2 + 0.01)), m.glow2]);
    if (kind === 'fort' && h >= 3) {
      for (let t = -w / 2 + 0.5; t <= w / 2 - 0.5; t += 1.6) for (const sz of [-1, 1]) solid.push([boxUV(new THREE.BoxGeometry(0.8, 0.6, 0.5).translate(x + t, h + 0.3, z + sz * (dp / 2 - 0.25)), 4)]);
      for (let t = -dp / 2 + 0.5; t <= dp / 2 - 0.5; t += 1.6) for (const sx of [-1, 1]) solid.push([boxUV(new THREE.BoxGeometry(0.5, 0.6, 0.8).translate(x + sx * (w / 2 - 0.25), h + 0.3, z + t), 4)]);
    }
    pools.push([x, z, w + 7, dp + 7]);
    map.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - dp / 2, z1: z + dp / 2, h });
  }
  if (kind === 'fort') for (let k = -s + 1; k < s; k += 2) for (const [x, z, rx] of [[k, -s - 0.3, 0], [k, s + 0.3, 0], [-s - 0.3, k, 1], [s + 0.3, k, 1]]) {
    solid.push([boxUV(new THREE.BoxGeometry(rx ? 0.7 : 1, 0.7, rx ? 1 : 0.7).translate(x, 5.35, z), 4)]);
  }
  scene.add(new THREE.Mesh(merge(solid), new THREE.MeshLambertMaterial({ map: wMap, emissiveMap: wEmi, emissive: m.glow, emissiveIntensity: 0.8, color: kind === 'neon' ? 0xffffff : 0xdde6ea })));
  scene.add(new THREE.Mesh(merge(metal), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6 })));
  scene.add(new THREE.Mesh(merge(glow), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // pozze di luce finte ai piedi dei muretti e dei muri perimetrali
  const dummy = new THREE.Object3D(), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (const [x, z, w, dp] of [[0, -s, s * 2, 6], [0, s, s * 2, 6], [-s, 0, 6, s * 2], [s, 0, 6, s * 2]]) pools.push([x, z, w, dp]);
  const pi = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: texPool(), color: m.glow, transparent: true, opacity: kind === 'neon' ? 0.55 : 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), pools.length);
  pools.forEach(([x, z, w, dp], i) => { dummy.position.set(x, 0.03, z); dummy.scale.set(w, 1, dp); dummy.updateMatrix(); pi.setMatrixAt(i, dummy.matrix); });
  scene.add(pi);
  // un po' di oggetti per riempire: casse (neon) o barili (fortezza), solo decorazione vicino ai muri
  const props = [];
  for (let i = 0; i < 18; i++) {
    const side = i % 4, t = (rnd() * 2 - 1) * (s - 6), off = s - 1.2;
    const [x, z] = side === 0 ? [t, -off] : side === 1 ? [t, off] : side === 2 ? [-off, t] : [off, t];
    if (blockedRaw(x, z)) continue;
    props.push(kind === 'neon' ? [roundBox(1.2, 1.0, 1.2, 0.12), M(x, 0.5, z, 0, rnd() * 3), 0x3a3470] : [new THREE.CylinderGeometry(0.5, 0.5, 1.2, 14), M(x, 0.6, z), 0x6a4a32]);
    props.push([new THREE.BoxGeometry(kind === 'neon' ? 1.24 : 1.02, 0.08, kind === 'neon' ? 1.24 : 1.02), M(x, kind === 'neon' ? 0.75 : 0.9, z, 0), kind === 'neon' ? 0x6a5ac8 : 0x8a8a90]);
  }
  if (props.length) scene.add(new THREE.Mesh(merge(props), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 })));
  map.sky = sky;
}
function blockedRaw(x, z) { for (const b of map.boxes) if (x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1) return true; return false; }

function blocked(x, z, y) {
  const s = map.def.size;
  if (x < -s + 0.5 || x > s - 0.5 || z < -s + 0.5 || z > s - 0.5) return true;
  for (const b of map.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && (y === undefined || y < b.h)) return true;
  return false;
}

function sight(a, b) {
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, n = Math.ceil(Math.hypot(dx, dz) / 1.5);
  for (let i = 1; i < n; i++) if (blocked(a.pos.x + dx * i / n, a.pos.z + dz * i / n, 1.5)) return false;
  return true;
}

function spawnPoint() {
  const s = map.def.size - 4;
  for (let t = 0; t < 200; t++) {
    const x = (Math.random() * 2 - 1) * s, z = (Math.random() * 2 - 1) * s;
    if (blocked(x, z) || blocked(x + 1.5, z) || blocked(x - 1.5, z) || blocked(x, z + 1.5) || blocked(x, z - 1.5)) continue;
    if (actors.some(a => a.alive && Math.hypot(a.pos.x - x, a.pos.z - z) < 14)) continue;
    return new THREE.Vector3(x, 0, z);
  }
  return new THREE.Vector3(0, 0, map.def.size - 6);
}

// ------------------------------------------------------------------ giocatori
// tuta scura arrotondata, giubbotto e visiera che si illuminano del proprio colore, casco lucido, gambe che camminano
let AG = null;
const AM = {}, VEST = {};
function actorGeo() {
  if (AG) return AG;
  const arm = (x, a, b) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dd = B.clone().sub(A), l = dd.length();
    return [new THREE.CapsuleGeometry(0.1, l - 0.1, 3, 8), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()), new THREE.Vector3(1, 1, 1)), 0x2c3040];
  };
  const suit = merge([[new THREE.CapsuleGeometry(0.33, 0.45, 4, 12), M(0, 1.28, 0, 0, 0, 0, 1.12, 1, 0.8), 0x2c3040],
    [roundBox(0.5, 0.18, 0.36, 0.08), M(0, 0.88, 0), 0x1c1f2a],
    [new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10), M(0, 1.72, 0), 0x2c3040],
    [roundBox(0.5, 0.55, 0.22, 0.08), M(0, 1.35, -0.36), 0x1c1f2a],
    arm(1, [0.42, 1.55, 0], [0.32, 1.32, 0.42]), arm(-1, [-0.42, 1.55, 0], [0.12, 1.3, 0.55]),
    [new THREE.SphereGeometry(0.13, 10, 8), M(0.42, 1.55, 0), 0x2c3040], [new THREE.SphereGeometry(0.13, 10, 8), M(-0.42, 1.55, 0), 0x2c3040]]);
  const vest = merge([[roundBox(0.84, 0.34, 0.62, 0.14), M(0, 1.42, 0)], [roundBox(0.22, 0.22, 0.04, 0.05), M(0, 1.42, 0.32)], [roundBox(0.3, 0.06, 0.24, 0.03), M(0, 1.36, -0.48)]]);
  const helmet = merge([[new THREE.SphereGeometry(0.32, 16, 12), M(0, 1.98, -0.02)], [new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), M(0.18, 2.32, -0.12, 0.3)]]);
  const visor = new THREE.SphereGeometry(0.33, 16, 6, Math.PI / 2 - 0.9, 1.8, 1.25, 0.5); visor.translate(0, 1.98, -0.02);
  const leg = merge([[new THREE.CapsuleGeometry(0.15, 0.55, 3, 10), M(0, -0.4, 0)], [roundBox(0.24, 0.14, 0.38, 0.06), M(0, -0.8, 0.06)]]);
  const gun = merge([[roundBox(0.16, 0.2, 0.75, 0.05), M(0, 0, 0), 0x22252e], [new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), M(0, 0.02, 0.5, Math.PI / 2), 0x3a3e48],
    [roundBox(0.1, 0.22, 0.12, 0.03), M(0, -0.16, -0.12, 0.3), 0x22252e], [roundBox(0.12, 0.08, 0.3, 0.03), M(0, 0.15, -0.05), 0x3a3e48]]);
  const tip = merge([[new THREE.CylinderGeometry(0.055, 0.055, 0.06, 10), M(0, 0.02, 0.66, Math.PI / 2)], [roundBox(0.03, 0.05, 0.5, 0.01), M(0.085, 0.02, 0.05)], [roundBox(0.03, 0.05, 0.5, 0.01), M(-0.085, 0.02, 0.05)]]);
  const bubble = new THREE.SphereGeometry(1.25, 20, 14); bubble.translate(0, 1.15, 0);
  const blob = new THREE.PlaneGeometry(1.8, 1.8).rotateX(-Math.PI / 2);
  AG = { suit, vest, helmet, visor, leg, gun, tip, bubble, blob };
  for (const g of Object.values(AG)) keep(g);
  AM.suit = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.15 }));
  AM.gun = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.6 }));
  AM.helmet = keep(new THREE.MeshStandardMaterial({ color: 0xe8ecf2, roughness: 0.25, metalness: 0.2 }));
  AM.blob = keep(new THREE.MeshBasicMaterial({ map: texBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  return AG;
}
// materiali per colore (riusati: niente materiali nuovi a ogni colpo)
function colorMats(c) {
  if (VEST[c]) return VEST[c];
  return (VEST[c] = {
    vest: keep(new THREE.MeshBasicMaterial({ color: c })),
    bubble: keep(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })),
    core: keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.65) })),
    halo: keep(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })),
    spark: keep(new THREE.SpriteMaterial({ map: texGlow(), color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  });
}

function actorMesh(color) {
  const G = actorGeo(), cm = colorMats(color), g = new THREE.Group();
  const vestMat = cm.vest.clone(); // ognuno il suo: diventa bianco quando ha poca energia
  const vest = new THREE.Mesh(G.vest, vestMat);
  g.add(new THREE.Mesh(G.suit, AM.suit), vest, new THREE.Mesh(G.helmet, AM.helmet), new THREE.Mesh(G.visor, cm.vest));
  const legs = [];
  for (const x of [-0.19, 0.19]) { const l = new THREE.Mesh(G.leg, AM.suit); l.position.set(x, 0.88, 0); g.add(l); legs.push(l); }
  const gun = new THREE.Group(); gun.position.set(0.28, 1.32, 0.42); gun.add(new THREE.Mesh(G.gun, AM.gun), new THREE.Mesh(G.tip, cm.vest)); g.add(gun);
  const bubble = new THREE.Mesh(G.bubble, cm.bubble); g.add(bubble);
  const sh = new THREE.Mesh(G.blob, AM.blob); sh.position.y = 0.03; g.add(sh);
  g.userData = { vest, legs, bubble, walk: 0 };
  return g;
}
// arma vista in prima persona (solo nella propria telecamera)
function viewGun(color, layer) {
  const G = actorGeo(), g = new THREE.Group();
  g.add(new THREE.Mesh(G.gun, AM.gun), new THREE.Mesh(G.tip, colorMats(color).vest));
  g.position.set(0.3, -0.3, -0.7); g.rotation.y = Math.PI; g.scale.setScalar(0.62);
  g.traverse(o => o.layers.set(layer));
  return g;
}

// scintille e lampi (sprite che svaniscono)
function spark(pos, color, size, life) {
  const sp = new THREE.Sprite(colorMats(color).spark); sp.position.copy(pos); sp.scale.setScalar(size); scene.add(sp);
  fx.push({ sp, life, max: life, size });
}
function stepFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.life -= dt;
    if (f.life <= 0) { scene.remove(f.sp); fx.splice(i, 1); continue; }
    const k = f.life / f.max; f.sp.scale.setScalar(f.size * (1.4 - k * 0.4)); f.sp.material.opacity = k;
  }
}

function newActor(i, human, name) {
  const color = COLORS[i % COLORS.length];
  const a = { name, human, color, m: actorMesh(color), pos: spawnPoint(), yaw: Math.random() * 6.28, pitch: 0, energy: 100, score: 0, tagged: 0,
    alive: true, respawn: 0, shield: 2, cool: 0, dash: 0, dashCool: 0, kick: 0, ai: { strafe: Math.random() < 0.5 ? 1 : -1, t: 0, target: null, react: 0 }, pad: -1 };
  a.last = a.pos.clone();
  scene.add(a.m);
  return a;
}

function startMatch() {
  buildMap(MAPS[opt.map]);
  actors = []; bolts = []; fx = [];
  const nh = Math.max(1, Math.min(2, P.count()));
  humans = [];
  for (let i = 0; i < nh; i++) { const a = newActor(i, true, P.name(i) || T.you + (i + 1)); a.pad = i; actors.push(a); humans.push(a); a.m.visible = nh > 1; }
  const nb = [3, 5][opt.bots];
  for (let i = 0; i < nb; i++) actors.push(newActor(nh + i, false, T.bot + ' ' + (i + 1)));
  cams = humans.map((a, i) => {
    const c = new THREE.PerspectiveCamera(72, 1, 0.1, 600);
    c.layers.enable(i + 1); a.view = viewGun(a.color, i + 1); c.add(a.view); scene.add(c);
    return c;
  });
  left = [180, 300][opt.time];
  document.getElementById('menu').style.display = 'none';
  document.getElementById('res').style.display = 'none';
  layoutHud(); state = 'play';
}

function move(a, dx, dz) {
  const nx = a.pos.x + dx, nz = a.pos.z + dz, r = 0.7;
  if (!blocked(nx + Math.sign(dx) * r, a.pos.z) ) a.pos.x = nx;
  if (!blocked(a.pos.x, nz + Math.sign(dz) * r)) a.pos.z = nz;
}

let BOLT = null;
function fire(a) {
  if (a.cool > 0 || !a.alive) return;
  a.cool = a.human ? 0.2 : [0.65, 0.48, 0.34][opt.diff];
  const dir = new THREE.Vector3(Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), Math.cos(a.yaw) * Math.cos(a.pitch));
  if (!a.human) { const err = [0.09, 0.05, 0.025][opt.diff]; dir.x += (Math.random() - 0.5) * err * 2; dir.y += (Math.random() - 0.5) * err; dir.z += (Math.random() - 0.5) * err * 2; dir.normalize(); }
  if (!BOLT) BOLT = { core: keep(new THREE.CylinderGeometry(0.045, 0.045, 2.4, 6).rotateX(Math.PI / 2)), halo: keep(new THREE.CylinderGeometry(0.16, 0.16, 2.8, 8, 1, true).rotateX(Math.PI / 2)) };
  const cm = colorMats(a.color), m = new THREE.Group();
  m.add(new THREE.Mesh(BOLT.core, cm.core), new THREE.Mesh(BOLT.halo, cm.halo));
  const start = a.pos.clone().setY(1.55).addScaledVector(dir, 1.0);
  m.position.copy(start); m.lookAt(start.clone().add(dir)); scene.add(m);
  bolts.push({ m, pos: start, dir, from: a, life: 1.4 });
  spark(start, a.color, 0.9, 0.08);
  a.kick = 1;
}

function stepBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; let hit = false;
    for (let s = 0; s < 4 && !hit; s++) {
      b.pos.addScaledVector(b.dir, 80 * dt / 4);
      if (b.pos.y < 0 || b.pos.y > 6 || blocked(b.pos.x, b.pos.z, b.pos.y)) { hit = true; spark(b.pos, b.from.color, 1.6, 0.25); break; }
      for (const a of actors) {
        if (a === b.from || !a.alive) continue;
        const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, dy = 1.3 - b.pos.y;
        if (dx * dx + dz * dz < 0.95 && Math.abs(dy) < 1.0) { hit = true; spark(b.pos, b.from.color, 2.4, 0.35); damage(a, b.from); break; }
      }
    }
    b.m.position.copy(b.pos); b.life -= dt;
    if (hit || b.life <= 0) { scene.remove(b.m); bolts.splice(i, 1); }
  }
}

function damage(a, from) {
  if (a.shield > 0) return;
  a.energy -= 25;
  if (a.human) flash(a);
  if (a.energy <= 0) {
    a.alive = false; a.respawn = 2.5; a.m.visible = false; a.tagged++;
    spark(a.pos.clone().setY(1.2), a.color, 4.5, 0.6);
    from.score++;
    if (a.human) message(a, T.tagged);
  }
}
function botThink(a, dt) {
  const ai = a.ai;
  ai.t -= dt;
  if (ai.t <= 0) {
    ai.t = 0.5;
    let best = null, bd = 1e9;
    for (const o of actors) { if (o === a || !o.alive) continue; const d = o.pos.distanceTo(a.pos); if (d < bd && (d < 18 || sight(a, o))) { bd = d; best = o; } }
    ai.target = best; ai.react = [0.9, 0.6, 0.35][opt.diff];
    if (Math.random() < 0.3) ai.strafe *= -1;
  }
  const t = ai.target;
  let mx = 0, mz = 0;
  if (t && t.alive) {
    const want = Math.atan2(t.pos.x - a.pos.x, t.pos.z - a.pos.z);
    let d = want - a.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    a.yaw += Math.max(-1, Math.min(1, d * 3)) * [2.2, 3, 4][opt.diff] * dt;
    const dist = t.pos.distanceTo(a.pos);
    const fwd = dist > 16 ? 1 : dist < 8 ? -0.6 : 0;
    mx = Math.sin(a.yaw) * fwd + Math.cos(a.yaw) * ai.strafe * 0.7;
    mz = Math.cos(a.yaw) * fwd - Math.sin(a.yaw) * ai.strafe * 0.7;
    ai.react -= dt;
    if (Math.abs(d) < 0.12 && ai.react <= 0 && sight(a, t)) fire(a);
  } else {
    a.yaw += dt * 0.8; mx = Math.sin(a.yaw); mz = Math.cos(a.yaw);
  }
  const sp = 7 * dt, bx = a.pos.x, bz = a.pos.z;
  move(a, mx * sp, mz * sp);
  if (Math.abs(a.pos.x - bx) + Math.abs(a.pos.z - bz) < sp * 0.2) { ai.strafe *= -1; a.yaw += 0.6; }
}

function humanInput(a, dt) {
  const l = P.stick(a.pad, 0), r = P.stick(a.pad, 1);
  a.yaw -= r.x * 2.6 * dt;
  a.pitch = Math.max(-0.6, Math.min(0.6, a.pitch - r.y * 1.8 * dt));
  const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
  const sp = (a.dash > 0 ? 22 : 9) * dt;
  move(a, (fx * -l.y + fz * -l.x) * sp, (fz * -l.y - fx * -l.x) * sp);
  if (P.down(a.pad, P.A) || P.value(a.pad, P.RT) > 0.3) fire(a);
  if (P.hit(a.pad, P.B) && a.dashCool <= 0) { a.dash = 0.25; a.dashCool = 1.5; }
}

function flash(a) { const e = hudEls[humans.indexOf(a)]; if (!e) return; e.flash.style.opacity = 1; setTimeout(() => { e.flash.style.opacity = 0; }, 160); }
function message(a, txt) { const e = hudEls[humans.indexOf(a)]; if (!e) return; e.msg.textContent = txt; setTimeout(() => { e.msg.textContent = ''; }, 1800); }

function viewports() {
  const w = window.innerWidth, h = window.innerHeight;
  return humans.length === 1 ? [[0, 0, w, h]] : [[0, 0, w / 2, h], [w / 2, 0, w / 2, h]];
}

function layoutHud() {
  const hud = document.getElementById('hud'); hud.innerHTML = ''; hudEls = [];
  const h = window.innerHeight;
  viewports().forEach(v => {
    const d = document.createElement('div'); d.className = 'vp';
    d.style.left = v[0] + 'px'; d.style.top = (h - v[1] - v[3]) + 'px'; d.style.width = v[2] + 'px'; d.style.height = v[3] + 'px';
    d.innerHTML = '<div class="flash"></div><div class="cross"></div><div class="score"></div><div class="time"></div><div class="energy"><i></i></div><div class="msg"></div>';
    hud.appendChild(d);
    hudEls.push({ flash: d.querySelector('.flash'), score: d.querySelector('.score'), time: d.querySelector('.time'), en: d.querySelector('.energy i'), msg: d.querySelector('.msg'), last: '' });
  });
}

function updateHud() {
  humans.forEach((a, i) => {
    const e = hudEls[i]; if (!e) return;
    const key = a.score + '|' + a.tagged + '|' + Math.ceil(left) + '|' + Math.round(a.energy);
    if (key === e.last) return; e.last = key;
    e.score.innerHTML = '★ ' + a.score + ' <small style="font-size:18px;opacity:.7">/ ' + a.tagged + '</small>';
    const s = Math.max(0, Math.ceil(left)); e.time.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    e.en.style.width = Math.max(0, a.energy) + '%';
  });
}

function endMatch() {
  state = 'results';
  const r = actors.slice().sort((a, b) => b.score - a.score || a.tagged - b.tagged);
  let h = '<h2>' + T.res + '</h2>';
  r.forEach((a, i) => { h += '<div class="r"><span style="color:#' + a.color.toString(16).padStart(6, '0') + '">' + (i + 1) + '. ' + esc(a.name) + '</span><b>★ ' + a.score + '</b></div>'; });
  const res = document.getElementById('res'); res.innerHTML = h + '<div class="hint">' + T.again + '</div>'; res.style.display = 'flex';
  try { if (host && host.log) host.log('partita finita, vince ' + r[0].name + ' con ' + r[0].score); } catch (e) {}
  const best = actors.filter(a => a.human).map(a => a.score).sort((a, b) => b - a)[0];
  if (best) mg4Record(best, '');
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function drawMenu() {
  const rows = [[T.map, T.maps[opt.map]], [T.bots, [3, 5][opt.bots]], [T.diff, [T.easy, T.normal, T.hard][opt.diff]], [T.time, [3, 5][opt.time] + ' ' + T.min]];
  let h = '<h1>' + T.title + '</h1><div class="sub">' + T.sub + '</div>';
  rows.forEach((r, i) => { h += '<div class="row' + (row === i ? ' sel' : '') + '">' + r[0] + '<span class="v">◀ ' + esc(r[1]) + ' ▶</span></div>'; });
  h += '<div class="row' + (row === 4 ? ' sel' : '') + '"><b>' + T.start + '</b></div><div class="hint">' + T.hint + '</div><div class="hint">' + T.ctrl + '</div>';
  const m = document.getElementById('menu'); m.innerHTML = h; m.style.display = 'flex';
}

function showMenu() {
  state = 'menu'; buildMap(MAPS[opt.map]); actors = []; humans = []; bolts = []; fx = [];
  document.getElementById('hud').innerHTML = ''; document.getElementById('res').style.display = 'none';
  menuCam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 600);
  drawMenu();
}

function menuInput() {
  for (let i = 0; i < Math.max(1, P.count()); i++) {
    if (P.hit(i, P.UP)) { row = (row + 4) % 5; drawMenu(); }
    if (P.hit(i, P.DOWN)) { row = (row + 1) % 5; drawMenu(); }
    const d = P.hit(i, P.RIGHT) ? 1 : P.hit(i, P.LEFT) ? -1 : 0;
    if (d) {
      if (row === 0) { opt.map = (opt.map + 1) % MAPS.length; showMenu(); }
      if (row === 1) opt.bots = 1 - opt.bots;
      if (row === 2) opt.diff = (opt.diff + d + 3) % 3;
      if (row === 3) opt.time = 1 - opt.time;
      drawMenu();
    }
    if (P.hit(i, P.A)) { startMatch(); return; }
  }
}

let last = performance.now(), frames = 0, fpsT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  P.poll();
  let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
  if (b && state === 'menu') { holdB += dt; if (holdB > 2) P.exit(); } else holdB = 0;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setScissorTest(false); renderer.clear();

  if (state === 'menu') {
    menuInput();
    const t = now / 1000 * 0.15;
    menuCam.position.set(Math.cos(t) * 40, 22, Math.sin(t) * 40); menuCam.lookAt(0, 0, 0);
    map.sky.position.copy(menuCam.position);
    renderer.setViewport(0, 0, w, h); renderer.render(scene, menuCam);
  } else {
    if (state === 'play') {
      left -= dt;
      for (const a of actors) {
        a.cool -= dt; a.dash -= dt; a.dashCool -= dt; a.shield -= dt;
        if (!a.alive) { if ((a.respawn -= dt) <= 0) { a.alive = true; a.energy = 100; a.shield = 2; a.pos = spawnPoint(); a.m.visible = !a.human || humans.length > 1; } continue; }
        if (a.energy < 100) a.energy = Math.min(100, a.energy + 6 * dt);
        if (a.human) {
          humanInput(a, dt);
          if (P.hit(a.pad, P.START)) { showMenu(); requestAnimationFrame(frame); return; }
        } else botThink(a, dt);
        a.m.position.set(a.pos.x, 0, a.pos.z); a.m.rotation.y = a.yaw;
        const u = a.m.userData, moved = Math.hypot(a.pos.x - a.last.x, a.pos.z - a.last.z) / Math.max(dt, 1e-3);
        a.last.copy(a.pos);
        u.walk += moved * dt * 1.6; const sw = Math.sin(u.walk) * Math.min(1, moved / 6) * 0.6;
        u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
        u.vest.material.color.setHex(a.energy < 40 && Math.sin(now / 90) > 0 ? 0xffffff : a.color);
        u.bubble.visible = a.shield > 0;
        if (a.view) { a.kick = Math.max(0, a.kick - dt * 8); a.view.position.set(0.3, -0.3 + Math.sin(u.walk) * 0.012 * Math.min(1, moved / 6), -0.7 + a.kick * 0.06); a.view.visible = a.alive; }
      }
      stepBolts(dt);
      stepFx(dt);
      if (left <= 0) endMatch();
    } else if (state === 'results' && P.anyHit(P.A) >= 0) { showMenu(); requestAnimationFrame(frame); return; }

    renderer.setScissorTest(true);
    viewports().forEach((v, i) => {
      const a = humans[i], cam = cams[i];
      cam.aspect = v[2] / v[3]; cam.updateProjectionMatrix();
      cam.position.set(a.pos.x, 1.7, a.pos.z);
      cam.lookAt(a.pos.x + Math.sin(a.yaw) * Math.cos(a.pitch), 1.7 + Math.sin(a.pitch), a.pos.z + Math.cos(a.yaw) * Math.cos(a.pitch));
      renderer.setViewport(v[0], v[1], v[2], v[3]); renderer.setScissor(v[0], v[1], v[2], v[3]);
      map.sky.position.copy(cam.position);
      renderer.render(scene, cam);
    });
    updateHud();
  }
  frames++; fpsT += dt;
  if (fpsT > 5) {
    const fps = frames / fpsT;
    try { if (host && host.value) host.value('fps', fps.toFixed(0)); } catch (e) {}
    // se la grafica non regge (meno di 24 fps in partita) si abbassa un po' la risoluzione, mai sotto metà
    if (state === 'play' && fps < 24 && SCALE > 0.5) {
      SCALE = Math.max(0.5, SCALE - 0.1); renderer.setPixelRatio(SCALE); renderer.setSize(window.innerWidth, window.innerHeight);
      try { if (host && host.log) host.log('qualità: ' + fps.toFixed(0) + ' fps con ' + humans.length + ' giocatori, risoluzione al ' + Math.round(SCALE * 100) + '%'); } catch (e) {}
    }
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); if (state !== 'menu') layoutHud(); });
P.poll();
{ const q = +new URLSearchParams(location.search).get('mappa'); if (q > 0 && q < MAPS.length) opt.map = q; } // per le prove
showMenu();
requestAnimationFrame(frame);

// 1.0.0: record nell'app (MG4Host.punteggio / punteggioTempo), si salva solo se migliore
function mg4Record(v, mode, tempo) {
  var h = window.MG4Host;
  try { if (!h) return; if (tempo) { if (h.punteggioTempo) h.punteggioTempo('arena-laser', v, mode || ''); } else if (h.punteggio) h.punteggio('arena-laser', v, mode || ''); } catch (e) {}
}
function mg4Serie(vinto) {
  var k = 'mg4-serie-arena-laser', n = 0;
  try { n = vinto ? (parseInt(localStorage.getItem(k), 10) || 0) + 1 : 0; localStorage.setItem(k, String(n)); } catch (e) {}
  if (vinto) mg4Record(n, '');
}
