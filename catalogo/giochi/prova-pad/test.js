/* Prova pad - MG4 Games. Licenza MIT. ES5 per Android 9. */
(function () {
  'use strict';

  var T = MG4Lang.pick({
    it: { title: 'Prova pad', none: 'Nessun pad: collegane uno e premi un tasto', app: 'Pad letti dall\'app', browser: 'Pad letti dal browser', count: 'pad collegati: ',
          lx: 'Sin X ', ly: 'Sin Y ', rx: 'Des X ', ry: 'Des Y ', exitIn: 'Uscita tra %s s', hold: 'Tieni premuto B per 2 secondi per uscire' },
    en: { title: 'Pad test', none: 'No pads: connect one and press a button', app: 'Pads read by the app', browser: 'Pads read by the browser', count: 'pads connected: ',
          lx: 'Left X ', ly: 'Left Y ', rx: 'Right X ', ry: 'Right Y ', exitIn: 'Exiting in %s s', hold: 'Hold B for 2 seconds to exit' },
    es: { title: 'Prueba de mandos', none: 'Ningún mando: conecta uno y pulsa un botón', app: 'Mandos leídos por la app', browser: 'Mandos leídos por el navegador', count: 'mandos conectados: ',
          lx: 'Izq X ', ly: 'Izq Y ', rx: 'Der X ', ry: 'Der Y ', exitIn: 'Saliendo en %s s', hold: 'Mantén pulsado B 2 segundos para salir' },
    de: { title: 'Controller-Test', none: 'Kein Controller: einen verbinden und eine Taste drücken', app: 'Controller von der App gelesen', browser: 'Controller vom Browser gelesen', count: 'verbundene Controller: ',
          lx: 'Links X ', ly: 'Links Y ', rx: 'Rechts X ', ry: 'Rechts Y ', exitIn: 'Beenden in %s s', hold: 'B 2 Sekunden halten zum Beenden' },
    fr: { title: 'Test des manettes', none: 'Aucune manette : connectez-en une et appuyez sur une touche', app: 'Manettes lues par l\'appli', browser: 'Manettes lues par le navigateur', count: 'manettes connectées : ',
          lx: 'Gauche X ', ly: 'Gauche Y ', rx: 'Droite X ', ry: 'Droite Y ', exitIn: 'Sortie dans %s s', hold: 'Maintenez B 2 secondes pour quitter' },
    pl: { title: 'Test pada', none: 'Brak pada: podłącz go i naciśnij przycisk', app: 'Pady odczytane przez aplikację', browser: 'Pady odczytane przez przeglądarkę', count: 'podłączone pady: ',
          lx: 'Lewa X ', ly: 'Lewa Y ', rx: 'Prawa X ', ry: 'Prawa Y ', exitIn: 'Wyjście za %s s', hold: 'Przytrzymaj B przez 2 sekundy, aby wyjść' },
    tr: { title: 'Oyun kolu testi', none: 'Oyun kolu yok: birini bağla ve bir tuşa bas', app: 'Oyun kolları uygulama tarafından okunuyor', browser: 'Oyun kolları tarayıcı tarafından okunuyor', count: 'bağlı oyun kolu: ',
          lx: 'Sol X ', ly: 'Sol Y ', rx: 'Sağ X ', ry: 'Sağ Y ', exitIn: '%s sn içinde çıkılıyor', hold: 'Çıkmak için B\'yi 2 saniye basılı tut' },
    pt: { title: 'Teste de comandos', none: 'Nenhum comando: liga um e prime um botão', app: 'Comandos lidos pela app', browser: 'Comandos lidos pelo navegador', count: 'comandos ligados: ',
          lx: 'Esq X ', ly: 'Esq Y ', rx: 'Dir X ', ry: 'Dir Y ', exitIn: 'A sair em %s s', hold: 'Mantém B premido 2 segundos para sair' }
  });
  document.getElementById('title').textContent = T.title;
  document.title = T.title;
  var NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'Su', 'Giù', 'Sin', 'Des', 'Home'];
  var box = document.getElementById('pads');
  var info = document.getElementById('info');
  var built = -1, holdB = 0, last = 0;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  function build(n) {
    box.innerHTML = '';
    if (n === 0) { box.innerHTML = '<div id="none"></div>'; document.getElementById('none').textContent = T.none; return; }
    for (var i = 0; i < Math.min(n, 4); i++) {
      var html = '<div class="pad"><h2 id="n' + i + '"></h2><div class="btns">';
      for (var b = 0; b < NAMES.length; b++) html += '<div class="b" id="b' + i + '_' + b + '">' + NAMES[b] + '</div>';
      html += '</div><div class="sticks"><canvas id="s' + i + '_0" width="110" height="110"></canvas>' +
        '<canvas id="s' + i + '_1" width="110" height="110"></canvas><div class="val" id="v' + i + '"></div></div></div>';
      box.insertAdjacentHTML('beforeend', html);
    }
  }

  function drawStick(id, x, y) {
    var c = document.getElementById(id);
    if (!c) return;
    var g = c.getContext('2d'), r = 55;
    g.clearRect(0, 0, 110, 110);
    g.strokeStyle = '#2f3d55'; g.lineWidth = 2;
    g.beginPath(); g.arc(r, r, r - 4, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(r, 8); g.lineTo(r, 102); g.moveTo(8, r); g.lineTo(102, r); g.stroke();
    g.fillStyle = '#3d8bff';
    g.beginPath(); g.arc(r + x * (r - 12), r + y * (r - 12), 10, 0, Math.PI * 2); g.fill();
  }

  function f2(v) { return (v >= 0 ? ' ' : '') + v.toFixed(2); }

  function frame(ts) {
    var dt = last ? (ts - last) / 1000 : 0; last = ts;
    MG4Pad.poll();
    var n = MG4Pad.count();
    if (n !== built) { build(n); built = n; }
    info.textContent = (MG4Pad.inApp ? T.app : T.browser) + '  ·  ' + T.count + n;
    var anyB = false;
    // stick grezzi (senza zona morta) per vedere davvero cosa manda il pad
    var raw = window.MG4Host ? JSON.parse(MG4Host.pads()) : null;
    for (var i = 0; i < Math.min(n, 4); i++) {
      document.getElementById('n' + i).textContent = (i + 1) + '. ' + MG4Pad.name(i);
      for (var b = 0; b < NAMES.length; b++) {
        var el = document.getElementById('b' + i + '_' + b);
        var on = MG4Pad.value(i, b) > 0.5;
        if (el.className !== (on ? 'b on' : 'b')) el.className = on ? 'b on' : 'b';
      }
      if (MG4Pad.down(i, MG4Pad.B)) anyB = true;
      var a = raw && raw[i] ? raw[i].a : [MG4Pad.stick(i, 0).x, MG4Pad.stick(i, 0).y, MG4Pad.stick(i, 1).x, MG4Pad.stick(i, 1).y];
      drawStick('s' + i + '_0', a[0], a[1]);
      drawStick('s' + i + '_1', a[2], a[3]);
      document.getElementById('v' + i).innerHTML = T.lx + f2(a[0]) + '<br>' + T.ly + f2(a[1]) +
        '<br>' + T.rx + f2(a[2]) + '<br>' + T.ry + f2(a[3]) +
        '<br>LT ' + MG4Pad.value(i, 6).toFixed(2) + '  RT ' + MG4Pad.value(i, 7).toFixed(2);
    }
    holdB = anyB ? holdB + dt : 0;
    document.getElementById('exit').textContent = holdB > 0
      ? T.exitIn.replace('%s', Math.max(0, 2 - holdB).toFixed(1))
      : T.hold;
    if (holdB >= 2) { holdB = -100; MG4Pad.exit(); }
    raf(frame);
  }
  raf(frame);
})();
