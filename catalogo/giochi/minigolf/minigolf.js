// Minigolf - MG4 Games (MIT). Nove buche in 3D, da 1 a 4 giocatori a turno. three.js r160 (MIT) per la scena, mg4-arcade per menu e scritte.
import * as THREE from './three.module.min.js';
const { ctx, text, rr, P } = A, C = A.T;
const T = A.pick({
  it: { title: 'Minigolf', sub: 'Nove buche in 3D, da 1 a 4 giocatori a turno', hole: 'Buca', strokes: 'Colpi', par: 'Par', aim: 'Levetta: mira · tieni A e lascia: tira · Start: menu', turn: 'Tocca a', inHole: 'In buca!', water: 'In acqua! +1', total: 'Totale', holes: 'Buche', h9: '9 buche', h3: '3 buche' },
  en: { title: 'Mini golf', sub: 'Nine 3D holes, 1 to 4 players taking turns', hole: 'Hole', strokes: 'Strokes', par: 'Par', aim: 'Stick: aim · hold A and release: putt · Start: menu', turn: 'Turn:', inHole: 'In the hole!', water: 'In the water! +1', total: 'Total', holes: 'Holes', h9: '9 holes', h3: '3 holes' },
  es: { title: 'Minigolf', sub: 'Nueve hoyos en 3D, de 1 a 4 jugadores por turnos', hole: 'Hoyo', strokes: 'Golpes', par: 'Par', aim: 'Palanca: apuntar · mantén A y suelta: golpear · Start: menú', turn: 'Turno de', inHole: '¡Dentro!', water: '¡Al agua! +1', total: 'Total', holes: 'Hoyos', h9: '9 hoyos', h3: '3 hoyos' },
  de: { title: 'Minigolf', sub: 'Neun 3D-Bahnen, 1 bis 4 Spieler abwechselnd', hole: 'Bahn', strokes: 'Schläge', par: 'Par', aim: 'Stick: zielen · A halten und loslassen: schlagen · Start: Menü', turn: 'Dran:', inHole: 'Eingelocht!', water: 'Im Wasser! +1', total: 'Gesamt', holes: 'Bahnen', h9: '9 Bahnen', h3: '3 Bahnen' },
  fr: { title: 'Minigolf', sub: 'Neuf trous en 3D, de 1 à 4 joueurs à tour de rôle', hole: 'Trou', strokes: 'Coups', par: 'Par', aim: 'Stick : viser · maintenir A puis relâcher : frapper · Start : menu', turn: 'À', inHole: 'Dans le trou !', water: 'À l\'eau ! +1', total: 'Total', holes: 'Trous', h9: '9 trous', h3: '3 trous' },
  pl: { title: 'Minigolf', sub: 'Dziewięć dołków 3D, od 1 do 4 graczy na zmianę', hole: 'Dołek', strokes: 'Uderzenia', par: 'Par', aim: 'Gałka: celuj · przytrzymaj A i puść: uderz · Start: menu', turn: 'Kolej:', inHole: 'W dołku!', water: 'W wodzie! +1', total: 'Razem', holes: 'Dołki', h9: '9 dołków', h3: '3 dołki' },
  tr: { title: 'Mini golf', sub: 'Dokuz 3B delik, sırayla 1-4 oyuncu', hole: 'Delik', strokes: 'Vuruş', par: 'Par', aim: 'Çubuk: nişan · A\'yı tut ve bırak: vur · Start: menü', turn: 'Sıra:', inHole: 'Delikte!', water: 'Suya düştü! +1', total: 'Toplam', holes: 'Delik', h9: '9 delik', h3: '3 delik' },
  pt: { title: 'Minigolfe', sub: 'Nove buracos em 3D, de 1 a 4 jogadores à vez', hole: 'Buraco', strokes: 'Tacadas', par: 'Par', aim: 'Manípulo: apontar · segura A e larga: tacar · Start: menu', turn: 'Vez de', inHole: 'No buraco!', water: 'Na água! +1', total: 'Total', holes: 'Buracos', h9: '9 buracos', h3: '3 buracos' }
});
// buche disegnate a caratteri: # prato, S partenza, H buca, O blocco, B respingente, ~ acqua, < > ^ v pendenze
const HOLES = [
  { par: 2, m: ['.....', '.#H#.', '.###.', '.###.', '.###.', '.#S#.', '.....'] },
  { par: 3, m: ['.......', '.####H.', '.####..', '.##....', '.##....', '.S#....', '.......'] },
  { par: 3, m: ['.......', '.##H##.', '.#####.', '.#O#O#.', '.#####.', '.##S##.', '.......'] },
  { par: 3, m: ['........', '.H#####.', '.#vvvv#.', '.######.', '.#####S.', '........'] },
  { par: 3, m: ['.......', '.#####.', '.#B#B#.', '.##H##.', '.#B#B#.', '.##S##.', '.......'] },
  { par: 4, m: ['.........', '.S#~~~#H.', '.##~~~##.', '.#######.', '.........'] },
  { par: 3, m: ['.......', '.##H##.', '.#vvv#.', '.#####.', '.#>>>#.', '.##S##.', '.......'] },
  { par: 4, m: ['.........', '.H##O##S.', '.##O#O##.', '.#O###O#.', '.###B###.', '.........'] },
  { par: 4, m: ['.........', '.#######.', '.#~#H#~#.', '.#~###~#.', '.##<<<##.', '.###S###.', '.........'] }
];
const CELL = 2, BR = 0.12, HR = 0.26;
const PC = ['#3df2ff', '#ff4fd8', '#7cff5c', '#ffd34a'];
// ------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(1, (window.devicePixelRatio || 1) * 0.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.domElement.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
document.body.prepend(renderer.domElement);
A.cv.style.position = 'absolute'; A.cv.style.left = A.cv.style.top = '0';
const cam = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.05, 300);
window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); });
function tex(w, h, draw, rep) { const c = A.canvas(w, h, draw), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const grassT = tex(128, 128, (c, w, h) => { c.fillStyle = '#5fbf4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#56b142'; c.fillRect(0, 0, w, h / 2); const r = A.rnd(3); for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,40,0,.12)'; c.fillRect(r() * w, r() * h, 1, 3); } }, true);
const woodT = tex(128, 32, (c, w, h) => { c.fillStyle = '#b07a44'; c.fillRect(0, 0, w, h); const r = A.rnd(5); for (let i = 0; i < 20; i++) { c.strokeStyle = 'rgba(90,50,20,.4)'; c.beginPath(); c.moveTo(0, r() * h); c.lineTo(w, r() * h); c.stroke(); } }, true);
const outerT = tex(128, 128, (c, w, h) => { c.fillStyle = '#3f7a34'; c.fillRect(0, 0, w, h); const r = A.rnd(9); for (let i = 0; i < 1400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(130,200,90,.2)' : 'rgba(0,30,0,.2)'; c.fillRect(r() * w, r() * h, 1.5, 4); } }, true);
let scene, hole, walls, bumps, flag, ballMeshes, aimLine;
function buildHole(n) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#9ad4ff'); scene.fog = new THREE.Fog('#bfe4ff', 30, 90);
  scene.add(new THREE.HemisphereLight('#eaf6ff', '#4a6a3a', 2.2));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.2); sun.position.set(8, 14, 5); scene.add(sun);
  const m = HOLES[n].m, H = m.length, W = Math.max(...m.map(r => r.length));
  hole = { n, cells: [], start: null, cup: null, water: [], slopes: [], W, H };
  walls = []; bumps = [];
  const isFloor = (x, y) => { const c = (m[y] || '')[x]; return c !== undefined && c !== '.' && c !== 'O' && c !== ' '; };
  const floorMat = new THREE.MeshLambertMaterial({ map: grassT }), wallMat = new THREE.MeshLambertMaterial({ map: woodT }), blockMat = new THREE.MeshLambertMaterial({ color: '#c8cdd6' });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: outerT })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3;
  outerT.repeat.set(80, 80); scene.add(ground);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = m[y][x], cx = x * CELL + CELL / 2, cz = y * CELL + CELL / 2;
    if (c === 'O') { const b = new THREE.Mesh(new THREE.BoxGeometry(CELL, 0.5, CELL), blockMat); b.position.set(cx, 0.25, cz); scene.add(b); }
    if (!isFloor(x, y)) continue;
    let mat = floorMat;
    if (c === '~') { mat = new THREE.MeshPhongMaterial({ color: '#2a8ad8', shininess: 90, transparent: true, opacity: 0.9 }); hole.water.push([x, y]); }
    if ('<>^v'.includes(c)) { mat = new THREE.MeshLambertMaterial({ map: grassT, color: '#c8e8a8' }); hole.slopes.push([x, y, c]); }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(CELL, CELL), mat); f.rotation.x = -Math.PI / 2; f.position.set(cx, c === '~' ? -0.04 : 0, cz); scene.add(f);
    if ('<>^v'.includes(c)) { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 })); ar.rotation.x = Math.PI / 2; ar.rotation.z = { '<': Math.PI / 2, '>': -Math.PI / 2, '^': 0, 'v': Math.PI }[c]; ar.rotation.order = 'XZY'; ar.position.set(cx, 0.02, cz); ar.rotation.set(-Math.PI / 2, 0, { '<': Math.PI / 2, '>': -Math.PI / 2, '^': 0, 'v': Math.PI }[c]); scene.add(ar); }
    if (c === 'S') hole.start = [cx, cz];
    if (c === 'H') hole.cup = [cx, cz];
    if (c === 'B') { bumps.push([cx, cz, 0.42]); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.35, 20), new THREE.MeshPhongMaterial({ color: '#ff4f6a', shininess: 80 })); b.position.set(cx, 0.17, cz); scene.add(b); }
    for (const [dx, dy, ax, az, bx, bz] of [[0, -1, -1, -1, 1, -1], [0, 1, -1, 1, 1, 1], [-1, 0, -1, -1, -1, 1], [1, 0, 1, -1, 1, 1]]) {
      if (isFloor(x + dx, y + dy)) continue;
      const a = [cx + ax * CELL / 2, cz + az * CELL / 2], b = [cx + bx * CELL / 2, cz + bz * CELL / 2]; walls.push([a, b]);
      const len = CELL + 0.2, w = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.2 : len, 0.32, dx ? len : 0.2), wallMat);
      w.position.set(cx + dx * (CELL / 2 + 0.1), 0.16, cz + dy * (CELL / 2 + 0.1)); scene.add(w);
    }
  }
  const cup = new THREE.Mesh(new THREE.CircleGeometry(HR, 24), new THREE.MeshBasicMaterial({ color: '#0a0f08' })); cup.rotation.x = -Math.PI / 2; cup.position.set(hole.cup[0], 0.005, hole.cup[1]); scene.add(cup);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), new THREE.MeshLambertMaterial({ color: '#f2f2f2' })); pole.position.set(hole.cup[0], 0.8, hole.cup[1]); scene.add(pole);
  flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38, 6, 1), new THREE.MeshLambertMaterial({ color: '#ff3a4a', side: THREE.DoubleSide })); flag.position.set(hole.cup[0] + 0.3, 1.4, hole.cup[1]); scene.add(flag);
  const trees = new THREE.Group();
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2, r = 16 + (k * 37 % 11), x = W + Math.cos(a) * r, z = H + Math.sin(a) * r * 0.8;
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.4, 8), new THREE.MeshLambertMaterial({ color: k % 2 ? '#2f7a3a' : '#3a8a44' })); t1.position.set(x, 1.9, z); trees.add(t1);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 6), new THREE.MeshLambertMaterial({ color: '#6a4a2a' })); t2.position.set(x, 0.1, z); trees.add(t2);
  }
  scene.add(trees);
  ballMeshes = players.map((p, i) => {
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(BR, 20, 14), new THREE.MeshPhongMaterial({ color: '#ffffff', emissive: PC[i], emissiveIntensity: 0.25, shininess: 80 }));
    b.position.y = BR; g.add(b);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(BR * 1.3, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3 })); sh.rotation.x = -Math.PI / 2; sh.position.set(0.04, 0.006, 0.04); g.add(sh);
    scene.add(g); return g;
  });
  aimLine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); scene.add(aimLine);
}
// ------------------------------------------------ partita
const opt = { holes: 0 };
let state = 'menu', players = [], turn = 0, phase, ball, aim = 0, power = 0, charging = false, msgT = 0, msg = '', introT = 0, lastPos, camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), holeN = 0, nHoles = 9;
function newGame() {
  const n = Math.max(1, Math.min(4, A.P.count()));
  players = []; for (let i = 0; i < n; i++) players.push({ i, name: C.player + ' ' + (i + 1), cards: [], pos: null, done: false, strokes: 0 });
  nHoles = opt.holes === 0 ? 9 : 3; holeN = 0; startHole(); state = 'play'; A.log('minigolf: ' + n + ' giocatori, ' + nHoles + ' buche');
}
function startHole() {
  buildHole(holeN);
  for (const p of players) { p.pos = { x: hole.start[0], z: hole.start[1], vx: 0, vz: 0 }; p.done = false; p.strokes = 0; }
  turn = 0; phase = 'intro'; introT = 1.8; aim = Math.atan2(hole.cup[0] - hole.start[0], hole.cup[1] - hole.start[1]);
}
function cur() { return players[turn]; }
function shoot() { const p = cur(); lastPos = { x: p.pos.x, z: p.pos.z }; const s = 1 + power * 8.5; p.pos.vx = Math.sin(aim) * s; p.pos.vz = Math.cos(aim) * s; p.strokes++; phase = 'roll'; power = 0; charging = false; }
function physics(p, dt) {
  const b = p.pos, n = 6;
  for (let k = 0; k < n; k++) {
    const h = dt / n;
    for (const [x, y, c] of hole.slopes) { const cx = x * CELL, cz = y * CELL; if (b.x > cx && b.x < cx + CELL && b.z > cz && b.z < cz + CELL) { const a = 1.6 * h; if (c === '<') b.vx -= a; if (c === '>') b.vx += a; if (c === '^') b.vz -= a; if (c === 'v') b.vz += a; } }
    b.x += b.vx * h; b.z += b.vz * h;
    for (const [a, c] of walls) {
      const dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz; let t = ((b.x - a[0]) * dx + (b.z - a[1]) * dz) / l2; t = Math.max(0, Math.min(1, t));
      const px = a[0] + dx * t, pz = a[1] + dz * t, ex = b.x - px, ez = b.z - pz, d = Math.hypot(ex, ez);
      if (d < BR && d > 0) { const nx = ex / d, nz = ez / d; b.x = px + nx * BR; b.z = pz + nz * BR; const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.75 * vn * nx; b.vz -= 1.75 * vn * nz; } }
    }
    for (const [x, z, r] of bumps) { const ex = b.x - x, ez = b.z - z, d = Math.hypot(ex, ez); if (d < r + BR) { const nx = ex / d, nz = ez / d; b.x = x + nx * (r + BR); b.z = z + nz * (r + BR); const vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 2.3 * vn * nx; b.vz -= 2.3 * vn * nz; } } }
    const sp = Math.hypot(b.vx, b.vz), dc = Math.hypot(b.x - hole.cup[0], b.z - hole.cup[1]);
    if (dc < HR && sp < 3.4) { p.done = true; b.vx = b.vz = 0; b.x = hole.cup[0]; b.z = hole.cup[1]; msg = T.inHole; msgT = 1.6; return; }
    if (dc < HR + 0.05 && sp >= 3.4) { b.vx *= 0.8; b.vz *= 0.8; }
    const f = Math.max(0, sp - (0.55 + sp * 0.35) * h) / (sp || 1); b.vx *= f; b.vz *= f;
  }
  const cx = Math.floor(b.x / CELL), cz = Math.floor(b.z / CELL);
  if (hole.water.some(([x, y]) => x === cx && y === cz)) { b.x = lastPos.x; b.z = lastPos.z; b.vx = b.vz = 0; p.strokes++; msg = T.water; msgT = 1.6; }
}
function nextTurn() {
  if (players.every(p => p.done || p.strokes >= 8)) {
    for (const p of players) p.cards.push(p.strokes);
    holeN++;
    if (holeN >= nHoles) { state = 'end'; A.log('minigolf finito: ' + players.map(p => p.cards.reduce((a, b) => a + b, 0)).join('-')); return; }
    startHole(); return;
  }
  do { turn = (turn + 1) % players.length; } while (cur().done || cur().strokes >= 8);
  const p = cur(); aim = Math.atan2(hole.cup[0] - p.pos.x, hole.cup[1] - p.pos.z); phase = 'aim';
}
function update(dt, t) {
  flag.geometry.attributes.position.array.forEach((v, i, arr) => { if (i % 3 === 2) arr[i] = Math.sin(t * 4 + arr[i - 2] * 6) * 0.05 * (arr[i - 2] + 0.3); });
  flag.geometry.attributes.position.needsUpdate = true;
  if (state !== 'play') return;
  const p = cur(), pad = turn < A.P.count() ? turn : 0;
  if (phase === 'intro') { introT -= dt; if (introT <= 0) phase = 'aim'; }
  else if (phase === 'aim') {
    aim -= A.P.stick(pad, 0).x * 1.6 * dt;
    if (A.P.down(pad, A.P.A)) { charging = true; power = (Math.sin(t * 2.4 - Math.PI / 2) + 1) / 2; }
    else if (charging) shoot();
  } else if (phase === 'roll') {
    physics(p, dt);
    if (p.done || Math.hypot(p.pos.vx, p.pos.vz) < 0.05) { p.pos.vx = p.pos.vz = 0; phase = 'wait'; msgT = Math.max(msgT, 0.6); }
  } else if (phase === 'wait') { if ((msgT -= dt) <= 0) nextTurn(); }
}
function render3D(dt) {
  players.forEach((p, i) => { const m = ballMeshes[i]; m.visible = !p.done; m.position.set(p.pos.x, 0, p.pos.z); });
  const p = cur(), dir = new THREE.Vector3(Math.sin(aim), 0, Math.cos(aim));
  aimLine.visible = phase === 'aim';
  if (aimLine.visible) { const len = 0.8 + power * 3; aimLine.scale.z = len; aimLine.position.set(p.pos.x + dir.x * (len / 2 + 0.2), 0.03, p.pos.z + dir.z * (len / 2 + 0.2)); aimLine.rotation.y = aim; aimLine.material.color.set(power > 0.75 ? '#ff4f6a' : '#ffffff'); }
  let tp, tl;
  if (phase === 'intro') { const c = new THREE.Vector3(hole.W, 0, hole.H); tp = c.clone().add(new THREE.Vector3(0, hole.W * 1.3 + 6, hole.H * 1.2 + 3)); tl = c; }
  else { const bp = new THREE.Vector3(p.pos.x, 0, p.pos.z); tp = bp.clone().addScaledVector(dir, -3.2).add(new THREE.Vector3(0, 2.2, 0)); tl = bp.clone().addScaledVector(dir, 2.5); }
  const k = Math.min(1, dt * 3); camPos.lerp(tp, k); camLook.lerp(tl, k);
  cam.position.copy(camPos); cam.lookAt(camLook);
  renderer.render(scene, cam);
}
function hud() {
  ctx.clearRect(-400, -400, 2800, 1600);
  if (state === 'menu') return;
  const p = cur();
  ctx.fillStyle = 'rgba(8,12,20,.72)'; rr(20, 20, 420, 60 + players.length * 42, 18); ctx.fill();
  text(T.hole + ' ' + (holeN + 1) + '/' + nHoles + ' · ' + T.par + ' ' + HOLES[holeN].par, 44, 50, 26, '#fff', 'left', 800);
  players.forEach((q, i) => { text((i === turn ? '▶ ' : '   ') + q.name, 44, 92 + i * 42, 22, PC[i], 'left', i === turn ? 800 : 500); text(q.strokes + ' · ' + T.total + ' ' + (q.cards.reduce((a, b) => a + b, 0) + q.strokes), 420, 92 + i * 42, 20, '#fff', 'right'); });
  if (phase === 'aim') {
    ctx.fillStyle = 'rgba(8,12,20,.72)'; rr(1820, 160, 60, 400, 20); ctx.fill();
    const g = ctx.createLinearGradient(0, 550, 0, 170); g.addColorStop(0, '#7cff5c'); g.addColorStop(0.6, '#ffd34a'); g.addColorStop(1, '#ff4f6a');
    ctx.fillStyle = g; rr(1830, 550 - 380 * power, 40, 380 * power, 14); ctx.fill();
    text(T.turn + ' ' + p.name, 960, 50, 30, PC[turn], 'center', 800);
  }
  text(T.aim, 960, 704, 18, 'rgba(255,255,255,.85)', 'center');
  if (msgT > 0 && msg) A.outlined(msg, 960, 300, 72, '#ffd34a');
}
const menuSpec = { title: T.title, sub: T.sub, accent: '#7cff5c', rows: [{ label: T.holes, opts: [T.h9, T.h3], get: () => opt.holes, set: v => { opt.holes = v; } }], start: newGame };
let demoA = 0;
A.start({
  frame(dt, t) {
    if (state === 'menu') {
      if (!scene) { players = [{ i: 0, name: '', cards: [], pos: { x: 0, z: 0, vx: 0, vz: 0 }, done: false, strokes: 0 }]; buildHole(2); players[0].pos.x = hole.start[0]; players[0].pos.z = hole.start[1]; phase = 'intro'; }
      demoA += dt * 0.15; camPos.set(hole.W + Math.cos(demoA) * 14, 8, hole.H + Math.sin(demoA) * 14); camLook.set(hole.W, 0, hole.H);
      cam.position.copy(camPos); cam.lookAt(camLook); renderer.render(scene, cam);
      ctx.clearRect(-400, -400, 2800, 1600); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 1000, 720); A.menu(menuSpec, dt); return;
    }
    if (state === 'play' && A.any(A.P.START) >= 0) { state = 'menu'; scene = null; A.resetMenu(); return; }
    if (msgT > 0 && phase !== 'wait') msgT -= dt;
    update(dt, t); render3D(dt); hud();
    if (state === 'end') {
      const r = players.slice().sort((a, b) => a.cards.reduce((x, y) => x + y, 0) - b.cards.reduce((x, y) => x + y, 0));
      A.panel(r[0].name + ' ' + C.wins, r.map(q => q.name + ': ' + q.cards.reduce((x, y) => x + y, 0) + ' (' + q.cards.join(' ') + ')'), C.again, PC[r[0].i]);
      if (A.any(A.P.A) >= 0) newGame(); else if (A.any(A.P.B) >= 0) { state = 'menu'; scene = null; A.resetMenu(); }
    }
  }
});
