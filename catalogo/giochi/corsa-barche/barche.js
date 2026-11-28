// Barche elettriche - MG4 Games. Gara di motoscafi elettrici in 3D, 1-4 giocatori a schermo diviso più il computer (nata dal Kart elettrico).
// Grafica fatta solo di codice (nessun modello o immagine esterna). three.js r160 (MIT).
import * as THREE from './three.module.min.js';

const P = window.MG4Pad;
const host = window.MG4Host || null;
const L = window.MG4Lang ? MG4Lang.code : 'it';
const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
  it: { title: 'Barche <span>elettriche</span>', sub: 'Gara di motoscafi elettrici · da 1 a 4 giocatori', track: 'Pista', laps: 'Giri', cpu: 'Avversari', start: 'Inizia',
        easy: 'Facili', normal: 'Normali', hard: 'Veloci', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
        ctrl: 'A accelera · B frena · levetta sterza · X usa il bonus · Start torna al menu', lap: 'Giro', go: 'VIA!', finish: 'ARRIVO!',
        res: 'Classifica', again: 'A: menu', turbo: 'TURBO', onda: 'ONDA', none: '—', cpuName: 'CPU', you: 'G', tracks: ['Lago tra le colline', 'Laguna al tramonto', 'Porto di notte'] },
  en: { title: 'Electric <span>boats</span>', sub: 'Electric speedboat racing · 1 to 4 players', track: 'Track', laps: 'Laps', cpu: 'Opponents', start: 'Start',
        easy: 'Easy', normal: 'Normal', hard: 'Fast', hint: 'D-pad: choose · A: start · hold B to exit',
        ctrl: 'A accelerate · B brake · stick steer · X use bonus · Start back to menu', lap: 'Lap', go: 'GO!', finish: 'FINISH!',
        res: 'Results', again: 'A: menu', turbo: 'TURBO', onda: 'WAVE', none: '—', cpuName: 'CPU', you: 'P', tracks: ['Lake in the hills', 'Sunset lagoon', 'Harbour at night'] },
  es: { title: 'Lanchas <span>eléctricas</span>', sub: 'Carreras de lanchas eléctricas · de 1 a 4 jugadores', track: 'Circuito', laps: 'Vueltas', cpu: 'Rivales', start: 'Empezar',
        easy: 'Fáciles', normal: 'Normales', hard: 'Rápidos', hint: 'Cruceta: elegir · A: empezar · mantén B para salir',
        ctrl: 'A acelera · B frena · palanca gira · X usa el bonus · Start vuelve al menú', lap: 'Vuelta', go: '¡YA!', finish: '¡META!',
        res: 'Clasificación', again: 'A: menú', turbo: 'TURBO', onda: 'ONDA', none: '—', cpuName: 'CPU', you: 'J', tracks: ['Lago entre colinas', 'Laguna al atardecer', 'Puerto de noche'] },
  de: { title: 'Elektro-<span>Boote</span>', sub: 'Rennen mit Elektro-Motorbooten · 1 bis 4 Spieler', track: 'Strecke', laps: 'Runden', cpu: 'Gegner', start: 'Start',
        easy: 'Leicht', normal: 'Normal', hard: 'Schnell', hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden',
        ctrl: 'A Gas · B Bremse · Stick lenken · X Bonus nutzen · Start zurück zum Menü', lap: 'Runde', go: 'LOS!', finish: 'ZIEL!',
        res: 'Ergebnis', again: 'A: Menü', turbo: 'TURBO', onda: 'WELLE', none: '—', cpuName: 'CPU', you: 'S', tracks: ['See in den Hügeln', 'Lagune bei Sonnenuntergang', 'Hafen bei Nacht'] },
  fr: { title: 'Bateaux <span>électriques</span>', sub: 'Course de bateaux électriques · de 1 à 4 joueurs', track: 'Circuit', laps: 'Tours', cpu: 'Adversaires', start: 'Commencer',
        easy: 'Faciles', normal: 'Normaux', hard: 'Rapides', hint: 'Croix : choisir · A : commencer · maintenez B pour quitter',
        ctrl: 'A accélère · B freine · stick : diriger · X : bonus · Start : menu', lap: 'Tour', go: 'PARTEZ !', finish: 'ARRIVÉE !',
        res: 'Classement', again: 'A : menu', turbo: 'TURBO', onda: 'ONDE', none: '—', cpuName: 'CPU', you: 'J', tracks: ['Lac des collines', 'Lagune au couchant', 'Port de nuit'] },
  pl: { title: 'Łodzie <span>elektryczne</span>', sub: 'Wyścigi elektrycznych motorówek · od 1 do 4 graczy', track: 'Tor', laps: 'Okrążenia', cpu: 'Rywale', start: 'Start',
        easy: 'Łatwi', normal: 'Normalni', hard: 'Szybcy', hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść',
        ctrl: 'A gaz · B hamulec · gałka skręt · X bonus · Start menu', lap: 'Okrążenie', go: 'START!', finish: 'META!',
        res: 'Wyniki', again: 'A: menu', turbo: 'TURBO', onda: 'FALA', none: '—', cpuName: 'CPU', you: 'G', tracks: ['Jezioro wśród wzgórz', 'Laguna o zachodzie', 'Port nocą'] },
  tr: { title: 'Elektrikli <span>tekneler</span>', sub: 'Elektrikli sürat teknesi yarışı · 1-4 oyuncu', track: 'Pist', laps: 'Tur', cpu: 'Rakipler', start: 'Başla',
        easy: 'Kolay', normal: 'Normal', hard: 'Hızlı', hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut',
        ctrl: 'A gaz · B fren · çubuk direksiyon · X bonus · Start menüye dön', lap: 'Tur', go: 'BAŞLA!', finish: 'BİTİŞ!',
        res: 'Sıralama', again: 'A: menü', turbo: 'TURBO', onda: 'DALGA', none: '—', cpuName: 'CPU', you: 'O', tracks: ['Tepeler arasında göl', 'Gün batımında lagün', 'Gece limanı'] },
  pt: { title: 'Barcos <span>elétricos</span>', sub: 'Corridas de lanchas elétricas · de 1 a 4 jogadores', track: 'Pista', laps: 'Voltas', cpu: 'Adversários', start: 'Começar',
        easy: 'Fáceis', normal: 'Normais', hard: 'Rápidos', hint: 'Cruzeta: escolher · A: começar · mantém B para sair',
        ctrl: 'A acelera · B trava · manípulo vira · X usa o bónus · Start volta ao menu', lap: 'Volta', go: 'JÁ!', finish: 'META!',
        res: 'Classificação', again: 'A: menu', turbo: 'TURBO', onda: 'ONDA', none: '—', cpuName: 'CPU', you: 'J', tracks: ['Lago entre colinas', 'Lagoa ao pôr do sol', 'Porto à noite'] }
});


// ------------------------------------------------------------------ piste
// Grafica pensata per il Mali-T880 dell'auto (banco grafica: tetto 30 fps, regge bene ~400k triangoli
// senza luci puntiformi). Qualità con trucchi leggeri: cielo sfumato con sole, montagne lontane,
// texture disegnate al volo, riflessi della carrozzeria dal cielo, ombre finte sotto kart e alberi.
const TRACKS = [
  { kind: 'hills', top: 0x2f7fd8, fog: 0xc8e8ff, bot: 0x6a8a50, sun: [0.5, 0.62, 0.35], sunCol: 0xfff2d0, sunSize: 700,
    hemi: [0xdcefff, 0x56733c, 1.7], light: [0xfff1dc, 2.6],
    pts: [[0, 0], [60, -10], [110, 20], [130, 80], [100, 130], [40, 140], [10, 110], [-30, 130], [-90, 110], [-110, 60], [-80, 20], [-40, 30]] },
  { kind: 'coast', top: 0x4c5aa8, fog: 0xffc28e, bot: 0x6a5a70, sun: [-0.72, 0.1, -0.68], sunCol: 0xffd08a, sunSize: 300,
    hemi: [0xffd6b5, 0x8a6a50, 1.5], light: [0xffb070, 2.8],
    pts: [[0, 0], [80, 0], [140, 30], [150, 90], [110, 110], [70, 80], [30, 100], [40, 160], [-20, 190], [-90, 160], [-110, 90], [-70, 50], [-90, 10], [-50, -20]] },
  { kind: 'city', top: 0x03060f, fog: 0x1a2240, bot: 0x0a0d18, sun: [0.4, 0.55, -0.7], sunCol: 0xdfe6ff, sunSize: 4000,
    hemi: [0x5a6aa0, 0x1a1e2a, 1.3], light: [0x9fb0ff, 0.8],
    pts: [[0, 0], [90, 0], [100, 60], [40, 70], [40, 130], [110, 140], [110, 200], [-40, 200], [-50, 120], [-100, 110], [-100, 30], [-40, 20]] }
];
const W = 9;          // metà larghezza della strada
const N = 900;        // campioni lungo la pista
const FENCE = W + 14.6; // recinzione: coincide con il muro invisibile

// ------------------------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let SCALE = Math.min(1, (window.devicePixelRatio || 1) * 0.8);
renderer.setPixelRatio(SCALE);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.autoClear = false;
document.body.prepend(renderer.domElement);

let scene, track = null, karts = [], humans = [], cams = [], pickups = [], pads = [], state = 'menu', menuRow = 0;
const opt = { track: 0, laps: 0, cpu: 1 };
let raceT = 0, countdown = 0, holdB = 0, menuCam, frames = 0, fpsT = 0, finishOrder = [];
const COLORS = [0x35e07a, 0x3d8bff, 0xffb000, 0xff4fa3, 0xb06cff, 0xff5a3c, 0x26d4d4, 0xf2f2f2];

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
const texDetail = () => canvasTex('detail', 256, 256, (g, w, h) => {
  const r = mulberry(3); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h);
  g.lineWidth = 1.2;
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = r() * h, v = Math.round(185 + r() * 70), a = r() * Math.PI, l = 2 + r() * 5;
    g.strokeStyle = `rgba(${v},${v},${v},0.7)`;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); }
  }
}, true);
const texRoad = () => canvasTex('road', 256, 256, (g, w, h) => {
  const r = mulberry(5); g.fillStyle = 'rgb(92,96,104)'; g.fillRect(0, 0, w, h);
  dots(g, w, h, 9000, 55, 150, 1, r);
  for (const c of [0.32, 0.68]) { const gr = g.createLinearGradient((c - 0.07) * w, 0, (c + 0.07) * w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(20,20,24,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect((c - 0.07) * w, 0, 0.14 * w, h); }
  g.fillStyle = 'rgba(245,245,240,0.92)'; g.fillRect(0.035 * w, 0, 0.018 * w, h); g.fillRect(0.947 * w, 0, 0.018 * w, h);
  g.fillRect(0.492 * w, 0, 0.016 * w, h * 0.45);
  g.strokeStyle = 'rgba(40,42,46,0.55)'; g.lineWidth = 1;
  for (let i = 0; i < 6; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 18; y += r() * 14; g.lineTo(x, y); } g.stroke(); }
}, true);
const texCurb = () => canvasTex('curb', 64, 64, (g, w, h) => {
  g.fillStyle = '#e0383a'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f4f4f0'; g.fillRect(0, h / 2, w, h / 2);
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.25)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, true);
const texCheck = () => canvasTex('check', 256, 32, (g, w, h) => {
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 16, j * 16, 16, 16); }
});
const texBanner = () => canvasTex('banner', 512, 64, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#46f08c'); gr.addColorStop(1, '#1f9a52'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 64; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; if (i < 8 || i >= 56) g.fillRect(i * 8, j * 16, 8, 16); }
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let k = 0; k < 7; k++) { const x = 110 + k * 46; g.beginPath(); g.moveTo(x, 14); g.lineTo(x + 22, 32); g.lineTo(x, 50); g.lineTo(x + 10, 32); g.closePath(); g.fill(); }
});
const texBlob = () => canvasTex('blob', 128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const texGlow = () => canvasTex('glow', 128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const texPad = () => canvasTex('pad', 128, 128, (g, w, h) => {
  g.fillStyle = '#0d3550'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7fe6ff'; g.lineWidth = 14; g.lineJoin = 'round';
  for (const y of [28, 92]) { g.beginPath(); g.moveTo(18, y + 26); g.lineTo(64, y - 14); g.lineTo(110, y + 26); g.stroke(); }
  g.strokeStyle = 'rgba(70,200,255,0.9)'; g.lineWidth = 6; g.strokeRect(3, -10, w - 6, h + 20);
}, true);
const texItem = () => canvasTex('item', 128, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffe066'); gr.addColorStop(0.5, '#ffb000'); gr.addColorStop(1, '#ff7a1a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = '#fff'; g.font = 'bold 82px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 70);
});
const texCloud = () => canvasTex('cloud', 256, 128, (g) => {
  const r = mulberry(11);
  for (let i = 0; i < 22; i++) {
    const x = 50 + r() * 156, y = 60 + (r() - 0.5) * 34, s = 18 + r() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
});
const texWater = () => canvasTex('water', 256, 256, (g, w, h) => {
  const r = mulberry(13); g.fillStyle = 'rgb(210,220,228)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, l = 10 + r() * 26, v = r() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(150,170,190,0.45)';
    g.strokeStyle = v; g.lineWidth = 1.5;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 3, x + dx + l, y + dy); g.stroke(); }
  }
}, true);
// facciate dei palazzi: stessa disposizione per colore (finestre scure) e luci accese (emissive)
function texFacade() {
  if (TEX.facade) return [TEX.facade, TEX.winlit];
  const r = mulberry(17), lit = [];
  for (let i = 0; i < 128; i++) lit.push(r() < 0.38 ? (r() < 0.7 ? 'rgb(255,214,140)' : 'rgb(170,205,255)') : null);
  canvasTex('facade', 256, 512, (g, w, h) => {
    g.fillStyle = 'rgb(118,124,146)'; g.fillRect(0, 0, w, h); dots(g, w, h, 3000, 95, 140, 2, r);
    for (let j = 0; j < 16; j++) { g.fillStyle = 'rgba(40,44,60,0.5)'; g.fillRect(0, j * 32 + 29, w, 3); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) { g.fillStyle = 'rgb(70,74,90)'; g.fillRect(i * 32 + 8, j * 32 + 8, 16, 18); g.fillStyle = lit[i * 16 + j] ? 'rgb(120,110,90)' : 'rgb(30,38,58)'; g.fillRect(i * 32 + 9, j * 32 + 9, 14, 16); }
  }, true);
  canvasTex('winlit', 256, 512, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) if (lit[i * 16 + j]) { g.fillStyle = lit[i * 16 + j]; g.fillRect(i * 32 + 9, j * 32 + 9, 14, 16); }
  }, true);
  return [TEX.facade, TEX.winlit];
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

function buildTrack(def) {
  if (scene) disposeScene(scene);
  scene = new THREE.Scene();
  const kind = def.kind, night = kind === 'city', rnd = mulberry(7 + TRACKS.indexOf(def));
  scene.fog = new THREE.Fog(def.fog, night ? 50 : 90, night ? 280 : 440);
  renderer.setClearColor(def.fog);
  const sunDir = new THREE.Vector3(...def.sun).normalize();
  scene.add(new THREE.HemisphereLight(def.hemi[0], def.hemi[1], def.hemi[2]));
  const sun = new THREE.DirectionalLight(def.light[0], def.light[1]); sun.position.copy(sunDir).multiplyScalar(100); scene.add(sun);

  // tracciato
  const pts = def.pts.map(p => new THREE.Vector3(p[0] * 1.6, 0, p[1] * 1.6));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const S = [], D = [], NL = [], L = [0];
  for (let i = 0; i < N; i++) {
    const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    t.y = 0; t.normalize(); S.push(p); D.push(t); NL.push(new THREE.Vector3(-t.z, 0, t.x));
  }
  for (let i = 1; i <= N; i++) L.push(L[i - 1] + S[i % N].distanceTo(S[i - 1]));
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const p of S) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const distT = (x, z, step = 6) => { let m = 1e12; for (let j = 0; j < N; j += step) { const dx = S[j].x - x, dz = S[j].z - z, d = dx * dx + dz * dz; if (d < m) m = d; } return Math.sqrt(m); };
  // il tracciato è un canale d'acqua: fondale sotto la pista, rive che salgono oltre le boe
  const heightAt = (x, z, d) => {
    const bank = smooth(FENCE - 2, FENCE + 2, d);
    let land = 0;
    if (kind === 'hills') land = smooth(W + 16, W + 60, d) * (1 - smooth(230, 340, d)) * (fbm(x / 110, z / 110) * 34 - 2);
    else if (kind === 'coast') land = smooth(W + 16, W + 60, d) * (fbm(x / 90 + 7, z / 90) * 16 - 6.5);
    return -3 + bank * (3.6 + Math.max(0, land));
  };

  // cielo, montagne lontane, nuvole o stelle (seguono la telecamera)
  const sky = new THREE.Group(), sm = skyMat(def, sunDir);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), sm); dome.renderOrder = -3; sky.add(dome);
  const seaA = Math.atan2(sunDir.z, sunDir.x);
  if (kind === 'hills') {
    sky.add(ridge(440, 160, a => 28 + fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3) * 75, haze(0x5c7fa8, def.fog, 0.45), haze(0x5c7fa8, def.fog, 0.85), -2.5));
    sky.add(ridge(410, 160, a => 6 + fbm(Math.cos(a) * 5, Math.sin(a) * 5 + 3) * 34, haze(0x4f8a4c, def.fog, 0.35), haze(0x4f8a4c, def.fog, 0.8), -2));
  } else if (kind === 'coast') {
    const sea = a => smooth(0.05, 0.55, Math.cos(a - seaA));
    sky.add(ridge(440, 160, a => (1 - sea(a)) * (20 + fbm(Math.cos(a) * 3, Math.sin(a) * 3 + 4) * 60) - sea(a) * 20, haze(0x7a5a86, def.fog, 0.45), haze(0x7a5a86, def.fog, 0.85), -2.5));
  } else {
    const st = [], sc = [];
    for (let i = 0; i < 700; i++) {
      const v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 + 0.05, rnd() - 0.5).normalize().multiplyScalar(450), b = 0.5 + rnd() * 0.5;
      st.push(v.x, v.y, v.z); sc.push(b, b, b * 1.05);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, depthTest: false }));
    stars.renderOrder = -2.5; sky.add(stars);
    sky.add(...skyline(430, 21, def));
  }
  if (!night) {
    const cm = new THREE.SpriteMaterial({ map: texCloud(), color: kind === 'coast' ? 0xffc6a0 : 0xffffff, fog: false, depthWrite: false, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2, s = new THREE.Sprite(cm);
      s.position.set(Math.cos(a) * 400, 115 + rnd() * 60, Math.sin(a) * 400); s.scale.set(150 + rnd() * 90, 60 + rnd() * 25, 1); sky.add(s);
    }
  }
  scene.add(sky);
  // riflessi per la carrozzeria: il cielo stesso, sfocato (una volta per pista)
  const envScene = new THREE.Scene(), envBall = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), sm);
  envScene.add(envBall);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(envScene, 0, 0.1, 100).texture;
  pm.dispose(); envBall.geometry.dispose();

  // terreno con colline (lontano dalla strada) e colori variati
  const tg = new THREE.PlaneGeometry(1400, 1400, 90, 90); tg.rotateX(-Math.PI / 2); tg.translate(cx, 0, cz);
  const tp = tg.attributes.position, tuv = tg.attributes.uv, tcol = [];
  const C = (h) => new THREE.Color(h);
  const G = kind === 'hills' ? [C(0x6cbf55), C(0x4f9a3e), C(0x9aa95a), C(0x8a8a55)] : kind === 'coast' ? [C(0xe6cf8e), C(0xd6b978), C(0xa8b060), C(0xb0905c)] : [C(0x3a3f4c), C(0x30343f), C(0x3a3f4c), C(0x2a2e38)];
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), d = distT(x, z), h = heightAt(x, z, d);
    tp.setY(i, h - 0.05);
    const c = G[0].clone().lerp(G[1], vnoise(x / 38, z / 38));
    if (kind === 'hills') c.lerp(G[2], smooth(10, 26, h) * 0.8);
    if (kind === 'coast') { c.lerp(G[2], smooth(2, 6, h) * 0.7); c.lerp(G[3], smooth(-0.3, -1.4, h)); }
    c.lerp(G[3], (1 - smooth(W + 2, W + 9, d)) * 0.35);
    tcol.push(c.r, c.g, c.b);
    tuv.setXY(i, tuv.getX(i) * 230, tuv.getY(i) * 230);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(tcol, 3)); tg.computeVertexNormals();
  scene.add(new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ map: texDetail(), vertexColors: true })));
  let water = null;
  if (false) {
    const wg = new THREE.PlaneGeometry(1600, 1600); wg.rotateX(-Math.PI / 2);
    const wu = wg.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wu.getX(i) * 90, wu.getY(i) * 90);
    water = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({ color: 0x2a86b0, specular: 0xffd0a0, shininess: 70, map: texWater() }));
    water.position.set(cx, -1.5, cz); scene.add(water);
  }

  // strada, cordoli, marciapiede, recinzione: nastri che seguono il tracciato
  function strip(a, b, vLen, mat, valid) {
    const vs = L[N] / Math.max(1, Math.round(L[N] / vLen)), pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N, p = S[k], n = NL[k];
      pos.push(p.x + n.x * a[0], a[1], p.z + n.z * a[0], p.x + n.x * b[0], b[1], p.z + n.z * b[0]);
      uv.push(0, L[i] / vs, 1, L[i] / vs);
      if (i < N && (!valid || (valid[k] && valid[(k + 1) % N]))) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); scene.add(m); return m;
  }
  // acqua: un unico piano lucido con le onde che scorrono
  {
    const wg = new THREE.PlaneGeometry(1600, 1600); wg.rotateX(-Math.PI / 2);
    const wu = wg.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wu.getX(i) * 120, wu.getY(i) * 120);
    const wcol = kind === 'hills' ? 0x2a7ab8 : kind === 'coast' ? 0x2a86b0 : 0x1a3a6a;
    water = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({ color: wcol, specular: kind === 'coast' ? 0xffc890 : 0xbfe0ff, shininess: 80, map: texWater() }));
    water.position.set(cx, 0, cz); scene.add(water);
  }
  // recinzione dove c'è spazio (non nelle curve strette né vicino ad altri tratti di strada)
  const okR = [], okL = [];
  for (let k = 0; k < N; k++) for (const [arr, s] of [[okR, 1], [okL, -1]]) {
    const p = S[k].clone().addScaledVector(NL[k], s * FENCE); arr[k] = distT(p.x, p.z, 3) >= W + 13.5;
  }
  // boe rosse e bianche al posto della recinzione
  const posts = [], dummy = new THREE.Object3D();
  for (let k = 0; k < N; k += 5) for (const [s2, ok] of [[1, okR], [-1, okL]]) if (ok[k]) posts.push(S[k].clone().addScaledVector(NL[k], s2 * FENCE));
  const postI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshPhongMaterial({ shininess: 60 }), posts.length), bc = new THREE.Color();
  posts.forEach((p, i) => { dummy.position.set(p.x, 0.15, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 0.85, 1); dummy.updateMatrix(); postI.setMatrixAt(i, dummy.matrix); postI.setColorAt(i, bc.set(i % 4 < 2 ? 0xff3a3a : 0xf4f4f4)); });
  scene.add(postI);

  // traguardo a scacchi e arco
  const line = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 2.4), new THREE.MeshLambertMaterial({ map: texCheck() }));
  line.rotation.x = -Math.PI / 2; line.rotation.z = -Math.atan2(D[0].x, D[0].z) + Math.PI; line.position.copy(S[0]).setY(0.05); scene.add(line);
  const arch = new THREE.Group(), metal = new THREE.MeshPhongMaterial({ color: 0x2a3038, specular: 0x666666, shininess: 50 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 9, 14), metal); p.position.set(s * (W + 2.2), 4.5, 0); arch.add(p); }
  const beam = new THREE.Mesh(roundBox(W * 2 + 6, 1.9, 1.1, 0.35), new THREE.MeshLambertMaterial({ map: texBanner(), emissive: 0x0c3a20 }));
  beam.position.y = 8.9; arch.add(beam);
  arch.position.copy(S[0]); arch.rotation.y = Math.atan2(D[0].x, D[0].z); scene.add(arch);

  // decorazioni fuori dalla recinzione
  function place(count, minD, maxD, clear, test) {
    const out = [];
    for (let tries = 0; out.length < count && tries < count * 30; tries++) {
      const i = Math.floor(rnd() * N), side = rnd() < 0.5 ? -1 : 1, dd = minD + rnd() * (maxD - minD);
      const p = S[i].clone().addScaledVector(NL[i], side * dd), d = distT(p.x, p.z);
      if (d < clear) continue;
      const h = heightAt(p.x, p.z, d);
      if (test && !test(h)) continue;
      p.y = h; out.push(p);
    }
    return out;
  }
  function instanced(geo, mat, list, fn, colors) {
    const im = new THREE.InstancedMesh(geo, mat, list.length), cc = new THREE.Color();
    list.forEach((p, i) => { fn(p, i); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); if (colors) im.setColorAt(i, cc.set(colors[Math.floor(rnd() * colors.length)])); });
    scene.add(im); return im;
  }
  const blobM = new THREE.MeshBasicMaterial({ map: texBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadows = [];
  if (kind === 'hills') {
    const trees = place(115, FENCE + 3, W + 90, FENCE + 2), pines = place(55, FENCE + 3, W + 110, FENCE + 2);
    const bush = place(90, FENCE + 1.5, W + 45, FENCE + 1), rocks = place(35, FENCE + 2, W + 80, FENCE + 1);
    const crown = merge([[lumpy(new THREE.IcosahedronGeometry(2.3, 1), 0.3, 1), M(0, 4.6, 0)], [lumpy(new THREE.IcosahedronGeometry(1.7, 1), 0.3, 2), M(1.1, 3.7, 0.5)], [lumpy(new THREE.IcosahedronGeometry(1.6, 1), 0.3, 3), M(-1.0, 3.9, -0.6)]]);
    const sizes = trees.map(() => 0.75 + rnd() * 0.7);
    instanced(new THREE.CylinderGeometry(0.28, 0.45, 3.6, 7), new THREE.MeshLambertMaterial({ color: 0x7a5232 }), trees, (p, i) => { dummy.position.set(p.x, p.y + 1.6 * sizes[i], p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sizes[i]); });
    instanced(crown, new THREE.MeshLambertMaterial(), trees, (p, i) => { dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.setScalar(sizes[i]); }, [0x3f9a3a, 0x4aa844, 0x358a3a, 0x5aae46, 0x6a9a3a]);
    const pine = merge([[new THREE.ConeGeometry(2.4, 3.6, 9), M(0, 3.2, 0)], [new THREE.ConeGeometry(1.9, 3.2, 9), M(0, 5.0, 0)], [new THREE.ConeGeometry(1.3, 2.8, 9), M(0, 6.7, 0)], [new THREE.CylinderGeometry(0.22, 0.32, 2, 6), M(0, 1, 0), 0x9a7a55]]);
    const pz = pines.map(() => 0.8 + rnd() * 0.8);
    instanced(pine, new THREE.MeshLambertMaterial({ vertexColors: true }), pines, (p, i) => { dummy.position.copy(p); dummy.rotation.set(0, i, 0); dummy.scale.set(pz[i], pz[i] * (0.9 + rnd() * 0.4), pz[i]); }, [0x2d6e3a, 0x2a7a44, 0x356a34]);
    instanced(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.35, 4), new THREE.MeshLambertMaterial(), bush, (p) => { const s = 0.9 + rnd() * 1.1; dummy.position.set(p.x, p.y + 0.3 * s, p.z); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.set(s * 1.3, s * 0.8, s * 1.1); }, [0x3f8f38, 0x4f9a3e, 0x5f9a44]);
    instanced(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.45, 5, true), new THREE.MeshLambertMaterial(), rocks, (p) => { const s = 0.8 + rnd() * 1.8; dummy.position.set(p.x, p.y + 0.2 * s, p.z); dummy.rotation.set(rnd(), rnd() * 6, rnd()); dummy.scale.set(s * 1.4, s * 0.8, s); }, [0x8f949a, 0x7f8489, 0x9a9890]);
    trees.forEach((p, i) => shadows.push([p, 6 * sizes[i]])); pines.forEach((p, i) => shadows.push([p, 5 * pz[i]])); bush.forEach(p => shadows.push([p, 3]));
  } else if (kind === 'coast') {
    const palms = place(95, FENCE + 2, W + 80, FENCE + 1.5, h => h > 0.4), rocks = place(45, FENCE + 2, W + 90, FENCE + 1), grass = place(70, FENCE + 1, W + 40, FENCE + 0.5, h => h > 0);
    const trunkC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.5, 3, 0), new THREE.Vector3(1.4, 6, 0), new THREE.Vector3(2.6, 8.4, 0)]);
    const trunk = new THREE.TubeGeometry(trunkC, 14, 0.3, 7, false);
    const fr = [];
    for (let f = 0; f < 8; f++) {
      const pos = [], idx = [];
      for (let s = 0; s <= 7; s++) {
        const t = s / 7, x = t * 4.6, y = Math.sin(t * Math.PI * 0.85) * 1.1 - t * t * 2.4, w = 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.05;
        pos.push(x, y, -w, x, y + 0.12, 0, x, y, w);
        if (s < 7) { const q = s * 3; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      fr.push([g, M(2.6, 8.4, 0, 0, f / 8 * Math.PI * 2 + 0.3, (f % 2 ? 0.25 : -0.05)), f % 2 ? 0x3f8f3a : 0x4fa044]);
    }
    fr.push([new THREE.SphereGeometry(0.28, 8, 6), M(2.5, 8.1, 0.25), 0x6a4a2a], [new THREE.SphereGeometry(0.28, 8, 6), M(2.75, 8.05, -0.2), 0x6a4a2a]);
    const leaves = merge(fr), ps = palms.map(() => 0.75 + rnd() * 0.5), pr = palms.map(() => rnd() * 6.28);
    instanced(trunk, new THREE.MeshLambertMaterial({ color: 0x8a6a45 }), palms, (p, i) => { dummy.position.copy(p); dummy.rotation.set(0, pr[i], 0); dummy.scale.setScalar(ps[i]); });
    instanced(leaves, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), palms, (p, i) => { dummy.position.copy(p); dummy.rotation.set(0, pr[i], 0); dummy.scale.setScalar(ps[i]); });
    instanced(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.45, 6, true), new THREE.MeshLambertMaterial(), rocks, (p) => { const s = 0.8 + rnd() * 2.2; dummy.position.set(p.x, p.y + 0.15 * s, p.z); dummy.rotation.set(rnd(), rnd() * 6, rnd()); dummy.scale.set(s * 1.4, s * 0.7, s); }, [0xa8957a, 0x9a8a72, 0xb8a588]);
    instanced(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.5, 7), new THREE.MeshLambertMaterial(), grass, (p) => { const s = 0.6 + rnd() * 0.8; dummy.position.set(p.x, p.y + 0.15, p.z); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.set(s * 1.2, s * 0.6, s * 1.2); }, [0x9aa85a, 0x8a9a4a, 0xaab060]);
    palms.forEach((p, i) => { const q = p.clone(); q.x += Math.cos(-pr[i]) * 2.4 * ps[i]; q.z += Math.sin(-pr[i]) * 2.4 * ps[i]; shadows.push([q, 6.5 * ps[i]]); });
  } else {
    // palazzi con finestre accese (texture), un'unica geometria per tutti
    const blds = place(150, FENCE + 9, W + 95, FENCE + 7), [fac, lit] = texFacade();
    const sp = [], su = [], sc = [], rp = [], tint = [0x9aa4c0, 0x8a96b8, 0xa8a4b8, 0x8fa8b8, 0xb0b4c4];
    for (const p of blds) {
      const w = 7 + rnd() * 9, d = 7 + rnd() * 9, h = 10 + Math.pow(rnd(), 1.5) * 45, a = rnd() * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a), corner = (u, v) => [p.x + u * ca - v * sa, p.z + u * sa + v * ca];
      const c = [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)], lens = [w, d, w, d];
      const ou = Math.floor(rnd() * 8) / 8, ov = Math.floor(rnd() * 16) / 16, col = new THREE.Color(tint[Math.floor(rnd() * tint.length)]);
      let u0 = ou;
      for (let f = 0; f < 4; f++) {
        const [x0, z0] = c[f], [x1, z1] = c[(f + 1) % 4], u1 = u0 + lens[f] / 16, v1 = ov + h / 48;
        sp.push(x0, 0, z0, x1, 0, z1, x1, h, z1, x0, 0, z0, x1, h, z1, x0, h, z0);
        su.push(u0, ov, u1, ov, u1, v1, u0, ov, u1, v1, u0, v1);
        for (let k = 0; k < 6; k++) sc.push(col.r, col.g, col.b);
        u0 = Math.round(u1 * 8) / 8;
      }
      rp.push(c[0][0], h, c[0][1], c[2][0], h, c[2][1], c[1][0], h, c[1][1], c[0][0], h, c[0][1], c[3][0], h, c[3][1], c[2][0], h, c[2][1]);
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); bg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
    bg.computeVertexNormals();
    scene.add(new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ map: fac, emissiveMap: lit, emissive: 0xffffff, emissiveIntensity: 1.1, vertexColors: true, side: THREE.DoubleSide })));
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.computeVertexNormals();
    scene.add(new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0x2a2f3c, side: THREE.DoubleSide })));
    // lampioni con pozze di luce finte sulla strada (niente luci vere: costano troppo)
    const lamps = [];
    for (let k = 0; k < N; k += 25) for (const [s, ok] of [[1, okR], [-1, okL]]) if (ok[k]) lamps.push([k, s]);
    const lampG = merge([[new THREE.CylinderGeometry(0.16, 0.22, 9, 8), M(0, 4.5, 0), 0x3a404c], [new THREE.BoxGeometry(4.6, 0.2, 0.25), M(-2.2, 8.9, 0), 0x3a404c]]);
    const headG = new THREE.BoxGeometry(1.4, 0.25, 0.6);
    instanced(lampG, new THREE.MeshLambertMaterial({ vertexColors: true }), lamps, ([k, s]) => { const p = S[k].clone().addScaledVector(NL[k], s * (FENCE + 1)); dummy.position.copy(p); dummy.rotation.set(0, Math.atan2(-NL[k].z * s, NL[k].x * s), 0); dummy.scale.set(1, 1, 1); });
    instanced(headG, new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), lamps, ([k, s]) => { const p = S[k].clone().addScaledVector(NL[k], s * (FENCE - 3.6)); dummy.position.set(p.x, 8.75, p.z); });
    const poolM = new THREE.MeshBasicMaterial({ map: texGlow(), color: 0xffc070, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
    instanced(blobG, poolM, lamps, ([k, s]) => { const p = S[k].clone().addScaledVector(NL[k], s * (W - 1)); dummy.position.set(p.x, 0.1, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(17, 1, 17); });
  }
  if (shadows.length) instanced(blobG, blobM, shadows, ([p, s]) => { dummy.position.set(p.x, p.y + 0.02, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s); });

  // piazzole turbo (frecce che scorrono) e scatole bonus
  pads = []; pickups = [];
  const padM = new THREE.MeshBasicMaterial({ map: texPad() }), padG = new THREE.PlaneGeometry(5, 7);
  for (const f of [0.22, 0.55, 0.8]) {
    const i = Math.floor(f * N), side = (f > 0.5 ? 1 : -1) * W * 0.45;
    const m = new THREE.Mesh(padG, padM); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(D[i].x, D[i].z) + Math.PI;
    m.position.copy(S[i]).addScaledVector(NL[i], side).setY(0.07); scene.add(m);
    pads.push({ i, side });
  }
  const boxG = roundBox(2, 2, 2, 0.35), boxM = new THREE.MeshLambertMaterial({ map: texItem(), emissive: 0xffffff, emissiveMap: texItem(), emissiveIntensity: 0.45 });
  for (const f of [0.12, 0.4, 0.68]) {
    const i = Math.floor(f * N);
    for (const s of [-0.6, 0, 0.6]) {
      const m = new THREE.Mesh(boxG, boxM); m.position.copy(S[i]).addScaledVector(NL[i], s * W).setY(1.7); scene.add(m);
      pickups.push({ m, i, s, away: 0 });
    }
  }
  return { def, S, D, NL, sky, water };
}

// ------------------------------------------------------------------ kart
// forme arrotondate: scocca estrusa con smussi, ruote con spalla della gomma e cerchi, pilota con casco lucido.
// I pezzi fermi sono uniti per materiale (pochi disegni per kart); le ruote girano e sterzano.
let KG = null;
const MATS = {}, PAINT = {};
function kartGeo() {
  if (KG) return KG;
  const s = new THREE.Shape();
  s.moveTo(-1.75, 0.4); s.lineTo(2.2, 0.4);
  s.quadraticCurveTo(2.55, 0.42, 2.45, 0.62);
  s.quadraticCurveTo(1.6, 0.8, 1.0, 1.0); s.lineTo(0.78, 1.02);
  s.quadraticCurveTo(0.5, 0.72, 0.1, 0.72); s.lineTo(-0.9, 0.72);
  s.quadraticCurveTo(-1.2, 0.72, -1.3, 1.05); s.quadraticCurveTo(-1.6, 1.2, -1.8, 1.0);
  s.quadraticCurveTo(-1.9, 0.6, -1.75, 0.4);
  const body = new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.12, bevelSegments: 3, curveSegments: 8 });
  body.translate(0, 0, -0.65); body.rotateY(-Math.PI / 2);
  const wingS = new THREE.Shape(); wingS.moveTo(-0.38, 0); wingS.quadraticCurveTo(0, 0.16, 0.38, 0.03); wingS.quadraticCurveTo(0, -0.04, -0.38, 0);
  const wing = new THREE.ExtrudeGeometry(wingS, { depth: 2.1, bevelEnabled: false, curveSegments: 6 }); wing.translate(0, 0, -1.05); wing.rotateY(-Math.PI / 2);
  const pod = () => new THREE.CapsuleGeometry(0.28, 0.8, 4, 10);
  const paint = merge([[body], [wing, M(0, 1.58, -1.95)], [pod(), M(-1.0, 0.6, 0.07, Math.PI / 2)], [pod(), M(1.0, 0.6, 0.07, Math.PI / 2)],
    [new THREE.SphereGeometry(0.48, 18, 12), M(0, 2.0, -0.42)]]);
  const arm = (x) => {
    const a = new THREE.Vector3(x * 0.4, 1.62, -0.45), b = new THREE.Vector3(x * 0.24, 1.32, 0.38), d = b.clone().sub(a), l = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), c = a.clone().add(b).multiplyScalar(0.5);
    return [new THREE.CapsuleGeometry(0.11, l - 0.1, 3, 8), new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1)), 0x2f3542];
  };
  const dark = merge([[roundBox(1.9, 0.18, 4.6, 0.08), M(0, 0.36, 0.35), 0x1c2027],
    [new THREE.CapsuleGeometry(0.16, 1.7, 3, 10), M(0, 0.48, 2.72, 0, 0, Math.PI / 2), 0x2b3038],
    [new THREE.CapsuleGeometry(0.16, 1.9, 3, 10), M(0, 0.52, -2.1, 0, 0, Math.PI / 2), 0x2b3038],
    [roundBox(1.0, 0.9, 0.32, 0.12), M(0, 1.15, -0.98, -0.25), 0x15181d],
    [roundBox(1.2, 0.45, 0.5, 0.1), M(0, 0.78, -1.88), 0x2a2e36],
    [roundBox(0.08, 0.5, 0.22, 0.03), M(-0.6, 1.33, -1.92), 0x22262d], [roundBox(0.08, 0.5, 0.22, 0.03), M(0.6, 1.33, -1.92), 0x22262d],
    [new THREE.TorusGeometry(0.26, 0.05, 6, 18), M(0, 1.32, 0.42, -0.55), 0x111214],
    [new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), M(0, 1.15, 0.6, 1.0), 0x111214],
    [new THREE.CapsuleGeometry(0.36, 0.4, 4, 10), M(0, 1.4, -0.55, -0.22), 0x2f3542], arm(-1), arm(1)]);
  const glow = merge([[roundBox(1.0, 0.12, 0.06, 0.03), M(0, 0.86, -2.14), 0x46ffb0],
    [new THREE.CircleGeometry(0.13, 14), M(-0.5, 0.62, 2.62), 0xfff4d0], [new THREE.CircleGeometry(0.13, 14), M(0.5, 0.62, 2.62), 0xfff4d0]]);
  const visor = new THREE.SphereGeometry(0.5, 16, 8, Math.PI / 2 - 0.95, 1.9, 1.15, 0.62); visor.translate(0, 2.0, -0.42);
  const wheel = (R, hw) => {
    const pr = [[0.3, -hw], [R - 0.08, -hw], [R - 0.02, -hw + 0.05], [R, -hw + 0.14], [R, hw - 0.14], [R - 0.02, hw - 0.05], [R - 0.08, hw], [0.3, hw]].map(p => new THREE.Vector2(p[0], p[1]));
    const parts = [[new THREE.LatheGeometry(pr, 22), null, 0x1a1a1c], [new THREE.CylinderGeometry(0.31, 0.31, hw * 2 - 0.08, 14), null, 0x9aa2ae],
      [new THREE.CylinderGeometry(0.11, 0.11, hw * 2 + 0.02, 8), null, 0x4a5058]];
    for (let k = 0; k < 3; k++) for (const y of [-hw + 0.05, hw - 0.05]) parts.push([new THREE.BoxGeometry(0.58, 0.05, 0.07), M(0, y, 0, 0, k * Math.PI / 3), 0xd0d6de]);
    const g = merge(parts); g.rotateZ(Math.PI / 2); return g;
  };
  const flame = new THREE.ConeGeometry(0.3, 1.4, 10, 1, true); flame.rotateX(-Math.PI / 2); flame.translate(0, 0, -0.7);
  const blob = new THREE.PlaneGeometry(1, 1); blob.rotateX(-Math.PI / 2);
  KG = { paint, dark, glow, visor, wheelF: wheel(0.5, 0.25), wheelR: wheel(0.56, 0.32), flame, blob };
  for (const g of Object.values(KG)) keep(g);
  MATS.dark = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.15 }));
  MATS.wheel = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }));
  MATS.glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true }));
  MATS.visor = keep(new THREE.MeshStandardMaterial({ color: 0x0d1118, roughness: 0.12, metalness: 0.9 }));
  MATS.flame = keep(new THREE.MeshBasicMaterial({ color: 0x6fe0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  MATS.blob = keep(new THREE.MeshBasicMaterial({ map: texBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  MATS.pool = keep(new THREE.MeshBasicMaterial({ map: texGlow(), color: 0xffe2a8, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  return KG;
}
function paintMat(c) { return PAINT[c] || (PAINT[c] = keep(new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.35 }))); }

let BG = null;
function boatGeo() {
  if (BG) return BG;
  kartGeo();
  const sh = new THREE.Shape();
  sh.moveTo(-1.0, -2.1); sh.lineTo(1.0, -2.1); sh.lineTo(1.05, 0.7); sh.quadraticCurveTo(0.95, 2.2, 0, 3.0); sh.quadraticCurveTo(-0.95, 2.2, -1.05, 0.7); sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 0.95, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3, curveSegments: 10 });
  hull.rotateX(Math.PI / 2); hull.translate(0, 0.5, 0);
  const hp = hull.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y < 0) hp.setX(i, hp.getX(i) * (0.55 + (y + 0.6) * 0.75)); }
  hull.computeVertexNormals();
  const deck = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false, curveSegments: 10 }); deck.rotateX(Math.PI / 2); deck.scale(0.88, 1, 0.9); deck.translate(0, 0.66, 0.05);
  const paint = merge([[hull], [new THREE.SphereGeometry(0.42, 18, 12), M(0, 1.72, -0.55)]]);
  const dark = merge([[deck, null, 0xf2efe6], [roundBox(1.1, 0.5, 0.5, 0.12), M(0, 0.9, -0.9), 0x1d2128],
    [new THREE.CapsuleGeometry(0.32, 0.35, 4, 10), M(0, 1.22, -0.6, -0.2), 0x2f3542],
    [roundBox(0.5, 0.9, 0.5, 0.12), M(0, 0.55, -2.25), 0x2a2e36], [roundBox(0.6, 0.5, 0.7, 0.15), M(0, 1.05, -2.25), 0x15181d],
    [new THREE.TorusGeometry(0.22, 0.05, 6, 16), M(0, 1.15, 0.05, -0.6), 0x111214]]);
  const glass = merge([[roundBox(1.3, 0.45, 0.06, 0.05), M(0, 1.0, 0.45, -0.5), 0x9fd8ff]]);
  const glow = merge([[roundBox(0.9, 0.1, 0.05, 0.03), M(0, 0.6, -2.13), 0x46ffb0], [new THREE.CircleGeometry(0.1, 12), M(-0.4, 0.62, 2.55, 0, 0.5), 0xfff4d0], [new THREE.CircleGeometry(0.1, 12), M(0.4, 0.62, 2.55, 0, -0.5), 0xfff4d0]]);
  const visor = new THREE.SphereGeometry(0.43, 16, 8, Math.PI / 2 - 0.95, 1.9, 1.15, 0.62); visor.translate(0, 1.72, -0.55);
  const wake = new THREE.PlaneGeometry(1, 1); wake.rotateX(-Math.PI / 2); wake.translate(0, 0, -0.5);
  BG = { paint, dark, glass, glow, visor, wake };
  for (const g of Object.values(BG)) keep(g);
  MATS.glass = keep(new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.55, shininess: 100 }));
  MATS.wake = keep(new THREE.MeshBasicMaterial({ map: texGlow(), color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  return BG;
}
function kartMesh(color) {
  const G = boatGeo(), K = KG, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(new THREE.Mesh(G.paint, paintMat(color)), new THREE.Mesh(G.dark, MATS.dark), new THREE.Mesh(G.glow, MATS.glow), new THREE.Mesh(G.visor, MATS.visor), new THREE.Mesh(G.glass, MATS.glass));
  const wake = new THREE.Mesh(G.wake, MATS.wake); wake.position.set(0, 0.06, -2.0); g.add(wake);
  const flame = new THREE.Mesh(K.flame, MATS.flame); flame.position.set(0, 0.3, -2.5); flame.visible = false; g.add(flame);
  g.userData = { body, wheels: [], front: [], flame, wake, spin: 0, steer: 0 };
  return g;
}

function newKart(n, color, human, name) {
  const m = kartMesh(color); scene.add(m);
  const row = Math.floor(n / 2), col = n % 2 ? 1 : -1;
  const i0 = (N - 8 - row * 9) % N;
  const pos = track.S[i0].clone().addScaledVector(track.NL[i0], col * W * 0.45);
  return { m, pos, head: Math.atan2(track.D[i0].x, track.D[i0].z), speed: 0, idx: i0, dist: i0 - N, lap: -1, done: false, time: 0,
    boost: 0, slow: 0, item: null, human, name, color, ai: { off: (Math.random() - 0.5) * W * 0.9, skill: 0.88 + Math.random() * 0.06 } };
}

const MAXS = 40;
function progress(k) { return k.dist; }

function stepKart(k, inp, dt) {
  if (k.done) { inp = { steer: 0, acc: 0.4, brake: 0 }; }
  const lat = lateral(k);
  let max = MAXS * (Math.abs(lat) > W + 0.5 ? 0.55 : 1);
  if (k.boost > 0) { max *= 1.45; k.boost -= dt; }
  if (k.slow > 0) { max *= 0.45; k.slow -= dt; }
  if (inp.acc) k.speed += (k.boost > 0 ? 60 : 26) * inp.acc * dt;
  if (inp.brake) k.speed -= 45 * dt;
  if (!inp.acc && !inp.brake) k.speed -= Math.sign(k.speed) * 10 * dt;
  if (k.speed > max) k.speed -= Math.min(k.speed - max, 40 * dt);
  k.speed = Math.max(-12, k.speed);
  const grip = Math.min(1, Math.abs(k.speed) / 14);
  k.head -= inp.steer * 2.1 * grip * dt * Math.sign(k.speed || 1);
  k.pos.x += Math.sin(k.head) * k.speed * dt;
  k.pos.z += Math.cos(k.head) * k.speed * dt;
  // muro invisibile lontano dalla strada
  const lat2 = lateral(k);
  if (Math.abs(lat2) > W + 14) { k.pos.addScaledVector(track.NL[k.idx], -Math.sign(lat2) * (Math.abs(lat2) - W - 14)); k.speed *= 0.9; }
  // posizione lungo la pista
  let best = k.idx, bd = 1e9;
  for (let j = -15; j <= 35; j++) { const ii = (k.idx + j + N) % N, d = track.S[ii].distanceToSquared(k.pos); if (d < bd) { bd = d; best = ii; } }
  let delta = best - k.idx; if (delta > N / 2) delta -= N; if (delta < -N / 2) delta += N;
  k.dist += delta; k.idx = best;
  k.lap = Math.floor(k.dist / N);
  if (k.dist >= laps() * N && !k.done) { k.done = true; k.time = raceT; finishOrder.push(k); }
  // piazzole turbo
  for (const p of pads) if (Math.abs(((k.idx - p.i + N) % N)) < 6 && Math.abs(lateral(k) - p.side) < 3) k.boost = Math.max(k.boost, 1.1);
  // scatole bonus
  for (const b of pickups) if (b.away <= 0 && b.m.position.distanceToSquared(k.pos) < 6) {
    b.away = 4; b.m.visible = false; if (!k.item) k.item = Math.random() < 0.6 ? 'turbo' : 'onda';
  }
  if (inp.use && k.item) useItem(k);
  k.m.position.copy(k.pos); k.m.rotation.y = k.head;
  // ruote che girano e sterzano, scocca che si inclina in curva, fiamma del turbo
  const u = k.m.userData;
  u.spin += k.speed * dt / 0.53; for (const w of u.wheels) w.rotation.x = u.spin;
  u.steer += ((inp.steer || 0) - u.steer) * Math.min(1, dt * 10);
  for (const f of u.front) f.rotation.y = -u.steer * 0.42;
  const sp = Math.min(1, Math.abs(k.speed) / MAXS), tt = performance.now() / 1000;
  u.body.rotation.z = u.steer * sp * 0.18 + Math.sin(tt * 1.7 + k.idx) * 0.03;
  u.body.rotation.x = -sp * 0.1 + Math.sin(tt * 2.3 + k.idx) * 0.02;
  u.body.position.y = Math.sin(tt * 2 + k.idx * 0.3) * 0.08;
  u.wake.scale.set(2.2 + sp * 2.5, 1, 1 + sp * 9); u.wake.material.opacity = 0.55;
  u.flame.visible = k.boost > 0;
  if (k.boost > 0) u.flame.scale.set(1, 1, 0.7 + Math.random() * 0.6);
}

function lateral(k) { const s = track.S[k.idx], n = track.NL[k.idx]; return (k.pos.x - s.x) * n.x + (k.pos.z - s.z) * n.z; }
function laps() { return [3, 5][opt.laps]; }

function useItem(k) {
  if (k.item === 'turbo') k.boost = 1.8;
  else for (const o of karts) if (o !== k && o.pos.distanceTo(k.pos) < 30) o.slow = 1.3;
  k.item = null;
}

function aiInput(k) {
  const t = track.S[(k.idx + 20) % N].clone().addScaledVector(track.NL[(k.idx + 20) % N], k.ai.off);
  const want = Math.atan2(t.x - k.pos.x, t.z - k.pos.z);
  let d = want - k.head; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const lead = Math.max(...karts.map(progress));
  const skill = [0.78, 0.9, 0.98][opt.cpu] * k.ai.skill / 0.91 + (progress(k) < lead - 120 ? 0.08 : 0);
  if (Math.random() < 0.003) k.ai.off = (Math.random() - 0.5) * W * 0.9;
  return { steer: Math.max(-1, Math.min(1, -d * 2.2)), acc: k.speed < MAXS * skill ? 1 : 0, brake: 0, use: k.item && Math.random() < 0.01 };
}

function collide() {
  for (let a = 0; a < karts.length; a++) for (let b = a + 1; b < karts.length; b++) {
    const A = karts[a], B = karts[b], dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z, d2 = dx * dx + dz * dz;
    if (d2 < 7 && d2 > 0.0001) { const d = Math.sqrt(d2), push = (2.65 - d) / 2; A.pos.x -= dx / d * push; A.pos.z -= dz / d * push; B.pos.x += dx / d * push; B.pos.z += dz / d * push; A.speed *= 0.98; B.speed *= 0.98; }
  }
}

// ------------------------------------------------------------------ gara
function startRace() {
  track = buildTrack(TRACKS[opt.track]);
  karts = []; humans = []; finishOrder = [];
  const nh = Math.max(1, Math.min(4, P.count()));
  const total = Math.max(6, nh + 2);
  for (let n = 0; n < total; n++) {
    const human = n < nh;
    const k = newKart(total - 1 - n, COLORS[n % COLORS.length], human, human ? (P.name(n) || T.you + (n + 1)) : T.cpuName + ' ' + (n - nh + 1));
    k.pad = human ? n : -1;
    karts.push(k); if (human) humans.push(k);
  }
  cams = humans.map(() => new THREE.PerspectiveCamera(66, 1, 0.5, 600));
  layoutHud();
  document.getElementById('menu').style.display = 'none';
  document.getElementById('res').style.display = 'none';
  raceT = 0; countdown = 3.5; state = 'race';
  for (const k of karts) { k.m.position.copy(k.pos); k.m.rotation.y = k.head; }
}

function viewports() {
  const w = window.innerWidth, h = window.innerHeight, n = humans.length;
  if (n === 1) return [[0, 0, w, h]];
  if (n === 2) return [[0, 0, w / 2, h], [w / 2, 0, w / 2, h]];
  return [[0, h / 2, w / 2, h / 2], [w / 2, h / 2, w / 2, h / 2], [0, 0, w / 2, h / 2], [w / 2, 0, w / 2, h / 2]].slice(0, n);
}

let hudEls = [];
function layoutHud() {
  const hud = document.getElementById('hud'); hud.innerHTML = ''; hudEls = [];
  const vps = viewports(), h = window.innerHeight;
  vps.forEach((v, i) => {
    const d = document.createElement('div'); d.className = 'vp';
    d.style.left = v[0] + 'px'; d.style.top = (h - v[1] - v[3]) + 'px'; d.style.width = v[2] + 'px'; d.style.height = v[3] + 'px';
    d.innerHTML = '<div class="pos"></div><div class="lap"></div><div class="item"></div><div class="bat"><i></i></div><div class="msg"></div>';
    hud.appendChild(d);
    hudEls.push({ pos: d.querySelector('.pos'), lap: d.querySelector('.lap'), item: d.querySelector('.item'), bat: d.querySelector('.bat i'), msg: d.querySelector('.msg'), last: '' });
  });
}

function ranking() { return karts.slice().sort((a, b) => (b.done - a.done) || (a.done ? a.time - b.time : progress(b) - progress(a))); }

function updateHud() {
  const r = ranking();
  humans.forEach((k, i) => {
    const e = hudEls[i]; if (!e) return;
    const pos = r.indexOf(k) + 1;
    const msg = countdown > 0 ? (countdown > 0.5 ? String(Math.ceil(countdown - 0.5)) : T.go) : (k.done ? T.finish : '');
    const key = pos + '|' + Math.max(1, Math.min(k.lap + 1, laps())) + '|' + k.item + '|' + msg + '|' + Math.round(k.speed / 4);
    if (key === e.last) return; e.last = key;
    e.pos.innerHTML = pos + '<small>/' + karts.length + '</small>';
    e.lap.innerHTML = T.lap + ' ' + Math.max(1, Math.min(k.lap + 1, laps())) + '/' + laps() + '<br>' + Math.round(Math.abs(k.speed) * 3.2) + ' km/h';
    e.item.textContent = k.item ? (k.item === 'turbo' ? '⚡ ' + T.turbo : '◎ ' + T.onda) : T.none;
    e.bat.style.width = Math.round(100 * Math.max(0.1, 1 - Math.max(0, k.dist) / (laps() * N) * 0.7)) + '%';
    e.msg.textContent = msg;
  });
}

function endRace() {
  state = 'results';
  const r = ranking();
  let h = '<h2>' + T.res + '</h2>';
  r.forEach((k, i) => { h += '<div class="r"><span style="color:#' + k.color.toString(16).padStart(6, '0') + '">' + (i + 1) + '. ' + esc(k.name) + '</span><b>' + (k.done ? k.time.toFixed(1) + ' s' : '—') + '</b></div>'; });
  const res = document.getElementById('res'); res.innerHTML = h + '<div class="hint">' + T.again + '</div>'; res.style.display = 'flex';
  log('gara finita, pista ' + opt.track + ', vince ' + r[0].name);
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function log(m) { try { if (host && host.log) host.log(m); } catch (e) {} }

// ------------------------------------------------------------------ menu
function drawMenu() {
  const rows = [[T.track, T.tracks[opt.track]], [T.laps, laps()], [T.cpu, [T.easy, T.normal, T.hard][opt.cpu]]];
  let h = '<h1>' + T.title + '</h1><div class="sub">' + T.sub + '</div>';
  rows.forEach((r, i) => { h += '<div class="row' + (menuRow === i ? ' sel' : '') + '">' + r[0] + '<span class="v">◀ ' + esc(r[1]) + ' ▶</span></div>'; });
  h += '<div class="row' + (menuRow === 3 ? ' sel' : '') + '"><b>' + T.start + '</b></div><div class="hint">' + T.hint + '</div><div class="hint">' + T.ctrl + '</div>';
  const m = document.getElementById('menu'); m.innerHTML = h; m.style.display = 'flex';
}

function showMenu() {
  state = 'menu';
  track = buildTrack(TRACKS[opt.track]);
  karts = []; humans = [];
  document.getElementById('hud').innerHTML = '';
  document.getElementById('res').style.display = 'none';
  menuCam = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 900);
  drawMenu();
}

function menuInput() {
  for (let i = 0; i < Math.max(1, P.count()); i++) {
    if (P.hit(i, P.UP)) { menuRow = (menuRow + 3) % 4; drawMenu(); }
    if (P.hit(i, P.DOWN)) { menuRow = (menuRow + 1) % 4; drawMenu(); }
    const d = P.hit(i, P.RIGHT) ? 1 : P.hit(i, P.LEFT) ? -1 : 0;
    if (d) {
      if (menuRow === 0) { opt.track = (opt.track + d + TRACKS.length) % TRACKS.length; showMenu(); }
      if (menuRow === 1) opt.laps = 1 - opt.laps;
      if (menuRow === 2) opt.cpu = (opt.cpu + d + 3) % 3;
      drawMenu();
    }
    if (P.hit(i, P.A)) { startRace(); return; }
  }
}

// ------------------------------------------------------------------ ciclo
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  P.poll();
  let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
  if (b && state === 'menu') { holdB += dt; if (holdB > 2) P.exit(); } else holdB = 0;

  const w = window.innerWidth, h = window.innerHeight;
  renderer.setScissorTest(false); renderer.clear();
  const tt = now / 1000;
  for (const p of pickups) { p.m.rotation.y += dt * 1.5; p.m.rotation.x += dt * 0.6; p.m.position.y = 1.7 + Math.sin(tt * 2.2 + p.i * 0.1 + p.s * 3) * 0.25; if (p.away > 0 && (p.away -= dt) <= 0) p.m.visible = true; }
  TEX.pad.offset.y = (TEX.pad.offset.y - dt * 1.6) % 1;
  if (track.water) { const m = track.water.material.map; m.offset.x = (m.offset.x + dt * 0.012) % 1; m.offset.y = (m.offset.y + dt * 0.006) % 1; }

  if (state === 'menu') {
    menuInput();
    const t = now / 1000 * 0.08, c = track.S[Math.floor((t % 1) * N)];
    menuCam.position.set(c.x + Math.cos(t * 5) * 90, 55, c.z + Math.sin(t * 5) * 90); menuCam.lookAt(c);
    track.sky.position.copy(menuCam.position);
    renderer.setViewport(0, 0, w, h); renderer.render(scene, menuCam);
  } else {
    if (state === 'race') {
      if (countdown > 0) countdown -= dt; else raceT += dt;
      for (const k of karts) {
        let inp = { steer: 0, acc: 0, brake: 0, use: false };
        if (countdown <= 0) {
          if (k.human) {
            const s = P.stick(k.pad, 0);
            inp = { steer: s.x, acc: P.down(k.pad, P.A) || P.value(k.pad, P.RT) > 0.3 ? 1 : 0, brake: P.down(k.pad, P.B) || P.value(k.pad, P.LT) > 0.3,
              use: P.hit(k.pad, P.X) || P.hit(k.pad, P.RB) };
            if (P.hit(k.pad, P.START)) { showMenu(); requestAnimationFrame(frame); return; }
          } else inp = aiInput(k);
        }
        stepKart(k, inp, dt);
      }
      collide();
      if (humans.every(k => k.done) || (finishOrder.length && raceT > finishOrder[0].time + 25)) endRace();
    } else if (state === 'results' && P.anyHit(P.A) >= 0) { showMenu(); requestAnimationFrame(frame); return; }

    renderer.setScissorTest(true);
    viewports().forEach((v, i) => {
      const k = humans[i], cam = cams[i];
      cam.aspect = v[2] / v[3];
      cam.fov += (66 + Math.min(1, Math.abs(k.speed) / MAXS) * 8 + (k.boost > 0 ? 5 : 0) - cam.fov) * Math.min(1, dt * 4);
      cam.updateProjectionMatrix();
      const back = new THREE.Vector3(-Math.sin(k.head) * 8, 3.6, -Math.cos(k.head) * 8);
      cam.position.lerp(k.pos.clone().add(back), Math.min(1, dt * 8));
      cam.lookAt(k.pos.x + Math.sin(k.head) * 6, 1.4, k.pos.z + Math.cos(k.head) * 6);
      renderer.setViewport(v[0], v[1], v[2], v[3]); renderer.setScissor(v[0], v[1], v[2], v[3]);
      track.sky.position.copy(cam.position);
      renderer.render(scene, cam);
    });
    updateHud();
  }

  frames++; fpsT += dt;
  if (fpsT > 5) {
    const fps = frames / fpsT;
    try { if (host && host.value) host.value('fps', fps.toFixed(0)); } catch (e) {}
    // se la grafica non regge (meno di 24 fps in gara) si abbassa un po' la risoluzione, mai sotto metà
    if (state === 'race' && countdown <= 0 && fps < 24 && SCALE > 0.5) {
      SCALE = Math.max(0.5, SCALE - 0.1); renderer.setPixelRatio(SCALE); renderer.setSize(window.innerWidth, window.innerHeight);
      log('qualità: ' + fps.toFixed(0) + ' fps con ' + humans.length + ' giocatori, risoluzione al ' + Math.round(SCALE * 100) + '%');
    }
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); if (state !== 'menu') layoutHud(); });
P.poll();
{ const q = +new URLSearchParams(location.search).get('pista'); if (q > 0 && q < TRACKS.length) opt.track = q; } // per le prove
showMenu();
requestAnimationFrame(frame);
