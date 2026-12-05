/*
 * Radius Raid per MG4 Games: scritte nella lingua dell'auto e comandi col pad.
 *  - levetta sinistra o croce: muovi; levetta destra: mira e spara (anche A o RT tenuti premuti);
 *  - nei menu: croce o levetta per scegliere, A per confermare;
 *  - Start: pausa; Select: fuoco automatico sì/no; Y: audio sì/no; Home: esce (lo fa l'app).
 * Il gioco originale (Jack Rugile, MIT) è nei file js/: qui si aggiungono le traduzioni e il pad.
 */
(function () {
  'use strict';
  var T = window.MG4_RR_T || {}, P = window.MG4Pad;

  // ---- scritte: traduzione, poi solo le lettere che la scritta a pixel sa disegnare
  var ACC = { 'À': 'A', 'Á': 'A', 'Â': 'A', 'Ã': 'A', 'Ä': 'A', 'Ą': 'A', 'Ç': 'C', 'Ć': 'C', 'È': 'E', 'É': 'E', 'Ê': 'E', 'Ë': 'E', 'Ę': 'E',
    'Ì': 'I', 'Í': 'I', 'Î': 'I', 'Ï': 'I', 'İ': 'I', 'Ł': 'L', 'Ñ': 'N', 'Ń': 'N', 'Ò': 'O', 'Ó': 'O', 'Ô': 'O', 'Õ': 'O', 'Ö': 'O',
    'Ś': 'S', 'Ş': 'S', 'Ù': 'U', 'Ú': 'U', 'Û': 'U', 'Ü': 'U', 'Ź': 'Z', 'Ż': 'Z', 'Ğ': 'G', 'ß': 'SS' };
  function pixel(s) {
    s = s.toUpperCase().replace(/[^\n A-Z0-9,+\/.@]/g, function (c) { return ACC[c] !== undefined ? ACC[c] : (c === '-' || c === ':' ? ' ' : ''); });
    return s;
  }
  var text0 = $.text;
  $.text = function (opt) {
    if (opt && typeof opt.text === 'string') {
      var t = T[opt.text];
      opt.text = pixel(t !== undefined ? t : opt.text);
    }
    return text0.apply(this, arguments);
  };

  // ---- pad
  var sel = 0, lastState = '', rep = 0, clickTimer = 0, aim = { x: 1, y: 0 };
  function pads() { P.poll(); return P.count(); }
  // il gioco ricalcola il mirino da mouse.ax/ay a ogni fotogramma (mousescreen): si sposta quello
  function point(sx, sy) {
    var o = $.cOffset || { left: 0, top: 0 };
    $.mouse.ax = sx + o.left; $.mouse.ay = sy + o.top;
    if ($.mousescreen) $.mousescreen();
  }
  function any(f) { for (var i = 0; i < P.count(); i++) if (f(i)) return true; return false; }
  function hit(b) { return P.anyHit(b) >= 0; }

  function menu() {
    var list = $.buttons || [];
    if (!list.length) return;
    if ($.state !== lastState) { sel = 0; lastState = $.state; }
    var up = any(function (i) { return P.down(i, P.UP) || P.down(i, P.LEFT) || P.stick(i, 0).y < -0.6 || P.stick(i, 0).x < -0.6; });
    var dn = any(function (i) { return P.down(i, P.DOWN) || P.down(i, P.RIGHT) || P.stick(i, 0).y > 0.6 || P.stick(i, 0).x > 0.6; });
    if (up || dn) { if (rep === 0 || (rep > 18 && rep % 10 === 0)) sel = (sel + (dn ? 1 : -1) + list.length) % list.length; rep++; } else rep = 0;
    if (sel >= list.length) sel = 0;
    var b = list[sel];
    point(b.cx, b.cy);
    if (hit(P.A)) { $.mouse.down = 1; clickTimer = 3; }
  }

  function play() {
    lastState = $.state;
    var mx = 0, my = 0, ax = 0, ay = 0, fire = false;
    for (var i = 0; i < P.count(); i++) {
      var l = P.stick(i, 0), r = P.stick(i, 1);
      if (l.m > 0) { mx = l.x; my = l.y; }
      if (r.m > 0.35) { ax = r.x; ay = r.y; fire = true; }
      if (P.down(i, P.A) || P.value(i, P.RT) > 0.3) fire = true;
    }
    var k = $.keys.state;
    k.left = mx < -0.35 ? 1 : 0; k.right = mx > 0.35 ? 1 : 0;
    k.up = my < -0.35 ? 1 : 0; k.down = my > 0.35 ? 1 : 0;
    if (ax || ay) { var n = Math.sqrt(ax * ax + ay * ay); aim.x = ax / n; aim.y = ay / n; }
    else if (mx || my) { var m = Math.sqrt(mx * mx + my * my); if (!fire) { aim.x = mx / m; aim.y = my / m; } }
    if ($.hero) {
      point($.hero.x + aim.x * 220 + $.screen.x, $.hero.y + aim.y * 220 + $.screen.y);
    }
    $.mouse.down = fire ? 1 : 0;
    if (hit(P.SELECT)) { $.keys.state.f = 1; setTimeout(function () { $.keys.state.f = 0; }, 60); }
  }

  function loop() {
    if (pads() > 0 && $.state) {
      if (clickTimer > 0 && --clickTimer === 0) $.mouse.down = 0;
      if ($.state === 'play') play(); else if (clickTimer === 0) menu();
      if (hit(P.START)) { if ($.state === 'play') $.setState('pause'); else if ($.state === 'pause') $.setState('play'); }
      if (hit(P.Y)) { $.keys.state.m = 1; setTimeout(function () { $.keys.state.m = 0; }, 60); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  window.addEventListener('error', function (e) {
    try { window.MG4Host && MG4Host.log('errore: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'); } catch (x) {}
  });
})();
