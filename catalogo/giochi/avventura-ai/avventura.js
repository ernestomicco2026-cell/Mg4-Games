/* Avventura illustrata - MG4 Games. Storia a bivi scritta e disegnata dall'AI, si sceglie col pad. */
(function () {
  'use strict';
  var P = MG4Pad, L = MG4AI.lang;
  var T = {
    it: { title: 'Avventura illustrata', choose: 'Scegli il tipo di avventura', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
          writing: 'L\'AI sta scrivendo…', drawing: 'L\'AI sta disegnando la scena…', vote: 'Votate con A, B o X', one: 'Scegli con A, B o X',
          end: 'Fine', again: 'A: nuova avventura · tieni premuto B per uscire', retry: 'A: riprova · B: menu', demo: 'modalità prova (fuori dall\'app)',
          step: 'Capitolo', generi: ['Fantasy: draghi e castelli', 'Spazio: astronavi e pianeti', 'Giallo: un mistero da risolvere',
          'Pirati: isole e tesori', 'Giungla: esploratori e rovine'] },
    en: { title: 'Illustrated adventure', choose: 'Choose your adventure', hint: 'D-pad: choose · A: start · hold B to exit',
          writing: 'The AI is writing…', drawing: 'The AI is drawing the scene…', vote: 'Vote with A, B or X', one: 'Choose with A, B or X',
          end: 'The end', again: 'A: new adventure · hold B to exit', retry: 'A: retry · B: menu', demo: 'test mode (outside the app)',
          step: 'Chapter', generi: ['Fantasy: dragons and castles', 'Space: starships and planets', 'Mystery: a case to solve',
          'Pirates: islands and treasure', 'Jungle: explorers and ruins'] },
    es: { title: 'Aventura ilustrada', choose: 'Elige el tipo de aventura', hint: 'Cruceta: elegir · A: empezar · mantén B para salir',
          writing: 'La IA está escribiendo…', drawing: 'La IA está dibujando la escena…', vote: 'Votad con A, B o X', one: 'Elige con A, B o X',
          end: 'Fin', again: 'A: nueva aventura · mantén B para salir', retry: 'A: reintentar · B: menú', demo: 'modo de prueba (fuera de la app)',
          step: 'Capítulo', generi: ['Fantasía: dragones y castillos', 'Espacio: naves y planetas', 'Misterio: un caso por resolver',
          'Piratas: islas y tesoros', 'Selva: exploradores y ruinas'] },
    de: { title: 'Illustriertes Abenteuer', choose: 'Wähle die Art des Abenteuers', hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden',
          writing: 'Die KI schreibt…', drawing: 'Die KI zeichnet die Szene…', vote: 'Stimmt mit A, B oder X ab', one: 'Wähle mit A, B oder X',
          end: 'Ende', again: 'A: neues Abenteuer · B halten zum Beenden', retry: 'A: nochmal · B: Menü', demo: 'Testmodus (außerhalb der App)',
          step: 'Kapitel', generi: ['Fantasy: Drachen und Burgen', 'Weltraum: Raumschiffe und Planeten', 'Krimi: ein Rätsel zu lösen',
          'Piraten: Inseln und Schätze', 'Dschungel: Forscher und Ruinen'] },
    fr: { title: 'Aventure illustrée', choose: 'Choisissez le type d\'aventure', hint: 'Croix : choisir · A : commencer · maintenez B pour quitter',
          writing: 'L\'IA écrit…', drawing: 'L\'IA dessine la scène…', vote: 'Votez avec A, B ou X', one: 'Choisissez avec A, B ou X',
          end: 'Fin', again: 'A : nouvelle aventure · maintenez B pour quitter', retry: 'A : réessayer · B : menu', demo: 'mode essai (hors de l\'app)',
          step: 'Chapitre', generi: ['Fantasy : dragons et châteaux', 'Espace : vaisseaux et planètes', 'Policier : un mystère à résoudre',
          'Pirates : îles et trésors', 'Jungle : explorateurs et ruines'] },
    pl: { title: 'Ilustrowana przygoda', choose: 'Wybierz rodzaj przygody', hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść',
          writing: 'AI pisze…', drawing: 'AI rysuje scenę…', vote: 'Głosujcie A, B lub X', one: 'Wybierz A, B lub X',
          end: 'Koniec', again: 'A: nowa przygoda · przytrzymaj B, aby wyjść', retry: 'A: ponów · B: menu', demo: 'tryb próbny (poza aplikacją)',
          step: 'Rozdział', generi: ['Fantasy: smoki i zamki', 'Kosmos: statki i planety', 'Kryminał: zagadka do rozwiązania',
          'Piraci: wyspy i skarby', 'Dżungla: odkrywcy i ruiny'] },
    tr: { title: 'Resimli macera', choose: 'Macera türünü seç', hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut',
          writing: 'YZ yazıyor…', drawing: 'YZ sahneyi çiziyor…', vote: 'A, B veya X ile oy verin', one: 'A, B veya X ile seç',
          end: 'Son', again: 'A: yeni macera · çıkmak için B\'yi basılı tut', retry: 'A: tekrar dene · B: menü', demo: 'deneme modu (uygulama dışında)',
          step: 'Bölüm', generi: ['Fantastik: ejderhalar ve şatolar', 'Uzay: gemiler ve gezegenler', 'Polisiye: çözülecek bir gizem',
          'Korsanlar: adalar ve hazineler', 'Orman: kâşifler ve harabeler'] },
    pt: { title: 'Aventura ilustrada', choose: 'Escolhe o tipo de aventura', hint: 'Cruzeta: escolher · A: começar · mantém B para sair',
          writing: 'A IA está a escrever…', drawing: 'A IA está a desenhar a cena…', vote: 'Votem com A, B ou X', one: 'Escolhe com A, B ou X',
          end: 'Fim', again: 'A: nova aventura · mantém B para sair', retry: 'A: tentar de novo · B: menu', demo: 'modo de teste (fora da app)',
          step: 'Capítulo', generi: ['Fantasia: dragões e castelos', 'Espaço: naves e planetas', 'Policial: um mistério para resolver',
          'Piratas: ilhas e tesouros', 'Selva: exploradores e ruínas'] }
  };
  if (!T[L]) L = 'en';
  T = T[L];
  var GEN = ['fantasy', 'spazio', 'giallo', 'pirati', 'giungla'];
  var COL = ['#ffb547', '#4ea2ff', '#5fd068', '#ff6ad5'];
  var KEYS = [P.A, P.B, P.X], KN = ['A', 'B', 'X'];
  var $ = function (id) { return document.getElementById(id); };
  var state = 'menu', sel = 0, passi = [], cur = null, votes = [], firstVote = 0, holdB = 0, imgN = 0, lastImgStep = -9, chosen = -1;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function players() { return Math.max(1, Math.min(4, P.count())); }

  function setPic(src) {
    var a = $('i1'), b = $('i2');
    var show = a.classList.contains('on') ? b : a, hide = show === a ? b : a;
    show.onload = function () { show.classList.add('on'); hide.classList.remove('on'); $('ph').textContent = ''; };
    show.src = src;
  }

  function menu() {
    state = 'menu';
    $('title').textContent = T.title + (MG4AI.online ? '' : ' · ' + T.demo);
    var h = '<div class="hint" style="margin-bottom:14px">' + T.choose + '</div><div class="menu">';
    GEN.forEach(function (g, i) { h += '<div class="row' + (i === sel ? ' sel' : '') + '">' + T.generi[i] + '</div>'; });
    $('text').innerHTML = h + '</div>';
    $('choices').innerHTML = ''; $('hint').textContent = T.hint;
  }

  function start() {
    passi = []; imgN = 0; lastImgStep = -9;
    $('i1').classList.remove('on'); $('i2').classList.remove('on');
    next();
  }

  function next() {
    state = 'loading';
    $('text').innerHTML = '<div class="center"><div class="spin"></div><p class="hint">' + T.writing + '</p></div>';
    $('choices').innerHTML = ''; $('hint').textContent = '';
    MG4AI.ask('/ai/storia', { lang: L, genere: GEN[sel], passi: passi }).then(function (r) {
      if (state !== 'loading') return;
      if (!r.ok) return fail(r.errore);
      cur = r.dati;
      show();
      // disegni solo all'inizio, a metà e alla fine: la quota gratuita è piccola
      var n = passi.length;
      if (n === 0 || cur.fine || (n >= 4 && lastImgStep < 1)) {
        lastImgStep = n; imgN++;
        $('ph').textContent = T.drawing;
        MG4AI.ask('/ai/immagine', { descrizione: cur.immagine }).then(function (ri) {
          if (ri.ok && ri.dati.img) setPic(ri.dati.img); else $('ph').textContent = '';
        });
      }
    });
  }

  function show() {
    state = cur.fine ? 'end' : 'choose';
    votes = []; firstVote = 0; chosen = -1;
    $('title').textContent = T.generi[sel].split(':')[0].trim() + ' · ' + (cur.fine ? T.end : T.step + ' ' + (passi.length + 1));
    $('text').textContent = cur.testo;
    drawChoices();
    $('hint').textContent = cur.fine ? T.again : (players() > 1 ? T.vote : T.one);
  }

  function drawChoices() {
    if (cur.fine) { $('choices').innerHTML = ''; return; }
    var h = '';
    cur.scelte.forEach(function (c, i) {
      var v = '';
      votes.forEach(function (x, j) { if (x === i) v += '<span class="dot" style="background:' + COL[j] + '">' + (j + 1) + '</span>'; });
      h += '<div class="ch' + (chosen === i ? ' win' : '') + '"><span class="k k' + KN[i] + '">' + KN[i] + '</span><span>' + esc(c) + '</span><span class="votes">' + v + '</span></div>';
    });
    $('choices').innerHTML = h;
  }

  function chooseInput() {
    var n = players(), ch = false;
    for (var i = 0; i < n; i++) for (var k = 0; k < 3; k++) if (P.hit(i, KEYS[k]) && votes[i] !== k) {
      votes[i] = k; ch = true; if (!firstVote) firstVote = performance.now();
    }
    if (ch) drawChoices();
    var count = 0; for (var j = 0; j < n; j++) if (votes[j] !== undefined) count++;
    if (count === n || (firstVote && performance.now() - firstVote > 12000)) decide();
  }

  function decide() {
    var t = [0, 0, 0]; votes.forEach(function (v) { if (v !== undefined) t[v]++; });
    var max = Math.max.apply(null, t), best = [];
    t.forEach(function (x, i) { if (x === max) best.push(i); });
    chosen = best[Math.floor(Math.random() * best.length)];
    state = 'chosen'; drawChoices();
    setTimeout(function () {
      passi.push({ testo: cur.testo, scelta: cur.scelte[chosen] });
      next();
    }, 900);
  }

  function fail(code) {
    state = 'error';
    $('text').innerHTML = '<div class="center"><p style="font-size:30px">' + esc(MG4AI.message(code)) + '</p></div>';
    $('choices').innerHTML = ''; $('hint').textContent = T.retry;
  }

  function frame() {
    P.poll();
    var b = false; for (var i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
    if (b && (state === 'menu' || state === 'end')) { holdB += 1 / 60; if (holdB > 2) P.exit(); } else holdB = 0;
    if (state === 'menu') {
      for (var j = 0; j < Math.max(1, P.count()); j++) {
        if (P.hit(j, P.UP)) { sel = (sel + GEN.length - 1) % GEN.length; menu(); }
        if (P.hit(j, P.DOWN)) { sel = (sel + 1) % GEN.length; menu(); }
        if (P.hit(j, P.A)) { start(); break; }
      }
    } else if (state === 'choose') chooseInput();
    else if (state === 'end') { if (P.anyHit(P.A) >= 0) menu(); }
    else if (state === 'error') {
      if (P.anyHit(P.A) >= 0) next();
      else if (P.anyHit(P.B) >= 0) menu();
    }
    requestAnimationFrame(frame);
  }

  P.poll(); menu(); requestAnimationFrame(frame);
})();
