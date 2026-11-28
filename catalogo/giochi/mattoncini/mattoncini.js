// Breakout - MG4 Games (MIT). Abbatti i mattoni con la pallina: livelli, bonus, record.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Mattoncini', sub: 'Abbatti tutti i mattoni con la pallina', ctrl: 'Levetta: muovi · A: lancia · Start: menu', lvl: 'Livello', clear: 'Livello superato!', bonus: ['LARGO', 'MULTI', 'LENTO', '+1 VITA'] },
    en: { title: 'Bricks', sub: 'Knock down every brick with the ball', ctrl: 'Stick: move · A: launch · Start: menu', lvl: 'Level', clear: 'Level cleared!', bonus: ['WIDE', 'MULTI', 'SLOW', '+1 LIFE'] },
    es: { title: 'Ladrillos', sub: 'Derriba todos los ladrillos con la pelota', ctrl: 'Palanca: mover · A: lanzar · Start: menú', lvl: 'Nivel', clear: '¡Nivel superado!', bonus: ['ANCHA', 'MULTI', 'LENTA', '+1 VIDA'] },
    de: { title: 'Mauerbrecher', sub: 'Räume alle Steine mit dem Ball ab', ctrl: 'Stick: bewegen · A: abschießen · Start: Menü', lvl: 'Stufe', clear: 'Stufe geschafft!', bonus: ['BREIT', 'MULTI', 'LANGSAM', '+1 LEBEN'] },
    fr: { title: 'Briques', sub: 'Cassez toutes les briques avec la balle', ctrl: 'Stick : bouger · A : lancer · Start : menu', lvl: 'Niveau', clear: 'Niveau réussi !', bonus: ['LARGE', 'MULTI', 'LENT', '+1 VIE'] },
    pl: { title: 'Cegiełki', sub: 'Zbij piłką wszystkie cegły', ctrl: 'Gałka: ruch · A: wyrzut · Start: menu', lvl: 'Poziom', clear: 'Poziom ukończony!', bonus: ['SZEROKA', 'MULTI', 'WOLNO', '+1 ŻYCIE'] },
    tr: { title: 'Tuğlalar', sub: 'Topla bütün tuğlaları yık', ctrl: 'Çubuk: hareket · A: fırlat · Start: menü', lvl: 'Seviye', clear: 'Seviye geçildi!', bonus: ['GENİŞ', 'ÇOKLU', 'YAVAŞ', '+1 CAN'] },
    pt: { title: 'Tijolos', sub: 'Derruba todos os tijolos com a bola', ctrl: 'Manípulo: mover · A: lançar · Start: menu', lvl: 'Nível', clear: 'Nível superado!', bonus: ['LARGA', 'MULTI', 'LENTA', '+1 VIDA'] }
  });
  const X0 = 360, X1 = 1560, Y0 = 40, PY = 655, COLS = 12, BWD = 96, BHT = 32, BR = 13;
  const HUES = ['#ff4f6a', '#ff9a3c', '#ffd34a', '#7cff5c', '#3df2ff', '#4f7bff', '#b06cff', '#ff4fd8'];
  const opt = { level: 1 };
  let state = 'menu', pad, balls, bricks, drops, parts, lives, score, level, msg, wideT, slowT;
  const SPR = {};
  function brickSprite(color, hp) {
    const k = color + hp;
    if (!SPR[k]) SPR[k] = A.canvas(BWD, BHT, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(0.18, color); g.addColorStop(1, 'rgba(0,0,0,.6)');
      c.fillStyle = color; A.rr(0, 0, w, h, 7, c); c.fill(); c.fillStyle = g; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.35)'; A.rr(6, 4, w - 12, 7, 3, c); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; A.rr(1, 1, w - 2, h - 2, 7, c); c.stroke();
      if (hp > 1) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; for (let i = 0; i < hp - 1; i++) { c.beginPath(); c.arc(w / 2 - 8 + i * 16, h / 2 + 2, 5, 0, 7); c.stroke(); } }
    });
    return SPR[k];
  }
  function buildLevel(n) {
    bricks = [];
    const rows = Math.min(9, 5 + n), r = A.rnd(n * 97 + 5), shape = n % 4;
    for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
      const cx = x - 5.5, cy = y - rows / 2;
      if (shape === 1 && Math.abs(cx) + Math.abs(cy) > 6.5) continue;
      if (shape === 2 && (x + y) % 3 === 0) continue;
      if (shape === 3 && Math.abs(cx) < 1 && y > 1) continue;
      const hp = 1 + (r() < 0.12 * n ? 1 : 0) + (n > 3 && r() < 0.08 * n ? 1 : 0);
      bricks.push({ x: X0 + x * (BWD + 4) + 2, y: Y0 + 70 + y * (BHT + 6), hp, c: HUES[(y + n) % HUES.length] });
    }
  }
  function newBall(stuck) { return { x: pad.x, y: PY - BR - 2, vx: 0, vy: 0, stuck }; }
  function speed() { return [520, 640, 760][opt.level] * (1 + (level - 1) * 0.06) * (slowT > 0 ? 0.65 : 1); }
  function startLevel() { pad.w = 180; wideT = 0; slowT = 0; balls = [newBall(true)]; drops = []; buildLevel(level); msg = { t: 1.6, text: T.lvl + ' ' + level }; }
  function newGame() { pad = { x: 960, w: 180, v: 0 }; lives = 3; score = 0; level = 1; parts = []; startLevel(); state = 'play'; A.log('mattoncini: nuova partita'); }

  function launch(b) { b.stuck = false; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6, s = speed(); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; }
  function burst(x, y, c) { for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, s = 100 + Math.random() * 300; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 100, t: 0.6, c }); } }
  function step(dt) {
    const s = P.stick(0, 0);
    pad.v += (s.x * 1500 - pad.v) * Math.min(1, dt * 16);
    pad.x = Math.max(X0 + pad.w / 2, Math.min(X1 - pad.w / 2, pad.x + pad.v * dt));
    if (wideT > 0 && (wideT -= dt) <= 0) pad.w = 180;
    if (slowT > 0) slowT -= dt;
    for (const b of balls) {
      if (b.stuck) { b.x = pad.x; b.y = PY - BR - 2; if (A.any(P.A) >= 0) launch(b); continue; }
      const n = 4;
      for (let k = 0; k < n; k++) {
        b.x += b.vx * dt / n; b.y += b.vy * dt / n;
        if (b.x < X0 + BR) { b.x = X0 + BR; b.vx = Math.abs(b.vx); }
        if (b.x > X1 - BR) { b.x = X1 - BR; b.vx = -Math.abs(b.vx); }
        if (b.y < Y0 + BR) { b.y = Y0 + BR; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > PY - BR && b.y < PY + 10 && Math.abs(b.x - pad.x) < pad.w / 2 + BR) {
          const o = (b.x - pad.x) / (pad.w / 2), a = -Math.PI / 2 + o * 1.05, sp = speed();
          b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = PY - BR;
        }
        for (const br of bricks) {
          const nx = Math.max(br.x, Math.min(b.x, br.x + BWD)), ny = Math.max(br.y, Math.min(b.y, br.y + BHT));
          const dx = b.x - nx, dy = b.y - ny;
          if (dx * dx + dy * dy > BR * BR) continue;
          if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx || -b.vx) * Math.abs(b.vx); else b.vy = Math.sign(dy || -b.vy) * Math.abs(b.vy);
          br.hp--; score += 10;
          if (br.hp <= 0) {
            br.dead = true; score += 40; burst(br.x + BWD / 2, br.y + BHT / 2, br.c);
            if (Math.random() < 0.13) drops.push({ x: br.x + BWD / 2, y: br.y, k: Math.floor(Math.random() * 4) });
          }
          break;
        }
        bricks = bricks.filter(br => !br.dead);
      }
      if (b.y > 760) b.lost = true;
    }
    balls = balls.filter(b => !b.lost);
    if (!balls.length) {
      lives--;
      if (lives <= 0) { state = 'end'; A.best('breakout', score); A.log('mattoncini: finita con ' + score + ' punti, livello ' + level); return; }
      balls = [newBall(true)];
    }
    for (const d of drops) {
      d.y += 260 * dt;
      if (d.y > PY - 16 && d.y < PY + 20 && Math.abs(d.x - pad.x) < pad.w / 2 + 30) {
        d.got = true; msg = { t: 1, text: T.bonus[d.k] };
        if (d.k === 0) { pad.w = 280; wideT = 15; }
        if (d.k === 1) { const add = []; for (const b of balls) if (!b.stuck) for (const a of [-0.4, 0.4]) { const nb = { x: b.x, y: b.y, stuck: false }; const sp = Math.hypot(b.vx, b.vy), an = Math.atan2(b.vy, b.vx) + a; nb.vx = Math.cos(an) * sp; nb.vy = Math.sin(an) * sp; add.push(nb); } balls.push(...add); }
        if (d.k === 2) slowT = 12;
        if (d.k === 3) lives++;
      }
    }
    drops = drops.filter(d => !d.got && d.y < 740);
    if (!bricks.length) { level++; score += 500; msg = { t: 1.6, text: T.clear }; startLevel(); }
  }
  function draw(dt) {
    A.backdrop('#1a1640', '#05040f');
    ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(X0 - 14, Y0 - 14, X1 - X0 + 28, 720, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(120,140,255,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X0 - 6, 730); ctx.lineTo(X0 - 6, Y0 - 6); ctx.lineTo(X1 + 6, Y0 - 6); ctx.lineTo(X1 + 6, 730); ctx.stroke();
    for (const br of bricks) { ctx.drawImage(brickSprite(br.c, br.hp), br.x, br.y); }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.t -= dt; ctx.globalAlpha = Math.max(0, p.t / 0.6); ctx.fillStyle = p.c; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); }
    ctx.globalAlpha = 1; parts = parts.filter(p => p.t > 0);
    for (const d of drops) { A.glow(d.x, d.y, 40, '#ffe680', 0.5); ctx.fillStyle = ['#3df2ff', '#ff4fd8', '#7cff5c', '#ff4f6a'][d.k]; rr(d.x - 30, d.y - 13, 60, 26, 13); ctx.fill(); text(T.bonus[d.k].slice(0, 5), d.x, d.y + 1, 14, '#101418', 'center', 800); }
    // racchetta
    A.glow(pad.x, PY + 8, pad.w * 0.7, '#3df2ff', 0.3);
    const g = ctx.createLinearGradient(0, PY, 0, PY + 22); g.addColorStop(0, '#e8fbff'); g.addColorStop(0.4, '#3df2ff'); g.addColorStop(1, '#0a4a6a');
    ctx.fillStyle = g; rr(pad.x - pad.w / 2, PY, pad.w, 22, 11); ctx.fill();
    for (const b of balls) { A.glow(b.x, b.y, 40, '#ffffff', 0.35); A.ball(b.x, b.y, BR, '#ffffff', '#6a7a90'); }
    text(C.score + ' ' + score, 40, 40, 30, '#fff', 'left', 800);
    text(T.lvl + ' ' + level, 40, 84, 24, 'rgba(255,255,255,.8)');
    text(C.lives + ' ' + '●'.repeat(Math.max(0, lives)), 40, 124, 24, '#ff4f6a');
    const b = A.best('breakout'); if (b) text(C.best + ' ' + b, 1880, 40, 24, 'rgba(255,255,255,.75)', 'right');
    text(T.ctrl, 1880, 700, 18, 'rgba(255,255,255,.5)', 'right');
    if (msg) { const k = msg.t / 1.6; ctx.globalAlpha = Math.min(1, k * 3); A.outlined(msg.text, 960, 420, 72, '#ffd34a'); ctx.globalAlpha = 1; }
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#3df2ff',
    rows: [{ label: C.level, opts: [C.easy, C.normal, C.hard], get: () => opt.level, set: v => { opt.level = v; } }], start: newGame };
  A.start({
    frame(dt) {
      if (state === 'menu') { if (!pad) { pad = { x: 960, w: 180, v: 0 }; level = 3; parts = []; drops = []; buildLevel(3); balls = []; lives = 3; score = 0; } draw(dt); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') { if (A.any(P.START) >= 0) { state = 'menu'; pad = null; A.resetMenu(); return; } step(dt); }
      if (msg && (msg.t -= dt) <= 0) msg = null;
      draw(dt);
      if (state === 'end') {
        A.panel(C.over, [C.score + ': ' + score, T.lvl + ': ' + level, C.best + ': ' + (A.best('breakout') || 0)]);
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; pad = null; A.resetMenu(); }
      }
    }
  });
})();
