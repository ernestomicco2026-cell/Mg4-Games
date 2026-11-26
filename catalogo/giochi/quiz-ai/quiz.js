/* Quiz AI - MG4 Games. Domande create dall'AI (Workers AI), da 1 a 4 giocatori col pad. */
(function () {
  'use strict';
  var P = MG4Pad, L = MG4AI.lang;
  var T = {
    it: { cat: 'Categoria', diff: 'Difficoltà', num: 'Domande', img: 'Round con immagine', start: 'Inizia', yes: 'Sì', no: 'No',
          hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire', loading: 'L\'AI sta preparando le domande…',
          loadingImg: 'L\'AI sta disegnando…', q: 'Domanda', of: 'di', imgq: 'Cosa c\'è nell\'immagine?', player: 'Giocatore',
          end: 'Classifica', again: 'A: nuova partita · tieni premuto B per uscire', retry: 'A: riprova · B: menu',
          next: 'A: avanti', time: 's', demo: 'modalità prova (fuori dall\'app)', press: 'Premete A, B, X o Y per rispondere',
          cats: { generale: 'Cultura generale', geografia: 'Geografia', storia: 'Storia', scienza: 'Scienza', sport: 'Sport',
                  cinema: 'Cinema', musica: 'Musica', auto: 'Auto e motori', animali: 'Animali', cibo: 'Cibo' },
          diffs: { facile: 'Facile', media: 'Media', difficile: 'Difficile' } },
    en: { cat: 'Category', diff: 'Difficulty', num: 'Questions', img: 'Picture round', start: 'Start', yes: 'Yes', no: 'No',
          hint: 'D-pad: choose · A: start · hold B to exit', loading: 'The AI is writing the questions…',
          loadingImg: 'The AI is drawing…', q: 'Question', of: 'of', imgq: 'What is in the picture?', player: 'Player',
          end: 'Ranking', again: 'A: new game · hold B to exit', retry: 'A: retry · B: menu',
          next: 'A: next', time: 's', demo: 'test mode (outside the app)', press: 'Press A, B, X or Y to answer',
          cats: { generale: 'General knowledge', geografia: 'Geography', storia: 'History', scienza: 'Science', sport: 'Sport',
                  cinema: 'Movies', musica: 'Music', auto: 'Cars', animali: 'Animals', cibo: 'Food' },
          diffs: { facile: 'Easy', media: 'Medium', difficile: 'Hard' } }
  }[L];

  // soggetti per il round con immagine: [inglese per l'AI, italiano, inglese]
  var SOGG = [['a lighthouse on a cliff', 'Faro', 'Lighthouse'], ['a hot air balloon', 'Mongolfiera', 'Hot air balloon'],
    ['a penguin', 'Pinguino', 'Penguin'], ['a volcano', 'Vulcano', 'Volcano'], ['a windmill', 'Mulino a vento', 'Windmill'],
    ['a submarine', 'Sottomarino', 'Submarine'], ['a giraffe', 'Giraffa', 'Giraffe'], ['a castle', 'Castello', 'Castle'],
    ['a guitar', 'Chitarra', 'Guitar'], ['a pizza', 'Pizza', 'Pizza'], ['a rocket', 'Razzo', 'Rocket'], ['an octopus', 'Polpo', 'Octopus'],
    ['a snowman', 'Pupazzo di neve', 'Snowman'], ['a tractor', 'Trattore', 'Tractor'], ['a parrot', 'Pappagallo', 'Parrot'],
    ['a cactus', 'Cactus', 'Cactus'], ['a lion', 'Leone', 'Lion'], ['an umbrella', 'Ombrello', 'Umbrella'], ['a robot', 'Robot', 'Robot'],
    ['a sailboat', 'Barca a vela', 'Sailboat'], ['a dragonfly', 'Libellula', 'Dragonfly'], ['a bicycle', 'Bicicletta', 'Bicycle'],
    ['a teapot', 'Teiera', 'Teapot'], ['a pyramid', 'Piramide', 'Pyramid'], ['a koala', 'Koala', 'Koala'], ['a helicopter', 'Elicottero', 'Helicopter'],
    ['a strawberry', 'Fragola', 'Strawberry'], ['a whale', 'Balena', 'Whale'], ['a cupcake', 'Dolcetto', 'Cupcake'], ['a mushroom', 'Fungo', 'Mushroom'],
    ['an electric car charging', 'Auto in ricarica', 'Charging car'], ['a waterfall', 'Cascata', 'Waterfall']];

  var CATS = ['generale', 'geografia', 'storia', 'scienza', 'sport', 'cinema', 'musica', 'auto', 'animali', 'cibo'];
  var DIFFS = ['facile', 'media', 'difficile'];
  var COL = ['#ffb547', '#4ea2ff', '#5fd068', '#ff6ad5'];
  var KEYS = [P.A, P.B, P.X, P.Y], KN = ['A', 'B', 'X', 'Y'];
  var TEMPO = 15;

  var main = document.getElementById('main'), foot = document.getElementById('players'), meta = document.getElementById('meta');
  var opt = { cat: 0, diff: 1, num: 0, img: 1 }, row = 0;
  var state = 'menu', players = [], qs = [], qi = 0, total = 5, pending = null, imgRound = null, err = '';
  var cur = null, t0 = 0, answers = [], holdB = 0, revealAt = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function playersBar() {
    var h = '';
    players.forEach(function (p, i) {
      var done = state === 'question' && answers[i] !== undefined;
      h += '<div class="pl"><span class="dot" style="background:' + COL[i] + '">' + (i + 1) + '</span><span>' + esc(p.name) + '</span>' +
        (state === 'question' ? '<span class="ok' + (done ? ' on' : '') + '"></span>' : '') + '<b>' + p.score + '</b></div>';
    });
    foot.innerHTML = h;
  }

  // ---------------------------------------------------------------- menu
  function drawMenu() {
    var rows = [[T.cat, T.cats[CATS[opt.cat]]], [T.diff, T.diffs[DIFFS[opt.diff]]], [T.num, [5, 10][opt.num]], [T.img, opt.img ? T.yes : T.no]];
    var h = '<div class="menu">';
    rows.forEach(function (r, i) { h += '<div class="row' + (row === i ? ' sel' : '') + '">' + r[0] + '<span class="v">' + esc(r[1]) + '</span></div>'; });
    h += '<div class="row' + (row === 4 ? ' sel' : '') + '"><b>' + T.start + '</b></div></div><div class="hint">' + T.hint + '</div>';
    main.innerHTML = h;
    meta.textContent = MG4AI.online ? '' : T.demo;
    players = []; for (var i = 0; i < Math.min(4, Math.max(1, P.count())); i++) players.push({ name: P.name(i) || (T.player + ' ' + (i + 1)), score: 0 });
    playersBar();
  }

  function menuInput() {
    var n = P.count() || 1, ch = false;
    for (var i = 0; i < n; i++) {
      if (P.hit(i, P.UP)) { row = (row + 4) % 5; ch = true; }
      if (P.hit(i, P.DOWN)) { row = (row + 1) % 5; ch = true; }
      var d = P.hit(i, P.RIGHT) ? 1 : P.hit(i, P.LEFT) ? -1 : 0;
      if (d) {
        if (row === 0) opt.cat = (opt.cat + d + CATS.length) % CATS.length;
        if (row === 1) opt.diff = (opt.diff + d + 3) % 3;
        if (row === 2) opt.num = 1 - opt.num;
        if (row === 3) opt.img = 1 - opt.img;
        ch = true;
      }
      if (P.hit(i, P.A)) { start(); return; }
    }
    if (ch || P.count() !== players.length) drawMenu();
  }

  // ---------------------------------------------------------------- partita
  function fetchSet() {
    return MG4AI.ask('/ai/quiz', { lang: L, categoria: CATS[opt.cat], difficolta: DIFFS[opt.diff] });
  }

  function start() {
    total = [5, 10][opt.num]; qs = []; qi = 0; imgRound = null;
    players.forEach(function (p) { p.score = 0; });
    state = 'loading'; drawLoading(T.loading);
    pending = fetchSet();
    if (opt.img) prepareImage();
    pending.then(function (r) {
      if (state !== 'loading') return;
      if (!r.ok) return fail(r.errore);
      qs = qs.concat(r.dati.domande);
      if (total > 5) pending = fetchSet();
      ask();
    });
  }

  function prepareImage() {
    var pick = shuffle(SOGG.slice()).slice(0, 4);
    imgRound = { soggetti: pick, giusta: 0, img: null, stato: 'attesa' };
    MG4AI.ask('/ai/immagine', { descrizione: pick[0][0], stile: 'quiz' }).then(function (r) {
      if (!imgRound) return;
      if (r.ok && r.dati.img) { imgRound.img = r.dati.img; imgRound.stato = 'pronta'; } else imgRound.stato = 'errore';
    });
  }

  function drawLoading(msg) {
    main.innerHTML = '<div class="center" style="display:flex;flex-direction:column"><div class="spin"></div><div class="big">' + esc(msg) + '</div></div>';
    playersBar();
  }

  function fail(code) {
    state = 'error'; err = MG4AI.message(code);
    main.innerHTML = '<div class="center" style="display:flex;flex-direction:column"><div class="big">' + esc(err) + '</div><div class="hint">' + T.retry + '</div></div>';
  }

  function ask() {
    if (qi >= total) {
      if (imgRound && imgRound.stato !== 'errore') return askImage();
      return end();
    }
    if (qi >= qs.length) {
      state = 'loading'; drawLoading(T.loading);
      pending.then(function (r) { if (state !== 'loading') return; if (!r.ok) return fail(r.errore); qs = qs.concat(r.dati.domande); ask(); });
      return;
    }
    var q = qs[qi];
    cur = { d: q.d, r: q.r, giusta: q.giusta, label: T.q + ' ' + (qi + 1) + ' ' + T.of + ' ' + total, img: null };
    begin();
  }

  function askImage() {
    if (imgRound.stato === 'attesa') {
      state = 'loading'; drawLoading(T.loadingImg);
      var w = setInterval(function () { if (imgRound.stato !== 'attesa') { clearInterval(w); imgRound.stato === 'pronta' ? askImage() : end(); } }, 300);
      return;
    }
    var nomi = imgRound.soggetti.map(function (s) { return L === 'it' ? s[1] : s[2]; });
    var giusto = nomi[0], mix = shuffle(nomi.slice());
    cur = { d: T.imgq, r: mix, giusta: mix.indexOf(giusto), label: T.img, img: imgRound.img };
    imgRound = null;
    begin();
  }

  function begin() {
    answers = []; t0 = performance.now(); state = 'question'; drawQuestion(false);
  }

  function drawQuestion(reveal) {
    var grid = '<div class="grid">';
    cur.r.forEach(function (a, i) {
      var cls = reveal ? (i === cur.giusta ? ' good' : ' bad') : '';
      var who = '';
      if (reveal) players.forEach(function (p, j) { if (answers[j] && answers[j].a === i) who += '<span class="dot" style="background:' + COL[j] + '">' + (j + 1) + '</span>'; });
      grid += '<div class="ans' + cls + '"><span class="k k' + KN[i] + '">' + KN[i] + '</span><span>' + esc(a) + '</span><span class="who">' + who + '</span></div>';
    });
    grid += '</div>';
    var body = cur.img ? '<div class="imgq"><img src="' + cur.img + '">' + grid + '</div>' : grid;
    main.innerHTML = '<div class="hint" style="margin:0 0 8px">' + esc(cur.label) + (reveal ? '' : ' · ' + T.press) + '</div>' +
      '<p class="q">' + esc(cur.d) + '</p>' + body + (reveal ? '<div class="hint">' + T.next + '</div>' : '<div class="bar"><i id="bar"></i></div>');
    playersBar();
  }

  function questionInput() {
    var left = TEMPO - (performance.now() - t0) / 1000;
    var bar = document.getElementById('bar');
    if (bar) bar.style.width = Math.max(0, left / TEMPO * 100) + '%';
    for (var i = 0; i < players.length; i++) {
      if (answers[i] !== undefined) continue;
      for (var k = 0; k < 4; k++) if (P.hit(i, KEYS[k])) {
        answers[i] = { a: k, t: left };
        playersBar();
        break;
      }
    }
    var all = players.every(function (p, i) { return answers[i] !== undefined; });
    if (left <= 0 || all) reveal();
  }

  function reveal() {
    players.forEach(function (p, i) {
      var a = answers[i];
      if (a && a.a === cur.giusta) p.score += 100 + Math.round(Math.max(0, a.t) / TEMPO * 50);
    });
    state = 'reveal'; revealAt = performance.now();
    drawQuestion(true);
  }

  function revealInput() {
    var waited = performance.now() - revealAt;
    if ((waited > 900 && P.anyHit(P.A) >= 0) || waited > 6000) { qi++; ask(); }
  }

  function end() {
    state = 'end';
    var r = players.map(function (p, i) { return { p: p, i: i }; }).sort(function (a, b) { return b.p.score - a.p.score; });
    var h = '<div class="center" style="display:flex;flex-direction:column;align-items:center"><div class="big">' + T.end + '</div><div class="rank">';
    r.forEach(function (x, n) { h += '<div><span style="color:' + COL[x.i] + '">' + (n + 1) + '. ' + esc(x.p.name) + '</span><b>' + x.p.score + '</b></div>'; });
    main.innerHTML = h + '</div><div class="hint">' + T.again + '</div></div>';
    playersBar();
    MG4Host_log('partita finita, ' + players.length + ' giocatori, ' + total + ' domande');
  }

  function MG4Host_log(m) { try { if (window.MG4Host && MG4Host.log) MG4Host.log(m); } catch (e) {} }

  // ---------------------------------------------------------------- ciclo
  function frame() {
    P.poll();
    // tieni premuto B (nel menu, in classifica o su un errore) per uscire
    var b = false; for (var i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
    if (b && (state === 'menu' || state === 'end')) { holdB += 1 / 60; if (holdB > 2) P.exit(); } else holdB = 0;

    if (state === 'menu') menuInput();
    else if (state === 'question') questionInput();
    else if (state === 'reveal') revealInput();
    else if (state === 'end') { if (P.anyHit(P.A) >= 0) { state = 'menu'; drawMenu(); } }
    else if (state === 'error') {
      if (P.anyHit(P.A) >= 0) start();
      else if (P.anyHit(P.B) >= 0) { state = 'menu'; drawMenu(); }
    }
    requestAnimationFrame(frame);
  }

  P.poll();
  drawMenu();
  requestAnimationFrame(frame);
})();
