/* Prova pad - MG4 Games. Licenza MIT. ES5 per Android 9. */
(function () {
  'use strict';
  var NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', 'Su', 'Giù', 'Sin', 'Des', 'Home'];
  var box = document.getElementById('pads');
  var info = document.getElementById('info');
  var built = -1, holdB = 0, last = 0;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  function build(n) {
    box.innerHTML = '';
    if (n === 0) { box.innerHTML = '<div id="none">Nessun pad: collegane uno e premi un tasto</div>'; return; }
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
    info.textContent = (MG4Pad.inApp ? 'Pad letti dall\'app' : 'Pad letti dal browser') + '  ·  pad collegati: ' + n;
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
      document.getElementById('v' + i).innerHTML = 'Sin X ' + f2(a[0]) + '<br>Sin Y ' + f2(a[1]) +
        '<br>Des X ' + f2(a[2]) + '<br>Des Y ' + f2(a[3]) +
        '<br>LT ' + MG4Pad.value(i, 6).toFixed(2) + '  RT ' + MG4Pad.value(i, 7).toFixed(2);
    }
    holdB = anyB ? holdB + dt : 0;
    document.getElementById('exit').textContent = holdB > 0
      ? 'Uscita tra ' + Math.max(0, 2 - holdB).toFixed(1) + ' s'
      : 'Tieni premuto B per 2 secondi per uscire';
    if (holdB >= 2) { holdB = -100; MG4Pad.exit(); }
    raf(frame);
  }
  raf(frame);
})();
