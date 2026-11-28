// Stazione di ricarica - MG4 Games (MIT). Piccolo gestionale: costruisci le colonnine, scegli il prezzo, servi le auto elettriche per 7 giorni.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Stazione di ricarica', sub: 'Costruisci colonnine e fai crescere la tua stazione in 7 giorni', day: 'Giorno', price: 'Prezzo', grid: 'Energia dalla rete', money: 'Cassa', rep: 'Reputazione', queue: 'In coda', served: 'Servite', lost: 'Perse',
      types: ['Vuoto', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Croce: posto · A: costruisci/migliora · B: vendi · LB/RB: prezzo · X: velocità · Start: menu', end: 'Fine della settimana', profit: 'Guadagno' },
    en: { title: 'Charging station', sub: 'Build chargers and grow your station over 7 days', day: 'Day', price: 'Price', grid: 'Grid energy', money: 'Cash', rep: 'Reputation', queue: 'Queue', served: 'Served', lost: 'Lost',
      types: ['Empty', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'D-pad: bay · A: build/upgrade · B: sell · LB/RB: price · X: speed · Start: menu', end: 'End of the week', profit: 'Profit' },
    es: { title: 'Estación de carga', sub: 'Construye cargadores y haz crecer tu estación en 7 días', day: 'Día', price: 'Precio', grid: 'Energía de la red', money: 'Caja', rep: 'Reputación', queue: 'En cola', served: 'Atendidos', lost: 'Perdidos',
      types: ['Vacío', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Cruceta: plaza · A: construir/mejorar · B: vender · LB/RB: precio · X: velocidad · Start: menú', end: 'Fin de la semana', profit: 'Beneficio' },
    de: { title: 'Ladestation', sub: 'Baue Ladesäulen und lass deine Station in 7 Tagen wachsen', day: 'Tag', price: 'Preis', grid: 'Netzstrom', money: 'Kasse', rep: 'Ruf', queue: 'Warteschlange', served: 'Bedient', lost: 'Verloren',
      types: ['Leer', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Kreuz: Platz · A: bauen/verbessern · B: verkaufen · LB/RB: Preis · X: Tempo · Start: Menü', end: 'Ende der Woche', profit: 'Gewinn' },
    fr: { title: 'Station de recharge', sub: 'Construisez des bornes et développez la station en 7 jours', day: 'Jour', price: 'Prix', grid: 'Énergie du réseau', money: 'Caisse', rep: 'Réputation', queue: 'File', served: 'Servies', lost: 'Perdues',
      types: ['Vide', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Croix : place · A : construire/améliorer · B : vendre · LB/RB : prix · X : vitesse · Start : menu', end: 'Fin de la semaine', profit: 'Bénéfice' },
    pl: { title: 'Stacja ładowania', sub: 'Buduj ładowarki i rozwijaj stację przez 7 dni', day: 'Dzień', price: 'Cena', grid: 'Prąd z sieci', money: 'Kasa', rep: 'Reputacja', queue: 'Kolejka', served: 'Obsłużone', lost: 'Utracone',
      types: ['Puste', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Krzyżak: miejsce · A: buduj/ulepsz · B: sprzedaj · LB/RB: cena · X: tempo · Start: menu', end: 'Koniec tygodnia', profit: 'Zysk' },
    tr: { title: 'Şarj istasyonu', sub: 'Şarj üniteleri kur ve istasyonunu 7 günde büyüt', day: 'Gün', price: 'Fiyat', grid: 'Şebeke enerjisi', money: 'Kasa', rep: 'İtibar', queue: 'Sırada', served: 'Hizmet', lost: 'Kaçan',
      types: ['Boş', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Yön: yer · A: kur/geliştir · B: sat · LB/RB: fiyat · X: hız · Start: menü', end: 'Haftanın sonu', profit: 'Kâr' },
    pt: { title: 'Posto de carregamento', sub: 'Constrói carregadores e faz crescer o teu posto em 7 dias', day: 'Dia', price: 'Preço', grid: 'Energia da rede', money: 'Caixa', rep: 'Reputação', queue: 'Na fila', served: 'Servidos', lost: 'Perdidos',
      types: ['Vazio', 'AC 22 kW', 'DC 60 kW', 'HPC 150 kW'], ctrl: 'Cruzeta: lugar · A: construir/melhorar · B: vender · LB/RB: preço · X: velocidade · Start: menu', end: 'Fim da semana', profit: 'Lucro' }
  });
  const KW = [0, 22, 60, 150], COST = [0, 300, 900, 2500], BAYS = 8, MPS = 8; // minuti di gioco al secondo
  const CARC = ['#e85050', '#4f7bff', '#ffd34a', '#f2f2f2', '#2a2f3a', '#7cff5c', '#ff9a3c', '#b06cff', '#25d0b0'];
  let state = 'menu', bays, queue, cars, money, rep, minute, price, cur, speed, served, lost, spawnAcc, log2, start$;
  function newGame() {
    bays = new Array(BAYS).fill(0).map(() => ({ k: 0, car: null })); bays[0].k = 1; bays[1].k = 1;
    queue = []; cars = []; money = 2000; start$ = money; rep = 3; minute = 6 * 60; price = 0.55; cur = 0; speed = 1; served = 0; lost = 0; spawnAcc = 0; log2 = [];
    state = 'play';
  }
  const hour = () => (minute / 60) % 24, day = () => Math.floor(minute / 1440) + 1;
  function gridPrice() { const h = hour(); return h < 6 || h >= 23 ? 0.16 : (h >= 17 && h < 21) ? 0.38 : 0.26; }
  function demand() { const h = hour(); return h < 6 ? 0.15 : h < 8 ? 0.6 : h < 10 ? 1.4 : h < 17 ? 0.9 : h < 20 ? 1.5 : h < 23 ? 0.7 : 0.25; }
  function newCar() {
    const cap = 50 + Math.random() * 30;
    return { cap, soc: 0.08 + Math.random() * 0.3, want: 0.75 + Math.random() * 0.15, maxkw: [50, 75, 100, 150][Math.floor(Math.random() * 4)], wait: 0, patience: 25 + Math.random() * 30, c: CARC[Math.floor(Math.random() * CARC.length)], x: -150, kwh: 0 };
  }
  function step(dtReal) {
    const dm = dtReal * MPS * speed; // minuti di gioco
    minute += dm;
    const rate = 7 * demand() * Math.max(0.15, 1.6 - price * 1.6) * (0.4 + rep / 5); // auto/ora
    spawnAcc += rate * dm / 60;
    while (spawnAcc >= 1) { spawnAcc--; if (queue.length < 5) queue.push(newCar()); else { lost++; rep = Math.max(0, rep - 0.05); } }
    // la prima in coda prende la colonnina libera migliore
    for (const b of bays.filter(b => b.k && !b.car).sort((a, b2) => b2.k - a.k)) { if (!queue.length) break; b.car = queue.shift(); b.car.x = 0; }
    for (const c of queue) { c.wait += dm; if (c.wait > c.patience) { c.gone = true; lost++; rep = Math.max(0, rep - 0.25); } }
    queue = queue.filter(c => !c.gone);
    for (const b of bays) {
      const c = b.car; if (!c) continue;
      const taper = c.soc > 0.8 ? 0.4 : 1, kw = Math.min(KW[b.k], c.maxkw) * taper, e = kw * dm / 60;
      c.soc = Math.min(1, c.soc + e / c.cap); c.kwh += e;
      money += e * (price - gridPrice());
      if (c.soc >= c.want) { b.car = null; served++; rep = Math.min(5, rep + (price < 0.5 ? 0.08 : price < 0.7 ? 0.05 : 0.01)); cars.push({ c: c.c, x: 0, y: 0, leave: true, bay: bays.indexOf(b) }); }
    }
    cars.forEach(l => { l.y += dtReal * 300; }); cars = cars.filter(l => l.y < 400);
    if (minute >= 6 * 60 + 7 * 1440) { state = 'end'; A.best('stazione', Math.round(money - start$)); A.log('stazione: fine settimana, guadagno ' + Math.round(money - start$)); }
  }
  function input() {
    cur = (cur + A.anyDx() + BAYS) % BAYS;
    const b = bays[cur];
    if (A.any(P.A) >= 0 && b.k < 3) { const c = COST[b.k + 1] - COST[b.k] * 0.5; if (money >= c) { money -= c; b.k++; } }
    if (A.any(P.B) >= 0 && b.k && !b.car) { money += COST[b.k] * 0.4; b.k = 0; }
    if (A.any(P.LB) >= 0) price = Math.max(0.25, Math.round((price - 0.05) * 100) / 100);
    if (A.any(P.RB) >= 0) price = Math.min(1.2, Math.round((price + 0.05) * 100) / 100);
    if (A.any(P.X) >= 0) speed = speed === 1 ? 3 : speed === 3 ? 8 : 1;
  }
  // ------------------------------------------------ disegno
  const CARS = {};
  function carImg(col) {
    return CARS[col] || (CARS[col] = A.canvas(66, 116, (c) => {
      c.translate(8, 8);
      c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(3, 5, 50, 100, 14, c); c.fill();
      c.fillStyle = col; A.rr(0, 0, 50, 100, 14, c); c.fill();
      const g = c.createLinearGradient(0, 0, 50, 0); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(0.5, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = g; A.rr(0, 0, 50, 100, 14, c); c.fill();
      c.fillStyle = '#1a2230'; A.rr(6, 18, 38, 20, 6, c); c.fill(); A.rr(7, 70, 36, 14, 5, c); c.fill();
      c.fillStyle = '#fff6c8'; c.fillRect(5, 1, 10, 4); c.fillRect(35, 1, 10, 4);
    }));
  }
  const bx = i => 330 + i * 165, BY = 140;
  function draw(t) {
    const h = hour(), night = h < 6 || h > 20, dusk = (h > 18 && h <= 20) || (h >= 6 && h < 7.5);
    A.backdrop(night ? '#1a2238' : dusk ? '#5a4a6a' : '#3a5a4a', night ? '#05070c' : '#0e1a14');
    ctx.fillStyle = '#4a4f58'; ctx.fillRect(250, 60, 1400, 420);
    ctx.fillStyle = '#2f3238'; ctx.fillRect(0, 500, 1920, 150); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4; ctx.setLineDash([40, 30]); ctx.beginPath(); ctx.moveTo(0, 575); ctx.lineTo(1920, 575); ctx.stroke(); ctx.setLineDash([]);
    // tettoia con pannelli solari
    ctx.fillStyle = 'rgba(20,30,60,.9)'; ctx.fillRect(270, 70, 1360, 40);
    for (let k = 0; k < 17; k++) { ctx.fillStyle = '#1e3a78'; ctx.fillRect(278 + k * 80, 76, 72, 28); ctx.strokeStyle = 'rgba(150,190,255,.4)'; ctx.lineWidth = 1; ctx.strokeRect(278 + k * 80, 76, 72, 28); }
    bays.forEach((b, i) => {
      const x = bx(i);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.strokeRect(x - 70, BY + 40, 140, 230);
      if (b.k) {
        const col = ['', '#3df2ff', '#7cff5c', '#ff4fd8'][b.k];
        A.glow(x, BY + 20, 60, col, b.car ? 0.7 + 0.3 * Math.sin(t * 5) : 0.3);
        ctx.fillStyle = '#e8ecf2'; rr(x - 22, BY - 30, 44, 76, 8); ctx.fill(); ctx.fillStyle = col; rr(x - 14, BY - 20, 28, 22, 4); ctx.fill();
        text(KW[b.k] + '', x, BY + 22, 16, '#1a1d24', 'center', 800);
      } else { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x - 70, BY + 40, 140, 230); text('+', x, BY + 150, 60, 'rgba(255,255,255,.25)', 'center'); }
      if (b.car) {
        ctx.drawImage(carImg(b.car.c), x - 33, BY + 92);
        ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(x - 50, BY + 228, 100, 14, 7); ctx.fill();
        ctx.fillStyle = '#7cff5c'; rr(x - 50, BY + 228, 100 * b.car.soc, 14, 7); ctx.fill();
        text(Math.round(b.car.soc * 100) + '%', x, BY + 258, 18, '#fff', 'center', 700);
      }
      if (state === 'play' && i === cur) { ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 6; rr(x - 76, BY - 40, 152, 320, 14); ctx.stroke(); }
    });
    cars.forEach(l => { ctx.drawImage(carImg(l.c), bx(l.bay) - 33, BY + 92 + l.y); });
    queue.forEach((c, k) => { ctx.save(); ctx.translate(200 + k * 130, 575); ctx.rotate(-Math.PI / 2); ctx.drawImage(carImg(c.c), -33, -58); ctx.restore(); ctx.fillStyle = c.wait / c.patience > 0.7 ? '#ff6070' : '#ffd34a'; ctx.fillRect(170 + k * 130, 530, 60 * (1 - c.wait / c.patience), 6); });
    // pannello
    ctx.fillStyle = 'rgba(8,12,20,.82)'; rr(1660, 20, 245, 640, 18); ctx.fill();
    const hh = Math.floor(h), mm = Math.floor((minute % 60));
    const lines = [[T.day + ' ' + Math.min(7, day()) + '/7', String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + (speed > 1 ? '  ×' + speed : '')],
      [T.money, '€ ' + Math.round(money)], [T.price, '€ ' + price.toFixed(2) + '/kWh'], [T.grid, '€ ' + gridPrice().toFixed(2) + '/kWh'],
      [T.rep, '★'.repeat(Math.round(rep)) + '☆'.repeat(5 - Math.round(rep))], [T.queue, String(queue.length)], [T.served, String(served)], [T.lost, String(lost)]];
    lines.forEach(([a, b2], k) => { text(a, 1680, 50 + k * 66, 17, 'rgba(255,255,255,.6)'); text(b2, 1680, 76 + k * 66, 24, '#fff', 'left', 800); });
    if (state === 'play') {
      const b = bays[cur], nk = b.k + 1;
      text(T.types[b.k] + (nk <= 3 ? '  →  ' + T.types[nk] + '  (€ ' + (COST[nk] - COST[b.k] * 0.5) + ')' : ''), 960, 30, 24, '#ffd34a', 'center', 700);
    }
    text(T.ctrl, 960, 690, 17, 'rgba(255,255,255,.6)', 'center');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#7cff5c', rows: [], start: () => { newGame(); A.log('stazione: nuova partita'); } };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!bays) { newGame(); state = 'menu'; } step(dt * 0.5); draw(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') { if (A.any(P.START) >= 0) { state = 'menu'; bays = null; A.resetMenu(); return; } input(); step(dt); }
      draw(t);
      if (state === 'end') { A.panel(T.end, [T.profit + ': € ' + Math.round(money - start$), T.served + ': ' + served + ' · ' + T.lost + ': ' + lost, C.best + ': € ' + (A.best('stazione') || 0)]); if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; bays = null; A.resetMenu(); } }
    }
  });
})();
