// Difesa - MG4 Games (MIT). Tower defense con il pad: costruisci torri lungo il sentiero e ferma le ondate.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Difesa', sub: 'Costruisci torri lungo il sentiero e ferma le ondate', map: 'Mappa', maps: ['Valle', 'Serpentina'], wave: 'Ondata', money: 'Monete', next: 'Prossima ondata', towers: ['Laser', 'Cannone', 'Gelo', 'Fulmine'],
      ctrl: 'Croce: casella · X/Y: torre · A: costruisci/migliora · B: vendi · RB: ondata subito · Start: menu', lost: 'La base è caduta', lvl: 'liv.' },
    en: { title: 'Defense', sub: 'Build towers along the path and stop the waves', map: 'Map', maps: ['Valley', 'Serpentine'], wave: 'Wave', money: 'Coins', next: 'Next wave', towers: ['Laser', 'Cannon', 'Frost', 'Lightning'],
      ctrl: 'D-pad: cell · X/Y: tower · A: build/upgrade · B: sell · RB: wave now · Start: menu', lost: 'The base has fallen', lvl: 'lv.' },
    es: { title: 'Defensa', sub: 'Construye torres junto al camino y detén las oleadas', map: 'Mapa', maps: ['Valle', 'Serpentina'], wave: 'Oleada', money: 'Monedas', next: 'Próxima oleada', towers: ['Láser', 'Cañón', 'Hielo', 'Rayo'],
      ctrl: 'Cruceta: casilla · X/Y: torre · A: construir/mejorar · B: vender · RB: oleada ya · Start: menú', lost: 'La base ha caído', lvl: 'niv.' },
    de: { title: 'Verteidigung', sub: 'Baue Türme am Weg und halte die Wellen auf', map: 'Karte', maps: ['Tal', 'Serpentine'], wave: 'Welle', money: 'Münzen', next: 'Nächste Welle', towers: ['Laser', 'Kanone', 'Frost', 'Blitz'],
      ctrl: 'Kreuz: Feld · X/Y: Turm · A: bauen/verbessern · B: verkaufen · RB: Welle jetzt · Start: Menü', lost: 'Die Basis ist gefallen', lvl: 'St.' },
    fr: { title: 'Défense', sub: 'Construisez des tours le long du chemin et arrêtez les vagues', map: 'Carte', maps: ['Vallée', 'Serpentin'], wave: 'Vague', money: 'Pièces', next: 'Vague suivante', towers: ['Laser', 'Canon', 'Givre', 'Foudre'],
      ctrl: 'Croix : case · X/Y : tour · A : construire/améliorer · B : vendre · RB : vague maintenant · Start : menu', lost: 'La base est tombée', lvl: 'niv.' },
    pl: { title: 'Obrona', sub: 'Buduj wieże wzdłuż ścieżki i zatrzymaj fale', map: 'Mapa', maps: ['Dolina', 'Serpentyna'], wave: 'Fala', money: 'Monety', next: 'Następna fala', towers: ['Laser', 'Działo', 'Mróz', 'Piorun'],
      ctrl: 'Krzyżak: pole · X/Y: wieża · A: buduj/ulepsz · B: sprzedaj · RB: fala teraz · Start: menu', lost: 'Baza upadła', lvl: 'poz.' },
    tr: { title: 'Savunma', sub: 'Yol boyunca kuleler kur ve dalgaları durdur', map: 'Harita', maps: ['Vadi', 'Yılan yol'], wave: 'Dalga', money: 'Altın', next: 'Sonraki dalga', towers: ['Lazer', 'Top', 'Buz', 'Şimşek'],
      ctrl: 'Yön: kare · X/Y: kule · A: kur/geliştir · B: sat · RB: dalgayı başlat · Start: menü', lost: 'Üs düştü', lvl: 'sv.' },
    pt: { title: 'Defesa', sub: 'Constrói torres ao longo do caminho e trava as vagas', map: 'Mapa', maps: ['Vale', 'Serpentina'], wave: 'Vaga', money: 'Moedas', next: 'Próxima vaga', towers: ['Laser', 'Canhão', 'Gelo', 'Relâmpago'],
      ctrl: 'Cruzeta: casa · X/Y: torre · A: construir/melhorar · B: vender · RB: vaga já · Start: menu', lost: 'A base caiu', lvl: 'nív.' }
  });
  const CS = 64, GW = 24, GH = 11, OX = 0, OY = 8;
  const MAPS = [
    [[0, 2], [6, 2], [6, 8], [12, 8], [12, 3], [18, 3], [18, 7], [23, 7]],
    [[0, 1], [20, 1], [20, 4], [3, 4], [3, 7], [20, 7], [20, 9], [23, 9]]
  ];
  const TW = [ // costo, raggio, cadenza, danno, colore
    { cost: 50, range: 2.6, rate: 0.25, dmg: 9, col: '#3df2ff' },
    { cost: 80, range: 2.4, rate: 1.1, dmg: 32, col: '#ff9a3c', splash: 1.1 },
    { cost: 70, range: 2.2, rate: 0.8, dmg: 4, col: '#9ad8ff', slow: 0.5 },
    { cost: 120, range: 2.8, rate: 1.3, dmg: 26, col: '#ffd34a', chain: 3 }
  ];
  const opt = { map: 0, level: 1 };
  let state = 'menu', path, onPath, towers, foes, shots, fx, lives, money, wave, waveT, spawnQ, cur, sel, msg;
  function build(m) {
    path = []; onPath = new Set();
    const wp = MAPS[m];
    for (let i = 0; i < wp.length - 1; i++) {
      const [ax, ay] = wp[i], [bx, by] = wp[i + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
      for (let k = 0; k < n; k++) { const x = ax + Math.sign(bx - ax) * k, y = ay + Math.sign(by - ay) * k; path.push([x, y]); onPath.add(x + ',' + y); }
    }
    path.push(wp[wp.length - 1]); onPath.add(wp[wp.length - 1].join(','));
    MAP = null;
  }
  function newGame() { build(opt.map); towers = []; foes = []; shots = []; fx = []; lives = 20; money = 220; wave = 0; waveT = 12; spawnQ = []; cur = { x: 4, y: 5 }; sel = 0; msg = null; state = 'play'; A.log('difesa: nuova partita, mappa ' + opt.map); }
  function startWave() {
    wave++; waveT = 26;
    const n = 8 + wave * 2, hpk = Math.pow(1.17, wave) * [0.8, 1, 1.25][opt.level];
    for (let i = 0; i < n; i++) {
      const k = wave % 5 === 0 && i === n - 1 ? 3 : wave > 2 && i % 4 === 3 ? 1 : wave > 4 && i % 3 === 1 ? 2 : 0;
      const base = [{ hp: 30, sp: 1.6, r: 18, col: '#ff4f6a', $: 6 }, { hp: 90, sp: 0.9, r: 24, col: '#8a6aff', $: 12 }, { hp: 18, sp: 2.6, r: 14, col: '#7cff5c', $: 5 }, { hp: 600, sp: 0.7, r: 34, col: '#ff4fd8', $: 80 }][k];
      spawnQ.push({ t: i * (k === 2 ? 0.35 : 0.7), f: { k, hp: base.hp * hpk, max: base.hp * hpk, sp: base.sp, r: base.r, col: base.col, $: base.$, d: 0, slowT: 0 } });
    }
    msg = { t: 1.6, s: T.wave + ' ' + wave };
  }
  function posOn(d) { const i = Math.min(path.length - 1, Math.floor(d)), j = Math.min(path.length - 1, i + 1), f = d - i; return [(path[i][0] + (path[j][0] - path[i][0]) * f + 0.5) * CS + OX, (path[i][1] + (path[j][1] - path[i][1]) * f + 0.5) * CS + OY]; }
  function towerAt(x, y) { return towers.find(t => t.x === x && t.y === y); }
  function input() {
    cur.x = Math.max(0, Math.min(GW - 1, cur.x + A.anyDx())); cur.y = Math.max(0, Math.min(GH - 1, cur.y + A.anyDy()));
    if (A.any(P.X) >= 0) sel = (sel + 3) % 4; if (A.any(P.Y) >= 0) sel = (sel + 1) % 4;
    const tw = towerAt(cur.x, cur.y);
    if (A.any(P.A) >= 0) {
      if (tw) { const c = Math.round(TW[tw.k].cost * 0.8 * tw.lv); if (tw.lv < 3 && money >= c) { money -= c; tw.lv++; tw.spent += c; } }
      else if (!onPath.has(cur.x + ',' + cur.y) && money >= TW[sel].cost) { money -= TW[sel].cost; towers.push({ x: cur.x, y: cur.y, k: sel, lv: 1, cd: 0, ang: 0, spent: TW[sel].cost }); }
    }
    if (A.any(P.B) >= 0 && tw) { money += Math.round(tw.spent * 0.6); towers.splice(towers.indexOf(tw), 1); }
    if (A.any(P.RB) >= 0 && !spawnQ.length) startWave();
  }
  function step(dt) {
    waveT -= dt; if (waveT <= 0 && !spawnQ.length) startWave();
    for (const q of spawnQ) { q.t -= dt; if (q.t <= 0) { foes.push(q.f); q.done = true; } }
    spawnQ = spawnQ.filter(q => !q.done);
    for (const f of foes) {
      f.slowT -= dt; f.d += f.sp * (f.slowT > 0 ? 0.5 : 1) * dt;
      if (f.d >= path.length - 1) { f.dead = true; lives -= f.k === 3 ? 5 : 1; }
    }
    for (const t of towers) {
      const d = TW[t.k], range = (d.range + (t.lv - 1) * 0.3) * CS, cx = (t.x + 0.5) * CS + OX, cy = (t.y + 0.5) * CS + OY;
      t.cd -= dt;
      let target = null, best = -1;
      for (const f of foes) { if (f.dead) continue; const [fx2, fy2] = posOn(f.d); if (Math.hypot(fx2 - cx, fy2 - cy) <= range && f.d > best) { best = f.d; target = f; } }
      if (target) {
        const [tx, ty] = posOn(target.d); t.ang = Math.atan2(ty - cy, tx - cx);
        if (t.cd <= 0) {
          t.cd = d.rate / (1 + (t.lv - 1) * 0.25); const dmg = d.dmg * (1 + (t.lv - 1) * 0.7);
          if (d.chain) {
            let last = [cx, cy], hit = new Set();
            for (let c = 0; c < d.chain + t.lv - 1; c++) {
              let nb = null, nd = 1e9;
              for (const f of foes) { if (f.dead || hit.has(f)) continue; const p = posOn(f.d), dd = Math.hypot(p[0] - last[0], p[1] - last[1]); if (dd < (c ? 2 * CS : range) && dd < nd) { nd = dd; nb = f; } }
              if (!nb) break; hit.add(nb); const p = posOn(nb.d); fx.push({ a: last, b: p, t: 0.15, col: d.col }); last = p; hurt(nb, dmg);
            }
          } else shots.push({ x: cx, y: cy, f: target, sp: t.k === 1 ? 600 : 1100, dmg, k: t.k });
        }
      }
    }
    for (const s of shots) {
      if (s.f.dead) { s.done = true; continue; }
      const [tx, ty] = posOn(s.f.d), dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
      if (d < 14) {
        s.done = true;
        if (TW[s.k].splash) { for (const f of foes) { const p = posOn(f.d); if (Math.hypot(p[0] - tx, p[1] - ty) < TW[s.k].splash * CS) hurt(f, s.dmg); } fx.push({ boom: [tx, ty], t: 0.3 }); }
        else { hurt(s.f, s.dmg); if (TW[s.k].slow) s.f.slowT = 2; }
      } else { s.x += dx / d * s.sp * dt; s.y += dy / d * s.sp * dt; }
    }
    shots = shots.filter(s => !s.done);
    foes = foes.filter(f => !f.dead);
    fx.forEach(e => e.t -= dt); fx = fx.filter(e => e.t > 0);
    if (lives <= 0) { state = 'end'; A.best('difesa' + opt.map, wave); A.log('difesa: caduta all\'ondata ' + wave); }
  }
  function hurt(f, dmg) { if (f.dead) return; f.hp -= dmg; if (f.hp <= 0) { f.dead = true; money += f.$; fx.push({ boom: posOn(f.d), t: 0.25, col: f.col }); } }
  // ------------------------------------------------ disegno
  let MAP = null;
  function mapImg() {
    return MAP || (MAP = A.canvas(GW * CS, GH * CS, (c) => {
      const r = A.rnd(7);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        c.fillStyle = (x + y) % 2 ? '#3f7a3a' : '#457f3e'; c.fillRect(x * CS, y * CS, CS, CS);
        for (let k = 0; k < 10; k++) { c.fillStyle = r() < 0.5 ? 'rgba(130,210,100,.25)' : 'rgba(20,50,20,.25)'; c.fillRect(x * CS + r() * CS, y * CS + r() * CS, 2, 6); }
      }
      for (const [x, y] of path) { c.fillStyle = '#b89a6a'; c.fillRect(x * CS, y * CS, CS, CS); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(90,70,40,.35)'; c.beginPath(); c.ellipse(x * CS + r() * CS, y * CS + r() * CS, 5 + r() * 6, 3 + r() * 4, r() * 3, 0, 7); c.fill(); } }
      for (let k = 0; k < 40; k++) { const x = Math.floor(r() * GW), y = Math.floor(r() * GH); if (onPath.has(x + ',' + y)) continue; c.fillStyle = '#2f6a2c'; c.beginPath(); c.arc(x * CS + 32, y * CS + 32, 12 + r() * 8, 0, 7); c.fill(); }
    }));
  }
  function drawTower(t, x, y, k, lv) {
    const d = TW[k];
    A.shadow(x + 4, y + 18, 26, 9, 0.4);
    ctx.fillStyle = '#5a6270'; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); ctx.fillStyle = '#8a92a0'; ctx.beginPath(); ctx.arc(x, y - 3, 23, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y - 4); ctx.rotate(t ? t.ang : -1.2);
    ctx.fillStyle = '#2a2f3a'; ctx.fillRect(0, -6, 30, 12); A.ball(0, 0, 15, d.col, '#111'); ctx.restore();
    for (let i = 0; i < lv; i++) { ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(x - 12 + i * 12, y + 22, 4, 0, 7); ctx.fill(); }
  }
  function draw(t) {
    A.full('#0b140c');
    ctx.drawImage(mapImg(), OX, OY);
    const end = path[path.length - 1]; A.glow((end[0] + 0.5) * CS, (end[1] + 0.5) * CS + OY, 80, '#3df2ff', 0.6);
    for (const tw of towers) drawTower(tw, (tw.x + 0.5) * CS + OX, (tw.y + 0.5) * CS + OY, tw.k, tw.lv);
    for (const f of foes) {
      const [x, y] = posOn(f.d), bob = Math.sin(t * 8 + f.d * 3) * 2;
      A.shadow(x + 3, y + f.r * 0.8, f.r * 0.9, f.r * 0.3, 0.35);
      A.ball(x, y - 4 + bob, f.r, f.slowT > 0 ? '#bfe8ff' : f.col, '#111');
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - f.r * 0.3, y - 8 + bob, f.r * 0.22, 0, 7); ctx.arc(x + f.r * 0.3, y - 8 + bob, f.r * 0.22, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 20, y - f.r - 16, 40, 5); ctx.fillStyle = '#7cff5c'; ctx.fillRect(x - 20, y - f.r - 16, 40 * Math.max(0, f.hp / f.max), 5);
    }
    for (const s of shots) A.glow(s.x, s.y, s.k === 1 ? 20 : 12, TW[s.k].col, 1);
    for (const e of fx) {
      if (e.boom) A.glow(e.boom[0], e.boom[1], 50 * (1 - e.t * 2) + 20, e.col || '#ff9a3c', Math.min(1, e.t * 4));
      else { ctx.strokeStyle = e.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(e.a[0], e.a[1]); ctx.lineTo((e.a[0] + e.b[0]) / 2 + (Math.random() - 0.5) * 20, (e.a[1] + e.b[1]) / 2 + (Math.random() - 0.5) * 20); ctx.lineTo(e.b[0], e.b[1]); ctx.stroke(); }
    }
    if (state === 'play') {
      const tw = towerAt(cur.x, cur.y), cx = (cur.x + 0.5) * CS + OX, cy = (cur.y + 0.5) * CS + OY;
      const k = tw ? tw.k : sel, range = (TW[k].range + ((tw ? tw.lv : 1) - 1) * 0.3) * CS;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, range, 0, 7); ctx.stroke();
      const bad = !tw && (onPath.has(cur.x + ',' + cur.y) || money < TW[sel].cost);
      ctx.strokeStyle = bad ? '#ff4f6a' : '#ffd34a'; ctx.lineWidth = 4; rr(cur.x * CS + OX + 3, cur.y * CS + OY + 3, CS - 6, CS - 6, 10); ctx.stroke();
    }
    // pannello a destra
    const px = GW * CS + 20;
    text(T.wave + ' ' + wave, px, 40, 30, '#fff', 'left', 800);
    text('♥ ' + lives, px, 85, 28, '#ff6070', 'left', 800); text('● ' + money, px + 140, 85, 28, '#ffd34a', 'left', 800);
    if (!spawnQ.length && state === 'play') text(T.next + ': ' + Math.ceil(waveT) + ' s', px, 125, 22, 'rgba(255,255,255,.75)');
    TW.forEach((d, i) => {
      const y = 170 + i * 110;
      ctx.fillStyle = i === sel ? 'rgba(255,211,74,.2)' : 'rgba(0,0,0,.35)'; rr(px, y, 340, 96, 14); ctx.fill();
      if (i === sel) { ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 3; ctx.stroke(); }
      drawTower(null, px + 50, y + 46, i, 0);
      text(T.towers[i], px + 100, y + 34, 24, '#fff', 'left', 700); text('● ' + d.cost, px + 100, y + 66, 22, money >= d.cost ? '#ffd34a' : '#ff6070');
    });
    const tw = state === 'play' && towerAt(cur.x, cur.y);
    if (tw) text(T.towers[tw.k] + ' ' + T.lvl + ' ' + tw.lv + (tw.lv < 3 ? ' → ● ' + Math.round(TW[tw.k].cost * 0.8 * tw.lv) : ''), px, 640, 20, '#fff');
    text(T.ctrl, 760, 714, 16, 'rgba(255,255,255,.6)', 'center');
    if (msg) A.outlined(msg.s, GW * CS / 2, 340, 72, '#ffd34a');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#7cff5c',
    rows: [{ label: T.map, opts: T.maps, get: () => opt.map, set: v => { opt.map = v; build(v); } }, { label: C.level, opts: [C.easy, C.normal, C.hard], get: () => opt.level, set: v => { opt.level = v; } }], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!path) { build(opt.map); towers = []; foes = []; shots = []; fx = []; spawnQ = []; wave = 0; lives = 20; money = 220; waveT = 0; } draw(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') { if (A.any(P.START) >= 0) { state = 'menu'; A.resetMenu(); return; } input(); step(dt); }
      if (msg && (msg.t -= dt) <= 0) msg = null;
      draw(t);
      if (state === 'end') { A.panel(T.lost, [T.wave + ': ' + wave, C.best + ': ' + (A.best('difesa' + opt.map) || 0)]); if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; A.resetMenu(); } }
    }
  });
})();
