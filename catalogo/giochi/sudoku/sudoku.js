// Sudoku - MG4 Games (MIT). Schemi sempre nuovi con soluzione unica, tre livelli, col pad.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { sub: 'Schemi sempre nuovi, con una sola soluzione', ctrl: 'Croce: casella · X/Y o LB/RB: numero · A: scrivi · B: cancella · Start: menu', errors: 'Errori', solved: 'Sudoku risolto!', make: 'Preparo lo schema…' },
    en: { sub: 'Always new puzzles with a single solution', ctrl: 'D-pad: cell · X/Y or LB/RB: number · A: write · B: erase · Start: menu', errors: 'Mistakes', solved: 'Sudoku solved!', make: 'Making the puzzle…' },
    es: { sub: 'Tableros siempre nuevos con una única solución', ctrl: 'Cruceta: casilla · X/Y o LB/RB: número · A: escribir · B: borrar · Start: menú', errors: 'Errores', solved: '¡Sudoku resuelto!', make: 'Preparando el tablero…' },
    de: { sub: 'Immer neue Rätsel mit genau einer Lösung', ctrl: 'Kreuz: Feld · X/Y oder LB/RB: Zahl · A: eintragen · B: löschen · Start: Menü', errors: 'Fehler', solved: 'Sudoku gelöst!', make: 'Rätsel wird erstellt…' },
    fr: { sub: 'Des grilles toujours nouvelles à solution unique', ctrl: 'Croix : case · X/Y ou LB/RB : chiffre · A : écrire · B : effacer · Start : menu', errors: 'Erreurs', solved: 'Sudoku résolu !', make: 'Préparation de la grille…' },
    pl: { sub: 'Zawsze nowe plansze z jednym rozwiązaniem', ctrl: 'Krzyżak: pole · X/Y lub LB/RB: cyfra · A: wpisz · B: usuń · Start: menu', errors: 'Błędy', solved: 'Sudoku rozwiązane!', make: 'Przygotowuję planszę…' },
    tr: { sub: 'Tek çözümlü, hep yeni bulmacalar', ctrl: 'Yön: kare · X/Y veya LB/RB: sayı · A: yaz · B: sil · Start: menü', errors: 'Hata', solved: 'Sudoku çözüldü!', make: 'Bulmaca hazırlanıyor…' },
    pt: { sub: 'Grelhas sempre novas com uma só solução', ctrl: 'Cruzeta: casa · X/Y ou LB/RB: número · A: escrever · B: apagar · Start: menu', errors: 'Erros', solved: 'Sudoku resolvido!', make: 'A preparar a grelha…' }
  });
  const CS = 70, BX = 645, BY = 45;
  const opt = { level: 0 };
  let state = 'menu', sol, given, grid, cx = 4, cy = 4, digit = 1, errors = 0, timeT = 0, pending = 0;
  // ------------------------------------------------ generatore
  function ok(g, i, v) {
    const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3;
    for (let k = 0; k < 9; k++) { if (g[r * 9 + k] === v || g[k * 9 + c] === v) return false; }
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (g[(br + y) * 9 + bc + x] === v) return false;
    return true;
  }
  function fill(g) {
    const i = g.indexOf(0); if (i < 0) return true;
    const vs = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
    for (const v of vs) if (ok(g, i, v)) { g[i] = v; if (fill(g)) return true; g[i] = 0; }
    return false;
  }
  function count(g, lim) {
    let best = -1, bc = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) { let n = 0; for (let v = 1; v <= 9; v++) if (ok(g, i, v)) n++; if (n < bc) { bc = n; best = i; if (n <= 1) break; } }
    if (best < 0) return 1;
    let tot = 0;
    for (let v = 1; v <= 9 && tot < lim; v++) if (ok(g, best, v)) { g[best] = v; tot += count(g, lim - tot); g[best] = 0; }
    return tot;
  }
  function make() {
    sol = new Array(81).fill(0); fill(sol);
    const g = sol.slice(), order = [...Array(81).keys()].sort(() => Math.random() - 0.5), target = [40, 31, 25][opt.level];
    let clues = 81;
    for (const i of order) {
      if (clues <= target) break;
      const v = g[i]; g[i] = 0;
      if (count(g.slice(), 2) !== 1) g[i] = v; else clues--;
    }
    given = g.map(v => v > 0); grid = g.slice(); cx = cy = 4; digit = 1; errors = 0; timeT = 0;
  }
  function newGame() { state = 'making'; pending = 2; }
  // ------------------------------------------------ disegno
  function draw(t) {
    A.backdrop('#2a2f4a', '#090b16');
    ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(BX - 20, BY - 20, CS * 9 + 40, CS * 9 + 40, 20); ctx.fill();
    ctx.fillStyle = '#f6f2e8'; rr(BX - 6, BY - 6, CS * 9 + 12, CS * 9 + 12, 10); ctx.fill();
    if (!grid) return;
    const sel = grid[cy * 9 + cx];
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      const x = BX + c * CS, y = BY + r * CS, i = r * 9 + c, v = grid[i];
      const sameBox = Math.floor(r / 3) === Math.floor(cy / 3) && Math.floor(c / 3) === Math.floor(cx / 3);
      if (r === cy || c === cx || sameBox) { ctx.fillStyle = 'rgba(80,120,220,.10)'; ctx.fillRect(x, y, CS, CS); }
      if (v && sel && v === sel) { ctx.fillStyle = 'rgba(80,120,220,.22)'; ctx.fillRect(x, y, CS, CS); }
      if (v) {
        const wrong = !given[i] && v !== sol[i];
        if (wrong) { ctx.fillStyle = 'rgba(255,79,106,.18)'; ctx.fillRect(x, y, CS, CS); }
        text(String(v), x + CS / 2, y + CS / 2 + 2, 40, given[i] ? '#1a1d2a' : wrong ? '#d8203a' : '#2f5fd8', 'center', given[i] ? 800 : 600);
      }
    }
    ctx.strokeStyle = '#9aa0b4'; ctx.lineWidth = 1;
    for (let k = 1; k < 9; k++) { if (k % 3 === 0) continue; ctx.beginPath(); ctx.moveTo(BX + k * CS, BY); ctx.lineTo(BX + k * CS, BY + 9 * CS); ctx.moveTo(BX, BY + k * CS); ctx.lineTo(BX + 9 * CS, BY + k * CS); ctx.stroke(); }
    ctx.strokeStyle = '#1a1d2a'; ctx.lineWidth = 3.5;
    for (let k = 0; k <= 9; k += 3) { ctx.beginPath(); ctx.moveTo(BX + k * CS, BY); ctx.lineTo(BX + k * CS, BY + 9 * CS); ctx.moveTo(BX, BY + k * CS); ctx.lineTo(BX + 9 * CS, BY + k * CS); ctx.stroke(); }
    const p = 0.6 + 0.4 * Math.sin(t * 6);
    ctx.strokeStyle = 'rgba(255,160,0,' + p + ')'; ctx.lineWidth = 5; rr(BX + cx * CS + 3, BY + cy * CS + 3, CS - 6, CS - 6, 8); ctx.stroke();
    // numeri disponibili
    for (let d = 1; d <= 9; d++) {
      const y = BY + (d - 1) * CS, left = 9 - grid.filter((v, i) => v === d && v === sol[i]).length;
      ctx.fillStyle = d === digit ? '#ffd34a' : 'rgba(255,255,255,.12)'; rr(1330, y + 4, 110, CS - 8, 14); ctx.fill();
      text(String(d), 1370, y + CS / 2 + 1, 38, d === digit ? '#1a1d2a' : left ? '#fff' : 'rgba(255,255,255,.3)', 'center', 800);
      text(String(left), 1420, y + CS / 2 + 1, 18, d === digit ? '#1a1d2a' : 'rgba(255,255,255,.55)', 'center');
    }
    text('Sudoku', 120, 90, 54, '#fff', 'left', 800);
    text([C.easy, C.normal, C.hard][opt.level], 122, 145, 26, 'rgba(255,255,255,.7)');
    const s = Math.floor(timeT); text(C.time + ': ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 122, 220, 28, '#fff');
    text(T.errors + ': ' + errors, 122, 270, 28, errors ? '#ff8090' : '#fff');
    const b = A.best('sudoku' + opt.level, undefined, true); if (b) text(C.best + ': ' + Math.floor(b / 60) + ':' + String(b % 60).padStart(2, '0'), 122, 320, 24, 'rgba(255,255,255,.7)');
    text(T.ctrl, 960, 706, 17, 'rgba(255,255,255,.55)', 'center');
  }
  function input() {
    const dx = A.anyDx(), dy = A.anyDy();
    cx = (cx + dx + 9) % 9; cy = (cy + dy + 9) % 9;
    if (A.any(P.X) >= 0 || A.any(P.LB) >= 0) digit = digit === 1 ? 9 : digit - 1;
    if (A.any(P.Y) >= 0 || A.any(P.RB) >= 0) digit = digit === 9 ? 1 : digit + 1;
    const i = cy * 9 + cx;
    if (A.any(P.A) >= 0 && !given[i]) { if (grid[i] !== digit) { grid[i] = digit; if (digit !== sol[i]) errors++; } }
    if (A.any(P.B) >= 0 && !given[i]) grid[i] = 0;
  }
  const menuSpec = { title: 'Sudoku', sub: T.sub, accent: '#ffd34a', rows: [{ label: C.level, opts: [C.easy, C.normal, C.hard], get: () => opt.level, set: v => { opt.level = v; } }], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { draw(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'making') { draw(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 1920, 720); A.outlined(T.make, 960, 360, 48, '#fff'); if (--pending <= 0) { make(); state = 'play'; A.log('sudoku: nuovo schema, livello ' + opt.level); } return; }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; A.resetMenu(); return; }
        timeT += dt; input();
        if (grid.every((v, i) => v === sol[i])) { state = 'end'; A.best('sudoku' + opt.level, Math.floor(timeT), true); A.log('sudoku risolto in ' + Math.floor(timeT) + ' s, errori ' + errors); }
      }
      draw(t);
      if (state === 'end') {
        A.panel(T.solved, [C.time + ': ' + Math.floor(timeT / 60) + ':' + String(Math.floor(timeT) % 60).padStart(2, '0') + ' · ' + T.errors + ': ' + errors]);
        if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; A.resetMenu(); }
      }
    }
  });
})();
