// Arena laser - MG4 Games. Laser game in prima persona: si "colpisce" con raggi di luce, niente sangue.
// 1-2 giocatori a schermo diviso contro avversari del computer. three.js r160 (MIT), grafica fatta di forme semplici.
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

const MAPS = [
  { size: 46, floor: 0x1c1745, line: 0x5a46c8, wall: 0x4a3fa0, glow: 0xff4fd8, fog: 0x0c0920,
    boxes: [[0, 0, 6, 6, 3], [-20, -20, 8, 3, 2.5], [20, 20, 8, 3, 2.5], [-20, 20, 3, 8, 2.5], [20, -20, 3, 8, 2.5],
            [0, -28, 12, 2, 2], [0, 28, 12, 2, 2], [-30, 0, 2, 12, 2], [30, 0, 2, 12, 2], [-10, 12, 3, 3, 4], [12, -10, 3, 3, 4]] },
  { size: 50, floor: 0x1d3340, line: 0x2fa3b3, wall: 0x3c6478, glow: 0x3df2ff, fog: 0x0a1820,
    boxes: [[0, 0, 14, 3, 3], [0, 0, 3, 14, 3], [-28, -28, 10, 10, 4], [28, 28, 10, 10, 4], [-28, 28, 6, 6, 2], [28, -28, 6, 6, 2],
            [-14, 0, 2, 8, 2.5], [14, 0, 2, 8, 2.5], [0, -36, 18, 2, 2], [0, 36, 18, 2, 2], [-38, 0, 2, 18, 2], [38, 0, 2, 18, 2]] }
];
const COLORS = [0x3df2ff, 0xffd23f, 0xff4fd8, 0x7cff5c, 0xff7a3c, 0xb06cff, 0xff4f6a];

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(1, (window.devicePixelRatio || 1) * 0.8));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.autoClear = false;
document.body.prepend(renderer.domElement);

let scene, map, actors = [], humans = [], cams = [], bolts = [], state = 'menu', row = 0, holdB = 0, left = 0, menuCam, hudEls = [];
const opt = { map: 0, bots: 0, diff: 1, time: 0 };
const boltG = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5); boltG.rotateX(Math.PI / 2);

function lam(c, e) { return new THREE.MeshLambertMaterial({ color: c, emissive: e || 0 }); }

function buildMap(m) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(m.fog);
  scene.fog = new THREE.Fog(m.fog, 35, 140);
  scene.add(new THREE.HemisphereLight(0xd8d2ff, 0x302850, 2.4));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(20, 40, 10); scene.add(d);
  const s = m.size;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s * 2), lam(m.floor)); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const grid = new THREE.GridHelper(s * 2, 24, m.line, m.line); grid.position.y = 0.01; scene.add(grid);
  const glow = new THREE.MeshBasicMaterial({ color: m.glow });
  // muri perimetrali con bordo luminoso
  for (const [x, z, w, dpt] of [[0, -s, s * 2, 1], [0, s, s * 2, 1], [-s, 0, 1, s * 2], [s, 0, 1, s * 2]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 5, dpt), lam(m.wall)); wall.position.set(x, 2.5, z); scene.add(wall);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, dpt + 0.05), glow); edge.position.set(x, 5, z); scene.add(edge);
  }
  // ostacoli: [x, z, larghezza, profondità, altezza]
  map = { def: m, boxes: [] };
  for (const [x, z, w, dp, h] of m.boxes) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), lam(m.wall, 0x0a0820)); b.position.set(x, h / 2, z); scene.add(b);
    const e = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.12, dp + 0.05), glow); e.position.set(x, h, z); scene.add(e);
    map.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - dp / 2, z1: z + dp / 2, h });
  }
}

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

function actorMesh(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.5, 8), lam(0x2a2a3a)); body.position.y = 0.95; g.add(body);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 8), new THREE.MeshBasicMaterial({ color })); vest.position.y = 1.25; g.add(vest);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), lam(0xdedede)); head.position.y = 1.95; g.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.2), new THREE.MeshBasicMaterial({ color })); visor.position.set(0, 2.0, 0.33); g.add(visor);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.9), lam(0x111111, 0x000000)); gun.position.set(0.45, 1.3, 0.5); g.add(gun);
  g.userData.vest = vest;
  return g;
}

function newActor(i, human, name) {
  const color = COLORS[i % COLORS.length];
  const a = { name, human, color, m: actorMesh(color), pos: spawnPoint(), yaw: Math.random() * 6.28, pitch: 0, energy: 100, score: 0, tagged: 0,
    alive: true, respawn: 0, shield: 2, cool: 0, dash: 0, dashCool: 0, ai: { strafe: Math.random() < 0.5 ? 1 : -1, t: 0, target: null, react: 0 }, pad: -1 };
  scene.add(a.m);
  return a;
}

function startMatch() {
  buildMap(MAPS[opt.map]);
  actors = []; bolts = [];
  const nh = Math.max(1, Math.min(2, P.count()));
  humans = [];
  for (let i = 0; i < nh; i++) { const a = newActor(i, true, P.name(i) || T.you + (i + 1)); a.pad = i; actors.push(a); humans.push(a); a.m.visible = nh > 1; }
  const nb = [3, 5][opt.bots];
  for (let i = 0; i < nb; i++) actors.push(newActor(nh + i, false, T.bot + ' ' + (i + 1)));
  cams = humans.map(() => new THREE.PerspectiveCamera(72, 1, 0.1, 200));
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

function fire(a) {
  if (a.cool > 0 || !a.alive) return;
  a.cool = a.human ? 0.2 : [0.65, 0.48, 0.34][opt.diff];
  const dir = new THREE.Vector3(Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), Math.cos(a.yaw) * Math.cos(a.pitch));
  if (!a.human) { const err = [0.09, 0.05, 0.025][opt.diff]; dir.x += (Math.random() - 0.5) * err * 2; dir.y += (Math.random() - 0.5) * err; dir.z += (Math.random() - 0.5) * err * 2; dir.normalize(); }
  const m = new THREE.Mesh(boltG, new THREE.MeshBasicMaterial({ color: a.color }));
  const start = a.pos.clone().setY(1.55).addScaledVector(dir, 1.0);
  m.position.copy(start); m.lookAt(start.clone().add(dir)); scene.add(m);
  bolts.push({ m, pos: start, dir, from: a, life: 1.4 });
}

function stepBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; let hit = false;
    for (let s = 0; s < 4 && !hit; s++) {
      b.pos.addScaledVector(b.dir, 80 * dt / 4);
      if (b.pos.y < 0 || b.pos.y > 6 || blocked(b.pos.x, b.pos.z, b.pos.y)) { hit = true; break; }
      for (const a of actors) {
        if (a === b.from || !a.alive) continue;
        const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, dy = 1.3 - b.pos.y;
        if (dx * dx + dz * dz < 0.95 && Math.abs(dy) < 1.0) { hit = true; damage(a, b.from); break; }
      }
    }
    b.m.position.copy(b.pos); b.life -= dt;
    if (hit || b.life <= 0) { scene.remove(b.m); b.m.material.dispose(); bolts.splice(i, 1); }
  }
}

function damage(a, from) {
  if (a.shield > 0) return;
  a.energy -= 25;
  if (a.human) flash(a);
  if (a.energy <= 0) {
    a.alive = false; a.respawn = 2.5; a.m.visible = false; a.tagged++;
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
  state = 'menu'; buildMap(MAPS[opt.map]); actors = []; humans = []; bolts = [];
  document.getElementById('hud').innerHTML = ''; document.getElementById('res').style.display = 'none';
  menuCam = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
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
        a.m.userData.vest.material.color.setHex(a.energy < 40 ? 0xffffff : a.color);
      }
      stepBolts(dt);
      if (left <= 0) endMatch();
    } else if (state === 'results' && P.anyHit(P.A) >= 0) { showMenu(); requestAnimationFrame(frame); return; }

    renderer.setScissorTest(true);
    viewports().forEach((v, i) => {
      const a = humans[i], cam = cams[i];
      cam.aspect = v[2] / v[3]; cam.updateProjectionMatrix();
      cam.position.set(a.pos.x, 1.7, a.pos.z);
      cam.lookAt(a.pos.x + Math.sin(a.yaw) * Math.cos(a.pitch), 1.7 + Math.sin(a.pitch), a.pos.z + Math.cos(a.yaw) * Math.cos(a.pitch));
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
