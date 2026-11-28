// Parcheggio - MG4 Games (MIT). Manovre a tempo vista dall'alto: a pettine, in parallelo, a spina di pesce.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Parcheggio', sub: 'Porta l\'auto nel posto verde senza toccare niente', lvl: 'Livello', bumps: 'Urti', park: 'Parcheggiata!', ctrl: 'Levetta: sterza · RT o A: avanti · LT o B: retromarcia · Start: menu', hold: 'Ferma…', all: 'Tutti i livelli completati!' },
    en: { title: 'Parking', sub: 'Drive the car into the green spot without hitting anything', lvl: 'Level', bumps: 'Bumps', park: 'Parked!', ctrl: 'Stick: steer · RT or A: forward · LT or B: reverse · Start: menu', hold: 'Hold still…', all: 'All levels completed!' },
    es: { title: 'Aparcamiento', sub: 'Lleva el coche a la plaza verde sin tocar nada', lvl: 'Nivel', bumps: 'Golpes', park: '¡Aparcado!', ctrl: 'Palanca: girar · RT o A: adelante · LT o B: marcha atrás · Start: menú', hold: 'Quieto…', all: '¡Todos los niveles completados!' },
    de: { title: 'Einparken', sub: 'Fahr das Auto in die grüne Lücke, ohne etwas zu berühren', lvl: 'Stufe', bumps: 'Rempler', park: 'Eingeparkt!', ctrl: 'Stick: lenken · RT oder A: vorwärts · LT oder B: rückwärts · Start: Menü', hold: 'Stehen bleiben…', all: 'Alle Stufen geschafft!' },
    fr: { title: 'Créneau', sub: 'Garez la voiture sur la place verte sans rien toucher', lvl: 'Niveau', bumps: 'Chocs', park: 'Garée !', ctrl: 'Stick : diriger · RT ou A : avancer · LT ou B : reculer · Start : menu', hold: 'Ne bougez plus…', all: 'Tous les niveaux réussis !' },
    pl: { title: 'Parkowanie', sub: 'Wjedź na zielone miejsce, niczego nie dotykając', lvl: 'Poziom', bumps: 'Stłuczki', park: 'Zaparkowane!', ctrl: 'Gałka: skręt · RT lub A: naprzód · LT lub B: wstecz · Start: menu', hold: 'Stój…', all: 'Wszystkie poziomy ukończone!' },
    tr: { title: 'Park etme', sub: 'Hiçbir şeye çarpmadan arabayı yeşil yere park et', lvl: 'Seviye', bumps: 'Çarpma', park: 'Park edildi!', ctrl: 'Çubuk: direksiyon · RT veya A: ileri · LT veya B: geri · Start: menü', hold: 'Bekle…', all: 'Tüm seviyeler tamam!' },
    pt: { title: 'Estacionar', sub: 'Leva o carro para o lugar verde sem tocar em nada', lvl: 'Nível', bumps: 'Toques', park: 'Estacionado!', ctrl: 'Manípulo: virar · RT ou A: frente · LT ou B: marcha-atrás · Start: menu', hold: 'Parado…', all: 'Todos os níveis concluídos!' }
  });
  const CL = 104, CWD = 50, SW = 64, SL = 120; // auto e posto
  const PALETTE = ['#e85050', '#4f7bff', '#ffd34a', '#f2f2f2', '#2a2f3a', '#7cff5c', '#ff9a3c', '#b06cff', '#9aa4b0'];
  // livelli: posti con auto parcheggiate, il posto libero, partenza dell'auto
  function perpRow(y, x0, n, free, up) { const s = []; for (let i = 0; i < n; i++) s.push({ x: x0 + i * (SW + 18), y, a: up ? -Math.PI / 2 : Math.PI / 2, free: i === free }); return s; }
  function parRow(y, x0, gaps) { const s = []; let x = x0; for (const g of gaps) { s.push({ x: x + g / 2, y, a: 0, free: g > CL + 40, len: g }); x += g + 14; } return s; }
  function angRow(y, x0, n, free) { const s = []; for (let i = 0; i < n; i++) s.push({ x: x0 + i * 100, y, a: -Math.PI / 2 + 0.7, free: i === free }); return s; }
  const LEVELS = [
    { slots: perpRow(150, 560, 9, 4, true), start: [300, 520, 0], cones: [] },
    { slots: perpRow(150, 560, 9, 6, true), start: [1500, 520, Math.PI], cones: [[900, 400], [1000, 420]] },
    { slots: parRow(620, 420, [116, 116, 190, 116, 116, 116]), start: [260, 470, 0], cones: [] },
    { slots: [...perpRow(150, 560, 9, -1, true), ...perpRow(590, 560, 9, 3, false)], start: [300, 370, 0], cones: [] },
    { slots: angRow(170, 560, 10, 5), start: [300, 520, 0], cones: [[1300, 460]] },
    { slots: parRow(620, 420, [116, 116, 116, 168, 116, 116, 116]), start: [260, 470, 0], cones: [[760, 520], [1200, 520]] }
  ];
  let state = 'menu', lv = 0, car, obs, target, bumps, timeT, holdT, total, msg, menuT = 0;
  function rectCorners(x, y, a, l, w) {
    const c = Math.cos(a), s = Math.sin(a), hl = l / 2, hw = w / 2;
    return [[x + c * hl - s * hw, y + s * hl + c * hw], [x + c * hl + s * hw, y + s * hl - c * hw], [x - c * hl + s * hw, y - s * hl - c * hw], [x - c * hl - s * hw, y - s * hl + c * hw]];
  }
  function sat(A1, B1) {
    for (const poly of [A1, B1]) for (let i = 0; i < 4; i++) {
      const p = poly[i], q = poly[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0];
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const v of A1) { const d = v[0] * nx + v[1] * ny; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
      for (const v of B1) { const d = v[0] * nx + v[1] * ny; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      if (a1 < b0 || b1 < a0) return false;
    }
    return true;
  }
  function load(n) {
    const L = LEVELS[n], r = A.rnd(n * 13 + 1);
    obs = []; target = null;
    for (const s of L.slots) {
      if (s.free) target = { x: s.x, y: s.y, a: s.a, l: s.len ? s.len : SL, w: s.len ? SW : SW };
      else if (r() < 0.92 || s.len) { const jitter = (r() - 0.5) * 8; obs.push({ x: s.x + jitter, y: s.y, a: s.a + (r() - 0.5) * 0.06, l: CL, w: CWD, c: PALETTE[Math.floor(r() * PALETTE.length)], car: true }); }
    }
    for (const [x, y] of L.cones) obs.push({ x, y, a: 0, l: 24, w: 24, cone: true });
    obs.push({ x: 960, y: -20, a: 0, l: 2000, w: 40 }, { x: 960, y: 740, a: 0, l: 2000, w: 40 }, { x: -20, y: 360, a: 0, l: 40, w: 800 }, { x: 1940, y: 360, a: 0, l: 40, w: 800 });
    car = { x: L.start[0], y: L.start[1], a: L.start[2], v: 0, st: 0 };
    bumps = 0; timeT = 0; holdT = 0; msg = { t: 1.4, s: T.lvl + ' ' + (n + 1) };
  }
  function newGame() { lv = 0; total = 0; load(0); state = 'play'; A.log('parcheggio: nuova partita'); }
  function step(dt) {
    const s = P.stick(0, 0), fwd = Math.max(P.value(0, P.RT), P.down(0, P.A) ? 1 : 0, -s.y > 0.5 ? -s.y : 0), back = Math.max(P.value(0, P.LT), P.down(0, P.B) ? 1 : 0, s.y > 0.5 ? s.y : 0);
    car.st += (s.x * 0.62 - car.st) * Math.min(1, dt * 8);
    if (fwd > 0.1) car.v = Math.min(230, car.v + 360 * fwd * dt); else if (back > 0.1) car.v = Math.max(-130, car.v - 360 * back * dt);
    else car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 420 * dt);
    const ox = car.x, oy = car.y, oa = car.a;
    car.a += car.v / (CL * 0.62) * Math.tan(car.st) * dt;
    car.x += Math.cos(car.a) * car.v * dt; car.y += Math.sin(car.a) * car.v * dt;
    const me = rectCorners(car.x, car.y, car.a, CL, CWD);
    for (const o of obs) if (sat(me, rectCorners(o.x, o.y, o.a, o.l, o.w))) { car.x = ox; car.y = oy; car.a = oa; if (Math.abs(car.v) > 30) { bumps++; msg = { t: 0.8, s: '!' }; } car.v = -car.v * 0.25; break; }
    // dentro il posto, allineata e ferma?
    const inside = me.every(([x, y]) => { const dx = x - target.x, dy = y - target.y, c = Math.cos(-target.a), sn = Math.sin(-target.a), lx = dx * c - dy * sn, ly = dx * sn + dy * c; return Math.abs(lx) <= target.l / 2 + 2 && Math.abs(ly) <= target.w / 2 + 2; });
    let da = Math.abs(((car.a - target.a) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2);
    const ok = inside && da < 0.2 && Math.abs(car.v) < 8;
    holdT = ok ? holdT + dt : 0;
    if (holdT > 0.9) {
      total += Math.round(Math.max(100, 1000 - timeT * 15 - bumps * 150));
      A.log('parcheggio: livello ' + (lv + 1) + ' in ' + timeT.toFixed(1) + ' s, urti ' + bumps);
      if (lv + 1 < LEVELS.length) { lv++; load(lv); msg = { t: 1.6, s: T.park }; } else { state = 'end'; A.best('parcheggio', total); }
    }
  }
  // ------------------------------------------------ disegno
  const CARS = {};
  function carImg(col) {
    return CARS[col] || (CARS[col] = A.canvas(CL + 16, CWD + 16, (c) => {
      c.translate(8, 8);
      c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(4, 6, CL, CWD, 14, c); c.fill();
      let g = c.createLinearGradient(0, 0, 0, CWD); g.addColorStop(0, col); g.addColorStop(0.5, '#fff'); g.addColorStop(0.55, col); g.addColorStop(1, '#000');
      c.fillStyle = col; A.rr(0, 0, CL, CWD, 14, c); c.fill(); c.globalAlpha = 0.25; c.fillStyle = g; c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#1a2230'; A.rr(CL * 0.56, 6, CL * 0.2, CWD - 12, 6, c); c.fill(); A.rr(CL * 0.14, 7, CL * 0.13, CWD - 14, 5, c); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)'; A.rr(CL * 0.3, 7, CL * 0.26, CWD - 14, 6, c); c.fill();
      c.fillStyle = '#fff6c8'; c.fillRect(CL - 5, 5, 4, 10); c.fillRect(CL - 5, CWD - 15, 4, 10);
      c.fillStyle = '#ff3a3a'; c.fillRect(1, 5, 4, 9); c.fillRect(1, CWD - 14, 4, 9);
    }));
  }
  let LOT = null;
  function lot() {
    return LOT || (LOT = A.canvas(960, 360, (c, w, h) => {
      c.fillStyle = '#3a3e46'; c.fillRect(0, 0, w, h); const r = A.rnd(4);
      for (let i = 0; i < 9000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
      for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.ellipse(r() * w, r() * h, 20 + r() * 50, 10 + r() * 20, r() * 3, 0, 7); c.fill(); }
    }));
  }
  function slotLines(s) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
    const l = s.len || SL, w = SW;
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-l / 2, -w / 2 - 9); ctx.lineTo(l / 2, -w / 2 - 9); ctx.moveTo(-l / 2, w / 2 + 9); ctx.lineTo(l / 2, w / 2 + 9); ctx.stroke();
    ctx.restore();
  }
  function draw(t) {
    ctx.drawImage(lot(), 0, 0, 1920, 720);
    const L = LEVELS[lv];
    for (const s of L.slots) slotLines(s);
    if (target) {
      ctx.save(); ctx.translate(target.x, target.y); ctx.rotate(target.a);
      const p = 0.35 + 0.25 * Math.sin(t * 4) + (holdT > 0 ? 0.3 : 0);
      ctx.fillStyle = 'rgba(124,255,92,' + p + ')'; ctx.fillRect(-target.l / 2, -target.w / 2, target.l, target.w);
      ctx.strokeStyle = '#7cff5c'; ctx.lineWidth = 3; ctx.strokeRect(-target.l / 2, -target.w / 2, target.l, target.w); ctx.restore();
    }
    for (const o of obs) {
      if (o.car) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.drawImage(carImg(o.c), -CL / 2 - 8, -CWD / 2 - 8); ctx.restore(); }
      else if (o.cone) { A.shadow(o.x + 4, o.y + 6, 14, 8, 0.4); A.ball(o.x, o.y, 14, '#ff8a2a', '#7a2a00'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x, o.y, 6, 0, 7); ctx.fill(); }
    }
    ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.a);
    A.glow(0, 0, 90, '#3df2ff', 0.25); ctx.drawImage(carImg('#25d0b0'), -CL / 2 - 8, -CWD / 2 - 8);
    if (car.v < -1) { A.glow(-CL / 2, -15, 20, '#ffffff', 0.8); A.glow(-CL / 2, 15, 20, '#ffffff', 0.8); }
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(20, 290, 260, 150, 16); ctx.fill();
    text(T.lvl + ' ' + (lv + 1) + '/' + LEVELS.length, 40, 320, 24, '#fff', 'left', 800);
    text(C.time + ': ' + timeT.toFixed(1), 40, 360, 22, '#fff'); text(T.bumps + ': ' + bumps, 40, 395, 22, bumps ? '#ff8090' : '#fff');
    text(C.score + ': ' + total, 40, 425, 18, 'rgba(255,255,255,.7)');
    text(T.ctrl, 960, 706, 17, 'rgba(255,255,255,.65)', 'center');
    if (holdT > 0) A.outlined(T.hold, 960, 360, 48, '#7cff5c');
    if (msg) A.outlined(msg.s, 960, 300, 64, '#ffd34a');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#7cff5c', rows: [], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') {
        if (!car) { lv = 0; load(0); msg = null; }
        menuT += dt; car.a += dt * 0.4; car.x = 1100 + Math.cos(menuT * 0.4) * 300; car.y = 450 + Math.sin(menuT * 0.4) * 120;
        draw(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return;
      }
      if (state === 'play') { if (A.any(P.START) >= 0) { state = 'menu'; car = null; A.resetMenu(); return; } timeT += dt; step(dt); }
      if (msg && (msg.t -= dt) <= 0) msg = null;
      draw(t);
      if (state === 'end') { A.panel(T.all, [C.score + ': ' + total, C.best + ': ' + (A.best('parcheggio') || 0)]); if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; car = null; A.resetMenu(); } }
    }
  });
})();
