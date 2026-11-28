// Blocchi - MG4 Games (MIT). Pezzi che cadono: completa le righe. Da soli o in due, con le righe che arrivano all'avversario.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'Blocchi', sub: 'Incastra i pezzi e completa le righe, anche in sfida a due', lines: 'Righe', next: 'Prossimo', ctrl: 'Croce: muovi · A/B: ruota · su: giù di colpo · giù: scendi · Start: menu' },
    en: { title: 'Blocks', sub: 'Fit the pieces and clear lines, also in a two-player duel', lines: 'Lines', next: 'Next', ctrl: 'D-pad: move · A/B: rotate · up: hard drop · down: soft drop · Start: menu' },
    es: { title: 'Bloques', sub: 'Encaja las piezas y completa líneas, también en duelo a dos', lines: 'Líneas', next: 'Siguiente', ctrl: 'Cruceta: mover · A/B: girar · arriba: caída · abajo: bajar · Start: menú' },
    de: { title: 'Blöcke', sub: 'Teile einpassen und Reihen füllen, auch im Duell zu zweit', lines: 'Reihen', next: 'Nächster', ctrl: 'Kreuz: bewegen · A/B: drehen · hoch: fallen lassen · runter: schneller · Start: Menü' },
    fr: { title: 'Blocs', sub: 'Emboîtez les pièces et complétez les lignes, aussi en duel à deux', lines: 'Lignes', next: 'Suivant', ctrl: 'Croix : déplacer · A/B : tourner · haut : chute · bas : descendre · Start : menu' },
    pl: { title: 'Klocki', sub: 'Układaj klocki i zbijaj linie, także w pojedynku we dwoje', lines: 'Linie', next: 'Następny', ctrl: 'Krzyżak: ruch · A/B: obrót · góra: zrzut · dół: szybciej · Start: menu' },
    tr: { title: 'Bloklar', sub: 'Parçaları yerleştir, sıraları tamamla; iki kişilik düello da var', lines: 'Sıra', next: 'Sonraki', ctrl: 'Yön: hareket · A/B: döndür · yukarı: düşür · aşağı: hızlan · Start: menü' },
    pt: { title: 'Blocos', sub: 'Encaixa as peças e completa linhas, também em duelo a dois', lines: 'Linhas', next: 'Seguinte', ctrl: 'Cruzeta: mover · A/B: rodar · cima: queda · baixo: descer · Start: menu' }
  });
  const COLW = 10, ROWS = 20, CS = 32;
  const SH = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  const COL = { I: '#3df2ff', O: '#ffd34a', T: '#b06cff', S: '#7cff5c', Z: '#ff4f6a', J: '#4f7bff', L: '#ff9a3c', G: '#6a7280' };
  const opt = { mode: 0, level: 0 };
  let state = 'menu', boards = [], winner = -1;
  const CELL = {};
  function cell(c) {
    if (!CELL[c]) CELL[c] = A.canvas(CS, CS, (x, w, h) => {
      x.fillStyle = c; A.rr(1, 1, w - 2, h - 2, 5, x); x.fill();
      let g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
      x.fillStyle = g; A.rr(1, 1, w - 2, h - 2, 5, x); x.fill();
      x.fillStyle = 'rgba(255,255,255,.4)'; A.rr(5, 4, w - 10, 5, 2, x); x.fill();
    });
    return CELL[c];
  }
  function bag(b) { if (!b.bag.length) { b.bag = Object.keys(SH); for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b.bag[i], b.bag[j]] = [b.bag[j], b.bag[i]]; } } return b.bag.pop(); }
  function piece(k) { return { k, cells: SH[k].map(c => c.slice()), x: 3, y: k === 'I' ? -1 : 0 }; }
  function newBoard(i, x) {
    const b = { i, x, grid: [], bag: [], score: 0, lines: 0, level: opt.level * 4, fall: 0, lock: 0, over: false, garbage: 0, flash: [], flashT: 0 };
    for (let y = 0; y < ROWS; y++) b.grid.push(new Array(COLW).fill(null));
    b.next = bag(b); spawn(b); return b;
  }
  function spawn(b) { b.cur = piece(b.next); b.next = bag(b); if (!fits(b, b.cur.cells, b.cur.x, b.cur.y)) { b.over = true; } }
  function fits(b, cells, px, py) { for (const [cx, cy] of cells) { const x = px + cx, y = py + cy; if (x < 0 || x >= COLW || y >= ROWS) return false; if (y >= 0 && b.grid[y][x]) return false; } return true; }
  function rotate(b, dir) {
    const p = b.cur; if (p.k === 'O') return;
    const n = p.k === 'I' ? 4 : 3;
    const r = p.cells.map(([x, y]) => dir > 0 ? [n - 1 - y, x] : [y, n - 1 - x]);
    for (const k of [0, -1, 1, -2, 2]) if (fits(b, r, p.x + k, p.y)) { p.cells = r; p.x += k; b.lock = Math.min(b.lock, 0.3); return; }
  }
  function speed(b) { return Math.max(0.06, 0.8 * Math.pow(0.85, b.level)); }
  function land(b) {
    const p = b.cur;
    for (const [cx, cy] of p.cells) { const y = p.y + cy; if (y < 0) { b.over = true; return; } b.grid[y][p.x + cx] = COL[p.k]; }
    const full = []; for (let y = 0; y < ROWS; y++) if (b.grid[y].every(c => c)) full.push(y);
    if (full.length) {
      b.flash = full; b.flashT = 0.25;
      b.score += [0, 100, 300, 500, 800][full.length] * (b.level + 1); b.lines += full.length; b.level = Math.max(b.level, opt.level * 4 + Math.floor(b.lines / 10));
      if (boards.length > 1) { const send = [0, 0, 1, 2, 4][full.length]; if (send) boards[1 - b.i].garbage += send; }
    } else addGarbage(b);
    spawn(b);
  }
  function addGarbage(b) {
    while (b.garbage > 0) {
      b.garbage--; b.grid.shift(); const hole = Math.floor(Math.random() * COLW), row = new Array(COLW).fill(COL.G); row[hole] = null; b.grid.push(row);
    }
  }
  function clearFlash(b) { for (const y of b.flash) { b.grid.splice(y, 1); b.grid.unshift(new Array(COLW).fill(null)); } b.flash = []; }
  function stepBoard(b, dt) {
    if (b.over) return;
    if (b.flashT > 0) { b.flashT -= dt; if (b.flashT <= 0) clearFlash(b); return; }
    const pi = b.i, p = b.cur, dx = A.dx(pi), dy = A.dy(pi);
    if (dx && fits(b, p.cells, p.x + dx, p.y)) { p.x += dx; b.lock = Math.min(b.lock, 0.3); }
    if (P.hit(pi, P.A) || P.hit(pi, P.X)) rotate(b, 1);
    if (P.hit(pi, P.B) || P.hit(pi, P.Y)) rotate(b, -1);
    if (dy < 0) { let d = 0; while (fits(b, p.cells, p.x, p.y + 1)) { p.y++; d++; } b.score += d * 2; land(b); return; }
    const soft = P.stick(pi, 0).y > 0.55;
    b.fall += dt * (soft ? 12 : 1);
    if (b.fall >= speed(b)) {
      b.fall = 0;
      if (fits(b, p.cells, p.x, p.y + 1)) { p.y++; if (soft) b.score++; b.lock = 0; }
    }
    if (!fits(b, p.cells, p.x, p.y + 1)) { b.lock += dt; if (b.lock > 0.5) { b.lock = 0; land(b); } }
  }
  function newGame() {
    boards = opt.mode === 0 ? [newBoard(0, 800)] : [newBoard(0, 420), newBoard(1, 1180)];
    winner = -1; state = 'play'; A.log('blocchi: nuova partita, ' + boards.length + ' giocatori');
  }
  function drawBoard(b) {
    const X = b.x, Y = 40;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(X - 12, Y - 12, COLW * CS + 24, ROWS * CS + 24, 14); ctx.fill();
    ctx.strokeStyle = b.i ? 'rgba(255,79,216,.6)' : 'rgba(61,242,255,.6)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let x = 1; x < COLW; x++) { ctx.beginPath(); ctx.moveTo(X + x * CS, Y); ctx.lineTo(X + x * CS, Y + ROWS * CS); ctx.stroke(); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLW; x++) if (b.grid[y][x]) ctx.drawImage(cell(b.grid[y][x]), X + x * CS, Y + y * CS);
    for (const y of b.flash) { ctx.fillStyle = 'rgba(255,255,255,' + (b.flashT * 3) + ')'; ctx.fillRect(X, Y + y * CS, COLW * CS, CS); }
    if (!b.over && b.flashT <= 0) {
      const p = b.cur; let gy = p.y; while (fits(b, p.cells, p.x, gy + 1)) gy++;
      ctx.globalAlpha = 0.22; for (const [cx, cy] of p.cells) if (gy + cy >= 0) ctx.drawImage(cell(COL[p.k]), X + (p.x + cx) * CS, Y + (gy + cy) * CS); ctx.globalAlpha = 1;
      for (const [cx, cy] of p.cells) if (p.y + cy >= 0) ctx.drawImage(cell(COL[p.k]), X + (p.x + cx) * CS, Y + (p.y + cy) * CS);
    }
    // lato: prossimo pezzo e punti
    const sx = b.i === 0 && boards.length > 1 ? X - 210 : X + COLW * CS + 30;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(sx, Y, 180, 150, 14); ctx.fill();
    text(T.next, sx + 90, Y + 24, 20, 'rgba(255,255,255,.7)', 'center');
    for (const [cx, cy] of SH[b.next]) ctx.drawImage(cell(COL[b.next]), sx + 34 + cx * 28, Y + 60 + cy * 28, 28, 28);
    text(C.score, sx, Y + 200, 20, 'rgba(255,255,255,.7)'); text(String(b.score), sx, Y + 232, 34, '#fff', 'left', 800);
    text(T.lines, sx, Y + 280, 20, 'rgba(255,255,255,.7)'); text(String(b.lines), sx, Y + 312, 34, '#fff', 'left', 800);
    text(C.level, sx, Y + 360, 20, 'rgba(255,255,255,.7)'); text(String(b.level + 1), sx, Y + 392, 34, '#fff', 'left', 800);
    if (b.garbage) { ctx.fillStyle = '#ff4f6a'; ctx.fillRect(X - 22, Y + ROWS * CS - b.garbage * CS, 6, b.garbage * CS); }
    if (boards.length > 1) text(C.player + ' ' + (b.i + 1), X + COLW * CS / 2, Y + ROWS * CS + 26, 20, b.i ? '#ff4fd8' : '#3df2ff', 'center', 700);
  }
  function draw() {
    A.backdrop('#162a46', '#04070e');
    boards.forEach(drawBoard);
    text(T.ctrl, 960, 706, 17, 'rgba(255,255,255,.5)', 'center');
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#b06cff',
    rows: [{ label: C.mode, opts: [C.one, C.twoP], get: () => opt.mode, set: v => { opt.mode = v; } },
      { label: C.level, opts: ['1', '5', '9'], get: () => opt.level, set: v => { opt.level = v; } }], start: newGame };
  let demoT = 0;
  A.start({
    frame(dt) {
      if (state === 'menu') {
        if (!boards.length) boards = [newBoard(0, 1300)];
        demoT += dt; if (demoT > 0.12) { demoT = 0; const b = boards[0]; if (b.over) boards = []; else if (fits(b, b.cur.cells, b.cur.x, b.cur.y + 1)) b.cur.y++; else land(b); if (b.flash.length) clearFlash(b); }
        draw(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return;
      }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; boards = []; A.resetMenu(); return; }
        boards.forEach(b => stepBoard(b, dt));
        const dead = boards.filter(b => b.over);
        if (dead.length) {
          state = 'end'; winner = boards.length > 1 ? (boards[0].over ? 1 : 0) : -1;
          if (boards.length === 1) A.best('blocchi', boards[0].score);
          A.log('blocchi: finita, punti ' + boards.map(b => b.score).join('-'));
        }
      }
      draw();
      if (state === 'end') {
        if (boards.length === 1) A.panel(C.over, [C.score + ': ' + boards[0].score, T.lines + ': ' + boards[0].lines, C.best + ': ' + (A.best('blocchi') || 0)]);
        else A.panel(C.player + ' ' + (winner + 1) + ' ' + C.wins, [boards[0].score + ' — ' + boards[1].score], C.again, winner ? '#ff4fd8' : '#3df2ff');
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; boards = []; A.resetMenu(); }
      }
    }
  });
})();
