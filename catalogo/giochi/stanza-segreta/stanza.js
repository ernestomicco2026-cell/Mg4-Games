// La stanza segreta - MG4 Games (MIT). Piccola avventura a enigmi: osserva, combina gli indizi e apri la porta.
'use strict';
(function () {
  const { ctx, text, rr, P } = A, C = A.T;
  const T = A.pick({
    it: { title: 'La stanza segreta', sub: 'Osserva la stanza, risolvi gli enigmi e apri la porta', ctrl: 'Croce: scegli · A: guarda/usa · B: indietro · Start: menu', got: 'Hai trovato', items: ['una chiave', 'un fusibile', 'un biglietto'], locked: 'È chiuso a chiave.', nothing: 'Niente di utile qui.', dark: 'La porta è bloccata: manca la corrente.', fuse: 'Hai messo il fusibile: torna la corrente!', free: 'Sei uscito!', hint: 'Indizio', hints: ['Guarda dietro il quadro.', 'I libri hanno dei simboli: il biglietto dice quanto vale ognuno.', 'Il fusibile va nel quadro elettrico vicino alla porta.'], code: 'Croce su/giù: cifra · A: prova', wrong: 'Non si apre…', note: 'Biglietto: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Dietro il quadro: rosso, blu, giallo, verde' },
    en: { title: 'The secret room', sub: 'Look around, solve the puzzles and open the door', ctrl: 'D-pad: choose · A: look/use · B: back · Start: menu', got: 'You found', items: ['a key', 'a fuse', 'a note'], locked: 'It is locked.', nothing: 'Nothing useful here.', dark: 'The door is stuck: there is no power.', fuse: 'Fuse inserted: the power is back!', free: 'You escaped!', hint: 'Hint', hints: ['Look behind the painting.', 'The books have symbols: the note says what each is worth.', 'The fuse goes in the fuse box by the door.'], code: 'D-pad up/down: digit · A: try', wrong: 'It won\'t open…', note: 'Note: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Behind the painting: red, blue, yellow, green' },
    es: { title: 'La habitación secreta', sub: 'Observa, resuelve los enigmas y abre la puerta', ctrl: 'Cruceta: elegir · A: mirar/usar · B: atrás · Start: menú', got: 'Has encontrado', items: ['una llave', 'un fusible', 'una nota'], locked: 'Está cerrado con llave.', nothing: 'Nada útil aquí.', dark: 'La puerta está bloqueada: no hay corriente.', fuse: 'Has puesto el fusible: ¡vuelve la luz!', free: '¡Has salido!', hint: 'Pista', hints: ['Mira detrás del cuadro.', 'Los libros tienen símbolos: la nota dice cuánto vale cada uno.', 'El fusible va en el cuadro eléctrico junto a la puerta.'], code: 'Cruceta arriba/abajo: cifra · A: probar', wrong: 'No se abre…', note: 'Nota: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Detrás del cuadro: rojo, azul, amarillo, verde' },
    de: { title: 'Der geheime Raum', sub: 'Sieh dich um, löse die Rätsel und öffne die Tür', ctrl: 'Kreuz: wählen · A: ansehen/benutzen · B: zurück · Start: Menü', got: 'Gefunden:', items: ['ein Schlüssel', 'eine Sicherung', 'ein Zettel'], locked: 'Es ist abgeschlossen.', nothing: 'Hier ist nichts Nützliches.', dark: 'Die Tür klemmt: kein Strom.', fuse: 'Sicherung eingesetzt: der Strom ist zurück!', free: 'Du bist entkommen!', hint: 'Tipp', hints: ['Schau hinter das Bild.', 'Die Bücher haben Symbole: der Zettel sagt, was jedes wert ist.', 'Die Sicherung gehört in den Sicherungskasten an der Tür.'], code: 'Kreuz hoch/runter: Ziffer · A: versuchen', wrong: 'Es geht nicht auf…', note: 'Zettel: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Hinter dem Bild: rot, blau, gelb, grün' },
    fr: { title: 'La pièce secrète', sub: 'Observez, résolvez les énigmes et ouvrez la porte', ctrl: 'Croix : choisir · A : regarder/utiliser · B : retour · Start : menu', got: 'Vous avez trouvé', items: ['une clé', 'un fusible', 'un billet'], locked: 'C\'est fermé à clé.', nothing: 'Rien d\'utile ici.', dark: 'La porte est bloquée : pas de courant.', fuse: 'Fusible en place : le courant revient !', free: 'Vous êtes sorti !', hint: 'Indice', hints: ['Regardez derrière le tableau.', 'Les livres portent des symboles : le billet dit combien vaut chacun.', 'Le fusible va dans le tableau électrique près de la porte.'], code: 'Croix haut/bas : chiffre · A : essayer', wrong: 'Ça ne s\'ouvre pas…', note: 'Billet : ■ = 4 · ▲ = 9 · ● = 2', paint: 'Derrière le tableau : rouge, bleu, jaune, vert' },
    pl: { title: 'Tajemny pokój', sub: 'Rozejrzyj się, rozwiąż zagadki i otwórz drzwi', ctrl: 'Krzyżak: wybór · A: zobacz/użyj · B: wstecz · Start: menu', got: 'Znalazłeś', items: ['klucz', 'bezpiecznik', 'kartkę'], locked: 'Zamknięte na klucz.', nothing: 'Nic przydatnego.', dark: 'Drzwi są zablokowane: brak prądu.', fuse: 'Bezpiecznik włożony: prąd wrócił!', free: 'Udało się uciec!', hint: 'Podpowiedź', hints: ['Zajrzyj za obraz.', 'Książki mają symbole: kartka mówi, ile każdy jest wart.', 'Bezpiecznik pasuje do skrzynki przy drzwiach.'], code: 'Krzyżak góra/dół: cyfra · A: spróbuj', wrong: 'Nie otwiera się…', note: 'Kartka: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Za obrazem: czerwony, niebieski, żółty, zielony' },
    tr: { title: 'Gizli oda', sub: 'Odaya bak, bulmacaları çöz ve kapıyı aç', ctrl: 'Yön: seç · A: bak/kullan · B: geri · Start: menü', got: 'Buldun:', items: ['bir anahtar', 'bir sigorta', 'bir not'], locked: 'Kilitli.', nothing: 'Burada işe yarar bir şey yok.', dark: 'Kapı sıkıştı: elektrik yok.', fuse: 'Sigortayı taktın: elektrik geldi!', free: 'Kaçtın!', hint: 'İpucu', hints: ['Tablonun arkasına bak.', 'Kitaplarda semboller var: not her birinin değerini söylüyor.', 'Sigorta kapının yanındaki elektrik panosuna takılır.'], code: 'Yön yukarı/aşağı: rakam · A: dene', wrong: 'Açılmıyor…', note: 'Not: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Tablonun arkasında: kırmızı, mavi, sarı, yeşil' },
    pt: { title: 'O quarto secreto', sub: 'Observa, resolve os enigmas e abre a porta', ctrl: 'Cruzeta: escolher · A: ver/usar · B: voltar · Start: menu', got: 'Encontraste', items: ['uma chave', 'um fusível', 'um bilhete'], locked: 'Está fechado à chave.', nothing: 'Nada de útil aqui.', dark: 'A porta está bloqueada: não há corrente.', fuse: 'Puseste o fusível: voltou a luz!', free: 'Conseguiste sair!', hint: 'Pista', hints: ['Olha atrás do quadro.', 'Os livros têm símbolos: o bilhete diz quanto vale cada um.', 'O fusível vai no quadro elétrico junto à porta.'], code: 'Cruzeta cima/baixo: algarismo · A: tentar', wrong: 'Não abre…', note: 'Bilhete: ■ = 4 · ▲ = 9 · ● = 2', paint: 'Atrás do quadro: vermelho, azul, amarelo, verde' }
  });
  const COLS = ['#e8343c', '#3a6ad8', '#ffd34a', '#4ab84a'];
  // punti cliccabili della stanza
  const SPOTS = [
    { id: 'painting', x: 520, y: 210, w: 230, h: 170 },
    { id: 'books', x: 160, y: 200, w: 220, h: 300 },
    { id: 'box', x: 820, y: 470, w: 170, h: 90 },
    { id: 'drawer', x: 1080, y: 470, w: 230, h: 180 },
    { id: 'safe', x: 1380, y: 480, w: 170, h: 170 },
    { id: 'fusebox', x: 1580, y: 250, w: 90, h: 120 },
    { id: 'door', x: 1700, y: 160, w: 190, h: 480 },
    { id: 'rug', x: 640, y: 640, w: 420, h: 70 }
  ];
  let state = 'menu', cur, inv, flags, msg, popup, timeT, hintN;
  function newGame() { cur = 0; inv = []; flags = {}; msg = null; popup = null; timeT = 0; hintN = 0; state = 'play'; A.log('stanza segreta: nuova partita'); }
  function say(s, t) { msg = { s, t: t || 2.8 }; }
  function give(k) { if (inv.indexOf(k) < 0) { inv.push(k); say(T.got + ' ' + T.items[k] + '!'); } }
  function use(id) {
    if (id === 'painting') { flags.paint = true; say(T.paint, 3.5); }
    else if (id === 'box') { if (flags.boxOpen) say(T.nothing); else popup = { k: 'colors', seq: [], sel: 0 }; }
    else if (id === 'drawer') { if (flags.drawer) say(T.nothing); else if (inv.indexOf(0) >= 0) { flags.drawer = true; give(2); } else say(T.locked); }
    else if (id === 'safe') { if (flags.safe) say(T.nothing); else popup = { k: 'code', d: [0, 0, 0], sel: 0 }; }
    else if (id === 'fusebox') { if (flags.power) say(T.nothing); else if (inv.indexOf(1) >= 0) { flags.power = true; inv.splice(inv.indexOf(1), 1); say(T.fuse); } else say(T.locked); }
    else if (id === 'door') { if (flags.power) { state = 'end'; A.best('stanza', Math.floor(timeT), true); A.log('stanza segreta risolta in ' + Math.floor(timeT) + ' s'); } else say(T.dark); }
    else if (id === 'books') { flags.books = true; say(T.nothing === '' ? '' : '■ ▲ ●', 2.5); }
    else if (id === 'rug') say(T.nothing);
  }
  function move(dx, dy) {
    const a = SPOTS[cur], ax = a.x + a.w / 2, ay = a.y + a.h / 2; let best = -1, bd = 1e9;
    SPOTS.forEach((s, i) => { if (i === cur) return; const sx = s.x + s.w / 2 - ax, sy = s.y + s.h / 2 - ay; if (dx && Math.sign(sx) !== dx) return; if (dy && Math.sign(sy) !== dy) return; const d = Math.hypot(sx * (dx ? 1 : 2.5), sy * (dy ? 1 : 2.5)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) cur = best;
  }
  function popupInput() {
    const p = popup;
    if (A.any(P.B) >= 0) { popup = null; return; }
    if (p.k === 'colors') {
      p.sel = (p.sel + A.anyDx() + 4) % 4;
      if (A.any(P.A) >= 0) {
        p.seq.push(p.sel);
        if (p.seq.length === 4) {
          if (p.seq.join() === '0,1,2,3') { flags.boxOpen = true; popup = null; give(0); } else { p.seq = []; say(T.wrong, 1.5); }
        }
      }
    } else {
      p.sel = (p.sel + A.anyDx() + 3) % 3; const d = A.anyDy(); if (d) p.d[p.sel] = (p.d[p.sel] - d + 10) % 10;
      if (A.any(P.A) >= 0) { if (p.d.join('') === '492') { flags.safe = true; popup = null; give(1); } else say(T.wrong, 1.5); }
    }
  }
  // ------------------------------------------------ disegno
  let ROOM = null;
  function room() {
    return ROOM || (ROOM = A.canvas(1920, 720, (c) => {
      let g = c.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#5a4a6a'); g.addColorStop(1, '#3a2f48'); c.fillStyle = g; c.fillRect(0, 0, 1920, 620);
      for (let x = 0; x < 1920; x += 120) { c.fillStyle = 'rgba(255,255,255,.03)'; c.fillRect(x, 0, 60, 620); }
      g = c.createLinearGradient(0, 600, 0, 720); g.addColorStop(0, '#6a4428'); g.addColorStop(1, '#3a2414'); c.fillStyle = g; c.fillRect(0, 600, 1920, 120);
      for (let x = 0; x < 1920; x += 160) { c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(x, 600); c.lineTo(x - 60, 720); c.stroke(); }
      c.fillStyle = '#2a2034'; c.fillRect(0, 590, 1920, 14);
      // finestra con la notte
      c.fillStyle = '#0c1430'; c.fillRect(940, 120, 240, 200); const r = A.rnd(5); for (let i = 0; i < 40; i++) { c.fillStyle = '#fff'; c.fillRect(940 + r() * 240, 120 + r() * 200, 2, 2); }
      c.fillStyle = '#f4f0d8'; c.beginPath(); c.arc(1120, 170, 22, 0, 7); c.fill();
      c.strokeStyle = '#8a6a4a'; c.lineWidth = 12; c.strokeRect(940, 120, 240, 200); c.lineWidth = 6; c.beginPath(); c.moveTo(1060, 120); c.lineTo(1060, 320); c.moveTo(940, 220); c.lineTo(1180, 220); c.stroke();
      // libreria
      c.fillStyle = '#5a3a20'; c.fillRect(150, 190, 240, 330);
      for (let s = 0; s < 3; s++) { c.fillStyle = '#3a2412'; c.fillRect(160, 200 + s * 105, 220, 95);
        for (let b = 0; b < 8; b++) { const col = ['#a83a3a', '#3a5aa8', '#3a8a4a', '#c8a03a', '#7a3aa8'][(b + s) % 5]; c.fillStyle = col; c.fillRect(166 + b * 26, 215 + s * 105 + (b % 3) * 4, 22, 78 - (b % 3) * 4); } }
      c.font = 'bold 36px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#1a1020'; c.fillStyle = '#fff6c8'; for (const [ch, x, y] of [['■', 218, 272], ['▲', 270, 377], ['●', 348, 482]]) { c.strokeText(ch, x, y); c.fillText(ch, x, y); }
      // tavolo, cassettiera, cassaforte, quadro elettrico, porta, tappeto
      c.fillStyle = '#7a4a2a'; c.fillRect(780, 540, 260, 18); c.fillRect(800, 556, 14, 50); c.fillRect(1006, 556, 14, 50);
      c.fillStyle = '#8a5a34'; c.fillRect(1080, 470, 230, 180); c.fillStyle = '#6a4224'; c.fillRect(1090, 480, 210, 74); c.fillRect(1090, 564, 210, 74); c.fillStyle = '#d8b060'; c.fillRect(1180, 512, 50, 8); c.fillRect(1180, 596, 50, 8);
      g = c.createLinearGradient(1380, 480, 1550, 650); g.addColorStop(0, '#7a828e'); g.addColorStop(1, '#3a404a'); c.fillStyle = g; c.fillRect(1380, 480, 170, 170); c.strokeStyle = '#2a2e36'; c.lineWidth = 4; c.strokeRect(1392, 492, 146, 146);
      c.fillStyle = '#9aa2ae'; c.fillRect(1580, 250, 90, 120); c.fillStyle = '#ffd34a'; c.fillText('⚡', 1625, 300);
      c.fillStyle = '#6a3e1e'; c.fillRect(1700, 160, 190, 440); c.fillStyle = '#5a3216'; c.fillRect(1720, 180, 150, 180); c.fillRect(1720, 380, 150, 200); c.fillStyle = '#d8b060'; c.beginPath(); c.arc(1720 + 140, 400, 9, 0, 7); c.fill();
      g = c.createLinearGradient(640, 640, 1060, 710); g.addColorStop(0, '#8a2a3a'); g.addColorStop(1, '#5a1a2a'); c.fillStyle = g; c.beginPath(); c.ellipse(850, 670, 210, 36, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, 1920, 30);
    }));
  }
  function draw(t) {
    ctx.drawImage(room(), 0, 0);
    // quadro (si sposta dopo averlo guardato)
    const p = SPOTS[0];
    if (flags.paint) { COLS.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x + 50 + i * 45, p.y + 85, 14, 0, 7); ctx.fill(); }); }
    ctx.save(); ctx.translate(p.x + (flags.paint ? 150 : 0), p.y + (flags.paint ? 30 : 0)); ctx.rotate(flags.paint ? 0.12 : 0);
    ctx.fillStyle = '#c8a03a'; ctx.fillRect(0, 0, p.w, p.h); ctx.fillStyle = '#2a5a7a'; ctx.fillRect(14, 14, p.w - 28, p.h - 28);
    ctx.fillStyle = '#e8c860'; ctx.beginPath(); ctx.arc(150, 60, 22, 0, 7); ctx.fill(); ctx.fillStyle = '#3a7a4a'; ctx.beginPath(); ctx.moveTo(14, p.h - 14); ctx.lineTo(90, 70); ctx.lineTo(160, p.h - 14); ctx.fill();
    ctx.restore();
    // scatola dei colori
    ctx.fillStyle = flags.boxOpen ? '#5a3a20' : '#7a5230'; rr(830, 490, 150, 52, 8); ctx.fill(); COLS.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(860 + i * 30, 516, 9, 0, 7); ctx.fill(); });
    if (flags.safe) { ctx.fillStyle = '#1a1d24'; ctx.fillRect(1392, 492, 146, 146); }
    if (flags.power) { A.glow(1625, 310, 80, '#7cff5c', 0.7); A.glow(1795, 380, 220, '#ffe680', 0.25); }
    // lampada che oscilla
    const lx = 960 + Math.sin(t) * 6; ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(960, 0); ctx.lineTo(lx, 60); ctx.stroke(); A.glow(lx, 70, 260, flags.power ? '#fff2c0' : '#ffe0a0', flags.power ? 0.45 : 0.25); ctx.fillStyle = '#d8b060'; ctx.beginPath(); ctx.arc(lx, 66, 12, 0, 7); ctx.fill();
    // cursore
    if (state === 'play' && !popup) { const s = SPOTS[cur], k = 0.6 + 0.4 * Math.sin(t * 5); ctx.strokeStyle = 'rgba(255,211,74,' + k + ')'; ctx.lineWidth = 5; rr(s.x - 8, s.y - 8, s.w + 16, s.h + 16, 14); ctx.stroke(); }
    // inventario
    ctx.fillStyle = 'rgba(8,10,16,.8)'; rr(20, 20, 470, 70, 16); ctx.fill();
    inv.forEach((k, i) => { ctx.fillStyle = 'rgba(255,255,255,.1)'; rr(32 + i * 64, 28, 54, 54, 10); ctx.fill(); text(['🔑', '🔌', '📝'][k], 59 + i * 64, 56, 30, '#fff', 'center'); });
    const s = Math.floor(timeT); text(C.time + ' ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 470, 56, 22, '#fff', 'right', 700);
    if (inv.indexOf(2) >= 0) text(T.note, 1900, 50, 24, '#ffe9a8', 'right', 700);
    text(T.ctrl + ' · Y: ' + T.hint, 960, 706, 17, 'rgba(255,255,255,.7)', 'center');
    if (popup) drawPopup();
    if (msg) { ctx.fillStyle = 'rgba(8,10,16,.85)'; rr(460, 110, 1000, 70, 18); ctx.fill(); text(msg.s, 960, 145, 28, '#fff', 'center', 600); }
  }
  function drawPopup() {
    const p = popup;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, 1920, 720);
    ctx.fillStyle = '#2a2236'; rr(610, 200, 700, 320, 24); ctx.fill(); ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 3; ctx.stroke();
    if (p.k === 'colors') {
      COLS.forEach((c, i) => { A.ball(760 + i * 135, 330, 46, c, '#111'); if (i === p.sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(760 + i * 135, 330, 58, 0, 7); ctx.stroke(); } });
      p.seq.forEach((k, i) => { ctx.fillStyle = COLS[k]; ctx.beginPath(); ctx.arc(860 + i * 70, 440, 18, 0, 7); ctx.fill(); });
      text('A ✓ · B ✕', 960, 490, 20, 'rgba(255,255,255,.6)', 'center');
    } else {
      p.d.forEach((v, i) => { ctx.fillStyle = i === p.sel ? '#ffd34a' : '#1a1d24'; rr(790 + i * 120, 270, 100, 140, 16); ctx.fill(); text(String(v), 840 + i * 120, 342, 72, i === p.sel ? '#1a1d24' : '#fff', 'center', 900); });
      text(T.code, 960, 470, 22, 'rgba(255,255,255,.7)', 'center');
    }
  }
  const menuSpec = { title: T.title, sub: T.sub, accent: '#ffd34a', rows: [], start: newGame };
  A.start({
    frame(dt, t) {
      if (state === 'menu') { if (!flags) { inv = []; flags = {}; cur = 0; timeT = 0; } draw(t); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, 1920, 720); A.menu(menuSpec, dt); return; }
      if (state === 'play') {
        if (A.any(P.START) >= 0) { state = 'menu'; flags = null; A.resetMenu(); return; }
        timeT += dt;
        if (popup) popupInput();
        else {
          const dx = A.anyDx(), dy = A.anyDy(); if (dx) move(dx, 0); else if (dy) move(0, dy);
          if (A.any(P.A) >= 0) use(SPOTS[cur].id);
          if (A.any(P.Y) >= 0) { const k = !flags.boxOpen ? 0 : !flags.safe ? 1 : 2; say(T.hints[k], 4); hintN++; }
        }
      }
      if (msg && (msg.t -= dt) <= 0) msg = null;
      draw(t);
      if (state === 'end') { A.panel(T.free, [C.time + ': ' + Math.floor(timeT / 60) + ':' + String(Math.floor(timeT) % 60).padStart(2, '0'), T.hint + ': ' + hintN]); if (A.any(P.A) >= 0) newGame(); else if (A.any(P.B) >= 0) { state = 'menu'; flags = null; A.resetMenu(); } }
    }
  });
})();
