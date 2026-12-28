// Scia luminosa - MG4 Games (MIT). Moto di luce in un'arena: ognuno lascia una scia, chi la tocca è fuori.
// Da 1 a 2 giocatori (schermo diviso) più avversari del computer. Grafica fatta solo di codice. three.js r160 (MIT).
import * as THREE from './three.module.min.js';

const P = window.MG4Pad;
const host = window.MG4Host || null;
const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
  it: { title: 'Scia <span>luminosa</span>', sub: 'Moto di luce · da 1 a 2 giocatori più il computer', players: 'Giocatori', cpu: 'Avversari del computer',
        speed: 'Velocità', start: 'Inizia', normal: 'Normale', fast: 'Veloce', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
        ctrl: 'In gara: croce o levetta a sinistra e a destra per girare · A turbo · Start torna al menu', round: 'Round {n}', go: 'VIA!',
        wins: '{p} vince il round', draw: 'Nessuno vince il round', champ: '{p} vince la partita!', again: 'A: altra partita · B: menu',
        you: 'G{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: 'Vince chi arriva a {n} round' },
  en: { title: 'Light <span>trail</span>', sub: 'Light cycles · 1 to 2 players plus the computer', players: 'Players', cpu: 'Computer opponents',
        speed: 'Speed', start: 'Start', normal: 'Normal', fast: 'Fast', hint: 'D-pad: choose · A: start · hold B to exit',
        ctrl: 'In the race: D-pad or stick left and right to turn · A boost · Start back to menu', round: 'Round {n}', go: 'GO!',
        wins: '{p} wins the round', draw: 'Nobody wins the round', champ: '{p} wins the match!', again: 'A: play again · B: menu',
        you: 'P{n}', cpuName: 'CPU {n}', boost: 'Boost', firstTo: 'First to {n} rounds wins' },
  es: { title: 'Estela <span>de luz</span>', sub: 'Motos de luz · de 1 a 2 jugadores más el ordenador', players: 'Jugadores', cpu: 'Rivales del ordenador',
        speed: 'Velocidad', start: 'Empezar', normal: 'Normal', fast: 'Rápida', hint: 'Cruceta: elegir · A: empezar · mantén B para salir',
        ctrl: 'En carrera: cruceta o palanca a izquierda y derecha para girar · A turbo · Start vuelve al menú', round: 'Ronda {n}', go: '¡YA!',
        wins: '{p} gana la ronda', draw: 'Nadie gana la ronda', champ: '¡{p} gana la partida!', again: 'A: otra partida · B: menú',
        you: 'J{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: 'Gana quien llegue a {n} rondas' },
  de: { title: 'Licht<span>spur</span>', sub: 'Lichtmotorräder · 1 bis 2 Spieler plus Computer', players: 'Spieler', cpu: 'Computergegner',
        speed: 'Tempo', start: 'Start', normal: 'Normal', fast: 'Schnell', hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden',
        ctrl: 'Im Rennen: Steuerkreuz oder Stick nach links und rechts zum Abbiegen · A Turbo · Start zurück zum Menü', round: 'Runde {n}', go: 'LOS!',
        wins: '{p} gewinnt die Runde', draw: 'Niemand gewinnt die Runde', champ: '{p} gewinnt das Spiel!', again: 'A: noch ein Spiel · B: Menü',
        you: 'S{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: 'Wer zuerst {n} Runden hat, gewinnt' },
  fr: { title: 'Traînée <span>lumineuse</span>', sub: 'Motos de lumière · de 1 à 2 joueurs plus l’ordinateur', players: 'Joueurs', cpu: 'Adversaires de l’ordinateur',
        speed: 'Vitesse', start: 'Commencer', normal: 'Normale', fast: 'Rapide', hint: 'Croix : choisir · A : commencer · maintenez B pour quitter',
        ctrl: 'En course : croix ou stick à gauche et à droite pour tourner · A turbo · Start : menu', round: 'Manche {n}', go: 'PARTEZ !',
        wins: '{p} gagne la manche', draw: 'Personne ne gagne la manche', champ: '{p} gagne la partie !', again: 'A : rejouer · B : menu',
        you: 'J{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: 'Le premier à {n} manches gagne' },
  pl: { title: 'Świetlny <span>ślad</span>', sub: 'Świetlne motocykle · od 1 do 2 graczy plus komputer', players: 'Gracze', cpu: 'Przeciwnicy komputerowi',
        speed: 'Prędkość', start: 'Start', normal: 'Normalna', fast: 'Szybka', hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść',
        ctrl: 'W wyścigu: krzyżak lub gałka w lewo i w prawo, aby skręcić · A turbo · Start menu', round: 'Runda {n}', go: 'START!',
        wins: '{p} wygrywa rundę', draw: 'Nikt nie wygrywa rundy', champ: '{p} wygrywa mecz!', again: 'A: jeszcze raz · B: menu',
        you: 'G{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: 'Wygrywa, kto pierwszy zdobędzie {n} rundy' },
  tr: { title: 'Işık <span>izi</span>', sub: 'Işık motorları · 1-2 oyuncu ve bilgisayar', players: 'Oyuncular', cpu: 'Bilgisayar rakipleri',
        speed: 'Hız', start: 'Başla', normal: 'Normal', fast: 'Hızlı', hint: 'Yön tuşu: seç · A: başla · çıkmak için B’yi basılı tut',
        ctrl: 'Yarışta: dönmek için yön tuşu veya çubuk sola ve sağa · A turbo · Start menüye dön', round: '{n}. tur', go: 'BAŞLA!',
        wins: 'Turu {p} kazandı', draw: 'Turu kimse kazanmadı', champ: 'Maçı {p} kazandı!', again: 'A: yeniden oyna · B: menü',
        you: 'O{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: '{n} tura ilk ulaşan kazanır' },
  pt: { title: 'Rasto <span>de luz</span>', sub: 'Motas de luz · de 1 a 2 jogadores mais o computador', players: 'Jogadores', cpu: 'Adversários do computador',
        speed: 'Velocidade', start: 'Começar', normal: 'Normal', fast: 'Rápida', hint: 'Cruz: escolher · A: começar · mantém B para sair',
        ctrl: 'Na corrida: cruz ou alavanca para a esquerda e para a direita para virar · A turbo · Start volta ao menu', round: 'Ronda {n}', go: 'JÁ!',
        wins: '{p} ganha a ronda', draw: 'Ninguém ganha a ronda', champ: '{p} ganha o jogo!', again: 'A: jogar outra vez · B: menu',
        you: 'J{n}', cpuName: 'CPU {n}', boost: 'Turbo', firstTo: 'Ganha quem chegar primeiro a {n} rondas' }
});
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m));
function log(m) { try { if (host && host.log) host.log(m); } catch (e) {} }

// ------------------------------------------------------------------ regole
const SIZE = 120;            // arena da -SIZE a +SIZE
const CELL = 1;              // griglia delle scie
const GN = SIZE * 2 / CELL;
const WIN_ROUNDS = 3;
const BOOST_MAX = 1.5;       // secondi di turbo
// colori: giocatore 1 caldo e giocatore 2 verde come nella schermata Giocatori dell'app, poi il computer
const COLORS = [0xff7a3d, 0x34c77b];
const CPU_COLORS = [0x3df2ff, 0xff4fa3, 0xb06cff, 0xffd34a];
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // nord, est, sud, ovest (z verso il basso)

const opt = { players: Math.min(2, Math.max(1, P.count ? (P.poll(), P.count()) : 1)), cpu: 2, speed: 0 };
let state = 'menu', menuRow = 0, holdB = 0, round = 0, countdown = 0, msgT = 0, riders = [], humans = [];
let grid = new Int8Array(GN * GN);

// ------------------------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let SCALE = Math.min(1, (window.devicePixelRatio || 1) * 0.85);
renderer.setPixelRatio(SCALE);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.autoClear = false;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a);
scene.fog = new THREE.Fog(0x02030a, 90, 260);
scene.add(new THREE.HemisphereLight(0x8fb0ff, 0x101020, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(40, 80, 20); scene.add(sun);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// pavimento: griglia luminosa che si ripete
const floorTex = canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#060a18'; g.fillRect(0, 0, w, w);
  g.strokeStyle = 'rgba(61,242,255,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w);
  g.strokeStyle = 'rgba(61,242,255,.16)'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, w); g.moveTo(0, i * w / 4); g.lineTo(w, i * w / 4); g.stroke(); }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(SIZE / 8, SIZE / 8);
floorTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
const floor = new THREE.Mesh(new THREE.PlaneGeometry(SIZE * 2, SIZE * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0.2 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);
// bordo dell'arena
const wallMat = new THREE.MeshBasicMaterial({ color: 0x3df2ff, transparent: true, opacity: 0.35 });
for (let i = 0; i < 4; i++) {
  const w = new THREE.Mesh(new THREE.BoxGeometry(SIZE * 2 + 2, 6, 1), wallMat);
  const a = i * Math.PI / 2; w.position.set(Math.sin(a) * (SIZE + 0.5), 3, Math.cos(a) * (SIZE + 0.5)); w.rotation.y = a; scene.add(w);
}
// stelle e anelli lontani, per dare profondità
{
  const g = new THREE.BufferGeometry(), n = 500, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 300 + Math.random() * 200, y = 20 + Math.random() * 200; p.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fc8ff, size: 1.6, fog: false })));
  for (let k = 0; k < 3; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(260 + k * 30, 0.8, 6, 96), new THREE.MeshBasicMaterial({ color: [0x3df2ff, 0xb06cff, 0xff4fa3][k], fog: false, transparent: true, opacity: 0.5 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 40 + k * 25; scene.add(ring);
  }
}

// moto: corpo, cupola e due ruote luminose
function bikeMesh(color) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.3, metalness: 0.7 });
  const glow = new THREE.MeshBasicMaterial({ color });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 3.6), paint); body.position.y = 1.1; g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 3.65), glow); stripe.position.y = 1.2; g.add(stripe);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x223044, roughness: 0.1, metalness: 0.9 }));
  dome.position.set(0, 1.55, -0.3); dome.scale.z = 1.6; g.add(dome);
  for (const z of [-1.4, 1.4]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 6, 16), glow); w.rotation.y = Math.PI / 2; w.position.set(0, 0.7, z); g.add(w);
  }
  return g;
}

// ------------------------------------------------------------------ partecipanti e scie
function newRider(i, human, pad) {
  const color = human ? COLORS[pad] : CPU_COLORS[(i - humans.length) % CPU_COLORS.length];
  const mesh = bikeMesh(color); scene.add(mesh);
  const trailMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
  return { i, human, pad, color, mesh, trailMat, segs: [], alive: true, dir: 0, x: 0, z: 0, cx: 0, cz: 0, boost: BOOST_MAX, boosting: false,
    wins: 0, name: human ? fmt(T.you, { n: pad + 1 }) : fmt(T.cpuName, { n: i - humans.length + 1 }), turnCool: 0, crashT: 0, parts: null };
}

function clearTrails() {
  for (const r of riders) { for (const s of r.segs) { scene.remove(s); s.geometry.dispose(); } r.segs = []; if (r.parts) { scene.remove(r.parts); r.parts = null; } }
  grid.fill(0);
}

// segmento di scia: un nastro verticale dal punto di partenza alla posizione attuale
const segGeo = new THREE.BoxGeometry(1, 1, 1);
function startSeg(r) {
  const m = new THREE.Mesh(segGeo.clone(), r.trailMat);
  m.userData = { x0: r.x, z0: r.z };
  scene.add(m); r.segs.push(m); updateSeg(r);
}
function updateSeg(r) {
  const m = r.segs[r.segs.length - 1]; if (!m) return;
  const { x0, z0 } = m.userData, dx = r.x - x0, dz = r.z - z0, len = Math.max(0.2, Math.abs(dx) + Math.abs(dz));
  m.position.set((x0 + r.x) / 2, 1.2, (z0 + r.z) / 2);
  m.scale.set(dx !== 0 ? len : 0.25, 2.4, dz !== 0 ? len : 0.25);
}

function cell(x, z) { const gx = Math.floor((x + SIZE) / CELL), gz = Math.floor((z + SIZE) / CELL); return (gx < 0 || gz < 0 || gx >= GN || gz >= GN) ? -1 : gz * GN + gx; }

function startRound() {
  clearTrails();
  round++;
  const n = riders.length;
  // tutti in cerchio, rivolti verso il centro dell'arena
  riders.forEach((r, k) => {
    const a = k / n * Math.PI * 2 + Math.PI / 4, rad = SIZE * 0.62;
    r.x = Math.round(Math.sin(a) * rad) + 0.5; r.z = Math.round(Math.cos(a) * rad) + 0.5;
    const ax = -Math.sin(a), az = -Math.cos(a);
    r.dir = Math.abs(ax) > Math.abs(az) ? (ax > 0 ? 1 : 3) : (az > 0 ? 2 : 0);
    r.alive = true; r.boost = BOOST_MAX; r.boosting = false; r.crashT = 0; r.turnCool = 0;
    r.mesh.visible = true; r.mesh.position.set(r.x, 0, r.z); r.mesh.rotation.set(0, -r.dir * Math.PI / 2, 0);
    const c = cell(r.x, r.z); r.cx = c; startSeg(r);
  });
  countdown = 3;
  state = 'round';
  show(fmt(T.round, { n: round }), T.firstTo.replace('{n}', WIN_ROUNDS));
  log('round ' + round + ': ' + riders.length + ' moto, ' + humans.length + ' giocatori');
}

function startMatch() {
  for (const r of riders) { scene.remove(r.mesh); }
  clearTrails();
  riders = []; humans = [];
  for (let p = 0; p < opt.players; p++) { const r = newRider(p, true, p); riders.push(r); humans.push(r); }
  for (let c = 0; c < opt.cpu; c++) riders.push(newRider(opt.players + c, false, -1));
  if (riders.length < 2) riders.push(newRider(riders.length, false, -1));
  riders.forEach(r => { if (!r.human) r.name = fmt(T.cpuName, { n: r.i - humans.length + 1 }); });
  round = 0;
  document.getElementById('menu').style.display = 'none';
  layoutHud();
  startRound();
}

function turn(r, d) {
  if (r.turnCool > 0) return;
  // la svolta avviene al centro della cella: niente scie storte
  r.x = Math.floor(r.x) + 0.5; r.z = Math.floor(r.z) + 0.5;
  updateSeg(r);
  r.dir = (r.dir + d + 4) % 4;
  r.turnCool = 0.08;
  startSeg(r);
}

function crash(r) {
  r.alive = false; r.crashT = 1;
  r.mesh.visible = false;
  // scintille
  const g = new THREE.BufferGeometry(), n = 60, p = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) { p.set([r.x, 1, r.z], i * 3); v.push([(Math.random() - 0.5) * 30, Math.random() * 18, (Math.random() - 0.5) * 30]); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  r.parts = new THREE.Points(g, new THREE.PointsMaterial({ color: r.color, size: 0.9, transparent: true }));
  r.parts.userData.v = v; scene.add(r.parts);
  r.trailMat.opacity = 0.75;
}

// computer: guarda avanti; se c'è un ostacolo vicino gira dalla parte più libera, ogni tanto gira a caso
function free(x, z, dir, max) {
  const [dx, dz] = DIRS[dir];
  for (let k = 1; k <= max; k++) { const c = cell(x + dx * k, z + dz * k); if (c < 0 || grid[c]) return k - 1; }
  return max;
}
function ai(r, dt) {
  const ahead = free(r.x, r.z, r.dir, 40);
  const left = free(r.x, r.z, (r.dir + 3) % 4, 40), right = free(r.x, r.z, (r.dir + 1) % 4, 40);
  if (ahead < 4 + (opt.speed ? 3 : 0) || (Math.random() < dt * 0.25 && Math.max(left, right) > ahead)) {
    if (left > ahead || right > ahead || ahead < 3) turn(r, left > right ? -1 : 1);
  }
  r.boosting = ahead > 30 && r.boost > 0.8 && Math.random() < 0.02 ? true : (r.boosting && r.boost > 0 && ahead > 10);
}

function step(r, dt) {
  if (!r.alive) return;
  r.turnCool -= dt;
  const base = opt.speed ? 30 : 22;
  if (r.boosting && r.boost > 0) r.boost = Math.max(0, r.boost - dt); else { r.boosting = false; r.boost = Math.min(BOOST_MAX, r.boost + dt * 0.25); }
  const sp = base * (r.boosting ? 1.6 : 1);
  const [dx, dz] = DIRS[r.dir];
  // a piccoli passi, per non saltare una cella
  let left = sp * dt;
  while (left > 0 && r.alive) {
    const s = Math.min(0.4, left); left -= s;
    r.x += dx * s; r.z += dz * s;
    const c = cell(r.x, r.z);
    if (c !== r.cx) {
      if (c < 0 || grid[c]) { crash(r); break; }
      grid[r.cx] = r.i + 1;          // la cella appena lasciata diventa scia
      r.cx = c;
    }
  }
  updateSeg(r);
  r.mesh.position.set(r.x, 0, r.z);
  const target = -r.dir * Math.PI / 2;
  let d = target - r.mesh.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  r.mesh.rotation.y += d * Math.min(1, dt * 18);
  r.mesh.rotation.z = -d * 0.5;
}

// ------------------------------------------------------------------ telecamere e schermo diviso
const cams = [new THREE.PerspectiveCamera(70, 1, 0.5, 900), new THREE.PerspectiveCamera(70, 1, 0.5, 900)];
const menuCam = new THREE.PerspectiveCamera(55, 1, 0.5, 1200);
function viewports() {
  const w = window.innerWidth, h = window.innerHeight;
  return humans.length === 2 ? [[0, 0, w / 2 - 2, h], [w / 2 + 2, 0, w / 2 - 2, h]] : [[0, 0, w, h]];
}
let hudEls = [];
function layoutHud() {
  const hud = document.getElementById('hud'); hud.innerHTML = ''; hudEls = [];
  viewports().forEach((v, i) => {
    const r = humans[i], el = document.createElement('div'); el.className = 'vp';
    el.style.cssText = `left:${v[0]}px;bottom:${v[1]}px;width:${v[2]}px;height:${v[3]}px`;
    const col = '#' + r.color.toString(16).padStart(6, '0');
    el.innerHTML = `<div class="who" style="color:${col}">${r.name}</div><div class="bst"><b>${T.boost}</b><i style="background:${col}"></i></div>`;
    hud.appendChild(el); hudEls.push(el);
  });
}
function updateHud() {
  hudEls.forEach((el, i) => { el.querySelector('.bst i').style.width = Math.round(humans[i].boost / BOOST_MAX * 100) + '%'; });
  document.getElementById('score').innerHTML = riders.map(r => `<span style="color:#${r.color.toString(16).padStart(6, '0')}${r.alive ? '' : ';opacity:.45'}">${r.name} ${r.wins}</span>`).join('');
}
function show(big, small) {
  const m = document.getElementById('msg');
  m.innerHTML = big ? big + (small ? '<small>' + small + '</small>' : '') : '';
  msgT = big ? 2.2 : 0;
}

// ------------------------------------------------------------------ menu
function drawMenu() {
  const rows = [[T.players, opt.players], [T.cpu, opt.cpu], [T.speed, opt.speed ? T.fast : T.normal], [T.start, '']];
  document.getElementById('menu').innerHTML = `<h1>${T.title}</h1><div class="sub">${T.sub}</div>` +
    rows.map((r, i) => `<div class="row${i === menuRow ? ' sel' : ''}"><span>${r[0]}</span><span class="v">${r[1] === '' ? '' : '‹ ' + r[1] + ' ›'}</span></div>`).join('') +
    `<div class="hint">${T.hint}<br>${T.ctrl}</div>`;
}
function showMenu() {
  state = 'menu';
  document.getElementById('menu').style.display = 'flex';
  document.getElementById('hud').innerHTML = ''; document.getElementById('score').innerHTML = ''; show('');
  drawMenu();
}
function menuInput() {
  for (let i = 0; i < Math.max(1, P.count()); i++) {
    if (P.hit(i, P.UP)) { menuRow = (menuRow + 3) % 4; drawMenu(); }
    if (P.hit(i, P.DOWN)) { menuRow = (menuRow + 1) % 4; drawMenu(); }
    const d = P.hit(i, P.RIGHT) ? 1 : P.hit(i, P.LEFT) ? -1 : 0;
    if (d) {
      if (menuRow === 0) opt.players = opt.players === 1 ? 2 : 1;
      if (menuRow === 1) opt.cpu = (opt.cpu + d + 4) % 4;
      if (menuRow === 2) opt.speed = 1 - opt.speed;
      drawMenu();
    }
    if (P.hit(i, P.A)) { startMatch(); return; }
  }
}

// ------------------------------------------------------------------ ciclo
let last = performance.now(), frames = 0, fpsT = 0;
const prevTurn = [[false, false], [false, false]];
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  P.poll();
  let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
  if (b && state === 'menu') { holdB += dt; if (holdB > 2) P.exit(); } else holdB = 0;
  if (msgT > 0 && (msgT -= dt) <= 0) show('');

  const w = window.innerWidth, h = window.innerHeight;
  renderer.setScissorTest(false); renderer.clear();

  if (state === 'menu') {
    menuInput();
    const t = now / 1000 * 0.12;
    menuCam.aspect = w / h; menuCam.updateProjectionMatrix();
    menuCam.position.set(Math.cos(t) * 150, 70, Math.sin(t) * 150); menuCam.lookAt(0, 0, 0);
    renderer.setViewport(0, 0, w, h); renderer.render(scene, menuCam);
  } else {
    if (state === 'round') {
      if (countdown > 0) { countdown -= dt; if (countdown <= 0) show(T.go); }
      else {
        humans.forEach((r, k) => {
          if (!r.alive) return;
          const s = P.stick(r.pad, 0);
          const L = P.down(r.pad, P.LEFT) || s.x < -0.6, R = P.down(r.pad, P.RIGHT) || s.x > 0.6;
          if (L && !prevTurn[k][0]) turn(r, -1);
          if (R && !prevTurn[k][1]) turn(r, 1);
          prevTurn[k][0] = L; prevTurn[k][1] = R;
          r.boosting = (P.down(r.pad, P.A) || P.value(r.pad, P.RT) > 0.3) && r.boost > 0;
        });
        for (const r of riders) if (!r.human) ai(r, dt);
        for (const r of riders) step(r, dt);
        const alive = riders.filter(r => r.alive);
        const humansAlive = humans.filter(r => r.alive).length;
        // il round finisce con un solo superstite (o nessuno), o quando i giocatori sono tutti fuori
        if (alive.length <= 1 || humansAlive === 0) {
          const win = alive.length === 1 ? alive[0] : null;
          if (win) win.wins++;
          state = 'roundEnd'; countdown = 2.8;
          const champ = riders.find(r => r.wins >= WIN_ROUNDS);
          if (champ) { state = 'matchEnd'; show(fmt(T.champ, { p: champ.name }), T.again); msgT = 1e9; log('partita vinta da ' + (champ.human ? 'giocatore' : 'computer') + ' in ' + round + ' round'); if (riders.some(r => !r.human)) mg4Serie(champ.human); }
          else show(win ? fmt(T.wins, { p: win.name }) : T.draw);
        }
      }
      for (let k = 0; k < 2; k++) if (humans[k] && P.hit(humans[k].pad, P.START)) { showMenu(); requestAnimationFrame(frame); return; }
    } else if (state === 'roundEnd') {
      if ((countdown -= dt) <= 0) startRound();
    } else if (state === 'matchEnd') {
      if (P.anyHit(P.A) >= 0) { riders.forEach(r => r.wins = 0); round = 0; show(''); startRound(); }
      else if (P.anyHit(P.B) >= 0) { showMenu(); requestAnimationFrame(frame); return; }
    }
    // scintille degli scontri
    for (const r of riders) if (r.parts) {
      const a = r.parts.geometry.attributes.position, v = r.parts.userData.v;
      for (let i = 0; i < v.length; i++) { v[i][1] -= 30 * dt; a.setXYZ(i, a.getX(i) + v[i][0] * dt, Math.max(0, a.getY(i) + v[i][1] * dt), a.getZ(i) + v[i][2] * dt); }
      a.needsUpdate = true; r.parts.material.opacity = Math.max(0, r.parts.material.opacity - dt * 0.6);
    }
    // le scie di chi è fuori sbiadiscono
    for (const r of riders) if (!r.alive && r.trailMat.opacity > 0.15) r.trailMat.opacity -= dt * 0.4;

    renderer.setScissorTest(true);
    viewports().forEach((v, i) => {
      const r = humans[i], cam = cams[i];
      cam.aspect = v[2] / v[3]; cam.updateProjectionMatrix();
      const [dx, dz] = DIRS[r.dir];
      const want = new THREE.Vector3(r.x - dx * 14, r.alive ? 7 : 30, r.z - dz * 14);
      cam.position.lerp(want, Math.min(1, dt * 5));
      cam.lookAt(r.x + dx * 10, 1, r.z + dz * 10);
      renderer.setViewport(v[0], v[1], v[2], v[3]); renderer.setScissor(v[0], v[1], v[2], v[3]);
      renderer.render(scene, cam);
    });
    updateHud();
  }

  frames++; fpsT += dt;
  if (fpsT > 5) {
    const fps = frames / fpsT;
    try { if (host && host.value) host.value('fps', fps.toFixed(0)); } catch (e) {}
    if (state === 'round' && fps < 24 && SCALE > 0.5) {
      SCALE = Math.max(0.5, SCALE - 0.1); renderer.setPixelRatio(SCALE); renderer.setSize(window.innerWidth, window.innerHeight);
      log('qualità: ' + fps.toFixed(0) + ' fps, risoluzione al ' + Math.round(SCALE * 100) + '%');
    }
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(frame);
}

// l'app mette in pausa (pad staccato, uscita): si riparte senza salti di tempo
window.mg4OnResume = () => { last = performance.now(); };
window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); if (state !== 'menu') layoutHud(); });
window.addEventListener('error', e => log('errore: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'));
showMenu();
requestAnimationFrame(frame);

// 1.0.0: record nell'app (MG4Host.punteggio / punteggioTempo), si salva solo se migliore
function mg4Record(v, mode, tempo) {
  var h = window.MG4Host;
  try { if (!h) return; if (tempo) { if (h.punteggioTempo) h.punteggioTempo('scia-luminosa', v, mode || ''); } else if (h.punteggio) h.punteggio('scia-luminosa', v, mode || ''); } catch (e) {}
}
function mg4Serie(vinto) {
  var k = 'mg4-serie-scia-luminosa', n = 0;
  try { n = vinto ? (parseInt(localStorage.getItem(k), 10) || 0) + 1 : 0; localStorage.setItem(k, String(n)); } catch (e) {}
  if (vinto) mg4Record(n, '');
}
