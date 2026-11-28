// Flipper - MG4 Games (MIT). Un tavolo da flipper con respingenti, corsie luminose e moltiplicatore.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Flipper', sub: 'Tre palline, respingenti e corsie luminose', balls: 'Palline', mult: 'Moltiplicatore', ctrl: 'LB/sinistra e RB/destra: alette · tieni A e lascia: lancia · Start: menu', launch: 'Tieni premuto A e lascia per lanciare' },
    en: { title: 'Pinball', sub: 'Three balls, bumpers and light lanes', balls: 'Balls', mult: 'Multiplier', ctrl: 'LB/left and RB/right: flippers · hold A and release: launch · Start: menu', launch: 'Hold A and release to launch' },
    es: { title: 'Pinball', sub: 'Tres bolas, rebotadores y carriles luminosos', balls: 'Bolas', mult: 'Multiplicador', ctrl: 'LB/izquierda y RB/derecha: palancas · mantén A y suelta: lanzar · Start: menú', launch: 'Mantén A y suelta para lanzar' },
    de: { title: 'Flipper', sub: 'Drei Kugeln, Bumper und Leuchtbahnen', balls: 'Kugeln', mult: 'Multiplikator', ctrl: 'LB/links und RB/rechts: Flipper · A halten und loslassen: Abschuss · Start: Menü', launch: 'A halten und loslassen zum Abschießen' },
    fr: { title: 'Flipper', sub: 'Trois billes, bumpers et couloirs lumineux', balls: 'Billes', mult: 'Multiplicateur', ctrl: 'LB/gauche et RB/droite : flippers · maintenir A puis relâcher : lancer · Start : menu', launch: 'Maintenez A puis relâchez pour lancer' },
    pl: { title: 'Pinball', sub: 'Trzy kulki, odbijacze i świecące tory', balls: 'Kulki', mult: 'Mnożnik', ctrl: 'LB/lewo i RB/prawo: łapki · przytrzymaj A i puść: wyrzut · Start: menu', launch: 'Przytrzymaj A i puść, aby wystrzelić' },
    tr: { title: 'Langırt', sub: 'Üç top, tamponlar ve ışıklı şeritler', balls: 'Top', mult: 'Çarpan', ctrl: 'LB/sol ve RB/sağ: paletler · A\'yı basılı tut ve bırak: fırlat · Start: menü', launch: 'Fırlatmak için A\'yı basılı tut ve bırak' },
    pt: { title: 'Flipper', sub: 'Três bolas, para-choques e corredores luminosos', balls: 'Bolas', mult: 'Multiplicador', ctrl: 'LB/esquerda e RB/direita: palhetas · segura A e larga: lançar · Start: menu', launch: 'Segura A e larga para lançar' }
  });
  const TX = 700, TY = 10, R = 11, G = 1250;
  // muri (segmenti) del tavolo, in coordinate del tavolo 520 x 700
  const WALLS = [];
  const seg = (a, b, c, d, k) => WALLS.push({ a: [a, b], b: [c, d], k: k || 0 });
  seg(20, 150, 20, 560); seg(500, 150, 500, 700); seg(468, 230, 468, 700);
  for (let i = 0; i < 16; i++) { const a0 = Math.PI + i / 16 * Math.PI, a1 = Math.PI + (i + 1) / 16 * Math.PI; seg(260 + Math.cos(a0) * 240, 150 + Math.sin(a0) * 140, 260 + Math.cos(a1) * 240, 150 + Math.sin(a1) * 140); }
  seg(20, 560, 165, 642); seg(468, 560, 335, 642);
  seg(75, 470, 75, 540); seg(75, 540, 140, 585); seg(140, 585, 75, 470, 700);
  seg(413, 470, 413, 540); seg(413, 540, 348, 585); seg(348, 585, 413, 470, 700);
  seg(200, 120, 200, 175); seg(260, 110, 260, 175); seg(320, 120, 320, 175);
  const BUMP = [{ x: 180, y: 270, r: 30 }, { x: 310, y: 260, r: 30 }, { x: 245, y: 360, r: 30 }];
  const LANES = [170, 230, 290, 350];
  const FL = [{ x: 165, y: 642, side: -1, a: 0.5, w: 0 }, { x: 335, y: 642, side: 1, a: 0.5, w: 0 }];
  const FLEN = 82;
  let state = 'menu', ball, score, balls, mult, lit, charge, flash, msg, hitT = [0, 0, 0];
  function newBall() { ball = { x: 484, y: 650, vx: 0, vy: 0, lane: true }; charge = 0; }
  function newGame() { score = 0; balls = 3; mult = 1; lit = [0, 0, 0, 0]; newBall(); state = 'play'; A.log('flipper: nuova partita'); }
  function tip(f) { const ang = f.side < 0 ? f.a : Math.PI - f.a; return [f.x + Math.cos(ang) * FLEN, f.y + Math.sin(ang) * FLEN]; }
  function collideSeg(ax, ay, bx, by, rad, kick, vel) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = ((ball.x - ax) * dx + (ball.y - ay) * dy) / l2; t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t, py = ay + dy * t, ex = ball.x - px, ey = ball.y - py, d = Math.hypot(ex, ey), min = R + rad;
    if (d >= min || d === 0) return false;
    const nx = ex / d, ny = ey / d; ball.x = px + nx * min; ball.y = py + ny * min;
    const sv = vel ? vel(t) : [0, 0], rvx = ball.vx - sv[0], rvy = ball.vy - sv[1], vn = rvx * nx + rvy * ny;
    if (vn < 0) { ball.vx -= (1.5) * vn * nx; ball.vy -= (1.5) * vn * ny; }
    if (kick) { ball.vx += nx * kick; ball.vy += ny * kick; score += 10 * mult; }
    return true;
  }
  function physics(dt) {
    const left = A.any(P.LB) >= 0 || P.down(0, P.LB) || P.stick(0, 0).x < -0.5 || P.down(0, P.X);
    const right = P.down(0, P.RB) || P.stick(0, 0).x > 0.5 || P.down(0, P.B);
    FL.forEach((f, i) => { const up = i === 0 ? left : right, target = up ? -0.5 : 0.5, sp = 22; const na = up ? Math.max(target, f.a - sp * dt) : Math.min(target, f.a + sp * dt * 0.7); f.w = (na - f.a) / dt; f.a = na; });
    if (ball.lane) {
      if (P.down(0, P.A) || P.stick(0, 0).y > 0.5) { charge = Math.min(1, charge + dt * 1.2); return; }
      if (charge > 0) { ball.vy = -(1300 + charge * 1100); ball.lane = false; charge = 0; }
    }
    const n = 10, h = dt / n;
    for (let s = 0; s < n; s++) {
      ball.vy += G * h; ball.x += ball.vx * h; ball.y += ball.vy * h;
      for (const w of WALLS) collideSeg(w.a[0], w.a[1], w.b[0], w.b[1], 2, w.k);
      BUMP.forEach((b, i) => {
        const dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy);
        if (d < b.r + R && d > 0) { const nx = dx / d, ny = dy / d; ball.x = b.x + nx * (b.r + R); ball.y = b.y + ny * (b.r + R); const vn = ball.vx * nx + ball.vy * ny; ball.vx -= 2 * vn * nx; ball.vy -= 2 * vn * ny; ball.vx += nx * 520; ball.vy += ny * 520; score += 100 * mult; hitT[i] = 0.15; }
      });
      FL.forEach(f => {
        const [tx, ty] = tip(f);
        collideSeg(f.x, f.y, tx, ty, 9, 0, t => { const r = t * FLEN, ang = (f.side < 0 ? f.a : Math.PI - f.a), w = f.w * (f.side < 0 ? 1 : -1); return [-Math.sin(ang) * r * w, Math.cos(ang) * r * w]; });
      });
      const sp = Math.hypot(ball.vx, ball.vy); if (sp > 2600) { ball.vx *= 2600 / sp; ball.vy *= 2600 / sp; }
    }
    // corsie in alto: accenderle tutte alza il moltiplicatore
    if (ball.y < 160 && ball.y > 100) LANES.forEach((x, i) => { if (Math.abs(ball.x - x) < 25 && !lit[i]) { lit[i] = 1; score += 50 * mult; if (lit.every(v => v)) { mult = Math.min(5, mult + 1); lit = [0, 0, 0, 0]; msg = { t: 1.5, s: '×' + mult }; } } });
    if (!ball.lane && ball.x > 470 && ball.y > 600 && ball.vy > 0 && Math.abs(ball.vy) < 300) { ball.lane = true; ball.x = 484; ball.y = 650; ball.vx = ball.vy = 0; }
    if (ball.y > 720) {
      balls--; mult = 1;
      if (balls <= 0) { state = 'end'; A.best('flipper', score); A.log('flipper: finita con ' + score); } else { newBall(); msg = { t: 1.5, s: C.lives + ' ' + balls }; }
    }
  }
  let TABLE = null;
  function table() {
    return TABLE || (TABLE = A.canvas(520, 700, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b1450'); g.addColorStop(1, '#070418'); c.fillStyle = g;
      c.beginPath(); c.moveTo(20, 700); c.lineTo(20, 150); c.ellipse(260, 150, 240, 140, 0, Math.PI, 0); c.lineTo(500, 700); c.closePath(); c.fill();
      const r = A.rnd(3); for (let i = 0; i < 120; i++) { c.fillStyle = 'rgba(255,255,255,' + (r() * 0.5) + ')'; c.fillRect(30 + r() * 440, 60 + r() * 600, 2, 2); }
      c.strokeStyle = 'rgba(255,79,216,.25)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(245, 360, 70 + k * 26, 0, 7); c.stroke(); }
      c.fillStyle = 'rgba(61,242,255,.18)'; c.font = '900 64px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.fillText('MG4', 245, 520);
    }));
  }
  function draw(t) {
    A.backdrop('#24124a', '#05030c');
    ctx.save(); ctx.translate(TX, TY);
    ctx.fillStyle = '#2a2240'; rr(-14, -4, 548, 714, 40); ctx.fill();
    ctx.drawImage(table(), 0, 0);
    ctx.lineCap = 'round';
    for (const w of WALLS) { ctx.strokeStyle = w.k ? '#ff4fd8' : '#3df2ff'; ctx.lineWidth = w.k ? 6 : 5; ctx.beginPath(); ctx.moveTo(w.a[0], w.a[1]); ctx.lineTo(w.b[0], w.b[1]); ctx.stroke(); }
    LANES.forEach((x, i) => { A.glow(x, 140, 26, lit[i] ? '#ffd34a' : '#404060', lit[i] ? 1 : 0.6); ctx.fillStyle = lit[i] ? '#ffd34a' : '#3a3a5a'; ctx.beginPath(); ctx.arc(x, 140, 8, 0, 7); ctx.fill(); });
    BUMP.forEach((b, i) => { hitT[i] = Math.max(0, hitT[i] - 1 / 60); A.glow(b.x, b.y, b.r * 2.2, '#ff4fd8', 0.4 + hitT[i] * 4); A.ball(b.x, b.y, b.r, hitT[i] ? '#ffffff' : '#ff4fd8', '#3a0a30'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, 7); ctx.fill(); });
    FL.forEach(f => { const [tx, ty] = tip(f); ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.strokeStyle = '#ff4f6a'; ctx.lineWidth = 6; ctx.stroke(); });
    if (ball.lane) { ctx.fillStyle = '#ffd34a'; ctx.fillRect(476, 665 + charge * 30, 16, 30 - charge * 30 + 5); }
    A.shadow(ball.x + 5, ball.y + 8, R, R * 0.6, 0.4); A.ball(ball.x, ball.y, R, '#d8dee8', '#3a4050');
    ctx.restore();
    // pannelli
    text(C.score, 120, 120, 28, 'rgba(255,255,255,.7)'); text(String(score), 120, 175, 64, '#fff', 'left', 900);
    text(T.balls, 120, 270, 26, 'rgba(255,255,255,.7)'); text('●'.repeat(Math.max(0, balls)), 120, 310, 34, '#d8dee8');
    text(T.mult, 120, 380, 26, 'rgba(255,255,255,.7)'); text('×' + mult, 120, 425, 48, '#ffd34a', 'left', 900);
    const b = A.best('flipper'); if (b) text(C.best + ': ' + b, 120, 500, 24, 'rgba(255,255,255,.7)');
    if (ball.lane && state === 'play') text(T.launch, 1620, 360, 26, '#ffd34a', 'center', 700);
    text(T.ctrl, 1620, 706, 16, 'rgba(255,255,255,.5)', 'center');
    if (msg) A.outlined(msg.s, TX + 260, 300, 70, '#ffd34a');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#ff4fd8', rows: [], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!ball) { newBall(); score = 0; balls = 3; mult = 1; lit = [0, 0, 0, 0]; } draw(t); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, 690, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') { if (A.any(P.START) >= 0) { state = 'menu'; ball = null; A.resetMenu(); return; } physics(dt); }
      if (msg && (msg.t -= dt) <= 0) msg = null;
      draw(t);
      if (state === 'end') { A.panel(C.over, [C.score + ': ' + score, C.best + ': ' + (A.best('flipper') || 0)]); if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; ball = null; A.resetMenu(); } }
    }
  });
})();
