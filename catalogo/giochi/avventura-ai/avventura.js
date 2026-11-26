/* Avventura illustrata - MG4 Games. Storia a bivi scritta e disegnata dall'AI, si sceglie col pad. */
(function () {
  'use strict';
  var P = MG4Pad, L = MG4AI.lang;
  var T = {
    it: { title: 'Avventura illustrata', choose: 'Scegli il tipo di avventura', hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire',
          writing: 'L\'AI sta scrivendo…', drawing: 'L\'AI sta disegnando la scena…', vote: 'Votate con A, B o X', one: 'Scegli con A, B o X',
          end: 'Fine', again: 'A: nuova avventura · tieni premuto B per uscire', retry: 'A: riprova · B: menu', demo: 'modalità prova (fuori dall\'app)',
          step: 'Capitolo', generi: { fantasy: 'Fantasy: draghi e castelli', spazio: 'Spazio: astronavi e pianeti', giallo: 'Giallo: un mistero da risolvere',
          pirati: 'Pirati: isole e tesori', giungla: 'Giungla: esploratori e rovine' } },
    en: { title: 'Illustrated adventure', choose: 'Choose your adventure', hint: 'D-pad: choose · A: start · hold B to exit',
          writing: 'The AI is writing…', drawing: 'The AI is drawing the scene…', vote: 'Vote with A, B or X', one: 'Choose with A, B or X',
          end: 'The end', again: 'A: new adventure · hold B to exit', retry: 'A: retry · B: menu', demo: 'test mode (outside the app)',
          step: 'Chapter', generi: { fantasy: 'Fantasy: dragons and castles', spazio: 'Space: starships and planets', giallo: 'Mystery: a case to solve',
          pirati: 'Pirates: islands and treasure', giungla: 'Jungle: explorers and ruins' } }
  }[L];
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
    GEN.forEach(function (g, i) { h += '<div class="row' + (i === sel ? ' sel' : '') + '">' + T.generi[g] + '</div>'; });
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
    $('title').textContent = T.generi[GEN[sel]].split(':')[0] + ' · ' + (cur.fine ? T.end : T.step + ' ' + (passi.length + 1));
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
