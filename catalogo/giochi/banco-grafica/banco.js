// Banco grafica - MG4 Games. Misura fin dove si può spingere la grafica 3D sull'auto.
// Scena: città con palazzi, alberi, sfere lucide, luci e ombre; la telecamera vola intorno.
// 12 livelli di carico crescente, 6 secondi ciascuno (1 s di riscaldamento + 5 s di misura).
// three.js r160 (MIT).
import * as THREE from './three.module.min.js';

const P = window.MG4Pad;
const host = window.MG4Host || null;
const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
  it: { title: 'Banco <span>grafica</span>', sub: 'Quanto può spingersi la grafica 3D su questa auto', auto: 'Test automatico', free: 'Prova libera',
        hint: 'Croce: scegli · A: avvia · tieni premuto B per uscire', lvl: 'Livello', meas: 'misura in corso', warm: 'preparazione',
        res: 'Risultati', fps: 'FPS medi', low: 'FPS minimi', tri: 'Triangoli', calls: 'Disegni', best: 'Livello consigliato (fluido)', play: 'Ancora giocabile',
        none: 'nessuno', again: 'A: menu · croce: guarda un livello', freeHint: 'Croce ←/→: livello · B: menu', stop: 'Test fermato: sotto i 25 FPS',
        names: ['Base', 'Materiali realistici', 'Più oggetti', 'Ombre', 'Città densa', 'Luci colorate', 'Risoluzione piena', 'Tanti disegni',
                'Ombre fini', 'Antialiasing', 'Città enorme', 'Massimo'] },
  en: { title: 'Graphics <span>bench</span>', sub: 'How far 3D graphics can go on this car', auto: 'Automatic test', free: 'Free test',
        hint: 'D-pad: choose · A: start · hold B to exit', lvl: 'Level', meas: 'measuring', warm: 'warming up',
        res: 'Results', fps: 'Average FPS', low: 'Lowest FPS', tri: 'Triangles', calls: 'Draw calls', best: 'Recommended level (smooth)', play: 'Still playable',
        none: 'none', again: 'A: menu · D-pad: view a level', freeHint: 'D-pad ←/→: level · B: menu', stop: 'Test stopped: below 25 FPS',
        names: ['Base', 'Realistic materials', 'More objects', 'Shadows', 'Dense city', 'Coloured lights', 'Full resolution', 'Many draw calls',
                'Fine shadows', 'Antialiasing', 'Huge city', 'Maximum'] },
  es: { title: 'Banco <span>gráfico</span>', sub: 'Hasta dónde llegan los gráficos 3D en este coche', auto: 'Prueba automática', free: 'Prueba libre',
        hint: 'Cruceta: elegir · A: empezar · mantén B para salir', lvl: 'Nivel', meas: 'midiendo', warm: 'preparando',
        res: 'Resultados', fps: 'FPS medios', low: 'FPS mínimos', tri: 'Triángulos', calls: 'Dibujos', best: 'Nivel recomendado (fluido)', play: 'Aún jugable',
        none: 'ninguno', again: 'A: menú · cruceta: ver un nivel', freeHint: 'Cruceta ←/→: nivel · B: menú', stop: 'Prueba detenida: menos de 25 FPS',
        names: ['Base', 'Materiales realistas', 'Más objetos', 'Sombras', 'Ciudad densa', 'Luces de colores', 'Resolución completa', 'Muchos dibujos',
                'Sombras finas', 'Antialiasing', 'Ciudad enorme', 'Máximo'] },
  de: { title: 'Grafik-<span>Test</span>', sub: 'Wie weit 3D-Grafik in diesem Auto gehen kann', auto: 'Automatischer Test', free: 'Freier Test',
        hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden', lvl: 'Stufe', meas: 'Messung läuft', warm: 'Vorbereitung',
        res: 'Ergebnis', fps: 'FPS Schnitt', low: 'FPS Minimum', tri: 'Dreiecke', calls: 'Zeichenaufrufe', best: 'Empfohlene Stufe (flüssig)', play: 'Noch spielbar',
        none: 'keine', again: 'A: Menü · Steuerkreuz: Stufe ansehen', freeHint: 'Steuerkreuz ←/→: Stufe · B: Menü', stop: 'Test gestoppt: unter 25 FPS',
        names: ['Basis', 'Realistische Materialien', 'Mehr Objekte', 'Schatten', 'Dichte Stadt', 'Farbige Lichter', 'Volle Auflösung', 'Viele Zeichenaufrufe',
                'Feine Schatten', 'Kantenglättung', 'Riesige Stadt', 'Maximum'] },
  fr: { title: 'Banc <span>graphique</span>', sub: 'Jusqu\'où peut aller la 3D dans cette voiture', auto: 'Test automatique', free: 'Test libre',
        hint: 'Croix : choisir · A : lancer · maintenez B pour quitter', lvl: 'Niveau', meas: 'mesure en cours', warm: 'préparation',
        res: 'Résultats', fps: 'FPS moyens', low: 'FPS minimum', tri: 'Triangles', calls: 'Appels de dessin', best: 'Niveau conseillé (fluide)', play: 'Encore jouable',
        none: 'aucun', again: 'A : menu · croix : voir un niveau', freeHint: 'Croix ←/→ : niveau · B : menu', stop: 'Test arrêté : moins de 25 FPS',
        names: ['Base', 'Matériaux réalistes', 'Plus d\'objets', 'Ombres', 'Ville dense', 'Lumières colorées', 'Pleine résolution', 'Nombreux dessins',
                'Ombres fines', 'Anticrénelage', 'Ville immense', 'Maximum'] },
  pl: { title: 'Test <span>grafiki</span>', sub: 'Jak daleko może sięgnąć grafika 3D w tym aucie', auto: 'Test automatyczny', free: 'Test swobodny',
        hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść', lvl: 'Poziom', meas: 'pomiar', warm: 'przygotowanie',
        res: 'Wyniki', fps: 'Średnie FPS', low: 'Minimalne FPS', tri: 'Trójkąty', calls: 'Wywołania', best: 'Zalecany poziom (płynnie)', play: 'Jeszcze grywalne',
        none: 'brak', again: 'A: menu · krzyżak: obejrzyj poziom', freeHint: 'Krzyżak ←/→: poziom · B: menu', stop: 'Test zatrzymany: poniżej 25 FPS',
        names: ['Podstawa', 'Realistyczne materiały', 'Więcej obiektów', 'Cienie', 'Gęste miasto', 'Kolorowe światła', 'Pełna rozdzielczość', 'Wiele wywołań',
                'Dokładne cienie', 'Wygładzanie', 'Ogromne miasto', 'Maksimum'] },
  tr: { title: 'Grafik <span>testi</span>', sub: 'Bu araçta 3B grafik nereye kadar gidebilir', auto: 'Otomatik test', free: 'Serbest test',
        hint: 'Yön tuşu: seç · A: başlat · çıkmak için B\'yi basılı tut', lvl: 'Seviye', meas: 'ölçülüyor', warm: 'hazırlanıyor',
        res: 'Sonuçlar', fps: 'Ortalama FPS', low: 'En düşük FPS', tri: 'Üçgen', calls: 'Çizim', best: 'Önerilen seviye (akıcı)', play: 'Hâlâ oynanabilir',
        none: 'yok', again: 'A: menü · yön tuşu: seviyeye bak', freeHint: 'Yön tuşu ←/→: seviye · B: menü', stop: 'Test durdu: 25 FPS altı',
        names: ['Temel', 'Gerçekçi malzemeler', 'Daha çok nesne', 'Gölgeler', 'Yoğun şehir', 'Renkli ışıklar', 'Tam çözünürlük', 'Çok çizim',
                'İnce gölgeler', 'Kenar yumuşatma', 'Dev şehir', 'Maksimum'] },
  pt: { title: 'Banco <span>gráfico</span>', sub: 'Até onde vai o 3D neste carro', auto: 'Teste automático', free: 'Teste livre',
        hint: 'Cruzeta: escolher · A: começar · mantém B para sair', lvl: 'Nível', meas: 'a medir', warm: 'a preparar',
        res: 'Resultados', fps: 'FPS médios', low: 'FPS mínimos', tri: 'Triângulos', calls: 'Desenhos', best: 'Nível recomendado (fluido)', play: 'Ainda jogável',
        none: 'nenhum', again: 'A: menu · cruzeta: ver um nível', freeHint: 'Cruzeta ←/→: nível · B: menu', stop: 'Teste parado: abaixo de 25 FPS',
        names: ['Base', 'Materiais realistas', 'Mais objetos', 'Sombras', 'Cidade densa', 'Luzes coloridas', 'Resolução total', 'Muitos desenhos',
                'Sombras finas', 'Antialiasing', 'Cidade enorme', 'Máximo'] }
});

// ------------------------------------------------------------------ livelli
// box: palazzi (instanced) · tree: alberi (instanced, 2 parti) · sph: sfere dettagliate (instanced, ~2000 triangoli)
// sep: oggetti separati (1 disegno ciascuno) · sh: ombre (0, 1024, 2048) · pl: luci puntiformi
// pr: scala di risoluzione · aa: antialiasing (MSAA 4x) · mat: lambert, standard, physical
const LEVELS = [
  { box: 300,   tree: 200,  sph: 0,   sep: 0,   sh: 0,    pl: 0, pr: 0.75, aa: 0, mat: 'lambert' },
  { box: 800,   tree: 500,  sph: 20,  sep: 0,   sh: 0,    pl: 0, pr: 0.75, aa: 0, mat: 'standard' },
  { box: 2000,  tree: 1200, sph: 60,  sep: 0,   sh: 0,    pl: 0, pr: 0.75, aa: 0, mat: 'standard' },
  { box: 2000,  tree: 1200, sph: 60,  sep: 0,   sh: 1024, pl: 0, pr: 0.75, aa: 0, mat: 'standard' },
  { box: 5000,  tree: 3000, sph: 150, sep: 0,   sh: 1024, pl: 0, pr: 0.75, aa: 0, mat: 'standard' },
  { box: 5000,  tree: 3000, sph: 150, sep: 0,   sh: 1024, pl: 4, pr: 0.75, aa: 0, mat: 'standard' },
  { box: 5000,  tree: 3000, sph: 150, sep: 0,   sh: 1024, pl: 4, pr: 1.0,  aa: 0, mat: 'standard' },
  { box: 5000,  tree: 3000, sph: 150, sep: 300, sh: 1024, pl: 4, pr: 1.0,  aa: 0, mat: 'standard' },
  { box: 5000,  tree: 3000, sph: 300, sep: 300, sh: 2048, pl: 4, pr: 1.0,  aa: 0, mat: 'standard' },
  { box: 5000,  tree: 3000, sph: 300, sep: 300, sh: 2048, pl: 4, pr: 1.0,  aa: 4, mat: 'standard' },
  { box: 12000, tree: 8000, sph: 600, sep: 600, sh: 2048, pl: 8, pr: 1.0,  aa: 4, mat: 'standard' },
  { box: 12000, tree: 8000, sph: 600, sep: 600, sh: 2048, pl: 8, pr: 1.25, aa: 4, mat: 'physical' }
];
const MAXI = { box: 12000, tree: 8000, sph: 600, sep: 600, pl: 8 };
const WARM = 1.0, MEASURE = 5.0;

// ------------------------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
const DPR = window.devicePixelRatio || 1;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.insertBefore(renderer.domElement, document.body.firstChild);
const gl = renderer.getContext();
renderer.info.autoReset = false;   // contiamo scena + copia antialiasing insieme

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc8ef);
scene.fog = new THREE.Fog(0x9fc8ef, 120, 420);
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 800);

const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a5a3a, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
sun.position.set(80, 140, 60);
sun.shadow.camera.left = -150; sun.shadow.camera.right = 150; sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 400; sun.shadow.bias = -0.0005;
scene.add(sun); scene.add(sun.target);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ color: 0x6f8f5a, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

// materiali: tre famiglie, scelte dal livello
function mats(kind, color, rough, metal) {
  if (kind === 'lambert') return new THREE.MeshLambertMaterial({ color });
  if (kind === 'physical') return new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}
const MAT = {};
for (const k of ['lambert', 'standard', 'physical']) {
  MAT[k] = { box: mats(k, 0xffffff, 0.7, 0.1), trunk: mats(k, 0x7a5233, 0.9, 0), leaf: mats(k, 0x3f8f3a, 0.8, 0),
             sph: mats(k, 0xffffff, 0.15, 0.8), sep: mats(k, 0xffffff, 0.5, 0.3) };
}

// numeri casuali ripetibili: ogni prova disegna la stessa città
let seed = 12345;
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function spot(r0, r1) { const a = rnd() * Math.PI * 2, r = r0 + Math.sqrt(rnd()) * (r1 - r0); return [Math.cos(a) * r, Math.sin(a) * r]; }

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();

function instanced(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  scene.add(m); return m;
}
const boxes = instanced(new THREE.BoxGeometry(1, 1, 1), MAT.standard.box, MAXI.box);
const trunks = instanced(new THREE.CylinderGeometry(0.25, 0.35, 2, 8), MAT.standard.trunk, MAXI.tree);
const leaves = instanced(new THREE.ConeGeometry(1.6, 4, 10), MAT.standard.leaf, MAXI.tree);
const spheres = instanced(new THREE.SphereGeometry(2, 40, 26), MAT.standard.sph, MAXI.sph);

seed = 12345;
for (let i = 0; i < MAXI.box; i++) {
  const [x, z] = spot(8, 210), h = 3 + rnd() * rnd() * 34, w = 3 + rnd() * 6, d = 3 + rnd() * 6;
  m4.compose(v.set(x, h / 2, z), q.setFromAxisAngle(s.set(0, 1, 0), rnd() * 3), s.set(w, h, d));
  boxes.setMatrixAt(i, m4);
  boxes.setColorAt(i, col.setHSL(0.55 + rnd() * 0.15, 0.15 + rnd() * 0.2, 0.45 + rnd() * 0.35));
}
for (let i = 0; i < MAXI.tree; i++) {
  const [x, z] = spot(5, 230), k = 0.7 + rnd() * 0.8;
  m4.compose(v.set(x, k, z), q.identity(), s.set(k, k, k)); trunks.setMatrixAt(i, m4);
  m4.compose(v.set(x, 3.6 * k, z), q.identity(), s.set(k, k, k)); leaves.setMatrixAt(i, m4);
  leaves.setColorAt(i, col.setHSL(0.27 + rnd() * 0.08, 0.5, 0.3 + rnd() * 0.15));
}
for (let i = 0; i < MAXI.sph; i++) {
  const [x, z] = spot(10, 180);
  m4.compose(v.set(x, 2 + rnd() * 10, z), q.identity(), s.setScalar(0.6 + rnd()));
  spheres.setMatrixAt(i, m4);
  spheres.setColorAt(i, col.setHSL(rnd(), 0.7, 0.55));
}
// oggetti separati: ognuno è un disegno a sé (misura il costo delle chiamate di disegno)
const sepGeo = new THREE.TorusKnotGeometry(1.2, 0.4, 64, 10);
const seps = [];
for (let i = 0; i < MAXI.sep; i++) {
  const m = new THREE.Mesh(sepGeo, MAT.standard.sep.clone());
  m.material.color.setHSL(rnd(), 0.8, 0.55);
  const [x, z] = spot(10, 160); m.position.set(x, 3 + rnd() * 8, z);
  m.castShadow = true; m.visible = false; scene.add(m); seps.push(m);
}
const pls = [];
for (let i = 0; i < MAXI.pl; i++) {
  const l = new THREE.PointLight(new THREE.Color().setHSL(i / MAXI.pl, 1, 0.6), 0, 90, 1.5);
  scene.add(l); pls.push(l);
}

// ------------------------------------------------------------------ applica un livello
let target = null, curLevel = -1;
function apply(i) {
  const L = LEVELS[i];
  curLevel = i;
  boxes.count = L.box; trunks.count = L.tree; leaves.count = L.tree; spheres.count = L.sph;
  const M = MAT[L.mat];
  boxes.material = M.box; trunks.material = M.trunk; leaves.material = M.leaf; spheres.material = M.sph;
  seps.forEach((m, k) => { m.visible = k < L.sep; });
  pls.forEach((l, k) => { l.intensity = k < L.pl ? 400 : 0; l.visible = k < L.pl; });
  renderer.shadowMap.enabled = L.sh > 0;
  sun.castShadow = L.sh > 0;
  if (L.sh > 0 && sun.shadow.mapSize.x !== L.sh) {
    sun.shadow.mapSize.set(L.sh, L.sh);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  renderer.setPixelRatio(Math.min(2, DPR * L.pr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (target) { target.dispose(); target = null; }
  if (L.aa > 0 && renderer.capabilities.isWebGL2) {
    const w = Math.floor(window.innerWidth * DPR * L.pr), h = Math.floor(window.innerHeight * DPR * L.pr);
    target = new THREE.WebGLRenderTarget(w, h, { samples: L.aa, type: THREE.UnsignedByteType });
  }
  scene.traverse(o => { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); } });
}

// copia del bersaglio antialiasing sullo schermo
const blitScene = new THREE.Scene(), blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const blitMat = new THREE.MeshBasicMaterial({ toneMapped: false });
blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blitMat));

function render() {
  renderer.info.reset();
  if (target) {
    renderer.setRenderTarget(target); renderer.render(scene, camera);
    renderer.setRenderTarget(null); blitMat.map = target.texture; renderer.render(blitScene, blitCam);
  } else renderer.render(scene, camera);
}

// ------------------------------------------------------------------ interfaccia
const $ = id => document.getElementById(id);
const gpu = (() => {
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }
  catch (e) { return '?'; }
})();
const info = gpu + ' · WebGL ' + (renderer.capabilities.isWebGL2 ? '2' : '1') + ' · ' + window.innerWidth + '×' + window.innerHeight + ' @' + DPR;

let state = 'menu', menuRow = 0, results = [], levelT = 0, frames = [], stopped = false, holdB = 0, view = 0;

function drawMenu() {
  $('menu').style.display = 'flex'; $('res').style.display = 'none'; $('hud').style.display = 'none';
  $('menu').innerHTML = '<h1>' + T.title + '</h1><div class="sub">' + T.sub + '</div>' +
    [T.auto, T.free].map((t, i) => '<div class="row' + (i === menuRow ? ' sel' : '') + '">' + t + '</div>').join('') +
    '<div class="hint">' + T.hint + '</div><div class="gpu">' + info + '</div>';
}

function hud(txt) { $('hud').style.display = 'block'; $('hud').innerHTML = txt; }

function startAuto() {
  state = 'auto'; results = []; stopped = false;
  $('menu').style.display = 'none'; $('res').style.display = 'none';
  if (host && host.log) try { host.log('banco: inizio test · ' + info); } catch (e) {}
  startLevel(0);
}
function startLevel(i) { apply(i); levelT = 0; frames = []; }

function startFree(i) {
  state = 'free'; view = i; apply(i); frames = [];
  $('menu').style.display = 'none'; $('res').style.display = 'none';
}

function stats() {
  const ok = frames.filter(f => f > 0);
  if (!ok.length) return { fps: 0, low: 0 };
  const avg = ok.reduce((a, b) => a + b, 0) / ok.length;
  const sorted = ok.slice().sort((a, b) => b - a);
  const p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.01))];
  return { fps: 1 / avg, low: 1 / p99 };
}

function showResults() {
  state = 'res'; $('hud').style.display = 'none';
  let best = -1, play = -1;
  results.forEach((r, i) => { if (r.fps >= 55 && r.low >= 40) best = i; if (r.fps >= 30) play = i; });
  const c = r => r.fps >= 55 ? 'g' : r.fps >= 30 ? 'y' : 'r';
  let h = '<h2>' + T.res + '</h2><table><tr><th>' + T.lvl + '</th><th></th><th>' + T.fps + '</th><th>' + T.low + '</th><th>' + T.tri +
    '</th><th>' + T.calls + '</th></tr>';
  results.forEach((r, i) => {
    h += '<tr class="' + c(r) + '"><td>' + (i + 1) + '</td><td class="n">' + T.names[i] + '</td><td>' + r.fps.toFixed(0) + '</td><td>' + r.low.toFixed(0) +
      '</td><td>' + fmt(r.tri) + '</td><td>' + r.calls + '</td></tr>';
  });
  h += '</table><div class="sum">' + T.best + ': <b>' + (best >= 0 ? (best + 1) + ' · ' + T.names[best] : T.none) + '</b> &nbsp; · &nbsp; ' +
    T.play + ': <b>' + (play >= 0 ? (play + 1) + ' · ' + T.names[play] : T.none) + '</b></div>' +
    (stopped ? '<div class="hint">' + T.stop + '</div>' : '') + '<div class="hint">' + T.again + '</div>';
  $('res').innerHTML = h; $('res').style.display = 'flex';
  const line = results.map((r, i) => (i + 1) + ':' + r.fps.toFixed(0) + '/' + r.low.toFixed(0)).join(' ');
  if (host) try {
    host.log('banco: risultati (livello: fps medi/minimi) ' + line + ' · consigliato ' + (best + 1) + ' · giocabile ' + (play + 1));
    host.value('consigliato', String(best + 1)); host.value('giocabile', String(play + 1));
  } catch (e) {}
}
function fmt(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? (n / 1e3).toFixed(0) + ' k' : String(n); }

// ------------------------------------------------------------------ ciclo
let last = performance.now(), t = 0, liveT = 0, liveN = 0, liveFps = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dtr = (now - last) / 1000; last = now;
  const dt = Math.min(0.1, dtr);
  t += dt;
  P.poll();
  let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
  if (b && state === 'menu') { holdB += dt; if (holdB > 2) P.exit(); } else holdB = 0;

  // telecamera che vola intorno alla città
  const a = t * 0.12, r = 95 + Math.sin(t * 0.2) * 25;
  camera.position.set(Math.cos(a) * r, 52 + Math.sin(t * 0.3) * 8, Math.sin(a) * r);   // sopra i tetti (max ~37 m)
  camera.lookAt(0, 4, 0);
  pls.forEach((l, k) => { const b2 = t * 0.5 + k * 0.8; l.position.set(Math.cos(b2) * (40 + k * 8), 8, Math.sin(b2) * (40 + k * 8)); });
  sun.target.position.set(0, 0, 0);

  if (state === 'menu') {
    if (curLevel !== 1) apply(1);
    for (let i = 0; i < Math.max(1, P.count()); i++) {
      if (P.hit(i, P.UP) || P.hit(i, P.DOWN)) { menuRow = 1 - menuRow; drawMenu(); }
      if (P.hit(i, P.A)) { if (menuRow === 0) startAuto(); else startFree(0); return; }
    }
  } else if (state === 'auto') {
    levelT += dtr;
    if (levelT > WARM) frames.push(dtr);
    const L = curLevel;
    hud('<b>' + T.lvl + ' ' + (L + 1) + '/' + LEVELS.length + '</b> · ' + T.names[L] + '<br><small>' + (levelT < WARM ? T.warm : T.meas) +
      ' · ' + (frames.length ? (1 / (frames.slice(-30).reduce((x, y) => x + y, 0) / Math.min(30, frames.length))).toFixed(0) : '–') + ' FPS</small>');
    if (levelT >= WARM + MEASURE) {
      const st = stats();
      results.push({ fps: st.fps, low: st.low, tri: renderer.info.render.triangles, calls: renderer.info.render.calls });
      if (host) try { host.value('livello' + (L + 1), st.fps.toFixed(0) + '/' + st.low.toFixed(0)); } catch (e) {}
      if (st.fps < 25) stopped = L < LEVELS.length - 1;
      if (st.fps < 25 || L + 1 >= LEVELS.length) showResults(); else startLevel(L + 1);
    }
    for (let i = 0; i < P.count(); i++) if (P.hit(i, P.B)) { drawMenu(); state = 'menu'; }
  } else if (state === 'free' || state === 'res') {
    if (state === 'free') {
      liveT += dtr; liveN++;
      if (liveT >= 0.5) { liveFps = liveN / liveT; liveT = 0; liveN = 0; }
      hud('<b>' + T.lvl + ' ' + (view + 1) + '/' + LEVELS.length + '</b> · ' + T.names[view] + ' · ' + liveFps.toFixed(0) + ' FPS<br><small>' +
        T.tri + ' ' + fmt(renderer.info.render.triangles) + ' · ' + T.calls + ' ' + renderer.info.render.calls + ' · ' + T.freeHint + '</small>');
    }
    for (let i = 0; i < Math.max(1, P.count()); i++) {
      const d = P.hit(i, P.RIGHT) ? 1 : P.hit(i, P.LEFT) ? -1 : 0;
      if (d) { startFree(state === 'res' ? Math.max(0, results.length - 1) : (view + d + LEVELS.length) % LEVELS.length); }
      if (state === 'res' && P.hit(i, P.A)) { state = 'menu'; drawMenu(); }
      else if (state === 'free' && P.hit(i, P.B)) { state = 'menu'; drawMenu(); }
    }
  }
  render();
}

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); if (curLevel >= 0) apply(curLevel); });
camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
apply(1);
drawMenu();
requestAnimationFrame(frame);
