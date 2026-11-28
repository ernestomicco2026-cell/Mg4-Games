// Guida a basso consumo - MG4 Games (MIT). Arriva alla colonnina con la poca batteria rimasta: dosa l'acceleratore e recupera energia in frenata.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Guida a basso consumo', sub: 'Arriva alla colonnina con la batteria quasi scarica', route: 'Percorso', routes: ['Colline', 'Montagna', 'Costa'], left: 'Alla colonnina', speed: 'Velocità', regen: 'Recupero', use: 'Consumo',
      ctrl: 'RT o A: acceleratore · LT o B: freno che ricarica · Start: menu', arrived: 'Arrivato alla colonnina!', empty: 'Batteria esaurita', late: 'Tempo scaduto', rest: 'Energia rimasta', limit: 'Tempo massimo' },
    en: { title: 'Eco driving', sub: 'Reach the charger with an almost empty battery', route: 'Route', routes: ['Hills', 'Mountain', 'Coast'], left: 'To the charger', speed: 'Speed', regen: 'Regen', use: 'Power',
      ctrl: 'RT or A: accelerator · LT or B: regenerative brake · Start: menu', arrived: 'Made it to the charger!', empty: 'Battery empty', late: 'Time is up', rest: 'Energy left', limit: 'Time limit' },
    es: { title: 'Conducción eficiente', sub: 'Llega al cargador con la batería casi vacía', route: 'Ruta', routes: ['Colinas', 'Montaña', 'Costa'], left: 'Hasta el cargador', speed: 'Velocidad', regen: 'Recuperación', use: 'Consumo',
      ctrl: 'RT o A: acelerador · LT o B: freno regenerativo · Start: menú', arrived: '¡Has llegado al cargador!', empty: 'Batería agotada', late: 'Se acabó el tiempo', rest: 'Energía restante', limit: 'Tiempo máximo' },
    de: { title: 'Sparsam fahren', sub: 'Erreiche die Ladesäule mit fast leerem Akku', route: 'Strecke', routes: ['Hügel', 'Berge', 'Küste'], left: 'Bis zur Ladesäule', speed: 'Tempo', regen: 'Rekuperation', use: 'Verbrauch',
      ctrl: 'RT oder A: Gas · LT oder B: Rekuperationsbremse · Start: Menü', arrived: 'Ladesäule erreicht!', empty: 'Akku leer', late: 'Zeit abgelaufen', rest: 'Restenergie', limit: 'Zeitlimit' },
    fr: { title: 'Éco-conduite', sub: 'Atteignez la borne avec une batterie presque vide', route: 'Parcours', routes: ['Collines', 'Montagne', 'Côte'], left: 'Jusqu\'à la borne', speed: 'Vitesse', regen: 'Récupération', use: 'Consommation',
      ctrl: 'RT ou A : accélérateur · LT ou B : freinage régénératif · Start : menu', arrived: 'Borne atteinte !', empty: 'Batterie vide', late: 'Temps écoulé', rest: 'Énergie restante', limit: 'Temps maximum' },
    pl: { title: 'Ekojazda', sub: 'Dojedź do ładowarki z prawie pustą baterią', route: 'Trasa', routes: ['Wzgórza', 'Góry', 'Wybrzeże'], left: 'Do ładowarki', speed: 'Prędkość', regen: 'Odzysk', use: 'Zużycie',
      ctrl: 'RT lub A: gaz · LT lub B: hamowanie z odzyskiem · Start: menu', arrived: 'Dojechałeś do ładowarki!', empty: 'Bateria pusta', late: 'Koniec czasu', rest: 'Pozostała energia', limit: 'Limit czasu' },
    tr: { title: 'Ekonomik sürüş', sub: 'Neredeyse boş bataryayla şarj istasyonuna ulaş', route: 'Rota', routes: ['Tepeler', 'Dağ', 'Sahil'], left: 'İstasyona', speed: 'Hız', regen: 'Geri kazanım', use: 'Tüketim',
      ctrl: 'RT veya A: gaz · LT veya B: rejeneratif fren · Start: menü', arrived: 'İstasyona ulaştın!', empty: 'Batarya bitti', late: 'Süre doldu', rest: 'Kalan enerji', limit: 'Süre sınırı' },
    pt: { title: 'Condução económica', sub: 'Chega ao carregador com a bateria quase vazia', route: 'Percurso', routes: ['Colinas', 'Montanha', 'Costa'], left: 'Até ao carregador', speed: 'Velocidade', regen: 'Recuperação', use: 'Consumo',
      ctrl: 'RT ou A: acelerador · LT ou B: travagem regenerativa · Start: menu', arrived: 'Chegaste ao carregador!', empty: 'Bateria vazia', late: 'Acabou o tempo', rest: 'Energia restante', limit: 'Tempo máximo' }
  });
  const PX = 30, M = 1700, G = 9.81;
  const ROUTES = [{ len: 2600, amp: 22, wl: 260, e: 0.5, sky: ['#7ec8ff', '#e8f6ff'], hill: '#5aa04a', far: '#8ab8c8' },
    { len: 3000, amp: 45, wl: 320, e: 0.72, sky: ['#5a8ad8', '#d8e8ff'], hill: '#6a8a5a', far: '#7a8aa8' },
    { len: 3400, amp: 14, wl: 200, e: 0.55, sky: ['#ff9a6a', '#ffe0b8'], hill: '#c8b070', far: '#b88aa0' }];
  const opt = { route: 0 };
  let state = 'menu', R, x, v, kwh, used, regenT, timeT, power, endMsg, spin = 0;
  function h(px) { const r = R; return r.amp * (Math.sin(px / r.wl * 2 * Math.PI) * 0.6 + Math.sin(px / r.wl * 2 * Math.PI * 2.3 + 1.3) * 0.3 + Math.sin(px / r.wl * 2 * Math.PI * 0.37 + 0.4) * 0.5) * Math.min(1, px / 150) * Math.min(1, (R.len - px) / 150); }
  function slope(px) { return (h(px + 0.5) - h(px - 0.5)) * 0.25; } // le colline sono schiacciate come nel disegno
  function newGame() { R = ROUTES[opt.route]; x = 0; v = 0; kwh = R.e; used = 0; regenT = 0; timeT = 0; power = 0; state = 'play'; A.log('guida eco: percorso ' + opt.route); }
  const limit = () => R.len / 12;
  function step(dt) {
    const s = P.stick(0, 0);
    const thr = Math.max(P.value(0, P.RT), P.down(0, P.A) ? 1 : 0, -s.y > 0.4 ? -s.y : 0);
    const brk = Math.max(P.value(0, P.LT), P.down(0, P.B) ? 1 : 0, s.y > 0.4 ? s.y : 0);
    const sl = slope(x), th = Math.atan(sl);
    const Fd = kwh > 0 ? thr * 4200 : 0, Fb = brk * 6000 * (v > 0.3 ? 1 : 0);
    const F = Fd - Fb - M * G * Math.sin(th) - 0.97 * v * v - (v > 0.1 ? 200 : 0);
    v = Math.max(0, v + F / M * dt);
    if (v === 0 && Math.sin(th) < 0) v = 0.5; // in discesa riparte da sola
    x += v * Math.cos(th) * dt;
    const pIn = Fd * v / 0.9, pRegen = Math.min(Fb, 3200) * v * 0.65;
    power = (pIn - pRegen) / 1000; // kW
    kwh -= (pIn - pRegen) * dt / 3.6e6; used += pIn * dt / 3.6e6; regenT += pRegen * dt / 3.6e6;
    kwh = Math.min(R.e * 1.4, kwh);
    timeT += dt; spin += v * dt / 0.33;
    if (x >= R.len) { state = 'end'; endMsg = T.arrived; A.best('eco' + opt.route, Math.round(kwh * 1000)); A.log('guida eco: arrivato con ' + kwh.toFixed(3) + ' kWh in ' + timeT.toFixed(0) + ' s'); }
    else if (kwh <= 0 && v < 0.2) { state = 'end'; endMsg = T.empty; }
    else if (timeT > limit()) { state = 'end'; endMsg = T.late; }
  }
  // ------------------------------------------------ disegno
  let CAR = null, WHEEL = null;
  function sprites() {
    if (CAR) return;
    CAR = A.canvas(150, 70, (c) => {
      const g = c.createLinearGradient(0, 8, 0, 56); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#2ad0b0'); g.addColorStop(1, '#0a5a4a');
      c.fillStyle = g; c.beginPath(); c.moveTo(6, 50); c.lineTo(6, 34); c.quadraticCurveTo(10, 26, 30, 24); c.lineTo(52, 8); c.quadraticCurveTo(80, 2, 104, 8); c.lineTo(130, 26);
      c.quadraticCurveTo(146, 30, 146, 40); c.lineTo(146, 50); c.closePath(); c.fill();
      c.fillStyle = '#1a2a3a'; c.beginPath(); c.moveTo(56, 12); c.quadraticCurveTo(80, 7, 100, 12); c.lineTo(120, 26); c.lineTo(46, 26); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(62, 13, 20, 4);
      c.fillStyle = '#2ad0b0'; c.fillRect(82, 10, 4, 16);
      c.fillStyle = '#fff6c8'; c.fillRect(140, 32, 6, 6); c.fillStyle = '#ff3a3a'; c.fillRect(6, 34, 5, 8);
      c.fillStyle = '#0a2a2a'; c.fillRect(6, 48, 140, 6);
    });
    WHEEL = A.canvas(40, 40, (c) => { c.fillStyle = '#16181c'; c.beginPath(); c.arc(20, 20, 19, 0, 7); c.fill(); c.fillStyle = '#9aa2ae'; c.beginPath(); c.arc(20, 20, 11, 0, 7); c.fill(); c.strokeStyle = '#3a404a'; c.lineWidth = 3; for (let k = 0; k < 5; k++) { const a = k * 1.256; c.beginPath(); c.moveTo(20, 20); c.lineTo(20 + Math.cos(a) * 11, 20 + Math.sin(a) * 11); c.stroke(); } });
  }
  function draw(t) {
    sprites();
    const r = R || ROUTES[opt.route];
    const g = ctx.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, r.sky[0]); g.addColorStop(1, r.sky[1]); ctx.fillStyle = g; ctx.fillRect(-200, -200, 2400, 1200);
    A.glow(1500, 120, 160, '#fff6c8', 0.8);
    const camX = x * PX - 600;
    // montagne lontane (parallasse)
    for (const [k, col, amp, yb] of [[0.15, r.far, 90, 380], [0.4, r.hill, 60, 430]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 720);
      for (let sx = 0; sx <= 1920; sx += 20) { const wx = sx + camX * k; ctx.lineTo(sx, yb - Math.abs(Math.sin(wx / 300) * amp + Math.sin(wx / 130) * amp * 0.4)); }
      ctx.lineTo(1920, 720); ctx.fill();
    }
    // strada e terreno
    const yOf = px => 470 - (h(px) - h(x)) * PX * 0.25;
    ctx.fillStyle = '#4a7a3a'; ctx.beginPath(); ctx.moveTo(0, 720);
    for (let sx = 0; sx <= 1920; sx += 10) { const wx = (sx + camX) / PX; ctx.lineTo(sx, yOf(wx) + 30); } ctx.lineTo(1920, 720); ctx.fill();
    ctx.strokeStyle = '#3a3e46'; ctx.lineWidth = 34; ctx.beginPath();
    for (let sx = -20; sx <= 1940; sx += 10) { const wx = (sx + camX) / PX; sx === -20 ? ctx.moveTo(sx, yOf(wx) + 14) : ctx.lineTo(sx, yOf(wx) + 14); } ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.setLineDash([30, 30]); ctx.lineDashOffset = camX % 60; ctx.stroke(); ctx.setLineDash([]);
    // cartelli dei km e colonnina all'arrivo
    for (let m = Math.ceil((camX) / PX / 500) * 500; m < (camX + 1920) / PX; m += 500) { const sx = m * PX - camX, y = yOf(m); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 2, y - 60, 4, 60); ctx.fillStyle = '#2a6ad8'; rr(sx - 30, y - 90, 60, 34, 6); ctx.fill(); text((m / 1000).toFixed(1) + ' km', sx, y - 73, 16, '#fff', 'center', 700); }
    const fx = r.len * PX - camX; if (fx < 2100) { const y = yOf(r.len); A.glow(fx, y - 60, 90, '#7cff5c', 0.6); ctx.fillStyle = '#e8ecf2'; rr(fx - 22, y - 120, 44, 110, 8); ctx.fill(); ctx.fillStyle = '#7cff5c'; rr(fx - 14, y - 108, 28, 30, 4); ctx.fill(); text('⚡', fx, y - 92, 22, '#0a3a1a', 'center'); }
    // auto, inclinata come la strada
    const cy = yOf(x), ang = Math.atan(slope(x));
    ctx.save(); ctx.translate(600, cy - 4); ctx.rotate(-ang);
    A.shadow(0, 14, 80, 8, 0.3); ctx.drawImage(CAR, -75, -60);
    for (const wx of [-44, 46]) { ctx.save(); ctx.translate(wx, -2); ctx.rotate(spin); ctx.drawImage(WHEEL, -20, -20); ctx.restore(); }
    ctx.restore();
    // cruscotto
    ctx.fillStyle = 'rgba(8,12,20,.78)'; rr(20, 20, 560, 150, 20); ctx.fill();
    const pct = Math.max(0, kwh / 64 * 100);
    text('🔋 ' + pct.toFixed(2) + '%  ·  ' + Math.max(0, kwh).toFixed(3) + ' kWh', 44, 52, 26, pct < 0.3 ? '#ff6070' : '#7cff5c', 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(44, 76, 500, 16, 8); ctx.fill();
    ctx.fillStyle = pct < 0.3 ? '#ff6070' : '#7cff5c'; rr(44, 76, 500 * Math.min(1, Math.max(0, kwh / (r.e * 1.4))), 16, 8); ctx.fill();
    text(T.speed + ': ' + Math.round(v * 3.6) + ' km/h', 44, 118, 22, '#fff');
    text(T.left + ': ' + Math.max(0, (r.len - x) / 1000).toFixed(2) + ' km', 300, 118, 22, '#fff');
    text(C.time + ': ' + Math.floor(timeT) + ' / ' + Math.floor((R ? limit() : r.len / 12)) + ' s', 44, 150, 20, timeT > limit() * 0.85 ? '#ffb060' : 'rgba(255,255,255,.75)');
    // potenza: verso destra consumo, verso sinistra recupero
    ctx.fillStyle = 'rgba(8,12,20,.78)'; rr(1340, 20, 560, 80, 20); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(1380, 52, 480, 14); ctx.fillStyle = '#fff'; ctx.fillRect(1618, 44, 4, 30);
    const pw = Math.max(-1, Math.min(1, power / 80));
    ctx.fillStyle = pw >= 0 ? '#ffb060' : '#3df2ff'; ctx.fillRect(1620, 52, pw * 240, 14);
    text(T.regen, 1380, 86, 16, '#3df2ff'); text(T.use, 1860, 86, 16, '#ffb060', 'right');
    text(T.ctrl, 960, 706, 17, 'rgba(0,0,0,.6)', 'center');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#7cff5c', rows: [{ label: T.route, opts: T.routes, get: () => opt.route, set: v2 => { opt.route = v2; R = ROUTES[v2]; } }], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!R) { R = ROUTES[opt.route]; x = 0; v = 0; kwh = R.e; timeT = 0; power = 0; } x = (x + dt * 15) % (R.len - 200); v = 15; spin += dt * 40; draw(t); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') { if (A.any(P.START) >= 0) { state = 'menu'; R = null; A.resetMenu(); return; } step(dt); }
      draw(t);
      if (state === 'end') {
        const ok = endMsg === T.arrived, b = A.best('eco' + opt.route);
        A.panel(endMsg, [T.rest + ': ' + Math.max(0, kwh).toFixed(3) + ' kWh', C.time + ': ' + Math.floor(timeT) + ' s · ' + T.regen + ': ' + regenT.toFixed(3) + ' kWh', C.best + ': ' + (b ? (b / 1000).toFixed(3) + ' kWh' : '—')], C.again, ok ? '#7cff5c' : '#ff6070');
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; R = null; A.resetMenu(); }
      }
    }
  });
})();
