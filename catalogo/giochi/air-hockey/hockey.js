// Air hockey - MG4 Games (MIT). Uno contro uno sul tavolo ad aria, contro il computer o in due con due pad.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { sub: 'Sfida 1 contro 1 sul tavolo ad aria', to: 'Punti per vincere', goal: 'GOL!', ctrl: 'Levetta: muovi la racchetta · Start: menu' },
    en: { sub: '1 versus 1 on the air table', to: 'Points to win', goal: 'GOAL!', ctrl: 'Stick: move the mallet · Start: menu' },
    es: { sub: 'Duelo 1 contra 1 en la mesa de aire', to: 'Puntos para ganar', goal: '¡GOL!', ctrl: 'Palanca: mueve el mazo · Start: menú' },
    de: { sub: '1 gegen 1 am Airhockey-Tisch', to: 'Punkte zum Sieg', goal: 'TOR!', ctrl: 'Stick: Schläger bewegen · Start: Menü' },
    fr: { sub: 'Duel 1 contre 1 sur la table à air', to: 'Points pour gagner', goal: 'BUT !', ctrl: 'Stick : déplacer le maillet · Start : menu' },
    pl: { sub: 'Pojedynek 1 na 1 na stole powietrznym', to: 'Punkty do wygranej', goal: 'GOL!', ctrl: 'Gałka: ruch odbijaka · Start: menu' },
    tr: { sub: 'Hava masasında 1\'e 1 düello', to: 'Kazanmak için puan', goal: 'GOL!', ctrl: 'Çubuk: tokmağı hareket ettir · Start: menü' },
    pt: { sub: 'Duelo 1 contra 1 na mesa de ar', to: 'Pontos para ganhar', goal: 'GOLO!', ctrl: 'Manípulo: move o batedor · Start: menu' }
  });
  const X0 = 160, X1 = 1760, Y0 = 70, Y1 = 670, GH = 230, MR = 46, PR = 30, CY = 370;
  const COL = ['#3df2ff', '#ff4fd8'];
  const opt = { mode: 0, level: 1, to: 0 };
  let state = 'menu', puck, mal, score = [0, 0], flash = 0, msg = null, serveT = 0, winner = -1, trail = [];
  // superficie del tavolo: fori dell'aria, linee e cerchi (disegnata una volta)
  let TABLE = null;
  function makeTable() {
    TABLE = A.canvas(X1 - X0, Y1 - Y0, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16304f'); g.addColorStop(1, '#0c1d33'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(160,210,255,.12)'; for (let x = 20; x < w; x += 40) for (let y = 20; y < h; y += 40) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(255,90,120,.65)'; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
      c.beginPath(); c.arc(w / 2, h / 2, 110, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(90,170,255,.5)'; c.lineWidth = 4;
      for (const x of [0, w]) { c.beginPath(); c.arc(x, h / 2, 170, 0, 7); c.stroke(); }
      g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
  }
  function reset(side) {
    puck = { x: side === 0 ? 700 : side === 1 ? 1220 : 960, y: CY, vx: 0, vy: 0 };
    mal = [{ x: 330, y: CY, vx: 0, vy: 0 }, { x: 1590, y: CY, vx: 0, vy: 0 }];
    serveT = 0.8; trail = [];
  }
  function newGame() { score = [0, 0]; winner = -1; reset(-1); state = 'play'; A.log('air hockey: nuova partita, modo ' + opt.mode); }

  function control(i, dt) {
    const m = mal[i]; let ax = 0, ay = 0;
    const human = i === 0 || opt.mode === 1;
    const vmax = human ? 1250 : [700, 950, 1200][opt.level];
    if (human) { const s = P.stick(i === 0 ? 0 : 1, 0); ax = s.x; ay = s.y; }
    else {
      // computer: difende davanti alla porta, attacca quando il disco è nella sua metà
      let tx = 1600, ty = Math.max(CY - 140, Math.min(CY + 140, puck.y));
      if (puck.x > 960 && (puck.vx > -250 || puck.x > m.x - 20)) {
        if (puck.x < m.x - 10) { tx = puck.x + 10; ty = puck.y; } else { tx = puck.x + 90; ty = puck.y + (puck.y < CY ? -60 : 60); }
      }
      const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 60); ax = dx / d * k; ay = dy / d * k;
    }
    const tvx = ax * vmax, tvy = ay * vmax, a = Math.min(1, dt * 14);
    m.vx += (tvx - m.vx) * a; m.vy += (tvy - m.vy) * a;
    m.x += m.vx * dt; m.y += m.vy * dt;
    const minX = i === 0 ? X0 + MR : 960 + MR, maxX = i === 0 ? 960 - MR : X1 - MR;
    if (m.x < minX) { m.x = minX; m.vx = 0; } if (m.x > maxX) { m.x = maxX; m.vx = 0; }
    if (m.y < Y0 + MR) { m.y = Y0 + MR; m.vy = 0; } if (m.y > Y1 - MR) { m.y = Y1 - MR; m.vy = 0; }
  }
  function hitMallet(m) {
    const dx = puck.x - m.x, dy = puck.y - m.y, d = Math.hypot(dx, dy), min = MR + PR;
    if (d >= min || d === 0) return;
    const nx = dx / d, ny = dy / d;
    puck.x = m.x + nx * min; puck.y = m.y + ny * min;
    const rvx = puck.vx - m.vx, rvy = puck.vy - m.vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { puck.vx -= 1.9 * vn * nx; puck.vy -= 1.9 * vn * ny; }
    puck.vx += m.vx * 0.25; puck.vy += m.vy * 0.25;
    const sp = Math.hypot(puck.vx, puck.vy); if (sp > 2000) { puck.vx *= 2000 / sp; puck.vy *= 2000 / sp; }
    flash = Math.max(flash, 0.12);
  }
  function step(dt) {
    control(0, dt); control(1, dt);
    if (serveT > 0) { serveT -= dt; }
    const n = 4;
    for (let k = 0; k < n; k++) {
      const h = dt / n;
      puck.x += puck.vx * h; puck.y += puck.vy * h;
      hitMallet(mal[0]); hitMallet(mal[1]);
      if (puck.y < Y0 + PR) { puck.y = Y0 + PR; puck.vy = Math.abs(puck.vy) * 0.92; }
      if (puck.y > Y1 - PR) { puck.y = Y1 - PR; puck.vy = -Math.abs(puck.vy) * 0.92; }
      const inMouth = Math.abs(puck.y - CY) < GH / 2 - PR * 0.3;
      if (puck.x < X0 + PR && !inMouth) { puck.x = X0 + PR; puck.vx = Math.abs(puck.vx) * 0.92; }
      if (puck.x > X1 - PR && !inMouth) { puck.x = X1 - PR; puck.vx = -Math.abs(puck.vx) * 0.92; }
      if (puck.x < X0 - PR) return goal(1);
      if (puck.x > X1 + PR) return goal(0);
    }
    const f = Math.pow(0.55, dt); puck.vx *= f; puck.vy *= f;
    trail.push([puck.x, puck.y]); if (trail.length > 12) trail.shift();
  }
  function goal(p) {
    score[p]++; msg = { t: 1.4 }; flash = 0.5;
    const need = [5, 7][opt.to];
    if (score[p] >= need) { winner = p; state = 'end'; A.log('air hockey: finita ' + score[0] + '-' + score[1]); }
    reset(p === 0 ? 1 : 0);
  }

  function draw(t) {
    A.backdrop('#14243c', '#05080f');
    // bordo del tavolo
    ctx.fillStyle = '#2a3448'; rr(X0 - 34, Y0 - 34, X1 - X0 + 68, Y1 - Y0 + 68, 40); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 3; ctx.stroke();
    if (!TABLE) makeTable();
    ctx.drawImage(TABLE, X0, Y0);
    // porte
    for (const [x, c] of [[X0, COL[0]], [X1, COL[1]]]) { A.glow(x, CY, 160, c, 0.35 + flash); ctx.fillStyle = '#05070c'; ctx.fillRect(x - 14, CY - GH / 2, 28, GH); ctx.fillStyle = c; ctx.fillRect(x - 3, CY - GH / 2, 6, GH); }
    // scia del disco
    trail.forEach((p, i) => A.glow(p[0], p[1], 12 + i * 2.2, '#ffe680', i / trail.length * 0.25));
    A.shadow(puck.x + 8, puck.y + 10, PR, PR * 0.8, 0.45);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(puck.x, puck.y, PR, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(puck.x, puck.y, PR - 6, 0, 7); ctx.stroke();
    A.glow(puck.x, puck.y, 60, '#ffd34a', 0.25);
    mal.forEach((m, i) => {
      A.shadow(m.x + 10, m.y + 12, MR, MR * 0.8, 0.45);
      A.glow(m.x, m.y, 100, COL[i], 0.35);
      A.ball(m.x, m.y, MR, COL[i], i ? '#5a0a4a' : '#0a3a5a');
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(m.x, m.y, MR * 0.45, 0, 7); ctx.fill();
      A.ball(m.x - 3, m.y - 4, MR * 0.36, COL[i], '#222');
    });
    // punteggio
    text(String(score[0]), 900, 34, 44, COL[0], 'right', 900); text(String(score[1]), 1020, 34, 44, COL[1], 'left', 900);
    text(opt.mode === 0 ? C.you : C.player + ' 1', X0, 34, 24, 'rgba(255,255,255,.8)'); text(opt.mode === 0 ? C.cpu : C.player + ' 2', X1, 34, 24, 'rgba(255,255,255,.8)', 'right');
    text(T.ctrl, 960, 706, 18, 'rgba(255,255,255,.5)', 'center');
    if (msg) { const k = msg.t / 1.4; ctx.globalAlpha = Math.min(1, k * 2); A.outlined(T.goal, 960, 360, 120 + (1 - k) * 40, '#ffd34a'); ctx.globalAlpha = 1; }
  }

  const menuSpec = {
    title: 'Air hockey', sub: T.sub, accent: '#3df2ff',
    rows: [
      { label: C.mode, opts: [C.vsCpu, C.twoP], get: () => opt.mode, set: v => { opt.mode = v; } },
      { label: C.level, opts: [C.easy, C.normal, C.hard], get: () => opt.level, set: v => { opt.level = v; } },
      { label: T.to, opts: ['5', '7'], get: () => opt.to, set: v => { opt.to = v; } }
    ],
    start: newGame
  };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!puck) reset(-1); draw(t); A.ctx.fillStyle = 'rgba(0,0,0,.55)'; A.ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; A.resetMenu(); return; }
        step(dt);
      }
      flash = Math.max(0, flash - dt); if (msg && (msg.t -= dt) <= 0) msg = null;
      draw(t);
      if (state === 'end') {
        const name = opt.mode === 0 ? (winner === 0 ? C.win : C.lose) : C.player + ' ' + (winner + 1) + ' ' + C.wins;
        A.panel(name, [score[0] + ' — ' + score[1]], C.again, COL[winner]);
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; A.resetMenu(); }
      }
    }
  });
})();
