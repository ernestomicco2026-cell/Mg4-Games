// Calcio elettrico - MG4 Games (MIT). Piccole auto elettriche spingono una palla gigante nella porta avversaria.
// 1 contro 1 o 2 contro 2, da 1 a 2 giocatori più il computer, telecamera unica sul campo. three.js r160 (MIT).
import * as THREE from './three.module.min.js';

const P = window.MG4Pad;
const host = window.MG4Host || null;
const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
  it: { title: 'Calcio <span>elettrico</span>', sub: 'Auto elettriche e una palla gigante · da 1 a 2 giocatori più il computer', players: 'Giocatori',
        teams: 'Squadre', one: '1 contro 1', two: '2 contro 2', time: 'Durata', min: '{n} minuti', start: 'Inizia',
        hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
        ctrl: 'In partita: levetta o croce per guidare · A turbo · Start torna al menu',
        vs: 'G1 contro G2', coop: 'G1 e G2 insieme contro il computer', solo: 'Contro il computer', soloTeam: 'In squadra con il computer',
        teamA: 'Arancioni', teamB: 'Verdi', teamC: 'Blu', goal: 'GOL!', by: 'segna {p}', kick: 'Calcio d’inizio', go: 'VIA!',
        end: 'Fine partita', win: 'Vincono i {t}', draw: 'Pareggio', again: 'A: altra partita · B: menu', boost: 'Turbo', you: 'G{n}', cpu: 'CPU', own: 'autogol' },
  en: { title: 'Electric <span>football</span>', sub: 'Electric cars and a giant ball · 1 to 2 players plus the computer', players: 'Players',
        teams: 'Teams', one: '1 vs 1', two: '2 vs 2', time: 'Length', min: '{n} minutes', start: 'Start',
        hint: 'D-pad: choose · A: start · hold B to exit',
        ctrl: 'In the match: stick or D-pad to drive · A boost · Start back to menu',
        vs: 'P1 against P2', coop: 'P1 and P2 together against the computer', solo: 'Against the computer', soloTeam: 'Teamed up with the computer',
        teamA: 'Orange', teamB: 'Green', teamC: 'Blue', goal: 'GOAL!', by: 'scored by {p}', kick: 'Kick-off', go: 'GO!',
        end: 'Full time', win: '{t} win', draw: 'Draw', again: 'A: play again · B: menu', boost: 'Boost', you: 'P{n}', cpu: 'CPU', own: 'own goal' },
  es: { title: 'Fútbol <span>eléctrico</span>', sub: 'Coches eléctricos y un balón gigante · de 1 a 2 jugadores más el ordenador', players: 'Jugadores',
        teams: 'Equipos', one: '1 contra 1', two: '2 contra 2', time: 'Duración', min: '{n} minutos', start: 'Empezar',
        hint: 'Cruceta: elegir · A: empezar · mantén B para salir',
        ctrl: 'En el partido: palanca o cruceta para conducir · A turbo · Start vuelve al menú',
        vs: 'J1 contra J2', coop: 'J1 y J2 juntos contra el ordenador', solo: 'Contra el ordenador', soloTeam: 'En equipo con el ordenador',
        teamA: 'Naranjas', teamB: 'Verdes', teamC: 'Azules', goal: '¡GOL!', by: 'marca {p}', kick: 'Saque inicial', go: '¡YA!',
        end: 'Final del partido', win: 'Ganan los {t}', draw: 'Empate', again: 'A: otro partido · B: menú', boost: 'Turbo', you: 'J{n}', cpu: 'CPU', own: 'gol en propia' },
  de: { title: 'Elektro-<span>Fußball</span>', sub: 'Elektroautos und ein Riesenball · 1 bis 2 Spieler plus Computer', players: 'Spieler',
        teams: 'Teams', one: '1 gegen 1', two: '2 gegen 2', time: 'Dauer', min: '{n} Minuten', start: 'Start',
        hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden',
        ctrl: 'Im Spiel: Stick oder Steuerkreuz zum Fahren · A Turbo · Start zurück zum Menü',
        vs: 'S1 gegen S2', coop: 'S1 und S2 zusammen gegen den Computer', solo: 'Gegen den Computer', soloTeam: 'Im Team mit dem Computer',
        teamA: 'Orangen', teamB: 'Grünen', teamC: 'Blauen', goal: 'TOR!', by: 'Torschütze {p}', kick: 'Anstoß', go: 'LOS!',
        end: 'Abpfiff', win: 'Die {t} gewinnen', draw: 'Unentschieden', again: 'A: noch ein Spiel · B: Menü', boost: 'Turbo', you: 'S{n}', cpu: 'CPU', own: 'Eigentor' },
  fr: { title: 'Foot <span>électrique</span>', sub: 'Voitures électriques et un ballon géant · de 1 à 2 joueurs plus l’ordinateur', players: 'Joueurs',
        teams: 'Équipes', one: '1 contre 1', two: '2 contre 2', time: 'Durée', min: '{n} minutes', start: 'Commencer',
        hint: 'Croix : choisir · A : commencer · maintenez B pour quitter',
        ctrl: 'En match : stick ou croix pour conduire · A turbo · Start : menu',
        vs: 'J1 contre J2', coop: 'J1 et J2 ensemble contre l’ordinateur', solo: 'Contre l’ordinateur', soloTeam: 'En équipe avec l’ordinateur',
        teamA: 'Orange', teamB: 'Verts', teamC: 'Bleus', goal: 'BUT !', by: 'marqué par {p}', kick: 'Coup d’envoi', go: 'PARTEZ !',
        end: 'Fin du match', win: 'Les {t} gagnent', draw: 'Match nul', again: 'A : rejouer · B : menu', boost: 'Turbo', you: 'J{n}', cpu: 'CPU', own: 'contre son camp' },
  pl: { title: 'Elektryczna <span>piłka</span>', sub: 'Elektryczne auta i wielka piłka · od 1 do 2 graczy plus komputer', players: 'Gracze',
        teams: 'Drużyny', one: '1 na 1', two: '2 na 2', time: 'Czas', min: '{n} minuty', start: 'Start',
        hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść',
        ctrl: 'W meczu: gałka lub krzyżak, aby jechać · A turbo · Start menu',
        vs: 'G1 przeciw G2', coop: 'G1 i G2 razem przeciw komputerowi', solo: 'Przeciw komputerowi', soloTeam: 'W drużynie z komputerem',
        teamA: 'Pomarańczowi', teamB: 'Zieloni', teamC: 'Niebiescy', goal: 'GOL!', by: 'strzelił {p}', kick: 'Rozpoczęcie', go: 'START!',
        end: 'Koniec meczu', win: 'Wygrywają {t}', draw: 'Remis', again: 'A: jeszcze raz · B: menu', boost: 'Turbo', you: 'G{n}', cpu: 'CPU', own: 'samobój' },
  tr: { title: 'Elektrikli <span>futbol</span>', sub: 'Elektrikli arabalar ve dev bir top · 1-2 oyuncu ve bilgisayar', players: 'Oyuncular',
        teams: 'Takımlar', one: '1’e 1', two: '2’ye 2', time: 'Süre', min: '{n} dakika', start: 'Başla',
        hint: 'Yön tuşu: seç · A: başla · çıkmak için B’yi basılı tut',
        ctrl: 'Maçta: sürmek için çubuk veya yön tuşu · A turbo · Start menüye dön',
        vs: 'O1, O2’ye karşı', coop: 'O1 ve O2 birlikte bilgisayara karşı', solo: 'Bilgisayara karşı', soloTeam: 'Bilgisayarla aynı takımda',
        teamA: 'Turuncular', teamB: 'Yeşiller', teamC: 'Maviler', goal: 'GOL!', by: 'golü atan {p}', kick: 'Başlama vuruşu', go: 'BAŞLA!',
        end: 'Maç bitti', win: '{t} kazandı', draw: 'Berabere', again: 'A: yeniden oyna · B: menü', boost: 'Turbo', you: 'O{n}', cpu: 'CPU', own: 'kendi kalesine' },
  pt: { title: 'Futebol <span>elétrico</span>', sub: 'Carros elétricos e uma bola gigante · de 1 a 2 jogadores mais o computador', players: 'Jogadores',
        teams: 'Equipas', one: '1 contra 1', two: '2 contra 2', time: 'Duração', min: '{n} minutos', start: 'Começar',
        hint: 'Cruz: escolher · A: começar · mantém B para sair',
        ctrl: 'No jogo: alavanca ou cruz para conduzir · A turbo · Start volta ao menu',
        vs: 'J1 contra J2', coop: 'J1 e J2 juntos contra o computador', solo: 'Contra o computador', soloTeam: 'Em equipa com o computador',
        teamA: 'Laranjas', teamB: 'Verdes', teamC: 'Azuis', goal: 'GOLO!', by: 'marca {p}', kick: 'Pontapé de saída', go: 'JÁ!',
        end: 'Fim do jogo', win: 'Ganham os {t}', draw: 'Empate', again: 'A: jogar outra vez · B: menu', boost: 'Turbo', you: 'J{n}', cpu: 'CPU', own: 'autogolo' }
});
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m));
function log(m) { try { if (host && host.log) host.log(m); } catch (e) {} }
const hex = c => '#' + c.toString(16).padStart(6, '0');

// ------------------------------------------------------------------ campo e regole
const FX = 60, FZ = 34, GOAL = 10, CAR_R = 2.4, BALL_R = 2.6, BOOST_MAX = 2;
// giocatore 1 caldo, giocatore 2 verde (come nella schermata Giocatori); la terza squadra, del computer, è blu
const ORANGE = 0xff7a3d, GREEN = 0x34c77b, BLUE = 0x3d8bff;
const opt = { players: Math.min(2, Math.max(1, (P.poll(), P.count()))), teams: 0, time: 0 };
let state = 'menu', menuRow = 0, holdB = 0, clock = 0, kickT = 0, msgT = 0, score = [0, 0];
let cars = [], humans = [], teamCol = [ORANGE, BLUE], teamName = [T.teamA, T.teamC], lastTouch = null;

// ------------------------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let SCALE = Math.min(1, (window.devicePixelRatio || 1) * 0.85);
renderer.setPixelRatio(SCALE);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1a2a);
scene.fog = new THREE.Fog(0x0b1a2a, 160, 320);
scene.add(new THREE.HemisphereLight(0xdfefff, 0x2a4a2a, 1.6));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.2); sun.position.set(-30, 90, 40); scene.add(sun);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t;
}
// prato a strisce con le linee del campo, disegnato su una texture sola
const pitch = canvasTex(1200, 680, (g, w, h) => {
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#2f8a3e' : '#349846'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6;
  g.strokeRect(10, 10, w - 20, h - 20);
  g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 10); g.stroke();
  g.beginPath(); g.arc(w / 2, h / 2, 90, 0, 7); g.stroke();
  const gz = GOAL / FZ * h / 2;
  g.strokeRect(10, h / 2 - gz * 1.8, 110, gz * 3.6); g.strokeRect(w - 120, h / 2 - gz * 1.8, 110, gz * 3.6);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, 8, 0, 7); g.fill();
});
const field = new THREE.Mesh(new THREE.PlaneGeometry(FX * 2, FZ * 2), new THREE.MeshStandardMaterial({ map: pitch, roughness: 0.9 }));
field.rotation.x = -Math.PI / 2; scene.add(field);
// bordo intorno al campo (più largo del campo, per le porte)
{
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(FX * 2 + 60, FZ * 2 + 50), new THREE.MeshStandardMaterial({ color: 0x1e3a2a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);
  const wall = new THREE.MeshStandardMaterial({ color: 0xdfe8f0, roughness: 0.4, metalness: 0.2, transparent: true, opacity: 0.55 });
  const side = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), wall); m.position.set(x, 1.1, z); scene.add(m); };
  side(0, -FZ - 0.6, FX * 2 + 2.4, 1.2); side(0, FZ + 0.6, FX * 2 + 2.4, 1.2);
  for (const s of [-1, 1]) { side(s * (FX + 0.6), -(FZ + GOAL) / 2 - 0.5, 1.2, FZ - GOAL + 1); side(s * (FX + 0.6), (FZ + GOAL) / 2 + 0.5, 1.2, FZ - GOAL + 1); }
  // tribune colorate tutto intorno
  const rnd = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  const stand = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 900);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 90 && n < 900; i++) {
    const t = i / 90 * Math.PI * 2, rx = FX + 18 + row * 2.4, rz = FZ + 14 + row * 2.4;
    m4.makeTranslation(Math.cos(t) * rx, 1 + row * 1.6 + rnd() * 0.4, Math.sin(t) * rz);
    stand.setMatrixAt(n, m4); stand.setColorAt(n, col.setHSL(rnd(), 0.6, 0.45 + rnd() * 0.2)); n++;
  }
  stand.count = n; scene.add(stand);
}
// porte: pali bianchi e rete trasparente
function goalMesh(s) {
  const g = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const post = (x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), white); m.position.set(x, y, z); g.add(m); };
  post(0, 3.5, -GOAL, 0.8, 7, 0.8); post(0, 3.5, GOAL, 0.8, 7, 0.8); post(0, 7, 0, 0.8, 0.8, GOAL * 2 + 0.8);
  const net = new THREE.Mesh(new THREE.BoxGeometry(8, 7, GOAL * 2), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 }));
  net.position.set(s * 4, 3.5, 0); g.add(net);
  g.position.x = s * FX; scene.add(g);
}
goalMesh(-1); goalMesh(1);

// palla: sfera a spicchi
const ballTex = canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1a2430';
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) g.fillRect(i * w / 8, j * h / 3 + h / 12, w / 8, h / 6);
});
const ball = { m: new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.35 })), x: 0, z: 0, vx: 0, vz: 0, y: BALL_R, vy: 0 };
scene.add(ball.m);
const shadowTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
function blob(size) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; scene.add(m); return m; }
ball.sh = blob(BALL_R * 3);

// auto: carrozzeria, abitacolo, ruote; anello luminoso sotto le auto dei giocatori
function carMesh(color, ring) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 2.8), paint); body.position.y = 1.0; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 2.2), new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.1, metalness: 0.8 })); cab.position.set(-0.3, 1.9, 0); g.add(cab);
  for (const x of [-1.4, 1.4]) for (const z of [-1.5, 1.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 12), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.62, z); g.add(w); }
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 2.2), new THREE.MeshBasicMaterial({ color: 0xffffe0 })); light.position.set(2.25, 1.1, 0); g.add(light);
  if (ring) { const r = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.6, 32), new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.85 })); r.rotation.x = -Math.PI / 2; r.position.y = 0.06; g.add(r); }
  scene.add(g); return g;
}

// ------------------------------------------------------------------ squadre
function newCar(team, human, pad, role) {
  const color = human ? (pad === 0 ? ORANGE : GREEN) : teamCol[team];
  const tint = human ? color : new THREE.Color(teamCol[team]).multiplyScalar(0.75).getHex();
  return { team, human, pad, role, color, m: carMesh(tint, human ? color : 0), sh: blob(7), x: 0, z: 0, vx: 0, vz: 0, head: 0, boost: BOOST_MAX, boosting: false,
    name: human ? fmt(T.you, { n: pad + 1 }) : T.cpu };
}
function setupTeams() {
  for (const c of cars) { scene.remove(c.m); scene.remove(c.sh); }
  cars = []; humans = [];
  const two = opt.teams === 1;
  // squadra A arancione (giocatore 1); la B è verde se c'è il giocatore 2 contro, altrimenti blu (computer)
  const vs = opt.players === 2 && !two;
  teamCol = [ORANGE, vs ? GREEN : BLUE];
  teamName = [T.teamA, vs ? T.teamB : T.teamC];
  const add = c => { cars.push(c); if (c.human) humans.push(c); };
  add(newCar(0, true, 0, 'att'));
  if (vs) add(newCar(1, true, 1, 'att'));
  else if (opt.players === 2) add(newCar(0, true, 1, 'def'));
  if (two && opt.players === 1) add(newCar(0, false, -1, 'def'));
  const need = two ? 2 : 1;
  while (cars.filter(c => c.team === 1).length < need) add(newCar(1, false, -1, cars.some(c => c.team === 1) ? 'def' : 'att'));
  humans.sort((a, b) => a.pad - b.pad);
}
function kickoff(toTeam) {
  ball.x = 0; ball.z = 0; ball.vx = ball.vz = 0; ball.y = BALL_R + 6; ball.vy = 0;
  const per = [0, 0];
  for (const c of cars) {
    const k = per[c.team]++, s = c.team === 0 ? -1 : 1;
    c.x = s * (c.role === 'def' ? 40 : 22); c.z = (k ? 1 : -1) * (cars.filter(o => o.team === c.team).length > 1 ? 10 : 0);
    c.vx = c.vz = 0; c.head = c.team === 0 ? 0 : Math.PI; c.boost = BOOST_MAX;
  }
  kickT = 2.2; lastTouch = null;
  show(T.kick);
}
function startMatch() {
  setupTeams();
  score = [0, 0]; clock = [120, 240][opt.time];
  document.getElementById('menu').style.display = 'none';
  layoutHud();
  state = 'play';
  kickoff(0);
  log('partita: ' + (opt.teams ? '2 contro 2' : '1 contro 1') + ', giocatori ' + opt.players);
}

// ------------------------------------------------------------------ fisica
function drive(c, ix, iz, dt) {
  const mag = Math.min(1, Math.hypot(ix, iz));
  if (mag > 0.15) {
    const want = Math.atan2(iz, ix);
    let d = want - c.head; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    c.head += Math.max(-1, Math.min(1, d)) * dt * 7;
  }
  if (c.boosting && c.boost > 0) c.boost = Math.max(0, c.boost - dt); else { c.boosting = false; c.boost = Math.min(BOOST_MAX, c.boost + dt * 0.35); }
  const acc = (c.boosting ? 120 : 70) * mag * (c.human ? 1 : 0.82);   // il computer è un po' più lento
  c.vx += Math.cos(c.head) * acc * dt; c.vz += Math.sin(c.head) * acc * dt;
  const drag = Math.exp(-dt * 2.4); c.vx *= drag; c.vz *= drag;
  // aderenza: la velocità di lato si perde in fretta (l'auto non scivola come una saponetta)
  const fx = Math.cos(c.head), fz = Math.sin(c.head), fwd = c.vx * fx + c.vz * fz, side = -c.vx * fz + c.vz * fx;
  const s2 = side * Math.exp(-dt * 6);
  c.vx = fwd * fx - s2 * fz; c.vz = fwd * fz + s2 * fx;
  c.x += c.vx * dt; c.z += c.vz * dt;
  const lim = FX - CAR_R;
  if (c.x < -lim) { c.x = -lim; c.vx = Math.abs(c.vx) * 0.3; } if (c.x > lim) { c.x = lim; c.vx = -Math.abs(c.vx) * 0.3; }
  if (c.z < -FZ + CAR_R) { c.z = -FZ + CAR_R; c.vz = Math.abs(c.vz) * 0.3; } if (c.z > FZ - CAR_R) { c.z = FZ - CAR_R; c.vz = -Math.abs(c.vz) * 0.3; }
}
function physicsBall(dt) {
  const drag = Math.exp(-dt * 0.55); ball.vx *= drag; ball.vz *= drag;
  ball.x += ball.vx * dt; ball.z += ball.vz * dt;
  ball.vy -= 60 * dt; ball.y += ball.vy * dt;
  if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy) > 6 ? -ball.vy * 0.45 : 0; }
  if (ball.z < -FZ + BALL_R) { ball.z = -FZ + BALL_R; ball.vz = Math.abs(ball.vz) * 0.8; }
  if (ball.z > FZ - BALL_R) { ball.z = FZ - BALL_R; ball.vz = -Math.abs(ball.vz) * 0.8; }
  // dentro la porta si va oltre la linea; fuori dalla porta il bordo rimbalza
  const inMouth = Math.abs(ball.z) < GOAL - BALL_R * 0.4;
  if (!inMouth) {
    if (ball.x < -FX + BALL_R) { ball.x = -FX + BALL_R; ball.vx = Math.abs(ball.vx) * 0.8; }
    if (ball.x > FX - BALL_R) { ball.x = FX - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.8; }
  } else if (Math.abs(ball.x) > FX + BALL_R) {
    // la rete ferma la palla
    if (Math.abs(ball.x) > FX + 6) { ball.x = Math.sign(ball.x) * (FX + 6); ball.vx = -ball.vx * 0.2; }
    if (Math.abs(ball.z) > GOAL - BALL_R) { ball.z = Math.sign(ball.z) * (GOAL - BALL_R); ball.vz = -ball.vz * 0.3; }
    return ball.x > 0 ? 0 : 1;        // gol: la squadra 0 attacca a destra
  }
  const sp = Math.hypot(ball.vx, ball.vz);
  if (sp > 60) { ball.vx *= 60 / sp; ball.vz *= 60 / sp; }
  return -1;
}
function hitBall(c) {
  const dx = ball.x - c.x, dz = ball.z - c.z, d = Math.hypot(dx, dz), min = CAR_R + BALL_R;
  if (d >= min || d === 0 || ball.y > BALL_R + 4) return;
  const nx = dx / d, nz = dz / d;
  ball.x = c.x + nx * min; ball.z = c.z + nz * min;
  const rel = (c.vx - ball.vx) * nx + (c.vz - ball.vz) * nz;
  const k = Math.max(0, rel) * 1.2 + 4;
  ball.vx += nx * k; ball.vz += nz * k;
  if (rel > 25) ball.vy = Math.min(22, rel * 0.35);
  lastTouch = c;
}
function carsCollide() {
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = CAR_R * 2;
    if (d >= min || d === 0) continue;
    const nx = dx / d, nz = dz / d, push = (min - d) / 2;
    a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
    const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (rel > 0) { a.vx -= nx * rel * 0.7; a.vz -= nz * rel * 0.7; b.vx += nx * rel * 0.7; b.vz += nz * rel * 0.7; }
  }
}

// computer: si mette dietro la palla rispetto alla porta avversaria e spinge; il difensore resta davanti alla propria porta
function ai(c, dt) {
  const s = c.team === 0 ? 1 : -1, gx = s * FX;                 // porta da attaccare
  const ownX = -s * FX;
  let tx, tz, hurry = false;
  const toGoalX = gx - ball.x, toGoalZ = -ball.z, L = Math.hypot(toGoalX, toGoalZ) || 1;
  const behindX = ball.x - toGoalX / L * 5, behindZ = ball.z - toGoalZ / L * 5;
  const ballOurHalf = (ball.x - 0) * s < 0;
  if (c.role === 'def' && !ballOurHalf) { tx = ownX + s * 18; tz = ball.z * 0.4; }
  else {
    const behind = ((c.x - ball.x) * toGoalX + (c.z - ball.z) * toGoalZ) < 0;
    if (behind) { tx = ball.x; tz = ball.z; hurry = Math.hypot(c.x - ball.x, c.z - ball.z) < 22; }
    else { tx = behindX; tz = behindZ + (c.z > ball.z ? 6 : -6); }
  }
  let ix = tx - c.x, iz = tz - c.z; const n = Math.hypot(ix, iz) || 1;
  const slow = n < 6 ? n / 6 : 1;
  ix = ix / n * slow; iz = iz / n * slow;
  c.boosting = hurry && c.boost > 1.2 && Math.random() < 0.15;
  drive(c, ix, iz, dt);
}

// ------------------------------------------------------------------ schermo
const cam = new THREE.PerspectiveCamera(42, 1, 1, 1000);
let bars = [];
function layoutHud() {
  const el = document.getElementById('bars'); el.innerHTML = ''; bars = [];
  humans.forEach((c, i) => {
    const d = document.createElement('div'); d.className = 'bst';
    d.style.cssText = (i === 0 ? 'left:20px' : 'right:20px') + ';color:' + hex(c.color);
    d.innerHTML = `${c.name} · ${T.boost}<div><i style="background:${hex(c.color)}"></i></div>`;
    el.appendChild(d); bars.push(d.querySelector('i'));
  });
}
function updateHud() {
  const m = Math.max(0, Math.ceil(clock)), mm = Math.floor(m / 60), ss = String(m % 60).padStart(2, '0');
  document.getElementById('top').innerHTML = `<span style="color:${hex(teamCol[0])}">${teamName[0]} ${score[0]}</span><span class="clock">${mm}:${ss}</span><span style="color:${hex(teamCol[1])}">${score[1]} ${teamName[1]}</span>`;
  humans.forEach((c, i) => { bars[i].style.width = Math.round(c.boost / BOOST_MAX * 100) + '%'; });
}
function show(big, small, t) {
  const m = document.getElementById('msg');
  m.innerHTML = big ? big + (small ? '<small>' + small + '</small>' : '') : '';
  msgT = big ? (t || 2) : 0;
}

// ------------------------------------------------------------------ menu
function modeText() {
  if (opt.players === 2) return opt.teams ? T.coop : T.vs;
  return opt.teams ? T.soloTeam : T.solo;
}
function drawMenu() {
  const rows = [[T.players, opt.players], [T.teams, opt.teams ? T.two : T.one], [T.time, fmt(T.min, { n: [2, 4][opt.time] })], [T.start, modeText()]];
  document.getElementById('menu').innerHTML = `<h1>${T.title}</h1><div class="sub">${T.sub}</div>` +
    rows.map((r, i) => `<div class="row${i === menuRow ? ' sel' : ''}"><span>${r[0]}</span><span class="v">${i === 3 ? r[1] : '‹ ' + r[1] + ' ›'}</span></div>`).join('') +
    `<div class="hint">${T.hint}<br>${T.ctrl}</div>`;
}
function showMenu() {
  state = 'menu';
  document.getElementById('menu').style.display = 'flex';
  document.getElementById('top').innerHTML = ''; document.getElementById('bars').innerHTML = ''; show('');
  drawMenu();
}
function menuInput() {
  for (let i = 0; i < Math.max(1, P.count()); i++) {
    if (P.hit(i, P.UP)) { menuRow = (menuRow + 3) % 4; drawMenu(); }
    if (P.hit(i, P.DOWN)) { menuRow = (menuRow + 1) % 4; drawMenu(); }
    const d = P.hit(i, P.RIGHT) ? 1 : P.hit(i, P.LEFT) ? -1 : 0;
    if (d) {
      if (menuRow === 0) opt.players = opt.players === 1 ? 2 : 1;
      if (menuRow === 1) opt.teams = 1 - opt.teams;
      if (menuRow === 2) opt.time = 1 - opt.time;
      drawMenu();
    }
    if (P.hit(i, P.A)) { startMatch(); return; }
  }
}

// ------------------------------------------------------------------ ciclo
let last = performance.now(), frames = 0, fpsT = 0;
function place(c) {
  c.m.position.set(c.x, 0, c.z); c.m.rotation.y = -c.head;
  c.sh.position.set(c.x, 0.03, c.z);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  P.poll();
  let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
  if (b && state === 'menu') { holdB += dt; if (holdB > 2) P.exit(); } else holdB = 0;
  if (msgT > 0 && (msgT -= dt) <= 0) show('');
  const w = window.innerWidth, h = window.innerHeight;

  if (state === 'menu') {
    menuInput();
    const t = now / 1000 * 0.1;
    cam.position.set(Math.cos(t) * 110, 60, Math.sin(t) * 90); cam.lookAt(0, 0, 0);
  } else {
    if (state === 'play') {
      if (kickT > 0) { kickT -= dt; if (kickT <= 0) show(T.go, '', 0.8); }
      else {
        clock -= dt;
        for (const c of cars) {
          if (c.human) {
            const s = P.stick(c.pad, 0);
            c.boosting = (P.down(c.pad, P.A) || P.value(c.pad, P.RT) > 0.3) && c.boost > 0;
            drive(c, s.x, s.y, dt);
          } else ai(c, dt);
        }
        carsCollide();
        for (const c of cars) hitBall(c);
        const scored = physicsBall(dt);
        if (scored >= 0) {
          score[scored]++;
          const who = lastTouch ? (lastTouch.team === scored ? lastTouch.name : lastTouch.name + ' (' + T.own + ')') : '';
          show(T.goal, who ? fmt(T.by, { p: who }) : '', 2.2);
          log('gol: ' + score[0] + '-' + score[1]);
          kickT = 0; state = 'goal'; kickoffWait = 2.2;
        }
        if (clock <= 0 && state === 'play') {
          state = 'end';
          const res = score[0] === score[1] ? T.draw : fmt(T.win, { t: teamName[score[0] > score[1] ? 0 : 1] });
          show(T.end + ' · ' + score[0] + ' - ' + score[1], res + '<br>' + T.again, 1e9);
          log('fine partita ' + score[0] + '-' + score[1]);
          if (cars.some(c => !c.human) && score[0] > score[1]) mg4Record(score[0] - score[1], [2, 4][opt.time] + ' min');
        }
      }
      for (const c of humans) if (P.hit(c.pad, P.START)) { showMenu(); requestAnimationFrame(frame); return; }
    } else if (state === 'goal') {
      physicsBall(dt);
      if ((kickoffWait -= dt) <= 0) { state = 'play'; kickoff(); }
    } else if (state === 'end') {
      if (P.anyHit(P.A) >= 0) startMatch();
      else if (P.anyHit(P.B) >= 0) { showMenu(); requestAnimationFrame(frame); return; }
    }
    for (const c of cars) place(c);
    ball.m.position.set(ball.x, ball.y, ball.z);
    ball.m.rotation.z -= ball.vx * dt / BALL_R; ball.m.rotation.x += ball.vz * dt / BALL_R;
    ball.sh.position.set(ball.x, 0.03, ball.z);
    // la telecamera segue un poco la palla, senza perdere di vista il campo
    const fx = Math.max(-12, Math.min(12, ball.x * 0.2));
    cam.position.lerp(new THREE.Vector3(fx, 76, 62), Math.min(1, dt * 2));
    cam.lookAt(fx, 0, 5);
    updateHud();
  }
  cam.aspect = w / h; cam.updateProjectionMatrix();
  renderer.render(scene, cam);

  frames++; fpsT += dt;
  if (fpsT > 5) {
    const fps = frames / fpsT;
    try { if (host && host.value) host.value('fps', fps.toFixed(0)); } catch (e) {}
    if (state === 'play' && fps < 24 && SCALE > 0.5) {
      SCALE = Math.max(0.5, SCALE - 0.1); renderer.setPixelRatio(SCALE); renderer.setSize(window.innerWidth, window.innerHeight);
      log('qualità: ' + fps.toFixed(0) + ' fps, risoluzione al ' + Math.round(SCALE * 100) + '%');
    }
    frames = 0; fpsT = 0;
  }
  requestAnimationFrame(frame);
}
let kickoffWait = 0;

window.mg4OnResume = () => { last = performance.now(); };
window.addEventListener('resize', () => renderer.setSize(window.innerWidth, window.innerHeight));
window.addEventListener('error', e => log('errore: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'));
showMenu();
requestAnimationFrame(frame);

// 1.0.0: record nell'app (MG4Host.punteggio / punteggioTempo), si salva solo se migliore
function mg4Record(v, mode, tempo) {
  var h = window.MG4Host;
  try { if (!h) return; if (tempo) { if (h.punteggioTempo) h.punteggioTempo('calcio-elettrico', v, mode || ''); } else if (h.punteggio) h.punteggio('calcio-elettrico', v, mode || ''); } catch (e) {}
}
function mg4Serie(vinto) {
  var k = 'mg4-serie-calcio-elettrico', n = 0;
  try { n = vinto ? (parseInt(localStorage.getItem(k), 10) || 0) + 1 : 0; localStorage.setItem(k, String(n)); } catch (e) {}
  if (vinto) mg4Record(n, '');
}
