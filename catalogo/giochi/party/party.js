// Party a minigiochi - MG4 Games (MIT). Da 1 a 4 giocatori (più il computer): sfide brevi una dopo l'altra, classifica finale.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Party', sub: 'Minigiochi veloci da fare insieme · fino a 4 giocatori', rounds: 'Sfide', fill: 'Completa con il computer', yes: 'Sì', no: 'No',
      names: ['Corsa a tasti', 'Riflessi', 'Pioggia di stelle', 'Ferma al centro'],
      how: ['Premi A più veloce che puoi!', 'Premi A appena diventa VERDE (non prima!)', 'Prendi più stelle che puoi con la levetta', 'Premi A per fermare la barra sulla linea'],
      ready: 'Pronti…', go: 'VIA!', early: 'Troppo presto!', round: 'Sfida', of: 'di', points: 'punti', ranking: 'Classifica', ctrl: 'Start: menu', next: 'A: prossima sfida' },
    en: { title: 'Party', sub: 'Quick minigames to play together · up to 4 players', rounds: 'Challenges', fill: 'Fill with computer players', yes: 'Yes', no: 'No',
      names: ['Button race', 'Reflexes', 'Star shower', 'Stop in the middle'],
      how: ['Press A as fast as you can!', 'Press A as soon as it turns GREEN (not before!)', 'Grab as many stars as you can with the stick', 'Press A to stop the bar on the line'],
      ready: 'Ready…', go: 'GO!', early: 'Too early!', round: 'Challenge', of: 'of', points: 'points', ranking: 'Ranking', ctrl: 'Start: menu', next: 'A: next challenge' },
    es: { title: 'Fiesta', sub: 'Minijuegos rápidos para jugar juntos · hasta 4 jugadores', rounds: 'Retos', fill: 'Completar con el ordenador', yes: 'Sí', no: 'No',
      names: ['Carrera de botones', 'Reflejos', 'Lluvia de estrellas', 'Para en el centro'],
      how: ['¡Pulsa A lo más rápido que puedas!', 'Pulsa A en cuanto se ponga VERDE (¡no antes!)', 'Coge todas las estrellas que puedas con la palanca', 'Pulsa A para parar la barra en la línea'],
      ready: 'Preparados…', go: '¡YA!', early: '¡Demasiado pronto!', round: 'Reto', of: 'de', points: 'puntos', ranking: 'Clasificación', ctrl: 'Start: menú', next: 'A: siguiente reto' },
    de: { title: 'Party', sub: 'Schnelle Minispiele für alle · bis zu 4 Spieler', rounds: 'Aufgaben', fill: 'Mit Computer auffüllen', yes: 'Ja', no: 'Nein',
      names: ['Tastenrennen', 'Reaktion', 'Sternenregen', 'Stopp in der Mitte'],
      how: ['Drück A so schnell du kannst!', 'Drück A, sobald es GRÜN wird (nicht vorher!)', 'Sammle mit dem Stick so viele Sterne wie möglich', 'Drück A, um den Balken auf der Linie zu stoppen'],
      ready: 'Achtung…', go: 'LOS!', early: 'Zu früh!', round: 'Aufgabe', of: 'von', points: 'Punkte', ranking: 'Rangliste', ctrl: 'Start: Menü', next: 'A: nächste Aufgabe' },
    fr: { title: 'Party', sub: 'Mini-jeux rapides à jouer ensemble · jusqu\'à 4 joueurs', rounds: 'Défis', fill: 'Compléter avec l\'ordinateur', yes: 'Oui', no: 'Non',
      names: ['Course aux boutons', 'Réflexes', 'Pluie d\'étoiles', 'Stop au milieu'],
      how: ['Appuyez sur A le plus vite possible !', 'Appuyez sur A dès que c\'est VERT (pas avant !)', 'Attrapez le plus d\'étoiles avec le stick', 'Appuyez sur A pour arrêter la barre sur la ligne'],
      ready: 'Prêts…', go: 'PARTEZ !', early: 'Trop tôt !', round: 'Défi', of: 'sur', points: 'points', ranking: 'Classement', ctrl: 'Start : menu', next: 'A : défi suivant' },
    pl: { title: 'Impreza', sub: 'Szybkie minigry dla wszystkich · do 4 graczy', rounds: 'Wyzwania', fill: 'Uzupełnij komputerem', yes: 'Tak', no: 'Nie',
      names: ['Wyścig przycisków', 'Refleks', 'Deszcz gwiazd', 'Zatrzymaj na środku'],
      how: ['Wciskaj A jak najszybciej!', 'Wciśnij A, gdy zrobi się ZIELONE (nie wcześniej!)', 'Zbierz gałką jak najwięcej gwiazd', 'Wciśnij A, aby zatrzymać pasek na linii'],
      ready: 'Uwaga…', go: 'START!', early: 'Za wcześnie!', round: 'Wyzwanie', of: 'z', points: 'pkt', ranking: 'Ranking', ctrl: 'Start: menu', next: 'A: następne wyzwanie' },
    tr: { title: 'Parti', sub: 'Birlikte oynanan hızlı mini oyunlar · 4 oyuncuya kadar', rounds: 'Görev', fill: 'Bilgisayarla tamamla', yes: 'Evet', no: 'Hayır',
      names: ['Tuş yarışı', 'Refleks', 'Yıldız yağmuru', 'Ortada durdur'],
      how: ['A tuşuna olabildiğince hızlı bas!', 'YEŞİL olunca A\'ya bas (önce değil!)', 'Çubukla olabildiğince çok yıldız topla', 'Çubuğu çizgide durdurmak için A\'ya bas'],
      ready: 'Hazır…', go: 'BAŞLA!', early: 'Çok erken!', round: 'Görev', of: '/', points: 'puan', ranking: 'Sıralama', ctrl: 'Start: menü', next: 'A: sonraki görev' },
    pt: { title: 'Festa', sub: 'Minijogos rápidos para jogar juntos · até 4 jogadores', rounds: 'Desafios', fill: 'Completar com o computador', yes: 'Sim', no: 'Não',
      names: ['Corrida de botões', 'Reflexos', 'Chuva de estrelas', 'Pára no meio'],
      how: ['Carrega no A o mais depressa possível!', 'Carrega no A assim que ficar VERDE (não antes!)', 'Apanha o máximo de estrelas com o manípulo', 'Carrega no A para parar a barra na linha'],
      ready: 'Preparados…', go: 'JÁ!', early: 'Cedo demais!', round: 'Desafio', of: 'de', points: 'pontos', ranking: 'Classificação', ctrl: 'Start: menu', next: 'A: próximo desafio' }
  });
  const PC = ['#3df2ff', '#ff4fd8', '#7cff5c', '#ffd34a'];
  const opt = { rounds: 0, fill: 0, level: 1 };
  let state = 'menu', players, round, total, game, phase, pt, res;
  function newParty() {
    const nh = Math.max(1, Math.min(4, P.count())), n = opt.fill === 0 ? 4 : Math.max(2, nh);
    players = []; for (let i = 0; i < n; i++) players.push({ i, human: i < nh, name: i < nh ? C.player + ' ' + (i + 1) : C.cpu + ' ' + (i - nh + 1), score: 0 });
    total = [5, 10][opt.rounds]; round = 0; nextGame(); A.log('party: ' + nh + ' giocatori, ' + total + ' sfide');
  }
  let bag = [];
  function nextGame() {
    round++; if (!bag.length) bag = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    game = { k: bag.pop(), v: players.map(() => 0), done: players.map(() => false), t: 0 };
    phase = 'intro'; pt = 2.6; state = 'play';
    if (game.k === 1) game.green = 1.5 + Math.random() * 3;
    if (game.k === 2) { game.pos = players.map((p, i) => ({ x: 700 + i * 170, y: 400 })); game.stars = []; }
    if (game.k === 3) { game.speed = 1.6 + Math.random(); game.bars = players.map(() => Math.random()); }
  }
  const lv = () => [0.75, 1, 1.25][opt.level];
  function playGame(dt) {
    const g = game; g.t += dt;
    players.forEach((p, i) => {
      const a = p.human ? P.hit(i, P.A) : false;
      if (g.k === 0) { // corsa a tasti: 10 secondi
        if (g.t < 10) { if (a) g.v[i]++; if (!p.human && Math.random() < dt * (5.5 + Math.random() * 2) * lv()) g.v[i]++; }
      } else if (g.k === 1) { // riflessi
        if (g.done[i]) return;
        const press = a || (!p.human && g.t > g.green + (0.22 + Math.random() * 0.25) / lv());
        if (press) { g.done[i] = true; g.v[i] = g.t < g.green ? -1 : g.t - g.green; }
      } else if (g.k === 2) { // pioggia di stelle: 20 secondi
        const q = g.pos[i];
        if (p.human) { const s = P.stick(i, 0); q.x += s.x * 620 * dt; q.y += s.y * 620 * dt; }
        else { const st = g.stars.reduce((b, s) => (!b || Math.hypot(s.x - q.x, s.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y)) ? s : b, null); if (st) { const d = Math.hypot(st.x - q.x, st.y - q.y) || 1; q.x += (st.x - q.x) / d * 430 * lv() * dt; q.y += (st.y - q.y) / d * 430 * lv() * dt; } }
        q.x = Math.max(440, Math.min(1480, q.x)); q.y = Math.max(140, Math.min(660, q.y));
      } else if (g.k === 3) { // ferma al centro
        if (g.done[i]) return;
        g.bars[i] = (g.bars[i] + dt * g.speed) % 2;
        const pos = g.bars[i] < 1 ? g.bars[i] : 2 - g.bars[i];
        if (a || (!p.human && Math.abs(pos - 0.5) < 0.04 * (2 - lv()) + Math.random() * 0.03 && Math.random() < 0.5)) { g.done[i] = true; g.v[i] = Math.abs(pos - 0.5); g.bars[i] = pos; }
      }
    });
    if (g.k === 2) {
      if (Math.random() < dt * 3) g.stars.push({ x: 460 + Math.random() * 1000, y: 140 + Math.random() * 500, t: 4 });
      for (const s of g.stars) { s.t -= dt; players.forEach((p, i) => { if (!s.got && Math.hypot(s.x - g.pos[i].x, s.y - g.pos[i].y) < 50) { s.got = true; g.v[i]++; } }); }
      g.stars = g.stars.filter(s => !s.got && s.t > 0);
    }
    const end = g.k === 0 ? g.t >= 10 : g.k === 2 ? g.t >= 20 : g.done.every(d => d) || g.t > 12;
    if (end) finish();
  }
  function finish() {
    const g = game, sc = players.map((p, i) => {
      if (g.k === 1) return g.v[i] < 0 || !g.done[i] ? -1e9 : -g.v[i];
      if (g.k === 3) return g.done[i] ? -g.v[i] : -1e9;
      return g.v[i];
    });
    const order = players.map((p, i) => i).sort((a, b) => sc[b] - sc[a]);
    const pts = [4, 2, 1, 0];
    res = order.map((i, r) => { const got = sc[i] <= -1e8 ? 0 : pts[r]; players[i].score += got; return { i, got }; });
    phase = 'result';
  }
  // ------------------------------------------------ disegno
  function token(x, y, i, r) { A.shadow(x + 4, y + r * 0.9, r, r * 0.35, 0.35); A.glow(x, y, r * 2, PC[i], 0.35); A.ball(x, y, r, PC[i], '#111'); text(String(i + 1), x, y + 2, r * 0.9, '#101418', 'center', 900); }
  function drawGame(t) {
    const g = game;
    text(T.round + ' ' + round + ' ' + T.of + ' ' + total + ' · ' + T.names[g.k], 960, 50, 34, '#fff', 'center', 800);
    if (g.k === 0) {
      players.forEach((p, i) => {
        const y = 170 + i * 120, w = Math.min(1, g.v[i] / 80);
        ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(360, y, 1200, 70, 35); ctx.fill();
        const gr = ctx.createLinearGradient(360, 0, 1560, 0); gr.addColorStop(0, PC[i]); gr.addColorStop(1, '#fff'); ctx.fillStyle = gr; rr(360, y, Math.max(70, 1200 * w), 70, 35); ctx.fill();
        token(360 + Math.max(35, 1200 * w - 35), y + 35, i, 40); text(p.name + ' · ' + g.v[i], 340, y + 35, 24, '#fff', 'right', 700);
      });
      text(Math.max(0, 10 - g.t).toFixed(1), 960, 680, 40, '#ffd34a', 'center', 900);
    } else if (g.k === 1) {
      const green = g.t >= g.green;
      A.glow(960, 360, 260, green ? '#7cff5c' : '#ff4f6a', 0.8); A.ball(960, 360, 140, green ? '#7cff5c' : '#ff4f6a', '#200');
      players.forEach((p, i) => { const x = 360 + i * 400; token(x, 640, i, 34); text(g.done[i] ? (g.v[i] < 0 ? T.early : g.v[i].toFixed(3) + ' s') : '…', x + 50, 640, 26, '#fff', 'left', 700); });
    } else if (g.k === 2) {
      ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(420, 120, 1080, 560, 30); ctx.fill();
      for (const s of g.stars) { A.glow(s.x, s.y, 40, '#ffd34a', Math.min(1, s.t)); text('★', s.x, s.y + 2, 46, '#ffe680', 'center'); }
      players.forEach((p, i) => token(g.pos[i].x, g.pos[i].y, i, 30));
      players.forEach((p, i) => text(p.name + ': ' + g.v[i], 60, 160 + i * 50, 26, PC[i], 'left', 700));
      text(Math.max(0, 20 - g.t).toFixed(0), 1700, 360, 64, '#ffd34a', 'center', 900);
    } else {
      players.forEach((p, i) => {
        const y = 170 + i * 120, pos = g.bars[i] < 1 ? g.bars[i] : 2 - g.bars[i];
        ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(460, y, 1000, 60, 30); ctx.fill();
        ctx.fillStyle = 'rgba(124,255,92,.35)'; ctx.fillRect(935, y, 50, 60); ctx.fillStyle = '#7cff5c'; ctx.fillRect(957, y - 8, 6, 76);
        token(460 + pos * 1000, y + 30, i, 32); text(p.name, 440, y + 30, 24, '#fff', 'right', 700);
        if (g.done[i]) text(Math.round((1 - g.v[i] * 2) * 100) + '%', 1480, y + 30, 26, '#ffd34a', 'left', 800);
      });
    }
  }
  function draw(t) {
    A.backdrop('#3a1a5a', '#0a0414');
    if (phase === 'intro') {
      A.outlined(T.names[game.k], 960, 260, 80, '#ffd34a');
      text(T.how[game.k], 960, 380, 34, '#fff', 'center', 600);
      A.outlined(pt > 0.8 ? T.ready : T.go, 960, 520, 64, pt > 0.8 ? '#fff' : '#7cff5c');
    } else drawGame(t);
    if (phase === 'result') {
      A.panel(T.names[game.k], res.map((r, k) => (k + 1) + '. ' + players[r.i].name + '  +' + r.got + ' (' + players[r.i].score + ' ' + T.points + ')'), round < total ? T.next : C.cont, PC[res[0].i]);
    }
    text(T.ctrl, 1880, 706, 17, 'rgba(255,255,255,.5)', 'right');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#ff4fd8',
    rows: [{ label: T.rounds, opts: ['5', '10'], get: () => opt.rounds, set: v => { opt.rounds = v; } },
      { label: T.fill, opts: [T.yes, T.no], get: () => opt.fill, set: v => { opt.fill = v; } },
      { label: C.level, opts: [C.easy, C.normal, C.hard], get: () => opt.level, set: v => { opt.level = v; } }], start: newParty };
  A.start({
    frame(dt, t) {
      if (state === 'menu') {
        A.backdrop('#3a1a5a', '#0a0414');
        for (let i = 0; i < 4; i++) token(1300 + Math.cos(t + i * 1.57) * 220, 380 + Math.sin(t * 1.3 + i * 1.57) * 160, i, 46);
        A.menu(menuSpec, dt); return;
      }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; A.resetMenu(); return; }
        if (phase === 'intro') { if ((pt -= dt) <= 0) phase = 'game'; }
        else if (phase === 'game') playGame(dt);
        else if (phase === 'result' && A.any(P.A) >= 0) { if (round < total) nextGame(); else { state = 'end'; A.log('party finita'); } }
        draw(t);
      }
      if (state === 'end') {
        A.backdrop('#3a1a5a', '#0a0414');
        const r = players.slice().sort((a, b) => b.score - a.score);
        A.panel(r[0].name + ' ' + C.wins, r.map((p, k) => (k + 1) + '. ' + p.name + ' — ' + p.score + ' ' + T.points), C.again, PC[r[0].i]);
        if (A.any(P.A) >= 0) newParty(); else if (A.any(P.B) >= 0) { state = 'menu'; A.resetMenu(); }
      }
    }
  });
})();
