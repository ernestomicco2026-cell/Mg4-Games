// Arena delle bombe - MG4 Games (MIT). Da 1 a 4 giocatori (più il computer): bombe, casse e bonus, vince l'ultimo in piedi.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Arena delle bombe', sub: 'Fai saltare le casse e resta l\'ultimo in piedi · fino a 4 giocatori', bots: 'Avversari computer', rounds: 'Manche da vincere', ctrl: 'Levetta: muovi · A: bomba · Start: menu', roundW: 'vince la manche!', none: 'Nessuno sopravvive' },
    en: { title: 'Bomb arena', sub: 'Blow up the crates and be the last one standing · up to 4 players', bots: 'Computer opponents', rounds: 'Rounds to win', ctrl: 'Stick: move · A: bomb · Start: menu', roundW: 'wins the round!', none: 'Nobody survives' },
    es: { title: 'Arena de bombas', sub: 'Vuela las cajas y sé el último en pie · hasta 4 jugadores', bots: 'Rivales del ordenador', rounds: 'Rondas para ganar', ctrl: 'Palanca: mover · A: bomba · Start: menú', roundW: '¡gana la ronda!', none: 'Nadie sobrevive' },
    de: { title: 'Bomben-Arena', sub: 'Sprenge die Kisten und bleib als Letzter stehen · bis zu 4 Spieler', bots: 'Computergegner', rounds: 'Runden zum Sieg', ctrl: 'Stick: bewegen · A: Bombe · Start: Menü', roundW: 'gewinnt die Runde!', none: 'Niemand überlebt' },
    fr: { title: 'Arène à bombes', sub: 'Faites sauter les caisses et restez le dernier debout · jusqu\'à 4 joueurs', bots: 'Adversaires ordinateur', rounds: 'Manches à gagner', ctrl: 'Stick : bouger · A : bombe · Start : menu', roundW: 'gagne la manche !', none: 'Personne ne survit' },
    pl: { title: 'Arena bomb', sub: 'Wysadzaj skrzynie i przetrwaj do końca · do 4 graczy', bots: 'Rywale komputerowi', rounds: 'Rundy do wygranej', ctrl: 'Gałka: ruch · A: bomba · Start: menu', roundW: 'wygrywa rundę!', none: 'Nikt nie przetrwał' },
    tr: { title: 'Bomba arenası', sub: 'Sandıkları patlat, ayakta kalan son kişi ol · 4 oyuncuya kadar', bots: 'Bilgisayar rakipler', rounds: 'Kazanmak için tur', ctrl: 'Çubuk: hareket · A: bomba · Start: menü', roundW: 'turu kazandı!', none: 'Kimse hayatta kalmadı' },
    pt: { title: 'Arena das bombas', sub: 'Rebenta as caixas e sê o último de pé · até 4 jogadores', bots: 'Adversários do computador', rounds: 'Rondas para ganhar', ctrl: 'Manípulo: mover · A: bomba · Start: menu', roundW: 'ganha a ronda!', none: 'Ninguém sobrevive' }
  });
  const GW = 19, GH = 11, CS = 60, X0 = 390, Y0 = 30;
  const PC = ['#3df2ff', '#ff4fd8', '#7cff5c', '#ffd34a'];
  const opt = { bots: 2, rounds: 1, level: 1 };
  let state = 'menu', grid, bombs, fires, items, players, wins, msg, endT, parts;
  // ------------------------------------------------ sprite disegnati una volta
  let SP = null;
  function sprites() {
    if (SP) return SP;
    const floor = A.canvas(GW * CS, GH * CS, (c, w, h) => {
      const r = A.rnd(9);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        c.fillStyle = (x + y) % 2 ? '#3f7a3a' : '#468540'; c.fillRect(x * CS, y * CS, CS, CS);
        for (let k = 0; k < 14; k++) { c.fillStyle = r() < 0.5 ? 'rgba(120,200,90,.25)' : 'rgba(20,50,20,.25)'; c.fillRect(x * CS + r() * CS, y * CS + r() * CS, 2, 5); }
      }
    });
    const block = A.canvas(CS, CS + 12, (c) => {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(4, 16, CS, CS - 4);
      let g = c.createLinearGradient(0, 0, 0, CS); g.addColorStop(0, '#a8b0bc'); g.addColorStop(1, '#5a6270');
      c.fillStyle = '#4a505c'; A.rr(0, 10, CS, CS, 8, c); c.fill();
      c.fillStyle = g; A.rr(0, 0, CS, CS - 2, 8, c); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, CS / 2); c.lineTo(CS, CS / 2); c.moveTo(CS / 2, 0); c.lineTo(CS / 2, CS / 2); c.moveTo(CS / 4, CS / 2); c.lineTo(CS / 4, CS); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.3)'; A.rr(4, 3, CS - 8, 6, 3, c); c.fill();
    });
    const crate = A.canvas(CS, CS + 12, (c) => {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(4, 16, CS - 2, CS - 6);
      c.fillStyle = '#7a4a22'; A.rr(2, 10, CS - 4, CS - 4, 6, c); c.fill();
      let g = c.createLinearGradient(0, 0, 0, CS); g.addColorStop(0, '#e0a060'); g.addColorStop(1, '#a8682c');
      c.fillStyle = g; A.rr(2, 2, CS - 4, CS - 6, 6, c); c.fill();
      c.strokeStyle = '#6a3e18'; c.lineWidth = 3; c.strokeRect(8, 8, CS - 16, CS - 18);
      c.beginPath(); c.moveTo(8, 8); c.lineTo(CS - 8, CS - 10); c.moveTo(CS - 8, 8); c.lineTo(8, CS - 10); c.stroke();
    });
    const hero = PC.map(col => A.canvas(64, 72, (c) => {
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(32, 64, 22, 7, 0, 0, 7); c.fill();
      let g = c.createRadialGradient(24, 30, 4, 32, 40, 28); g.addColorStop(0, '#fff'); g.addColorStop(0.3, col); g.addColorStop(1, '#222');
      c.fillStyle = g; c.beginPath(); c.arc(32, 40, 22, 0, 7); c.fill();
      c.fillStyle = '#f6e6d2'; c.beginPath(); c.ellipse(32, 30, 17, 14, 0, 0, 7); c.fill();
      c.fillStyle = '#1a1d24'; c.beginPath(); c.ellipse(26, 30, 3, 5, 0, 0, 7); c.ellipse(38, 30, 3, 5, 0, 0, 7); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(32, 16, 6, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(32, 40, 22, -2.4, -1.6); c.stroke();
    }));
    return (SP = { floor, block, crate, hero });
  }
  // ------------------------------------------------ mappa
  const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH) ? 1 : grid[y * GW + x];
  const bombAt = (x, y) => bombs.find(b => b.x === x && b.y === y);
  function newRound() {
    grid = []; bombs = []; fires = []; items = []; parts = []; msg = null; endT = 0;
    const r = Math.random;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let v = 0;
      if (x === 0 || y === 0 || x === GW - 1 || y === GH - 1 || (x % 2 === 0 && y % 2 === 0)) v = 1;
      else if (r() < 0.62) v = 2;
      grid.push(v);
    }
    const spawns = [[1, 1], [GW - 2, GH - 2], [GW - 2, 1], [1, GH - 2]];
    for (const [sx, sy] of spawns) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) { const x = sx + dx, y = sy + dy; if (at(x, y) === 2) grid[y * GW + x] = 0; }
    players.forEach((p, i) => { p.x = spawns[i][0]; p.y = spawns[i][1]; p.alive = true; p.max = 1; p.range = 2; p.speed = 4.2; p.ai.t = 0; p.ai.path = null; });
  }
  function newGame() {
    const nh = Math.max(1, Math.min(4, P.count()));
    const total = Math.min(4, Math.max(2, nh + [0, 1, 2, 3][opt.bots]));
    players = [];
    for (let i = 0; i < total; i++) players.push({ i, human: i < nh, pad: i, name: i < nh ? C.player + ' ' + (i + 1) : C.cpu + ' ' + (i - nh + 1), x: 1, y: 1, alive: true, max: 1, range: 2, speed: 4.2, ai: { t: 0 } });
    wins = players.map(() => 0); newRound(); state = 'play'; A.log('arena bombe: ' + nh + ' giocatori e ' + (total - nh) + ' computer');
  }
  // ------------------------------------------------ regole
  function free(x, y, p) { const v = at(x, y); if (v) return false; const b = bombAt(x, y); return !b || (p && b.pass && b.pass.indexOf(p) >= 0); }
  function move(p, dx, dy, dt) {
    const sp = p.speed * dt;
    if (dx) {
      const cy = Math.round(p.y), off = cy - p.y;
      if (Math.abs(off) > 0.05) { p.y += Math.sign(off) * Math.min(Math.abs(off), sp); return; }
      p.y = cy; const nx = p.x + dx * sp, cell = Math.round(nx + dx * 0.49);
      if (free(cell, cy, p) || cell === Math.round(p.x)) p.x = nx; else p.x = Math.round(p.x);
    } else if (dy) {
      const cx = Math.round(p.x), off = cx - p.x;
      if (Math.abs(off) > 0.05) { p.x += Math.sign(off) * Math.min(Math.abs(off), sp); return; }
      p.x = cx; const ny = p.y + dy * sp, cell = Math.round(ny + dy * 0.49);
      if (free(cx, cell, p) || cell === Math.round(p.y)) p.y = ny; else p.y = Math.round(p.y);
    }
  }
  function placeBomb(p) {
    const x = Math.round(p.x), y = Math.round(p.y);
    if (bombAt(x, y) || bombs.filter(b => b.owner === p).length >= p.max) return;
    bombs.push({ x, y, t: 2.4, owner: p, range: p.range, pass: players.filter(q => q.alive && Math.round(q.x) === x && Math.round(q.y) === y) });
  }
  function blastCells(b) {
    const cells = [[b.x, b.y]];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= b.range; k++) {
      const x = b.x + dx * k, y = b.y + dy * k, v = at(x, y);
      if (v === 1) break; cells.push([x, y]); if (v === 2) break;
    }
    return cells;
  }
  function explode(b) {
    bombs.splice(bombs.indexOf(b), 1);
    for (const [x, y] of blastCells(b)) {
      fires.push({ x, y, t: 0.55 });
      if (at(x, y) === 2) { grid[y * GW + x] = 0; if (Math.random() < 0.3) items.push({ x, y, k: Math.floor(Math.random() * 3) }); for (let k = 0; k < 6; k++) parts.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, t: 0.5 }); }
      else items = items.filter(it => !(it.x === x && it.y === y));
      const o = bombAt(x, y); if (o) o.t = Math.min(o.t, 0.06);
    }
  }
  function danger() {
    const d = new Set();
    for (const b of bombs) for (const [x, y] of blastCells(b)) d.add(x + ',' + y);
    for (const f of fires) d.add(f.x + ',' + f.y);
    return d;
  }
  function bfs(sx, sy, goal, p, avoid) {
    const seen = new Set([sx + ',' + sy]), q = [[sx, sy, null]];
    while (q.length) {
      const [x, y, first] = q.shift();
      if (goal(x, y) && (x !== sx || y !== sy)) return first || [x, y];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen.has(k) || !free(nx, ny, p) || (avoid && avoid.has(k))) continue;
        seen.add(k); q.push([nx, ny, first || [nx, ny]]);
      }
    }
    return null;
  }
  function aiThink(p, dt) {
    const cx = Math.round(p.x), cy = Math.round(p.y), dg = danger();
    const near = Math.abs(p.x - cx) < 0.08 && Math.abs(p.y - cy) < 0.08;
    if (near || !p.ai.target) {
      let tgt = null;
      if (dg.has(cx + ',' + cy)) tgt = bfs(cx, cy, (x, y) => !dg.has(x + ',' + y), p);
      else {
        const enemyInLine = players.some(q => q !== p && q.alive && ((Math.round(q.x) === cx && Math.abs(q.y - cy) <= p.range) || (Math.round(q.y) === cy && Math.abs(q.x - cx) <= p.range)));
        const crateNext = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(cx + dx, cy + dy) === 2);
        if ((crateNext || (enemyInLine && Math.random() < [0.3, 0.6, 0.9][opt.level])) && bombs.filter(b => b.owner === p).length < p.max) {
          const fake = { x: cx, y: cy, range: p.range }, extra = new Set(blastCells(fake).map(c => c[0] + ',' + c[1]));
          const all = new Set([...dg, ...extra]);
          const esc = bfs(cx, cy, (x, y) => !all.has(x + ',' + y), p, dg);
          if (esc) { placeBomb(p); tgt = esc; }
        }
        if (!tgt) tgt = bfs(cx, cy, (x, y) => items.some(it => it.x === x && it.y === y) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === 2) || players.some(q => q !== p && q.alive && Math.round(q.x) === x && Math.round(q.y) === y), p, dg);
      }
      p.ai.target = tgt;
    }
    const t = p.ai.target;
    if (t) {
      const dx = t[0] - p.x, dy = t[1] - p.y;
      if (Math.abs(dx) > 0.04) move(p, Math.sign(dx), 0, Math.min(dt, Math.abs(dx) / p.speed));
      else if (Math.abs(dy) > 0.04) move(p, 0, Math.sign(dy), Math.min(dt, Math.abs(dy) / p.speed));
      else { p.x = t[0]; p.y = t[1]; p.ai.target = null; }
    }
  }
  function step(dt) {
    for (const p of players) {
      if (!p.alive) continue;
      if (p.human) {
        const s = P.stick(p.pad, 0);
        if (Math.abs(s.x) > 0.4 && Math.abs(s.x) >= Math.abs(s.y)) move(p, Math.sign(s.x), 0, dt);
        else if (Math.abs(s.y) > 0.4) move(p, 0, Math.sign(s.y), dt);
        if (P.hit(p.pad, P.A)) placeBomb(p);
      } else aiThink(p, dt * (0.8 + opt.level * 0.12));
      const cx = Math.round(p.x), cy = Math.round(p.y);
      for (const it of items) if (it.x === cx && it.y === cy) { it.got = true; if (it.k === 0) p.max++; if (it.k === 1) p.range++; if (it.k === 2) p.speed = Math.min(7, p.speed + 0.7); }
      items = items.filter(it => !it.got);
    }
    for (const b of bombs) b.pass = b.pass.filter(p => Math.abs(p.x - b.x) < 0.95 && Math.abs(p.y - b.y) < 0.95);
    for (const b of bombs.slice()) if ((b.t -= dt) <= 0 && bombs.indexOf(b) >= 0) explode(b);
    for (const f of fires) { f.t -= dt; for (const p of players) if (p.alive && Math.round(p.x) === f.x && Math.round(p.y) === f.y) { p.alive = false; for (let k = 0; k < 14; k++) parts.push({ x: p.x + 0.5, y: p.y + 0.5, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, t: 0.8, c: PC[p.i] }); } }
    fires = fires.filter(f => f.t > 0);
    const alive = players.filter(p => p.alive);
    if (alive.length <= 1 && !msg) {
      const w = alive[0];
      if (w) wins[w.i]++;
      msg = w ? w.name + ' ' + T.roundW : T.none; endT = 2.2;
    }
  }
  // ------------------------------------------------ disegno
  const sx = x => X0 + x * CS, sy = y => Y0 + y * CS;
  function draw(t, dt) {
    A.backdrop('#1e3a2a', '#06100a');
    const S = sprites();
    ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(X0 - 12, Y0 - 8, GW * CS + 24, GH * CS + 22, 16); ctx.fill();
    ctx.drawImage(S.floor, X0, Y0);
    for (const it of items) {
      const x = sx(it.x) + CS / 2, y = sy(it.y) + CS / 2 + Math.sin(t * 4) * 3;
      A.glow(x, y, 34, ['#ff9a3c', '#ff4f6a', '#3df2ff'][it.k], 0.6);
      ctx.fillStyle = '#1a1d24'; rr(x - 20, y - 20, 40, 40, 10); ctx.fill();
      text(['●', '✸', '»'][it.k], x, y + 2, 26, ['#ffb060', '#ff6070', '#5ff4ff'][it.k], 'center', 800);
    }
    for (const b of bombs) {
      const x = sx(b.x) + CS / 2, y = sy(b.y) + CS / 2, s = 1 + Math.sin(t * (b.t < 0.8 ? 30 : 10)) * 0.06;
      A.shadow(x + 4, y + 20, 20, 7, 0.4);
      A.ball(x, y + 2, 22 * s, '#3a3f4a', '#05060a');
      ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 10, y - 16); ctx.quadraticCurveTo(x + 18, y - 28, x + 24, y - 24); ctx.stroke();
      A.glow(x + 24, y - 24, 16 + Math.random() * 6, '#ffd34a', 1);
    }
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const v = grid[y * GW + x];
      if (v === 1) ctx.drawImage(S.block, sx(x), sy(y) - 8); else if (v === 2) ctx.drawImage(S.crate, sx(x), sy(y) - 8);
    }
    for (const f of fires) { const k = Math.min(1, f.t / 0.3); A.glow(sx(f.x) + CS / 2, sy(f.y) + CS / 2, 46, '#ff9a3c', k); A.glow(sx(f.x) + CS / 2, sy(f.y) + CS / 2, 24, '#fff2b0', k); }
    for (const p of players.filter(p => p.alive).sort((a, b) => a.y - b.y)) ctx.drawImage(S.hero[p.i], sx(p.x) - 2, sy(p.y) - 20);
    for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.t -= dt; ctx.globalAlpha = Math.max(0, q.t * 1.6); ctx.fillStyle = q.c || '#c88a4a'; ctx.fillRect(sx(q.x) - 4, sy(q.y) - 4, 8, 8); }
    ctx.globalAlpha = 1; parts = parts.filter(q => q.t > 0);
    // tabellone a sinistra
    players.forEach((p, i) => {
      const y = 60 + i * 120;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(30, y, 320, 100, 16); ctx.fill(); ctx.strokeStyle = PC[i]; ctx.lineWidth = p.alive ? 3 : 1; ctx.stroke();
      ctx.globalAlpha = p.alive ? 1 : 0.35; ctx.drawImage(S.hero[i], 40, y + 14, 64, 72); ctx.globalAlpha = 1;
      text(p.name, 120, y + 34, 22, '#fff', 'left', 700);
      text('★ '.repeat(wins[i]).trim() || '—', 120, y + 70, 22, '#ffd34a');
    });
    text(T.ctrl, 1680, 706, 17, 'rgba(255,255,255,.55)', 'center');
    if (msg) A.outlined(msg, X0 + GW * CS / 2, 360, 56, '#ffd34a');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#ff9a3c',
    rows: [{ label: T.bots, opts: ['0', '1', '2', '3'], get: () => opt.bots, set: v => { opt.bots = v; } },
      { label: C.level, opts: [C.easy, C.normal, C.hard], get: () => opt.level, set: v => { opt.level = v; } },
      { label: T.rounds, opts: ['1', '2', '3'], get: () => opt.rounds, set: v => { opt.rounds = v; } }], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') {
        if (!players) { players = [0, 1, 2, 3].map(i => ({ i, human: false, name: '', x: 1, y: 1, alive: true, max: 1, range: 2, speed: 4.2, ai: { t: 0 } })); wins = [0, 0, 0, 0]; newRound(); }
        step(dt); if (msg) { players = null; } else draw(t, dt);
        ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return;
      }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; players = null; A.resetMenu(); return; }
        if (!msg) step(dt);
        else if ((endT -= dt) <= 0) {
          const champ = wins.findIndex(w => w >= opt.rounds + 1);
          if (champ >= 0) { state = 'end'; A.log('arena bombe: vince ' + players[champ].name); } else newRound();
        }
      }
      draw(t, dt);
      if (state === 'end') {
        const champ = wins.findIndex(w => w >= opt.rounds + 1);
        A.panel(players[champ].name + ' ' + C.wins, players.map((p, i) => p.name + ': ' + wins[i]), C.again, PC[champ]);
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; players = null; A.resetMenu(); }
      }
    }
  });
})();
