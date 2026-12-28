/*
 * Arena - MG4 Games
 * Sfida 1 contro 1: stick sinistro muove, stick destro mira e spara
 * (oppure A / grilletto destro). Con un solo pad gioca il computer.
 * Licenza MIT. JavaScript ES5 per il WebView di Android 9.
 */
(function () {
  'use strict';

  // testi in 8 lingue (MG4Lang sceglie quella dell'auto)
  var T = MG4Lang.pick({
    it: { cpuWins: 'Vince il computer', pWins: 'Vince il giocatore %n', point: 'Punto al giocatore %n', cpu: ' (computer)', triple: 'Triplo', turbo: 'Turbo', shield: 'Scudo',
          p1: 'G1', p2: 'G2', vs: '1 contro 1', two: 'Due giocatori: %a  vs  %b', one: 'Un pad collegato: giochi contro il computer', none: 'Collega un pad (o usa la tastiera)',
          pressA: 'Premi A per iniziare', ctrl: 'Stick sinistro muove  ·  stick destro mira e spara  ·  A o grilletto spara  ·  Start pausa',
          first: 'Primo a %n punti  ·  Usare solo con l\'auto ferma', bExit: 'B esce', pause: 'Pausa', items: ['Riprendi', 'Ricomincia', 'Esci'], again: 'A rivincita  ·  B esci' },
    en: { cpuWins: 'The computer wins', pWins: 'Player %n wins', point: 'Point to player %n', cpu: ' (computer)', triple: 'Triple', turbo: 'Turbo', shield: 'Shield',
          p1: 'P1', p2: 'P2', vs: '1 versus 1', two: 'Two players: %a  vs  %b', one: 'One pad connected: you play against the computer', none: 'Connect a pad (or use the keyboard)',
          pressA: 'Press A to start', ctrl: 'Left stick moves  ·  right stick aims and fires  ·  A or trigger fires  ·  Start pause',
          first: 'First to %n points  ·  Use only when parked', bExit: 'B exits', pause: 'Pause', items: ['Resume', 'Restart', 'Exit'], again: 'A rematch  ·  B exit' },
    es: { cpuWins: 'Gana el ordenador', pWins: 'Gana el jugador %n', point: 'Punto para el jugador %n', cpu: ' (ordenador)', triple: 'Triple', turbo: 'Turbo', shield: 'Escudo',
          p1: 'J1', p2: 'J2', vs: '1 contra 1', two: 'Dos jugadores: %a  vs  %b', one: 'Un mando conectado: juegas contra el ordenador', none: 'Conecta un mando (o usa el teclado)',
          pressA: 'Pulsa A para empezar', ctrl: 'Palanca izquierda mueve  ·  palanca derecha apunta y dispara  ·  A o gatillo dispara  ·  Start pausa',
          first: 'Gana quien llegue a %n puntos  ·  Usar solo con el coche parado', bExit: 'B sale', pause: 'Pausa', items: ['Continuar', 'Reiniciar', 'Salir'], again: 'A revancha  ·  B salir' },
    de: { cpuWins: 'Der Computer gewinnt', pWins: 'Spieler %n gewinnt', point: 'Punkt für Spieler %n', cpu: ' (Computer)', triple: 'Dreifach', turbo: 'Turbo', shield: 'Schild',
          p1: 'S1', p2: 'S2', vs: '1 gegen 1', two: 'Zwei Spieler: %a  vs  %b', one: 'Ein Controller verbunden: Du spielst gegen den Computer', none: 'Controller verbinden (oder Tastatur nutzen)',
          pressA: 'A drücken zum Starten', ctrl: 'Linker Stick bewegt  ·  rechter Stick zielt und schießt  ·  A oder Trigger schießt  ·  Start Pause',
          first: 'Wer zuerst %n Punkte hat  ·  Nur im Stand benutzen', bExit: 'B beendet', pause: 'Pause', items: ['Weiter', 'Neu starten', 'Beenden'], again: 'A Revanche  ·  B beenden' },
    fr: { cpuWins: "L'ordinateur gagne", pWins: 'Le joueur %n gagne', point: 'Point pour le joueur %n', cpu: ' (ordinateur)', triple: 'Triple', turbo: 'Turbo', shield: 'Bouclier',
          p1: 'J1', p2: 'J2', vs: '1 contre 1', two: 'Deux joueurs : %a  vs  %b', one: "Une manette connectée : vous jouez contre l'ordinateur", none: 'Connectez une manette (ou utilisez le clavier)',
          pressA: 'Appuyez sur A pour commencer', ctrl: 'Stick gauche : déplacer  ·  stick droit : viser et tirer  ·  A ou gâchette : tirer  ·  Start : pause',
          first: 'Premier à %n points  ·  À utiliser à l\'arrêt', bExit: 'B pour quitter', pause: 'Pause', items: ['Reprendre', 'Recommencer', 'Quitter'], again: 'A revanche  ·  B quitter' },
    pl: { cpuWins: 'Wygrywa komputer', pWins: 'Wygrywa gracz %n', point: 'Punkt dla gracza %n', cpu: ' (komputer)', triple: 'Potrójny', turbo: 'Turbo', shield: 'Tarcza',
          p1: 'G1', p2: 'G2', vs: '1 na 1', two: 'Dwóch graczy: %a  vs  %b', one: 'Jeden pad: grasz przeciw komputerowi', none: 'Podłącz pad (lub użyj klawiatury)',
          pressA: 'Naciśnij A, aby zacząć', ctrl: 'Lewa gałka: ruch  ·  prawa gałka: celowanie i strzał  ·  A lub spust: strzał  ·  Start: pauza',
          first: 'Do %n punktów  ·  Używać tylko na postoju', bExit: 'B wychodzi', pause: 'Pauza', items: ['Wznów', 'Od nowa', 'Wyjdź'], again: 'A rewanż  ·  B wyjdź' },
    tr: { cpuWins: 'Bilgisayar kazandı', pWins: '%n. oyuncu kazandı', point: '%n. oyuncuya sayı', cpu: ' (bilgisayar)', triple: 'Üçlü', turbo: 'Turbo', shield: 'Kalkan',
          p1: 'O1', p2: 'O2', vs: 'Bire bir', two: 'İki oyuncu: %a  vs  %b', one: 'Bir oyun kolu bağlı: bilgisayara karşı oynarsın', none: 'Bir oyun kolu bağla (veya klavye kullan)',
          pressA: 'Başlamak için A\'ya bas', ctrl: 'Sol çubuk hareket  ·  sağ çubuk nişan ve ateş  ·  A veya tetik ateş  ·  Start duraklat',
          first: '%n sayıya ilk ulaşan kazanır  ·  Yalnızca araç dururken', bExit: 'B çıkış', pause: 'Duraklatıldı', items: ['Devam', 'Yeniden başla', 'Çık'], again: 'A rövanş  ·  B çık' },
    pt: { cpuWins: 'O computador ganha', pWins: 'O jogador %n ganha', point: 'Ponto para o jogador %n', cpu: ' (computador)', triple: 'Triplo', turbo: 'Turbo', shield: 'Escudo',
          p1: 'J1', p2: 'J2', vs: '1 contra 1', two: 'Dois jogadores: %a  vs  %b', one: 'Um comando ligado: jogas contra o computador', none: 'Liga um comando (ou usa o teclado)',
          pressA: 'Prime A para começar', ctrl: 'Manípulo esquerdo move  ·  manípulo direito aponta e dispara  ·  A ou gatilho dispara  ·  Start pausa',
          first: 'Primeiro a %n pontos  ·  Usar só com o carro parado', bExit: 'B sai', pause: 'Pausa', items: ['Continuar', 'Recomeçar', 'Sair'], again: 'A desforra  ·  B sair' }
  });

  var W = 1600, H = 600;          // mondo di gioco (stesse proporzioni di 1920x720)
  var WIN_SCORE = 5;
  var canvas = document.getElementById('c');
  var ctx = canvas.getContext('2d');
  var scale = 1;

  var COLORS = ['#3D8BFF', '#FF8A3D'];
  var GLOWS = ['rgba(61,139,255,0.25)', 'rgba(255,138,61,0.25)'];

  // ---------- adattamento allo schermo ----------
  function resize() {
    var ww = window.innerWidth, wh = window.innerHeight;
    var s = Math.min(ww / W, wh / H);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.style.width = Math.floor(W * s) + 'px';
    canvas.style.height = Math.floor(H * s) + 'px';
    canvas.width = Math.floor(W * s * dpr);
    canvas.height = Math.floor(H * s * dpr);
    scale = s * dpr;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- suoni semplici (WebAudio) ----------
  var audio = null;
  function beep(freq, dur, type, vol, slide) {
    try {
      if (!audio) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audio = new AC();
      }
      if (audio.state === 'suspended') audio.resume();
      var t = audio.currentTime;
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
      g.gain.setValueAtTime(vol || 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }

  // ---------- utilita' ----------
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

  // ---------- arene (ostacoli) ----------
  var LAYOUTS = [
    [[760, 180, 80, 240], [380, 80, 60, 140], [1160, 380, 60, 140], [380, 380, 60, 140], [1160, 80, 60, 140]],
    [[700, 270, 200, 60], [420, 140, 160, 40], [1020, 420, 160, 40], [420, 420, 160, 40], [1020, 140, 160, 40]],
    [[560, 120, 50, 160], [990, 320, 50, 160], [780, 40, 40, 120], [780, 440, 40, 120]]
  ];
  var walls = [];
  var layoutIndex = 0;

  function setLayout(i) {
    walls = [];
    var L = LAYOUTS[i % LAYOUTS.length];
    for (var k = 0; k < L.length; k++) walls.push({ x: L[k][0], y: L[k][1], w: L[k][2], h: L[k][3] });
  }

  function circleHitsRect(cx, cy, r, w) {
    var nx = clamp(cx, w.x, w.x + w.w), ny = clamp(cy, w.y, w.y + w.h);
    return dist2(cx, cy, nx, ny) < r * r;
  }

  // ---------- stato ----------
  var state = 'title';      // title | play | round | over
  var paused = false, pauseSel = 0;
  var players = [];
  var bullets = [];
  var particles = [];
  var powers = [];
  var powerTimer = 0;
  var roundTimer = 0;
  var roundMsg = '';
  var shake = 0;
  var showFps = false, fps = 60, fpsAcc = 0, fpsN = 0, fpsReport = 0;
  var cpuMode = true;
  var pausedBy = 0;
  var roundWinner = 0;

  function makePlayer(n) {
    return {
      n: n, x: n === 0 ? 140 : W - 140, y: H / 2, vx: 0, vy: 0,
      ang: n === 0 ? 0 : Math.PI, r: 22, alive: true, score: 0,
      cool: 0, shield: false, triple: 0, turbo: 0, inv: 0,
      pad: n, cpu: false, ai: { t: 0, tx: 0, ty: 0, strafe: 1 }
    };
  }

  function resetRound() {
    bullets = []; powers = []; particles = [];
    powerTimer = 3;
    for (var i = 0; i < 2; i++) {
      var p = players[i];
      p.x = i === 0 ? 140 : W - 140; p.y = H / 2; p.vx = p.vy = 0;
      p.ang = i === 0 ? 0 : Math.PI; p.alive = true; p.cool = 0.4;
      p.shield = false; p.triple = 0; p.turbo = 0; p.inv = 1.0;
    }
  }

  function startMatch() {
    var n = MG4Pad.count();
    cpuMode = n < 2;
    players = [makePlayer(0), makePlayer(1)];
    players[1].cpu = cpuMode;
    layoutIndex = Math.floor(Math.random() * LAYOUTS.length);
    setLayout(layoutIndex);
    resetRound();
    state = 'play';
    paused = false;
    beep(440, 0.12, 'triangle', 0.06, 2);
  }

  // ---------- particelle ----------
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n && particles.length < 320; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(speed * 0.3, speed);
      particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.3, 0.8), max: 0.8, c: color, r: rand(2, 5) });
    }
  }

  // ---------- spari ----------
  function fire(p) {
    var shots = p.triple > 0 ? [-0.22, 0, 0.22] : [0];
    for (var i = 0; i < shots.length; i++) {
      var a = p.ang + shots[i];
      bullets.push({
        x: p.x + Math.cos(a) * (p.r + 6), y: p.y + Math.sin(a) * (p.r + 6),
        vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, owner: p.n, life: 1.6, bounces: 1
      });
    }
    p.cool = p.triple > 0 ? 0.32 : 0.26;
    beep(p.n === 0 ? 660 : 520, 0.07, 'square', 0.03, 0.5);
  }

  // ---------- controlli ----------
  function humanInput(p, dt) {
    var i = p.pad;
    var mv = MG4Pad.stick(i, 0), aim = MG4Pad.stick(i, 1);
    var speed = p.turbo > 0 ? 430 : 300;
    p.vx = mv.x * speed; p.vy = mv.y * speed;
    if (aim.m > 0.35) p.ang = Math.atan2(aim.y, aim.x);
    else if (mv.m > 0.2) p.ang = Math.atan2(mv.y, mv.x);
    var trigger = MG4Pad.down(i, MG4Pad.A) || MG4Pad.down(i, MG4Pad.RT) || MG4Pad.down(i, MG4Pad.RB) || aim.m > 0.6;
    if (trigger && p.cool <= 0) fire(p);
  }

  function lineBlocked(ax, ay, bx, by) {
    for (var s = 1; s < 12; s++) {
      var t = s / 12, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      for (var k = 0; k < walls.length; k++) {
        var w = walls[k];
        if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return true;
      }
    }
    return false;
  }

  function cpuInput(p, dt) {
    var o = players[1 - p.n];
    var ai = p.ai;
    ai.t -= dt;
    var dx = o.x - p.x, dy = o.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    var seen = !lineBlocked(p.x, p.y, o.x, o.y);

    if (ai.t <= 0) {
      ai.t = rand(0.6, 1.4);
      ai.strafe = Math.random() < 0.5 ? -1 : 1;
      // a volte va a prendere un potenziamento vicino
      ai.goal = null;
      for (var k = 0; k < powers.length; k++) {
        if (dist2(p.x, p.y, powers[k].x, powers[k].y) < 420 * 420) { ai.goal = powers[k]; break; }
      }
    }

    var mx = 0, my = 0;
    if (ai.goal && powers.indexOf(ai.goal) >= 0) {
      mx = ai.goal.x - p.x; my = ai.goal.y - p.y;
    } else {
      var want = seen ? 360 : 160;          // se non lo vede, si avvicina
      var toward = (d - want) / 200;
      mx = dx / d * toward + (-dy / d) * ai.strafe * 0.8;
      my = dy / d * toward + (dx / d) * ai.strafe * 0.8;
    }
    // schiva i proiettili vicini
    for (var b = 0; b < bullets.length; b++) {
      var bl = bullets[b];
      if (bl.owner === p.n) continue;
      if (dist2(bl.x, bl.y, p.x, p.y) < 160 * 160) { mx += -bl.vy / 820 * 1.4; my += bl.vx / 820 * 1.4; }
    }
    // si allontana dai bordi
    if (p.x < 80) mx += 1; if (p.x > W - 80) mx -= 1;
    if (p.y < 80) my += 1; if (p.y > H - 80) my -= 1;

    var m = Math.sqrt(mx * mx + my * my);
    var speed = (p.turbo > 0 ? 400 : 270);
    if (m > 0.05) { p.vx = mx / m * speed; p.vy = my / m * speed; } else { p.vx = p.vy = 0; }

    // mira con un po' di imprecisione e anticipo
    var lead = d / 820;
    var tx = o.x + o.vx * lead * 0.6, ty = o.y + o.vy * lead * 0.6;
    var target = Math.atan2(ty - p.y, tx - p.x) + Math.sin(Date.now() / 300) * 0.08;
    var diff = Math.atan2(Math.sin(target - p.ang), Math.cos(target - p.ang));
    p.ang += clamp(diff, -6 * dt, 6 * dt);
    if (seen && Math.abs(diff) < 0.25 && p.cool <= 0 && o.alive) fire(p);
  }

  // ---------- aggiornamento ----------
  function movePlayer(p, dt) {
    var nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    nx = clamp(nx, p.r + 10, W - p.r - 10);
    ny = clamp(ny, p.r + 10, H - p.r - 10);
    var okX = true, okY = true;
    for (var k = 0; k < walls.length; k++) {
      if (circleHitsRect(nx, p.y, p.r, walls[k])) okX = false;
      if (circleHitsRect(p.x, ny, p.r, walls[k])) okY = false;
    }
    if (okX) p.x = nx;
    if (okY) p.y = ny;
  }

  function hitPlayer(p, bulletOwner) {
    if (p.inv > 0) return false;
    if (p.shield) {
      p.shield = false; p.inv = 0.4;
      burst(p.x, p.y, '#9fe7ff', 16, 260);
      beep(300, 0.15, 'sawtooth', 0.04, 0.6);
      return true;
    }
    p.alive = false;
    burst(p.x, p.y, COLORS[p.n], 60, 480);
    burst(p.x, p.y, '#ffffff', 20, 300);
    shake = 0.35;
    beep(120, 0.4, 'sawtooth', 0.07, 0.3);
    var w = players[bulletOwner];
    w.score++;
    roundWinner = w.n;
    if (w.score >= WIN_SCORE) {
      state = 'over';
      roundMsg = w.cpu ? T.cpuWins : T.pWins.replace('%n', w.n + 1);
      if (players[1].cpu) mg4Serie(!w.cpu);   // 1.0.0: record = vittorie di fila contro il computer
      beep(523, 0.15, 'triangle', 0.06); setTimeout(function () { beep(784, 0.3, 'triangle', 0.06); }, 160);
    } else {
      state = 'round';
      roundTimer = 1.6;
      roundMsg = T.point.replace('%n', w.n + 1) + (w.cpu ? T.cpu : '');
    }
    return true;
  }

  function spawnPower() {
    var types = ['triplo', 'scudo', 'turbo'];
    for (var tries = 0; tries < 30; tries++) {
      var x = rand(200, W - 200), y = rand(70, H - 70), ok = true;
      for (var k = 0; k < walls.length; k++) if (circleHitsRect(x, y, 30, walls[k])) ok = false;
      for (var q = 0; q < players.length; q++) if (dist2(x, y, players[q].x, players[q].y) < 120 * 120) ok = false;
      if (ok) { powers.push({ x: x, y: y, t: types[Math.floor(Math.random() * 3)], life: 9 }); return; }
    }
  }

  function update(dt) {
    var i, p;
    for (i = 0; i < 2; i++) {
      p = players[i];
      if (!p.alive) continue;
      p.cool -= dt; p.inv -= dt;
      if (p.triple > 0) p.triple -= dt;
      if (p.turbo > 0) p.turbo -= dt;
      if (state === 'play') { if (p.cpu) cpuInput(p, dt); else humanInput(p, dt); }
      else { p.vx *= 0.9; p.vy *= 0.9; }
      movePlayer(p, dt);
    }

    // proiettili
    for (i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.life -= dt;
      var nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      var bounced = false;
      if (nx < 6 || nx > W - 6) { b.vx = -b.vx; bounced = true; nx = clamp(nx, 6, W - 6); }
      if (ny < 6 || ny > H - 6) { b.vy = -b.vy; bounced = true; ny = clamp(ny, 6, H - 6); }
      for (var k = 0; k < walls.length && !bounced; k++) {
        var w = walls[k];
        if (nx > w.x && nx < w.x + w.w && ny > w.y && ny < w.y + w.h) {
          var inX = b.x > w.x && b.x < w.x + w.w;
          if (inX) b.vy = -b.vy; else b.vx = -b.vx;
          bounced = true; nx = b.x; ny = b.y;
        }
      }
      if (bounced) {
        b.bounces--;
        burst(nx, ny, COLORS[b.owner], 4, 120);
        if (b.bounces < 0) { bullets.splice(i, 1); continue; }
      }
      b.x = nx; b.y = ny;
      if (b.life <= 0) { bullets.splice(i, 1); continue; }
      if (state === 'play') {
        var target = players[1 - b.owner];
        if (target.alive && dist2(b.x, b.y, target.x, target.y) < (target.r + 5) * (target.r + 5)) {
          if (hitPlayer(target, b.owner)) { bullets.splice(i, 1); continue; }
        }
      }
    }

    // potenziamenti
    if (state === 'play') {
      powerTimer -= dt;
      if (powerTimer <= 0 && powers.length < 2) { spawnPower(); powerTimer = rand(5, 8); }
    }
    for (i = powers.length - 1; i >= 0; i--) {
      var pw = powers[i];
      pw.life -= dt;
      if (pw.life <= 0) { powers.splice(i, 1); continue; }
      for (var q = 0; q < 2; q++) {
        p = players[q];
        if (p.alive && dist2(p.x, p.y, pw.x, pw.y) < (p.r + 18) * (p.r + 18)) {
          if (pw.t === 'triplo') p.triple = 8;
          if (pw.t === 'scudo') p.shield = true;
          if (pw.t === 'turbo') p.turbo = 6;
          burst(pw.x, pw.y, '#ffffff', 14, 200);
          beep(880, 0.12, 'triangle', 0.05, 1.5);
          powers.splice(i, 1);
          break;
        }
      }
    }

    // particelle
    for (i = particles.length - 1; i >= 0; i--) {
      var pa = particles[i];
      pa.life -= dt;
      if (pa.life <= 0) { particles.splice(i, 1); continue; }
      pa.x += pa.vx * dt; pa.y += pa.vy * dt;
      pa.vx *= 0.96; pa.vy *= 0.96;
    }

    if (shake > 0) shake -= dt;

    if (state === 'round') {
      roundTimer -= dt;
      if (roundTimer <= 0) {
        layoutIndex++;
        setLayout(layoutIndex);
        resetRound();
        state = 'play';
      }
    }
  }

  // ---------- disegno ----------
  function drawBackground() {
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var x = 0; x <= W; x += 50) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (var y = 0; y <= H; y += 50) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(61,139,255,0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }

  function drawWalls() {
    for (var k = 0; k < walls.length; k++) {
      var w = walls[k];
      ctx.fillStyle = '#1a2230';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#2f3d55';
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x + 1.5, w.y + 1.5, w.w - 3, w.h - 3);
    }
  }

  function drawShip(p) {
    if (!p.alive) return;
    if (p.inv > 0 && Math.floor(p.inv * 12) % 2 === 0) return; // lampeggia all'inizio
    ctx.save();
    ctx.translate(p.x, p.y);
    // alone
    ctx.fillStyle = GLOWS[p.n];
    ctx.beginPath(); ctx.arc(0, 0, p.r + 14, 0, Math.PI * 2); ctx.fill();
    if (p.shield) {
      ctx.strokeStyle = 'rgba(159,231,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, p.r + 9, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.rotate(p.ang);
    ctx.fillStyle = COLORS[p.n];
    ctx.beginPath();
    ctx.moveTo(p.r + 6, 0);
    ctx.lineTo(-p.r, -p.r * 0.8);
    ctx.lineTo(-p.r * 0.45, 0);
    ctx.lineTo(-p.r, p.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(2, 0, 5, 0, Math.PI * 2); ctx.fill();
    if (p.turbo > 0) {
      ctx.fillStyle = 'rgba(255,220,120,' + (0.5 + Math.random() * 0.5) + ')';
      ctx.beginPath(); ctx.moveTo(-p.r * 0.5, -6); ctx.lineTo(-p.r - 14 - Math.random() * 10, 0); ctx.lineTo(-p.r * 0.5, 6); ctx.fill();
    }
    ctx.restore();
  }

  var POWER_STYLE = {
    triplo: { c: '#ffd34d', l: '3' },
    scudo: { c: '#9fe7ff', l: 'S' },
    turbo: { c: '#7dff9a', l: 'T' }
  };

  function drawPowers() {
    var t = Date.now() / 1000;
    for (var i = 0; i < powers.length; i++) {
      var pw = powers[i], st = POWER_STYLE[pw.t];
      if (pw.life < 2 && Math.floor(pw.life * 8) % 2 === 0) continue;
      var r = 16 + Math.sin(t * 5 + i) * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.arc(pw.x, pw.y, r + 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.c;
      ctx.beginPath(); ctx.arc(pw.x, pw.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0a0d12';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(st.l, pw.x, pw.y + 1);
    }
  }

  function drawBullets() {
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      ctx.fillStyle = GLOWS[b.owner];
      ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    }
    ctx.globalAlpha = 1;
  }

  function text(s, x, y, size, color, align) {
    ctx.font = 'bold ' + size + 'px sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(s, x, y);
  }

  function powerLabel(p) {
    var out = [];
    if (p.triple > 0) out.push(T.triple + ' ' + Math.ceil(p.triple));
    if (p.turbo > 0) out.push(T.turbo + ' ' + Math.ceil(p.turbo));
    if (p.shield) out.push(T.shield);
    return out.join('  ');
  }

  function drawHud() {
    text(players[0].score + '   ' + players[1].score, W / 2, 34, 40, '#ffffff');
    text('-', W / 2, 32, 40, 'rgba(255,255,255,0.4)');
    text(T.p1, W / 2 - 110, 34, 22, COLORS[0]);
    text(players[1].cpu ? 'CPU' : T.p2, W / 2 + 110, 34, 22, COLORS[1]);
    text(powerLabel(players[0]), 24, H - 22, 18, COLORS[0], 'left');
    text(powerLabel(players[1]), W - 24, H - 22, 18, COLORS[1], 'right');
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(61,139,255,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }

  function drawTitle() {
    drawBackground();
    var t = Date.now() / 1000;
    var demo = [makePlayer(0), makePlayer(1)];
    demo[0].x = W / 2 - 420; demo[0].y = 150; demo[0].ang = Math.sin(t) * 0.4; demo[0].inv = 0;
    demo[1].x = W / 2 + 420; demo[1].y = 150; demo[1].ang = Math.PI + Math.sin(t + 1) * 0.4; demo[1].inv = 0;
    demo[0].r = demo[1].r = 34;
    drawShip(demo[0]); drawShip(demo[1]);
    text('ARENA', W / 2, 150, 110, '#ffffff');
    text(T.vs, W / 2, 225, 28, 'rgba(255,255,255,0.6)');
    var n = MG4Pad.count();
    var mode = n >= 2 ? T.two.replace('%a', MG4Pad.name(0)).replace('%b', MG4Pad.name(1))
      : (n === 1 ? T.one : T.none);
    text(mode, W / 2, 300, 24, '#9fb3cc');
    if (n > 0 && Math.floor(t * 2) % 2 === 0) text(T.pressA, W / 2, 380, 36, COLORS[0]);
    text(T.ctrl, W / 2, 470, 20, 'rgba(255,255,255,0.55)');
    text(T.first.replace('%n', WIN_SCORE), W / 2, 510, 20, 'rgba(255,255,255,0.4)');
    text(T.bExit, W / 2, 560, 18, 'rgba(255,255,255,0.35)');
  }

  var PAUSE_ITEMS = T.items;

  function drawPause() {
    panel(W / 2 - 220, 140, 440, 320);
    text(T.pause, W / 2, 195, 40, '#ffffff');
    for (var i = 0; i < PAUSE_ITEMS.length; i++) {
      var y = 270 + i * 60, sel = i === pauseSel;
      if (sel) { ctx.fillStyle = 'rgba(61,139,255,0.25)'; ctx.fillRect(W / 2 - 170, y - 24, 340, 48); }
      text(PAUSE_ITEMS[i], W / 2, y, 30, sel ? '#ffffff' : 'rgba(255,255,255,0.55)');
    }
  }

  function drawOver() {
    panel(W / 2 - 330, 150, 660, 300);
    text(roundMsg, W / 2, 220, 48, '#ffffff');
    text(players[0].score + ' - ' + players[1].score, W / 2, 295, 40, 'rgba(255,255,255,0.8)');
    text(T.again, W / 2, 380, 28, COLORS[0]);
  }

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (state === 'title') { drawTitle(); drawFps(); return; }
    if (shake > 0) ctx.translate(rand(-8, 8) * shake, rand(-8, 8) * shake);
    drawBackground();
    drawWalls();
    drawPowers();
    drawBullets();
    drawShip(players[0]);
    drawShip(players[1]);
    drawParticles();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawHud();
    if (state === 'round' && !paused) {
      panel(W / 2 - 330, H / 2 - 45, 660, 90);
      text(roundMsg, W / 2, H / 2, 36, COLORS[roundWinner]);
    }
    if (state === 'over') drawOver();
    if (paused) drawPause();
    drawFps();
  }

  function drawFps() {
    if (!showFps) return;
    text(Math.round(fps) + ' fps', W - 16, 20, 16, '#7dff9a', 'right');
  }

  // ---------- input dei menu ----------
  function anyPadHit(btn) { return MG4Pad.anyHit(btn); }

  function handleMenus() {
    if (anyPadHit(MG4Pad.SELECT) >= 0) showFps = !showFps;

    if (state === 'title') {
      if (anyPadHit(MG4Pad.A) >= 0 || anyPadHit(MG4Pad.START) >= 0) startMatch();
      else if (anyPadHit(MG4Pad.B) >= 0) MG4Pad.exit();
      return;
    }
    if (state === 'over') {
      if (anyPadHit(MG4Pad.A) >= 0) startMatch();
      else if (anyPadHit(MG4Pad.B) >= 0) state = 'title';
      return;
    }
    if (!paused) {
      var who = anyPadHit(MG4Pad.START);
      if (who >= 0) { paused = true; pauseSel = 0; pausedBy = who; MG4Pad.resetMenu(); beep(330, 0.08, 'triangle', 0.04); }
      return;
    }
    // menu di pausa: lo comanda chi l'ha aperto (o chiunque, se quel pad sparisce)
    var i = pausedBy < MG4Pad.count() ? pausedBy : 0;
    var dy = MG4Pad.menuY(i);
    if (dy) { pauseSel = (pauseSel + dy + PAUSE_ITEMS.length) % PAUSE_ITEMS.length; beep(500, 0.04, 'square', 0.02); }
    if (MG4Pad.hit(i, MG4Pad.B) || MG4Pad.hit(i, MG4Pad.START)) { paused = false; return; }
    if (MG4Pad.hit(i, MG4Pad.A)) {
      if (pauseSel === 0) paused = false;
      else if (pauseSel === 1) startMatch();
      else MG4Pad.exit();
    }
  }

  // L'app ci avvisa quando va in secondo piano o si preme "indietro"
  window.mg4OnPause = function () {
    if (state === 'play' || state === 'round') { paused = true; pauseSel = 0; MG4Pad.resetMenu(); }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) window.mg4OnPause(); });

  // ---------- ciclo principale ----------
  var last = 0;
  var raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  function frame(ts) {
    if (!last) last = ts;
    var dt = (ts - last) / 1000;
    last = ts;
    if (dt > 0.05) dt = 0.05; // dopo uno scatto non "salta" avanti
    if (dt < 0) dt = 0;

    fpsAcc += dt; fpsN++;
    if (fpsAcc >= 0.5) {
      fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
      // FPS nei log dell'app (ogni 5 secondi circa)
      fpsReport++;
      if (fpsReport % 10 === 0 && window.MG4Host && MG4Host.value) {
        try { MG4Host.value('fps', String(Math.round(fps))); } catch (e) {}
      }
    }

    MG4Pad.poll();
    handleMenus();
    if (state !== 'title' && !paused) {
      // due passi per fotogramma: collisioni piu' precise a 30 fps
      update(dt / 2); update(dt / 2);
    }
    draw();
    raf(frame);
  }
  raf(frame);
})();
// 1.0.0: record nell'app (MG4Host.punteggio), si salva solo se migliore: vittorie di fila contro il computer
function mg4Serie(vinto) {
  var k = 'mg4-serie-arena', n = 0, h = window.MG4Host;
  try { n = vinto ? (parseInt(localStorage.getItem(k), 10) || 0) + 1 : 0; localStorage.setItem(k, String(n)); } catch (e) {}
  try { if (vinto && h && h.punteggio) h.punteggio('arena', n, ''); } catch (e) {}
}
