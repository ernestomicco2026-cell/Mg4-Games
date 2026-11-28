// Solitario - MG4 Games (MIT). Il solitario classico (Klondike) con il pad, carte disegnate dal codice.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Solitario', sub: 'Il solitario classico: metti in ordine i quattro semi', draw: 'Pesca', d1: '1 carta', d3: '3 carte',
      ctrl: 'Croce: muovi · A: prendi/posa · B: annulla · X: in cima ai semi · Y: indietro · Start: menu', won: 'Solitario risolto!' },
    en: { title: 'Solitaire', sub: 'Classic solitaire: sort the four suits', draw: 'Draw', d1: '1 card', d3: '3 cards',
      ctrl: 'D-pad: move · A: pick/drop · B: cancel · X: to foundation · Y: undo · Start: menu', won: 'Solitaire solved!' },
    es: { title: 'Solitario', sub: 'El solitario clásico: ordena los cuatro palos', draw: 'Robar', d1: '1 carta', d3: '3 cartas',
      ctrl: 'Cruceta: mover · A: coger/dejar · B: cancelar · X: a los palos · Y: deshacer · Start: menú', won: '¡Solitario resuelto!' },
    de: { title: 'Solitär', sub: 'Klassisches Solitär: sortiere die vier Farben', draw: 'Ziehen', d1: '1 Karte', d3: '3 Karten',
      ctrl: 'Kreuz: bewegen · A: nehmen/ablegen · B: abbrechen · X: auf Ablage · Y: zurück · Start: Menü', won: 'Solitär gelöst!' },
    fr: { title: 'Solitaire', sub: 'Le solitaire classique : rangez les quatre couleurs', draw: 'Pioche', d1: '1 carte', d3: '3 cartes',
      ctrl: 'Croix : déplacer · A : prendre/poser · B : annuler · X : vers les piles · Y : annuler le coup · Start : menu', won: 'Solitaire réussi !' },
    pl: { title: 'Pasjans', sub: 'Klasyczny pasjans: ułóż cztery kolory', draw: 'Dobieranie', d1: '1 karta', d3: '3 karty',
      ctrl: 'Krzyżak: ruch · A: weź/połóż · B: anuluj · X: na stos · Y: cofnij · Start: menu', won: 'Pasjans ułożony!' },
    tr: { title: 'Solitaire', sub: 'Klasik solitaire: dört türü sırala', draw: 'Çekiş', d1: '1 kart', d3: '3 kart',
      ctrl: 'Yön: hareket · A: al/bırak · B: iptal · X: temel desteye · Y: geri al · Start: menü', won: 'Solitaire tamam!' },
    pt: { title: 'Paciência', sub: 'A paciência clássica: ordena os quatro naipes', draw: 'Tirar', d1: '1 carta', d3: '3 cartas',
      ctrl: 'Cruzeta: mover · A: pegar/pousar · B: cancelar · X: para os naipes · Y: desfazer · Start: menu', won: 'Paciência resolvida!' }
  });
  const CWD = 120, CHT = 170, SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const red = s => s === 1 || s === 2;
  const colX = i => 420 + i * 150, TOPY = 30, TABY = 240;
  const opt = { draw: 0 };
  let state = 'menu', G, cur, held, hist, timeT;
  // ------------------------------------------------ carte disegnate
  const IMG = {};
  function cardImg(s, r) {
    const k = s + '-' + r;
    if (IMG[k]) return IMG[k];
    return (IMG[k] = A.canvas(CWD + 16, CHT + 16, (c) => {
      c.translate(8, 8);
      c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 3; A.rr(0, 0, CWD, CHT, 10, c); c.fillStyle = '#fff'; c.fill(); c.restore();
      const g = c.createLinearGradient(0, 0, CWD, CHT); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ece7dc'); c.fillStyle = g; A.rr(0, 0, CWD, CHT, 10, c); c.fill();
      c.strokeStyle = '#bdb4a2'; c.lineWidth = 1.5; c.stroke();
      const col = red(s) ? '#c8202e' : '#1a1d24';
      c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 26px "Segoe UI", Roboto, sans-serif'; c.fillText(RANKS[r], 20, 20);
      c.font = '22px "Segoe UI Symbol", "Noto Sans Symbols", sans-serif'; c.fillText(SUITS[s], 20, 44);
      c.save(); c.translate(CWD, CHT); c.rotate(Math.PI); c.font = 'bold 26px "Segoe UI", Roboto, sans-serif'; c.fillText(RANKS[r], 20, 20); c.font = '22px "Segoe UI Symbol", sans-serif'; c.fillText(SUITS[s], 20, 44); c.restore();
      if (r > 10) {
        const gg = c.createLinearGradient(0, 40, 0, 130); gg.addColorStop(0, red(s) ? '#ffe2e2' : '#e2e8f4'); gg.addColorStop(1, red(s) ? '#f5b8b8' : '#b8c4dc');
        c.fillStyle = gg; A.rr(30, 34, CWD - 60, CHT - 68, 8, c); c.fill(); c.strokeStyle = col; c.lineWidth = 2; c.stroke();
        c.fillStyle = col; c.font = 'bold 50px Georgia, serif'; c.fillText(RANKS[r], CWD / 2, CHT / 2 - 10);
        c.font = '30px "Segoe UI Symbol", sans-serif'; c.fillText(SUITS[s], CWD / 2, CHT / 2 + 34);
      } else { c.font = (r === 1 ? 72 : 54) + 'px "Segoe UI Symbol", "Noto Sans Symbols", sans-serif'; c.fillText(SUITS[s], CWD / 2, CHT / 2 + 4); }
    }));
  }
  let BACK = null;
  function backImg() {
    return BACK || (BACK = A.canvas(CWD + 16, CHT + 16, (c) => {
      c.translate(8, 8);
      c.save(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 3; A.rr(0, 0, CWD, CHT, 10, c); c.fillStyle = '#f4efe2'; c.fill(); c.restore();
      A.rr(6, 6, CWD - 12, CHT - 12, 7, c); c.save(); c.clip();
      const g = c.createLinearGradient(0, 0, CWD, CHT); g.addColorStop(0, '#2a4f9a'); g.addColorStop(1, '#13254d'); c.fillStyle = g; c.fillRect(0, 0, CWD, CHT);
      c.strokeStyle = 'rgba(180,200,255,.25)'; c.lineWidth = 2;
      for (let i = -CHT; i < CWD + CHT; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + CHT, CHT); c.stroke(); c.beginPath(); c.moveTo(i + CHT, 0); c.lineTo(i, CHT); c.stroke(); }
      c.restore(); c.fillStyle = '#e8c860'; c.font = '30px "Segoe UI Symbol", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♦', CWD / 2, CHT / 2);
    }));
  }
  function drawCard(cd, x, y) { ctx.drawImage(cd.up ? cardImg(cd.s, cd.r) : backImg(), x - 8, y - 8); }
  function slot(x, y, label) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; rr(x, y, CWD, CHT, 10); ctx.stroke(); if (label) text(label, x + CWD / 2, y + CHT / 2, 44, 'rgba(255,255,255,.18)', 'center'); }

  // ------------------------------------------------ regole
  function newGame(quiet) {
    const d = []; for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ s, r, up: false });
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    G = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0, score: 0 };
    for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) { const c = d.pop(); G.tab[j].push(c); if (i === j) c.up = true; }
    G.stock = d; cur = { area: 'tab', i: 0, depth: 0 }; held = null; hist = []; timeT = 0; state = 'play';
    fixDepth(); if (!quiet) A.log('solitario: nuova partita');
  }
  const snap = () => JSON.stringify(G);
  function save() { hist.push(snap()); if (hist.length > 60) hist.shift(); }
  function fixDepth() { if (cur.area === 'tab') { const col = G.tab[cur.i]; cur.depth = Math.max(0, col.length - 1); } }
  function firstUp(col) { for (let k = 0; k < col.length; k++) if (col[k].up) return k; return col.length; }
  const top = a => a[a.length - 1];
  function canTab(card, col) { const t = top(col); return t ? (t.up && red(t.s) !== red(card.s) && t.r === card.r + 1) : card.r === 13; }
  function canFound(card, f) { const t = top(f); return t ? (t.s === card.s && t.r === card.r + 1) : card.r === 1; }
  function flipTop(col) { const t = top(col); if (t && !t.up) { t.up = true; G.score += 5; } }
  function drawStock() {
    save();
    if (!G.stock.length) { G.stock = G.waste.reverse().map(c => (c.up = false, c)); G.waste = []; G.score = Math.max(0, G.score - 20); }
    else for (let k = 0; k < (opt.draw ? 3 : 1) && G.stock.length; k++) { const c = G.stock.pop(); c.up = true; G.waste.push(c); }
    G.moves++;
  }
  function pick() {
    if (cur.area === 'top') {
      if (cur.i === 0) { drawStock(); return; }
      if (cur.i === 1 && G.waste.length) held = { from: 'waste', cards: [top(G.waste)] };
      if (cur.i >= 3 && G.found[cur.i - 3].length) held = { from: 'f' + (cur.i - 3), cards: [top(G.found[cur.i - 3])] };
    } else {
      const col = G.tab[cur.i]; if (!col.length) return;
      const k = Math.max(cur.depth, firstUp(col)); if (k >= col.length) return;
      held = { from: 't' + cur.i, cards: col.slice(k) };
    }
  }
  function source(h) { return h.from === 'waste' ? G.waste : h.from[0] === 'f' ? G.found[+h.from[1]] : G.tab[+h.from.slice(1)]; }
  function drop(destArea, di) {
    const h = held, card = h.cards[0];
    let ok = false, dest = null;
    if (destArea === 'top' && di >= 3 && h.cards.length === 1 && canFound(card, G.found[di - 3])) { ok = true; dest = G.found[di - 3]; }
    if (destArea === 'tab' && canTab(card, G.tab[di]) && h.from !== 't' + di) { ok = true; dest = G.tab[di]; }
    if (!ok) return false;
    save();
    const src = source(h); src.splice(src.length - h.cards.length, h.cards.length); dest.push(...h.cards);
    if (h.from[0] === 't') flipTop(src);
    G.score += destArea === 'top' ? 10 : (h.from === 'waste' ? 5 : 0); G.moves++;
    held = null; return true;
  }
  function autoFound() {
    let card = null, from = null;
    if (cur.area === 'top' && cur.i === 1 && G.waste.length) { card = top(G.waste); from = 'waste'; }
    if (cur.area === 'tab' && G.tab[cur.i].length) { card = top(G.tab[cur.i]); from = 't' + cur.i; }
    if (!card || !card.up) return;
    for (let f = 0; f < 4; f++) if (canFound(card, G.found[f])) { held = { from, cards: [card] }; drop('top', 3 + f); fixDepth(); return; }
  }
  function won() { return G.found.every(f => f.length === 13); }
  function autoFinish() {
    if (G.stock.length || G.waste.length || G.tab.some(c => c.some(k => !k.up))) return false;
    for (let i = 0; i < 7; i++) { const c = top(G.tab[i]); if (!c) continue; for (let f = 0; f < 4; f++) if (canFound(c, G.found[f])) { G.tab[i].pop(); G.found[f].push(c); G.score += 10; return true; } }
    return false;
  }
  // ------------------------------------------------ input
  function input() {
    const dx = A.anyDx(), dy = A.anyDy();
    if (cur.area === 'top') {
      if (dx) { cur.i += dx; if (cur.i === 2) cur.i += dx; cur.i = Math.max(0, Math.min(6, cur.i)); }
      if (dy > 0) { cur.area = 'tab'; fixDepth(); }
    } else {
      if (dx) { cur.i = Math.max(0, Math.min(6, cur.i + dx)); fixDepth(); }
      const col = G.tab[cur.i];
      if (dy < 0) { if (!held && cur.depth > firstUp(col) && col.length) cur.depth--; else { cur.area = 'top'; if (cur.i === 2) cur.i = 1; } }
      if (dy > 0 && !held && cur.depth < col.length - 1) cur.depth++;
    }
    if (A.any(P.A) >= 0) {
      if (held) { if (!drop(cur.area, cur.i)) held = null; fixDepth(); }
      else pick();
    }
    if (A.any(P.B) >= 0) held = null;
    if (A.any(P.X) >= 0 && !held) autoFound();
    if (A.any(P.Y) >= 0 && hist.length) { G = JSON.parse(hist.pop()); held = null; fixDepth(); }
  }
  // ------------------------------------------------ disegno
  function tabOff(col) { const n = col.length; const room = 700 - TABY - CHT; return Math.min(34, n > 1 ? room / (n - 1) : 34); }
  function cursorBox() {
    if (cur.area === 'top') return [colX(cur.i), TOPY];
    const col = G.tab[cur.i], off = tabOff(col);
    return [colX(cur.i), TABY + (held ? col.length : Math.max(0, cur.depth)) * off];
  }
  function draw(t) {
    A.backdrop('#2b7a52', '#0a2a1a');
    // in alto: mazzo, scarti, semi
    slot(colX(0), TOPY, '↻'); if (G.stock.length) drawCard(G.stock[0].up ? G.stock[0] : { up: false }, colX(0), TOPY);
    slot(colX(1), TOPY);
    const wn = opt.draw ? Math.min(3, G.waste.length) : Math.min(1, G.waste.length);
    for (let k = 0; k < wn; k++) { const c = G.waste[G.waste.length - wn + k]; if (held && held.cards[0] === c) continue; drawCard(c, colX(1) + k * 26, TOPY); }
    for (let f = 0; f < 4; f++) { slot(colX(3 + f), TOPY, SUITS[f]); const fl = G.found[f]; let tc = top(fl); if (held && tc === held.cards[0]) tc = fl[fl.length - 2]; if (tc) drawCard(tc, colX(3 + f), TOPY); }
    for (let i = 0; i < 7; i++) {
      const col = G.tab[i], off = tabOff(col); slot(colX(i), TABY);
      col.forEach((c, k) => { if (held && held.cards.indexOf(c) >= 0) return; drawCard(c, colX(i), TABY + k * off); });
    }
    // cursore e carte in mano
    const [cx, cy] = cursorBox(), pulse = 0.6 + 0.4 * Math.sin(t * 6);
    ctx.strokeStyle = 'rgba(255,211,74,' + pulse + ')'; ctx.lineWidth = 5; rr(cx - 5, cy - 5, CWD + 10, CHT + 10, 13); ctx.stroke();
    if (held) held.cards.forEach((c, k) => drawCard(c, cx + 14, cy + 30 + k * 30));
    // pannello a destra
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(1500, 240, 380, 220, 18); ctx.fill();
    text(C.score + ': ' + G.score, 1530, 285, 28, '#fff', 'left', 700);
    text(C.moves + ': ' + G.moves, 1530, 335, 26, '#fff');
    const s = Math.floor(timeT); text(C.time + ': ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 1530, 385, 26, '#fff');
    const b = A.best('solitario', undefined, true); if (b) text(C.best + ': ' + Math.floor(b / 60) + ':' + String(b % 60).padStart(2, '0'), 1530, 430, 22, 'rgba(255,255,255,.7)');
    ctx.font = '17px sans-serif'; text(T.ctrl, 960, 706, 17, 'rgba(255,255,255,.6)', 'center');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#ffd34a', rows: [{ label: T.draw, opts: [T.d1, T.d3], get: () => opt.draw, set: v => { opt.draw = v; } }], start: () => newGame() };
  let finT = 0;
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!G) { newGame(true); state = 'menu'; } draw(t); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; G = null; A.resetMenu(); return; }
        timeT += dt; input();
        finT += dt; if (finT > 0.12) { finT = 0; if (autoFinish() && won()) { /* il pannello arriva sotto */ } }
        if (won()) { state = 'end'; A.best('solitario', Math.floor(timeT), true); A.log('solitario risolto in ' + Math.floor(timeT) + ' s, ' + G.moves + ' mosse'); }
      }
      draw(t);
      if (state === 'end') {
        A.panel(T.won, [C.score + ': ' + G.score + ' · ' + C.moves + ': ' + G.moves, C.time + ': ' + Math.floor(timeT / 60) + ':' + String(Math.floor(timeT) % 60).padStart(2, '0')]);
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; G = null; A.resetMenu(); }
      }
    }
  });
})();
