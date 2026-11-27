/* Quiz AI - MG4 Games. Domande create dall'AI (Workers AI), da 1 a 4 giocatori col pad. */
(function () {
  'use strict';
  var P = MG4Pad, L = MG4AI.lang;
  var LINGUE = ['it', 'en', 'es', 'de', 'fr', 'pl', 'tr', 'pt'];
  var T = {
    it: { title: 'Quiz <span>AI</span>', cat: 'Categoria', diff: 'Difficoltà', num: 'Domande', img: 'Round con immagine', start: 'Inizia', yes: 'Sì', no: 'No',
          hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire', loading: 'L\'AI sta preparando le domande…',
          loadingImg: 'L\'AI sta disegnando…', q: 'Domanda', of: 'di', imgq: 'Cosa c\'è nell\'immagine?', player: 'Giocatore',
          end: 'Classifica', again: 'A: nuova partita · tieni premuto B per uscire', retry: 'A: riprova · B: menu',
          next: 'A: avanti', demo: 'modalità prova (fuori dall\'app)', press: 'Premete A, B, X o Y per rispondere',
          cats: ['Cultura generale', 'Geografia', 'Storia', 'Scienza', 'Sport', 'Cinema', 'Musica', 'Auto e motori', 'Animali', 'Cibo'],
          diffs: ['Facile', 'Media', 'Difficile'] },
    en: { title: '<span>AI</span> Quiz', cat: 'Category', diff: 'Difficulty', num: 'Questions', img: 'Picture round', start: 'Start', yes: 'Yes', no: 'No',
          hint: 'D-pad: choose · A: start · hold B to exit', loading: 'The AI is writing the questions…',
          loadingImg: 'The AI is drawing…', q: 'Question', of: 'of', imgq: 'What is in the picture?', player: 'Player',
          end: 'Ranking', again: 'A: new game · hold B to exit', retry: 'A: retry · B: menu',
          next: 'A: next', demo: 'test mode (outside the app)', press: 'Press A, B, X or Y to answer',
          cats: ['General knowledge', 'Geography', 'History', 'Science', 'Sport', 'Movies', 'Music', 'Cars', 'Animals', 'Food'],
          diffs: ['Easy', 'Medium', 'Hard'] },
    es: { title: 'Quiz <span>IA</span>', cat: 'Categoría', diff: 'Dificultad', num: 'Preguntas', img: 'Ronda con imagen', start: 'Empezar', yes: 'Sí', no: 'No',
          hint: 'Cruceta: elegir · A: empezar · mantén B para salir', loading: 'La IA está preparando las preguntas…',
          loadingImg: 'La IA está dibujando…', q: 'Pregunta', of: 'de', imgq: '¿Qué hay en la imagen?', player: 'Jugador',
          end: 'Clasificación', again: 'A: nueva partida · mantén B para salir', retry: 'A: reintentar · B: menú',
          next: 'A: siguiente', demo: 'modo de prueba (fuera de la app)', press: 'Pulsad A, B, X o Y para responder',
          cats: ['Cultura general', 'Geografía', 'Historia', 'Ciencia', 'Deporte', 'Cine', 'Música', 'Coches y motores', 'Animales', 'Comida'],
          diffs: ['Fácil', 'Media', 'Difícil'] },
    de: { title: '<span>KI</span>-Quiz', cat: 'Kategorie', diff: 'Schwierigkeit', num: 'Fragen', img: 'Bilderrunde', start: 'Start', yes: 'Ja', no: 'Nein',
          hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden', loading: 'Die KI bereitet die Fragen vor…',
          loadingImg: 'Die KI zeichnet…', q: 'Frage', of: 'von', imgq: 'Was ist auf dem Bild?', player: 'Spieler',
          end: 'Rangliste', again: 'A: neues Spiel · B halten zum Beenden', retry: 'A: nochmal · B: Menü',
          next: 'A: weiter', demo: 'Testmodus (außerhalb der App)', press: 'Drückt A, B, X oder Y zum Antworten',
          cats: ['Allgemeinwissen', 'Geografie', 'Geschichte', 'Wissenschaft', 'Sport', 'Kino', 'Musik', 'Autos und Motoren', 'Tiere', 'Essen'],
          diffs: ['Leicht', 'Mittel', 'Schwer'] },
    fr: { title: 'Quiz <span>IA</span>', cat: 'Catégorie', diff: 'Difficulté', num: 'Questions', img: 'Manche en image', start: 'Commencer', yes: 'Oui', no: 'Non',
          hint: 'Croix : choisir · A : commencer · maintenez B pour quitter', loading: 'L\'IA prépare les questions…',
          loadingImg: 'L\'IA dessine…', q: 'Question', of: 'sur', imgq: 'Qu\'y a-t-il sur l\'image ?', player: 'Joueur',
          end: 'Classement', again: 'A : nouvelle partie · maintenez B pour quitter', retry: 'A : réessayer · B : menu',
          next: 'A : suivant', demo: 'mode essai (hors de l\'app)', press: 'Appuyez sur A, B, X ou Y pour répondre',
          cats: ['Culture générale', 'Géographie', 'Histoire', 'Sciences', 'Sport', 'Cinéma', 'Musique', 'Autos et moteurs', 'Animaux', 'Cuisine'],
          diffs: ['Facile', 'Moyen', 'Difficile'] },
    pl: { title: 'Quiz <span>AI</span>', cat: 'Kategoria', diff: 'Trudność', num: 'Pytania', img: 'Runda z obrazkiem', start: 'Start', yes: 'Tak', no: 'Nie',
          hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść', loading: 'AI przygotowuje pytania…',
          loadingImg: 'AI rysuje…', q: 'Pytanie', of: 'z', imgq: 'Co jest na obrazku?', player: 'Gracz',
          end: 'Ranking', again: 'A: nowa gra · przytrzymaj B, aby wyjść', retry: 'A: ponów · B: menu',
          next: 'A: dalej', demo: 'tryb próbny (poza aplikacją)', press: 'Naciśnijcie A, B, X lub Y, aby odpowiedzieć',
          cats: ['Wiedza ogólna', 'Geografia', 'Historia', 'Nauka', 'Sport', 'Kino', 'Muzyka', 'Samochody', 'Zwierzęta', 'Jedzenie'],
          diffs: ['Łatwy', 'Średni', 'Trudny'] },
    tr: { title: '<span>YZ</span> Bilgi Yarışması', cat: 'Kategori', diff: 'Zorluk', num: 'Sorular', img: 'Resimli tur', start: 'Başla', yes: 'Evet', no: 'Hayır',
          hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut', loading: 'YZ soruları hazırlıyor…',
          loadingImg: 'YZ çiziyor…', q: 'Soru', of: '/', imgq: 'Resimde ne var?', player: 'Oyuncu',
          end: 'Sıralama', again: 'A: yeni oyun · çıkmak için B\'yi basılı tut', retry: 'A: tekrar dene · B: menü',
          next: 'A: ileri', demo: 'deneme modu (uygulama dışında)', press: 'Yanıtlamak için A, B, X veya Y\'ye basın',
          cats: ['Genel kültür', 'Coğrafya', 'Tarih', 'Bilim', 'Spor', 'Sinema', 'Müzik', 'Arabalar', 'Hayvanlar', 'Yemek'],
          diffs: ['Kolay', 'Orta', 'Zor'] },
    pt: { title: 'Quiz <span>IA</span>', cat: 'Categoria', diff: 'Dificuldade', num: 'Perguntas', img: 'Ronda com imagem', start: 'Começar', yes: 'Sim', no: 'Não',
          hint: 'Cruzeta: escolher · A: começar · mantém B para sair', loading: 'A IA está a preparar as perguntas…',
          loadingImg: 'A IA está a desenhar…', q: 'Pergunta', of: 'de', imgq: 'O que há na imagem?', player: 'Jogador',
          end: 'Classificação', again: 'A: novo jogo · mantém B para sair', retry: 'A: tentar de novo · B: menu',
          next: 'A: seguinte', demo: 'modo de teste (fora da app)', press: 'Carreguem em A, B, X ou Y para responder',
          cats: ['Cultura geral', 'Geografia', 'História', 'Ciência', 'Desporto', 'Cinema', 'Música', 'Carros e motores', 'Animais', 'Comida'],
          diffs: ['Fácil', 'Média', 'Difícil'] }
  };
  if (!T[L]) L = 'en';
  T = T[L];
  document.getElementById('qt').innerHTML = T.title;

  // soggetti per il round con immagine: [inglese per l'AI, nomi in it, en, es, de, fr, pl, tr, pt]
  var SOGG = [
    ['a lighthouse on a cliff', 'Faro', 'Lighthouse', 'Faro', 'Leuchtturm', 'Phare', 'Latarnia morska', 'Deniz feneri', 'Farol'],
    ['a hot air balloon', 'Mongolfiera', 'Hot air balloon', 'Globo aerostático', 'Heißluftballon', 'Montgolfière', 'Balon', 'Sıcak hava balonu', 'Balão de ar quente'],
    ['a penguin', 'Pinguino', 'Penguin', 'Pingüino', 'Pinguin', 'Manchot', 'Pingwin', 'Penguen', 'Pinguim'],
    ['a volcano', 'Vulcano', 'Volcano', 'Volcán', 'Vulkan', 'Volcan', 'Wulkan', 'Yanardağ', 'Vulcão'],
    ['a windmill', 'Mulino a vento', 'Windmill', 'Molino de viento', 'Windmühle', 'Moulin à vent', 'Wiatrak', 'Yel değirmeni', 'Moinho de vento'],
    ['a submarine', 'Sottomarino', 'Submarine', 'Submarino', 'U-Boot', 'Sous-marin', 'Łódź podwodna', 'Denizaltı', 'Submarino'],
    ['a giraffe', 'Giraffa', 'Giraffe', 'Jirafa', 'Giraffe', 'Girafe', 'Żyrafa', 'Zürafa', 'Girafa'],
    ['a castle', 'Castello', 'Castle', 'Castillo', 'Burg', 'Château', 'Zamek', 'Şato', 'Castelo'],
    ['a guitar', 'Chitarra', 'Guitar', 'Guitarra', 'Gitarre', 'Guitare', 'Gitara', 'Gitar', 'Guitarra'],
    ['a pizza', 'Pizza', 'Pizza', 'Pizza', 'Pizza', 'Pizza', 'Pizza', 'Pizza', 'Piza'],
    ['a rocket', 'Razzo', 'Rocket', 'Cohete', 'Rakete', 'Fusée', 'Rakieta', 'Roket', 'Foguetão'],
    ['an octopus', 'Polpo', 'Octopus', 'Pulpo', 'Krake', 'Pieuvre', 'Ośmiornica', 'Ahtapot', 'Polvo'],
    ['a snowman', 'Pupazzo di neve', 'Snowman', 'Muñeco de nieve', 'Schneemann', 'Bonhomme de neige', 'Bałwan', 'Kardan adam', 'Boneco de neve'],
    ['a tractor', 'Trattore', 'Tractor', 'Tractor', 'Traktor', 'Tracteur', 'Traktor', 'Traktör', 'Trator'],
    ['a parrot', 'Pappagallo', 'Parrot', 'Loro', 'Papagei', 'Perroquet', 'Papuga', 'Papağan', 'Papagaio'],
    ['a cactus', 'Cactus', 'Cactus', 'Cactus', 'Kaktus', 'Cactus', 'Kaktus', 'Kaktüs', 'Cato'],
    ['a lion', 'Leone', 'Lion', 'León', 'Löwe', 'Lion', 'Lew', 'Aslan', 'Leão'],
    ['an umbrella', 'Ombrello', 'Umbrella', 'Paraguas', 'Regenschirm', 'Parapluie', 'Parasol', 'Şemsiye', 'Guarda-chuva'],
    ['a robot', 'Robot', 'Robot', 'Robot', 'Roboter', 'Robot', 'Robot', 'Robot', 'Robô'],
    ['a sailboat', 'Barca a vela', 'Sailboat', 'Velero', 'Segelboot', 'Voilier', 'Żaglówka', 'Yelkenli', 'Veleiro'],
    ['a dragonfly', 'Libellula', 'Dragonfly', 'Libélula', 'Libelle', 'Libellule', 'Ważka', 'Yusufçuk', 'Libélula'],
    ['a bicycle', 'Bicicletta', 'Bicycle', 'Bicicleta', 'Fahrrad', 'Vélo', 'Rower', 'Bisiklet', 'Bicicleta'],
    ['a teapot', 'Teiera', 'Teapot', 'Tetera', 'Teekanne', 'Théière', 'Czajniczek', 'Demlik', 'Bule'],
    ['a pyramid', 'Piramide', 'Pyramid', 'Pirámide', 'Pyramide', 'Pyramide', 'Piramida', 'Piramit', 'Pirâmide'],
    ['a koala', 'Koala', 'Koala', 'Koala', 'Koala', 'Koala', 'Koala', 'Koala', 'Coala'],
    ['a helicopter', 'Elicottero', 'Helicopter', 'Helicóptero', 'Hubschrauber', 'Hélicoptère', 'Helikopter', 'Helikopter', 'Helicóptero'],
    ['a strawberry', 'Fragola', 'Strawberry', 'Fresa', 'Erdbeere', 'Fraise', 'Truskawka', 'Çilek', 'Morango'],
    ['a whale', 'Balena', 'Whale', 'Ballena', 'Wal', 'Baleine', 'Wieloryb', 'Balina', 'Baleia'],
    ['a cupcake', 'Dolcetto', 'Cupcake', 'Magdalena', 'Muffin', 'Cupcake', 'Babeczka', 'Kek', 'Queque'],
    ['a mushroom', 'Fungo', 'Mushroom', 'Seta', 'Pilz', 'Champignon', 'Grzyb', 'Mantar', 'Cogumelo'],
    ['an electric car charging', 'Auto in ricarica', 'Charging car', 'Coche cargando', 'Ladendes Auto', 'Voiture en recharge', 'Ładujący się samochód', 'Şarj olan araba', 'Carro a carregar'],
    ['a waterfall', 'Cascata', 'Waterfall', 'Cascada', 'Wasserfall', 'Cascade', 'Wodospad', 'Şelale', 'Cascata']];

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
    var rows = [[T.cat, T.cats[opt.cat]], [T.diff, T.diffs[opt.diff]], [T.num, [5, 10][opt.num]], [T.img, opt.img ? T.yes : T.no]];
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
    var nomi = imgRound.soggetti.map(function (s) { return s[1 + LINGUE.indexOf(L)]; });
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
