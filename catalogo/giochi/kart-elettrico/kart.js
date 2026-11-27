// Kart elettrico - MG4 Games. Gara arcade 3D low-poly, 1-4 giocatori a schermo diviso più avversari del computer.
// Grafica fatta solo di forme semplici (nessun modello esterno). three.js r160 (MIT).
import * as THREE from './three.module.min.js';

const P = window.MG4Pad;
const host = window.MG4Host || null;
const L = window.MG4Lang ? MG4Lang.code : 'it';
const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
  it: { title: 'Kart <span>elettrico</span>', sub: 'Gara elettrica arcade · da 1 a 4 giocatori', track: 'Pista', laps: 'Giri', cpu: 'Avversari', start: 'Inizia',
        easy: 'Facili', normal: 'Normali', hard: 'Veloci', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
        ctrl: 'A accelera · B frena · levetta sterza · X usa il bonus · Start torna al menu', lap: 'Giro', go: 'VIA!', finish: 'ARRIVO!',
        res: 'Classifica', again: 'A: menu', turbo: 'TURBO', onda: 'ONDA', none: '—', cpuName: 'CPU', you: 'G', tracks: ['Colline verdi', 'Costa al tramonto', 'Città di notte'] },
  en: { title: 'Electric <span>kart</span>', sub: 'Arcade electric racing · 1 to 4 players', track: 'Track', laps: 'Laps', cpu: 'Opponents', start: 'Start',
        easy: 'Easy', normal: 'Normal', hard: 'Fast', hint: 'D-pad: choose · A: start · hold B to exit',
        ctrl: 'A accelerate · B brake · stick steer · X use bonus · Start back to menu', lap: 'Lap', go: 'GO!', finish: 'FINISH!',
        res: 'Results', again: 'A: menu', turbo: 'TURBO', onda: 'WAVE', none: '—', cpuName: 'CPU', you: 'P', tracks: ['Green hills', 'Sunset coast', 'Night city'] },
  es: { title: 'Kart <span>eléctrico</span>', sub: 'Carreras eléctricas arcade · de 1 a 4 jugadores', track: 'Circuito', laps: 'Vueltas', cpu: 'Rivales', start: 'Empezar',
        easy: 'Fáciles', normal: 'Normales', hard: 'Rápidos', hint: 'Cruceta: elegir · A: empezar · mantén B para salir',
        ctrl: 'A acelera · B frena · palanca gira · X usa el bonus · Start vuelve al menú', lap: 'Vuelta', go: '¡YA!', finish: '¡META!',
        res: 'Clasificación', again: 'A: menú', turbo: 'TURBO', onda: 'ONDA', none: '—', cpuName: 'CPU', you: 'J', tracks: ['Colinas verdes', 'Costa al atardecer', 'Ciudad de noche'] },
  de: { title: 'Elektro-<span>Kart</span>', sub: 'Elektrisches Arcade-Rennen · 1 bis 4 Spieler', track: 'Strecke', laps: 'Runden', cpu: 'Gegner', start: 'Start',
        easy: 'Leicht', normal: 'Normal', hard: 'Schnell', hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden',
        ctrl: 'A Gas · B Bremse · Stick lenken · X Bonus nutzen · Start zurück zum Menü', lap: 'Runde', go: 'LOS!', finish: 'ZIEL!',
        res: 'Ergebnis', again: 'A: Menü', turbo: 'TURBO', onda: 'WELLE', none: '—', cpuName: 'CPU', you: 'S', tracks: ['Grüne Hügel', 'Küste bei Sonnenuntergang', 'Stadt bei Nacht'] },
  fr: { title: 'Kart <span>électrique</span>', sub: 'Course électrique arcade · de 1 à 4 joueurs', track: 'Circuit', laps: 'Tours', cpu: 'Adversaires', start: 'Commencer',
        easy: 'Faciles', normal: 'Normaux', hard: 'Rapides', hint: 'Croix : choisir · A : commencer · maintenez B pour quitter',
        ctrl: 'A accélère · B freine · stick : diriger · X : bonus · Start : menu', lap: 'Tour', go: 'PARTEZ !', finish: 'ARRIVÉE !',
        res: 'Classement', again: 'A : menu', turbo: 'TURBO', onda: 'ONDE', none: '—', cpuName: 'CPU', you: 'J', tracks: ['Collines vertes', 'Côte au couchant', 'Ville de nuit'] },
  pl: { title: 'Elektryczny <span>gokart</span>', sub: 'Elektryczne wyścigi arcade · od 1 do 4 graczy', track: 'Tor', laps: 'Okrążenia', cpu: 'Rywale', start: 'Start',
        easy: 'Łatwi', normal: 'Normalni', hard: 'Szybcy', hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść',
        ctrl: 'A gaz · B hamulec · gałka skręt · X bonus · Start menu', lap: 'Okrążenie', go: 'START!', finish: 'META!',
        res: 'Wyniki', again: 'A: menu', turbo: 'TURBO', onda: 'FALA', none: '—', cpuName: 'CPU', you: 'G', tracks: ['Zielone wzgórza', 'Wybrzeże o zachodzie', 'Miasto nocą'] },
  tr: { title: 'Elektrikli <span>kart</span>', sub: 'Elektrikli arcade yarış · 1-4 oyuncu', track: 'Pist', laps: 'Tur', cpu: 'Rakipler', start: 'Başla',
        easy: 'Kolay', normal: 'Normal', hard: 'Hızlı', hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut',
        ctrl: 'A gaz · B fren · çubuk direksiyon · X bonus · Start menüye dön', lap: 'Tur', go: 'BAŞLA!', finish: 'BİTİŞ!',
        res: 'Sıralama', again: 'A: menü', turbo: 'TURBO', onda: 'DALGA', none: '—', cpuName: 'CPU', you: 'O', tracks: ['Yeşil tepeler', 'Gün batımında sahil', 'Gece şehri'] },
  pt: { title: 'Kart <span>elétrico</span>', sub: 'Corrida elétrica arcade · de 1 a 4 jogadores', track: 'Pista', laps: 'Voltas', cpu: 'Adversários', start: 'Começar',
        easy: 'Fáceis', normal: 'Normais', hard: 'Rápidos', hint: 'Cruzeta: escolher · A: começar · mantém B para sair',
        ctrl: 'A acelera · B trava · manípulo vira · X usa o bónus · Start volta ao menu', lap: 'Volta', go: 'JÁ!', finish: 'META!',
        res: 'Classificação', again: 'A: menu', turbo: 'TURBO', onda: 'ONDA', none: '—', cpuName: 'CPU', you: 'J', tracks: ['Colinas verdes', 'Costa ao pôr do sol', 'Cidade à noite'] }
});

// ------------------------------------------------------------------ piste
const TRACKS = [
  { sky: 0x8fd3ff, ground: 0x5cae4f, fog: 0xbfe6ff,
    pts: [[0, 0], [60, -10], [110, 20], [130, 80], [100, 130], [40, 140], [10, 110], [-30, 130], [-90, 110], [-110, 60], [-80, 20], [-40, 30]] },
  { sky: 0xffa76b, ground: 0xd8c07a, fog: 0xffc995,
    pts: [[0, 0], [80, 0], [140, 30], [150, 90], [110, 110], [70, 80], [30, 100], [40, 160], [-20, 190], [-90, 160], [-110, 90], [-70, 50], [-90, 10], [-50, -20]] },
  { sky: 0x101830, ground: 0x2b2f3a, fog: 0x1a2240, night: true,
    pts: [[0, 0], [90, 0], [100, 60], [40, 70], [40, 130], [110, 140], [110, 200], [-40, 200], [-50, 120], [-100, 110], [-100, 30], [-40, 20]] }
];
const W = 9;          // metà larghezza della strada
const N = 900;        // campioni lungo la pista

// ------------------------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
const SCALE = Math.min(1, (window.devicePixelRatio || 1) * 0.8);
renderer.setPixelRatio(SCALE);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.autoClear = false;
document.body.prepend(renderer.domElement);

let scene, track = null, karts = [], humans = [], cams = [], pickups = [], pads = [], state = 'menu', menuRow = 0;
const opt = { track: 0, laps: 0, cpu: 1 };
let raceT = 0, countdown = 0, holdB = 0, menuCam, frames = 0, fpsT = 0, finishOrder = [];
const COLORS = [0x35e07a, 0x3d8bff, 0xffb000, 0xff4fa3, 0xb06cff, 0xff5a3c, 0x26d4d4, 0xf2f2f2];

function mat(c, e) { return new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 }); }

function buildTrack(def) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(def.sky);
  scene.fog = new THREE.Fog(def.fog, 60, def.night ? 220 : 320);
  scene.add(new THREE.HemisphereLight(def.night ? 0x6070a0 : 0xffffff, def.ground, def.night ? 0.9 : 1.1));
  const sun = new THREE.DirectionalLight(def.night ? 0x8899ff : 0xffffff, def.night ? 0.5 : 1.2);
  sun.position.set(80, 120, 40); scene.add(sun);

  const pts = def.pts.map(p => new THREE.Vector3(p[0] * 1.6, 0, p[1] * 1.6));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const S = [], D = [], NL = [];
  for (let i = 0; i < N; i++) {
    const u = i / N;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    t.y = 0; t.normalize();
    S.push(p); D.push(t); NL.push(new THREE.Vector3(-t.z, 0, t.x));
  }

  // terreno
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), mat(def.ground));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);

  // strada e cordoli
  function ribbon(inner, outer, y, colorFn) {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N, p = S[k], n = NL[k];
      for (const w of [inner, outer]) { pos.push(p.x + n.x * w, y, p.z + n.z * w); const c = colorFn(i); col.push(c.r, c.g, c.b); }
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    scene.add(m);
  }
  const road = new THREE.Color(def.night ? 0x3a3f4d : 0x4a4f58), roadB = new THREE.Color(def.night ? 0x353a47 : 0x454a52);
  const red = new THREE.Color(0xe23b3b), white = new THREE.Color(0xf4f4f4);
  ribbon(-W, W, 0.02, i => (Math.floor(i / 12) % 2 ? road : roadB));
  ribbon(W, W + 1.4, 0.05, i => (Math.floor(i / 6) % 2 ? red : white));
  ribbon(-W - 1.4, -W, 0.05, i => (Math.floor(i / 6) % 2 ? red : white));

  // traguardo con arco
  const line = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 2.2), mat(0xffffff, 0x333333));
  line.rotation.x = -Math.PI / 2; line.position.copy(S[0]).setY(0.06); line.rotation.z = -Math.atan2(D[0].x, D[0].z); scene.add(line);
  const arch = new THREE.Group();
  const poleG = new THREE.BoxGeometry(0.8, 8, 0.8), poleM = mat(0x222831);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(poleG, poleM); p.position.set(s * (W + 2), 4, 0); arch.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + 5, 1.6, 1), mat(0x35e07a, 0x1a7a40)); beam.position.y = 8.3; arch.add(beam);
  arch.position.copy(S[0]); arch.rotation.y = Math.atan2(D[0].x, D[0].z); scene.add(arch);

  // alberi o palazzi (fuori dalla strada)
  const deco = [], rnd = mulberry(7 + TRACKS.indexOf(def));
  for (let tries = 0; deco.length < 170 && tries < 4000; tries++) {
    const i = Math.floor(rnd() * N), side = rnd() < 0.5 ? -1 : 1, dist = W + 6 + rnd() * 70;
    const p = S[i].clone().addScaledVector(NL[i], side * dist);
    let ok = true;
    for (let j = 0; j < N; j += 6) if (S[j].distanceToSquared(p) < (W + 5) * (W + 5)) { ok = false; break; }
    if (ok) deco.push(p);
  }
  const dummy = new THREE.Object3D();
  if (def.night) {
    const bG = new THREE.BoxGeometry(1, 1, 1), bM = mat(0x3b4466, 0x0b1030);
    const bld = new THREE.InstancedMesh(bG, bM, deco.length);
    deco.forEach((p, i) => { const h = 8 + rnd() * 30, w = 6 + rnd() * 8; dummy.position.set(p.x, h / 2, p.z); dummy.scale.set(w, h, w); dummy.updateMatrix(); bld.setMatrixAt(i, dummy.matrix); });
    scene.add(bld);
    const lampG = new THREE.SphereGeometry(0.5, 6, 4), lampM = new THREE.MeshBasicMaterial({ color: 0xffd36b });
    const lamps = new THREE.InstancedMesh(lampG, lampM, Math.floor(N / 30) * 2); let k = 0;
    for (let i = 0; i < N; i += 30) for (const s of [-1, 1]) { const p = S[i].clone().addScaledVector(NL[i], s * (W + 3)); dummy.position.set(p.x, 5, p.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lamps.setMatrixAt(k++, dummy.matrix); }
    scene.add(lamps);
  } else {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 2.4, 5), mat(0x7a5232), deco.length);
    const top = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 5, 6), mat(def.ground === 0x5cae4f ? 0x2f8a3c : 0x3d9a5a), deco.length);
    deco.forEach((p, i) => {
      const s = 0.7 + rnd() * 0.9;
      dummy.position.set(p.x, 1.2 * s, p.z); dummy.scale.set(s, s, s); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x, 4.6 * s, p.z); dummy.updateMatrix(); top.setMatrixAt(i, dummy.matrix);
    });
    scene.add(trunk, top);
  }

  // piazzole di ricarica (turbo) e scatole bonus
  pads = []; pickups = [];
  const padM = new THREE.MeshBasicMaterial({ color: 0x46c8ff }), padG = new THREE.PlaneGeometry(5, 7);
  for (const f of [0.22, 0.55, 0.8]) {
    const i = Math.floor(f * N), side = (f > 0.5 ? 1 : -1) * W * 0.45;
    const m = new THREE.Mesh(padG, padM); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(D[i].x, D[i].z);
    m.position.copy(S[i]).addScaledVector(NL[i], side).setY(0.07); scene.add(m);
    pads.push({ i, side });
  }
  const boxG = new THREE.BoxGeometry(2, 2, 2), boxM = new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x7a5a00, transparent: true, opacity: 0.85 });
  for (const f of [0.12, 0.4, 0.68]) {
    const i = Math.floor(f * N);
    for (const s of [-0.6, 0, 0.6]) {
      const m = new THREE.Mesh(boxG, boxM); m.position.copy(S[i]).addScaledVector(NL[i], s * W).setY(1.6); scene.add(m);
      pickups.push({ m, i, s, away: 0 });
    }
  }
  return { def, S, D, NL };
}

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ kart
function kartMesh(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 3.4), mat(color)); body.position.y = 0.75; g.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 1.0), mat(color)); nose.position.set(0, 0.6, 2.0); g.add(nose);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.5), mat(0x222222)); seat.position.set(0, 1.4, -0.9); g.add(seat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), mat(0xffffff)); head.position.set(0, 2.05, -0.5); g.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.3), mat(0x15202b)); visor.position.set(0, 2.05, -0.05); g.add(visor);
  const bat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.3), new THREE.MeshBasicMaterial({ color: 0x46ffb0 })); bat.position.set(0, 1.0, -1.75); g.add(bat);
  const wG = new THREE.CylinderGeometry(0.55, 0.55, 0.5, 10), wM = mat(0x1b1b1b);
  for (const [x, z] of [[-1.25, 1.2], [1.25, 1.2], [-1.25, -1.2], [1.25, -1.2]]) { const w = new THREE.Mesh(wG, wM); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); }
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
  cams = humans.map(() => new THREE.PerspectiveCamera(70, 1, 0.5, 600));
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
  for (const p of pickups) { p.m.rotation.y += dt * 1.5; p.m.rotation.x += dt; if (p.away > 0 && (p.away -= dt) <= 0) p.m.visible = true; }

  if (state === 'menu') {
    menuInput();
    const t = now / 1000 * 0.08, c = track.S[Math.floor((t % 1) * N)];
    menuCam.position.set(c.x + Math.cos(t * 5) * 90, 55, c.z + Math.sin(t * 5) * 90); menuCam.lookAt(c);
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
      cam.aspect = v[2] / v[3]; cam.updateProjectionMatrix();
      const back = new THREE.Vector3(-Math.sin(k.head) * 8, 3.6, -Math.cos(k.head) * 8);
      cam.position.lerp(k.pos.clone().add(back), Math.min(1, dt * 8));
      cam.lookAt(k.pos.x + Math.sin(k.head) * 6, 1.4, k.pos.z + Math.cos(k.head) * 6);
      renderer.setViewport(v[0], v[1], v[2], v[3]); renderer.setScissor(v[0], v[1], v[2], v[3]);
      renderer.render(scene, cam);
    });
    updateHud();
  }

  frames++; fpsT += dt;
  if (fpsT > 5) { try { if (host && host.value) host.value('fps', (frames / fpsT).toFixed(0)); } catch (e) {} frames = 0; fpsT = 0; }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); if (state !== 'menu') layoutHud(); });
P.poll();
showMenu();
requestAnimationFrame(frame);
