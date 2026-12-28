'use strict';
// MG4 Games - base comune dei giochi 2D fatti in casa (licenza MIT).
// Disegno in uno spazio fisso 1920x720 adattato allo schermo, pad (croce e levetta con ripetizione),
// menu uniforme, testi comuni in 8 lingue, uscita tenendo premuto B nel menu, fps e log per la diagnostica.
// Scritto in ES2017 per funzionare anche con WebView vecchie.
const A = (function () {
  const P = window.MG4Pad, host = window.MG4Host || null;
  const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
    it: { start: 'Inizia', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire', back: 'Start: menu', easy: 'Facile', normal: 'Normale', hard: 'Difficile',
      players: 'Giocatori', mode: 'Modalità', level: 'Livello', vsCpu: 'Contro il computer', twoP: 'Due giocatori', you: 'Tu', cpu: 'Computer', player: 'Giocatore',
      win: 'Hai vinto!', lose: 'Hai perso', draw: 'Pareggio', wins: 'vince!', again: 'A: rigioca · B: menu', score: 'Punti', best: 'Record', time: 'Tempo',
      over: 'Partita finita', paused: 'Pausa', lives: 'Vite', moves: 'Mosse', cont: 'A: continua', one: '1 giocatore', round: 'Turno' },
    en: { start: 'Start', hint: 'D-pad: choose · A: start · hold B to exit', back: 'Start: menu', easy: 'Easy', normal: 'Normal', hard: 'Hard',
      players: 'Players', mode: 'Mode', level: 'Level', vsCpu: 'Against the computer', twoP: 'Two players', you: 'You', cpu: 'Computer', player: 'Player',
      win: 'You win!', lose: 'You lose', draw: 'Draw', wins: 'wins!', again: 'A: play again · B: menu', score: 'Score', best: 'Best', time: 'Time',
      over: 'Game over', paused: 'Paused', lives: 'Lives', moves: 'Moves', cont: 'A: continue', one: '1 player', round: 'Round' },
    es: { start: 'Empezar', hint: 'Cruceta: elegir · A: empezar · mantén B para salir', back: 'Start: menú', easy: 'Fácil', normal: 'Normal', hard: 'Difícil',
      players: 'Jugadores', mode: 'Modo', level: 'Nivel', vsCpu: 'Contra el ordenador', twoP: 'Dos jugadores', you: 'Tú', cpu: 'Ordenador', player: 'Jugador',
      win: '¡Has ganado!', lose: 'Has perdido', draw: 'Empate', wins: '¡gana!', again: 'A: otra vez · B: menú', score: 'Puntos', best: 'Récord', time: 'Tiempo',
      over: 'Fin de la partida', paused: 'Pausa', lives: 'Vidas', moves: 'Movimientos', cont: 'A: continuar', one: '1 jugador', round: 'Ronda' },
    de: { start: 'Start', hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden', back: 'Start: Menü', easy: 'Leicht', normal: 'Normal', hard: 'Schwer',
      players: 'Spieler', mode: 'Modus', level: 'Stufe', vsCpu: 'Gegen den Computer', twoP: 'Zwei Spieler', you: 'Du', cpu: 'Computer', player: 'Spieler',
      win: 'Gewonnen!', lose: 'Verloren', draw: 'Unentschieden', wins: 'gewinnt!', again: 'A: nochmal · B: Menü', score: 'Punkte', best: 'Rekord', time: 'Zeit',
      over: 'Spiel vorbei', paused: 'Pause', lives: 'Leben', moves: 'Züge', cont: 'A: weiter', one: '1 Spieler', round: 'Runde' },
    fr: { start: 'Commencer', hint: 'Croix : choisir · A : commencer · maintenez B pour quitter', back: 'Start : menu', easy: 'Facile', normal: 'Normal', hard: 'Difficile',
      players: 'Joueurs', mode: 'Mode', level: 'Niveau', vsCpu: 'Contre l\'ordinateur', twoP: 'Deux joueurs', you: 'Vous', cpu: 'Ordinateur', player: 'Joueur',
      win: 'Gagné !', lose: 'Perdu', draw: 'Égalité', wins: 'gagne !', again: 'A : rejouer · B : menu', score: 'Points', best: 'Record', time: 'Temps',
      over: 'Partie terminée', paused: 'Pause', lives: 'Vies', moves: 'Coups', cont: 'A : continuer', one: '1 joueur', round: 'Manche' },
    pl: { start: 'Start', hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść', back: 'Start: menu', easy: 'Łatwy', normal: 'Normalny', hard: 'Trudny',
      players: 'Gracze', mode: 'Tryb', level: 'Poziom', vsCpu: 'Przeciw komputerowi', twoP: 'Dwóch graczy', you: 'Ty', cpu: 'Komputer', player: 'Gracz',
      win: 'Wygrałeś!', lose: 'Przegrałeś', draw: 'Remis', wins: 'wygrywa!', again: 'A: jeszcze raz · B: menu', score: 'Punkty', best: 'Rekord', time: 'Czas',
      over: 'Koniec gry', paused: 'Pauza', lives: 'Życia', moves: 'Ruchy', cont: 'A: dalej', one: '1 gracz', round: 'Runda' },
    tr: { start: 'Başla', hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut', back: 'Start: menü', easy: 'Kolay', normal: 'Normal', hard: 'Zor',
      players: 'Oyuncular', mode: 'Mod', level: 'Seviye', vsCpu: 'Bilgisayara karşı', twoP: 'İki oyuncu', you: 'Sen', cpu: 'Bilgisayar', player: 'Oyuncu',
      win: 'Kazandın!', lose: 'Kaybettin', draw: 'Berabere', wins: 'kazandı!', again: 'A: tekrar · B: menü', score: 'Puan', best: 'Rekor', time: 'Süre',
      over: 'Oyun bitti', paused: 'Duraklatıldı', lives: 'Can', moves: 'Hamle', cont: 'A: devam', one: '1 oyuncu', round: 'Tur' },
    pt: { start: 'Começar', hint: 'Cruzeta: escolher · A: começar · mantém B para sair', back: 'Start: menu', easy: 'Fácil', normal: 'Normal', hard: 'Difícil',
      players: 'Jogadores', mode: 'Modo', level: 'Nível', vsCpu: 'Contra o computador', twoP: 'Dois jogadores', you: 'Tu', cpu: 'Computador', player: 'Jogador',
      win: 'Ganhaste!', lose: 'Perdeste', draw: 'Empate', wins: 'ganha!', again: 'A: jogar de novo · B: menu', score: 'Pontos', best: 'Recorde', time: 'Tempo',
      over: 'Fim do jogo', paused: 'Pausa', lives: 'Vidas', moves: 'Jogadas', cont: 'A: continuar', one: '1 jogador', round: 'Ronda' }
  });
  const pick = tab => (window.MG4Lang ? MG4Lang.pick(tab) : tab.it);

  // ---------------------------------------------------------------- schermo
  const W = 1920, H = 720;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'display:block;width:100%;height:100%';
  document.body.style.cssText = 'margin:0;height:100vh;overflow:hidden;background:#000';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const S = { sc: 1, ox: 0, oy: 0, dpr: 1 };
  function resize() {
    S.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(window.innerWidth * S.dpr); cv.height = Math.round(window.innerHeight * S.dpr);
    S.sc = Math.min(cv.width / W, cv.height / H); S.ox = (cv.width - W * S.sc) / 2; S.oy = (cv.height - H * S.sc) / 2;
    if (api.onResize) api.onResize();
  }
  function full(c) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = c; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(S.sc, 0, 0, S.sc, S.ox, S.oy); }

  // ---------------------------------------------------------------- disegno
  function rr(x, y, w, h, r, c) { c = c || ctx; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function text(t, x, y, size, color, align, weight, c) {
    c = c || ctx; c.font = (weight || 600) + ' ' + size + 'px "Segoe UI", Roboto, sans-serif'; c.fillStyle = color || '#fff';
    c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillText(t, x, y);
  }
  function outlined(t, x, y, size, color, stroke) {
    ctx.font = '900 ' + size + 'px "Segoe UI", Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = size / 8; ctx.strokeStyle = stroke || 'rgba(0,0,0,.65)'; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function canvas(w, h, draw) { const k = document.createElement('canvas'); k.width = w; k.height = h; draw(k.getContext('2d'), w, h); return k; }
  function rnd(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const BGS = {};
  // sfondo: sfumatura radiale con grana e vignettatura (fatto una volta, poi solo copiato)
  function backdrop(inner, outer, key) {
    key = key || inner + outer;
    if (!BGS[key]) BGS[key] = canvas(960, 360, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h * 0.45, 30, w / 2, h / 2, w * 0.62); g.addColorStop(0, inner); g.addColorStop(1, outer);
      c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(3);
      for (let i = 0; i < 6000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(BGS[key], 0, 0, cv.width, cv.height); ctx.setTransform(S.sc, 0, 0, S.sc, S.ox, S.oy);
  }
  const GL = {};
  // alone morbido colorato (sprite in cache per colore)
  function glow(x, y, r, color, alpha) {
    if (!GL[color]) GL[color] = canvas(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    ctx.globalAlpha = alpha === undefined ? 1 : alpha; ctx.drawImage(GL[color], x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }
  // pallina/biglia lucida
  function ball(x, y, r, color, dark) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, color); g.addColorStop(1, dark || '#000');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function shadow(x, y, rx, ry, a) { ctx.fillStyle = 'rgba(0,0,0,' + (a || 0.35) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

  // ---------------------------------------------------------------- input
  const pads = () => Math.max(1, P.count());
  const rep = [];
  const D = { x: [], y: [] };
  function pollDirs(dt) {
    for (let i = 0; i < pads(); i++) {
      const s = P.stick(i, 0), r = rep[i] || (rep[i] = { x: 0, y: 0, tx: 0, ty: 0 });
      for (const ax of ['x', 'y']) {
        const v = s[ax] > 0.55 ? 1 : s[ax] < -0.55 ? -1 : 0, t = 't' + ax;
        let ev = 0;
        if (v !== r[ax]) { ev = v; r[t] = 0.32; } else if (v) { r[t] -= dt; if (r[t] <= 0) { ev = v; r[t] = 0.1; } }
        r[ax] = v; D[ax][i] = ev;
      }
    }
  }
  const dx = i => D.x[i] || 0, dy = i => D.y[i] || 0;
  function anyDx() { for (let i = 0; i < pads(); i++) if (dx(i)) return dx(i); return 0; }
  function anyDy() { for (let i = 0; i < pads(); i++) if (dy(i)) return dy(i); return 0; }
  function hit(i, b) { return P.hit(i, b); }
  function any(b) { for (let i = 0; i < pads(); i++) if (P.hit(i, b)) return i; return -1; }

  // ---------------------------------------------------------------- menu uniforme
  // spec: { title, sub, accent, rows: [{ label, opts: [...], get: () => i, set: i => {} }], start: () => {} }
  let mrow = 0;
  function menu(spec, dt) {
    const rows = spec.rows || [], n = rows.length + 1;
    const d = anyDy(); if (d) mrow = (mrow + d + n) % n;
    const h = anyDx();
    if (h && mrow < rows.length) { const r = rows[mrow]; r.set((r.get() + h + r.opts.length) % r.opts.length); }
    const acc = spec.accent || '#ffd34a';
    text(spec.title, 120, 110, 64, '#fff', 'left', 800);
    if (spec.sub) text(spec.sub, 122, 168, 26, 'rgba(255,255,255,.75)', 'left', 500);
    const y0 = Math.max(220, 360 - n * 43);
    rows.forEach((r, i) => {
      const y = y0 + i * 84;
      ctx.fillStyle = mrow === i ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.32)'; rr(120, y, 760, 66, 16); ctx.fill();
      if (mrow === i) { ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.stroke(); }
      text(r.label, 150, y + 33, 28, '#fff'); text('◀  ' + r.opts[r.get()] + '  ▶', 850, y + 33, 28, acc, 'right', 700);
    });
    const y = y0 + rows.length * 84;
    ctx.fillStyle = mrow === rows.length ? acc : 'rgba(0,0,0,.32)'; rr(120, y, 760, 66, 16); ctx.fill();
    text(T.start, 500, y + 33, 30, mrow === rows.length ? '#101418' : '#fff', 'center', 800);
    text(spec.hint || T.hint, 120, Math.min(690, y + 110), 20, 'rgba(255,255,255,.6)');
    if (any(P.A) >= 0) { spec.start(); return true; }
    let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
    holdB = b ? holdB + dt : 0; if (holdB > 2) { holdB = 0; P.exit(); }
    return false;
  }
  let holdB = 0;

  // pannello finale: titolo, righe, suggerimento
  function panel(title, lines, foot, color) {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(-200, -200, W + 400, H + 400);
    const h = 170 + lines.length * 48, y0 = 360 - h / 2;
    ctx.fillStyle = 'rgba(16,22,30,.94)'; rr(560, y0, 800, h, 24); ctx.fill(); ctx.strokeStyle = color || '#ffd34a'; ctx.lineWidth = 3; ctx.stroke();
    text(title, 960, y0 + 52, 42, color || '#ffd34a', 'center', 800);
    lines.forEach((l, i) => text(l, 960, y0 + 112 + i * 48, 28, '#fff', 'center', 500));
    text(foot || T.again, 960, y0 + h - 30, 22, 'rgba(255,255,255,.7)', 'center');
  }

  // ---------------------------------------------------------------- record (salvati sul dispositivo)
  // 1.0.0: il record migliore si passa anche all'app (MG4Host.punteggio / punteggioTempo), che lo mostra nella Home
  // e in Impostazioni → Giochi e dice «Nuovo record!». Id del gioco dal percorso, modalità = parte dopo il nome.
  function gameId() { const m = /\/games\/([a-z0-9_-]+)\//.exec(location.pathname); return m ? m[1] : ''; }
  function best(key, v, lower) {
    let b = null; try { b = JSON.parse(localStorage.getItem('mg4-' + key)); } catch (e) {}
    if (v !== undefined && (b === null || (lower ? v < b : v > b))) { b = v; try { localStorage.setItem('mg4-' + key, JSON.stringify(v)); } catch (e) {} }
    if (v !== undefined && host) {
      const id = gameId(), base = /^[a-z]+/.exec(key), mode = base ? key.slice(base[0].length) : '';
      try { if (lower) { if (host.punteggioTempo) host.punteggioTempo(id, v, mode); } else if (host.punteggio) host.punteggio(id, v, mode); } catch (e) {}
    }
    return b;
  }

  // ---------------------------------------------------------------- ciclo
  function log(m) { try { if (host && host.log) host.log(m); } catch (e) {} }
  let frames = 0, fpsT = 0, last = 0, game = null;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    P.poll(); pollDirs(dt);
    ctx.setTransform(S.sc, 0, 0, S.sc, S.ox, S.oy);
    game.frame(dt, now / 1000);
    frames++; fpsT += dt;
    if (fpsT > 5) { try { if (host && host.value) host.value('fps', (frames / fpsT).toFixed(0)); } catch (e) {} frames = 0; fpsT = 0; }
    requestAnimationFrame(loop);
  }
  function start(g) { game = g; window.addEventListener('resize', resize); resize(); P.poll(); last = performance.now(); requestAnimationFrame(loop); }
  function resetMenu() { mrow = 0; P.resetMenu(); for (const r of rep) if (r) { r.tx = 0.3; } }

  const api = { T, pick, W, H, cv, ctx, S, full, rr, text, outlined, canvas, rnd, backdrop, glow, ball, shadow,
    P, pads, dx, dy, anyDx, anyDy, hit, any, menu, panel, best, log, start, resetMenu, onResize: null };
  return api;
})();
