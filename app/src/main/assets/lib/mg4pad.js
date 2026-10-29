/*
 * mg4pad.js - libreria comune dei pad per MG4 Games.
 * Scritta in JavaScript "vecchio" (ES5) per il WebView di Android 9.
 *
 * Dentro l'app i pad li legge Android (MG4Host.pads()), quindi funziona
 * anche se il WebView non supporta la Gamepad API. Nel browser normale usa
 * navigator.getGamepads(). In piu' ci sono due "pad da tastiera" per le prove:
 *   P1: W A S D muove, I J K L mira, Spazio = A, Q = B, Invio = Start
 *   P2: frecce muovono, Ctrl destro / Numpad0 = A, Backspace = B, P = Start
 *
 * Uso nel gioco:
 *   MG4Pad.poll();                         // una volta per fotogramma
 *   MG4Pad.count()                         // quanti pad
 *   MG4Pad.down(i, MG4Pad.A)               // tasto tenuto premuto
 *   MG4Pad.hit(i, MG4Pad.A)                // tasto appena premuto
 *   MG4Pad.stick(i, 0)                     // {x, y} stick sinistro (1 = destro)
 *   MG4Pad.exit()                          // torna all'app
 *
 * I giochi di terzi che usano direttamente navigator.getGamepads()
 * ricevono automaticamente i pad letti dall'app.
 */
(function () {
  'use strict';

  var host = (typeof window.MG4Host !== 'undefined' && window.MG4Host) ? window.MG4Host : null;
  var nativeGetGamepads = (navigator.getGamepads ? navigator.getGamepads.bind(navigator) : null);
  var DEAD = 0.22;

  var pads = [];      // stato corrente
  var prev = [];      // tasti del fotogramma precedente (per "appena premuto")
  var keys = {};      // tastiera
  var kbUsed = [false, false];

  function readHost() {
    try { return JSON.parse(host.pads()) || []; } catch (e) { return []; }
  }

  function readBrowser() {
    var out = [];
    if (!nativeGetGamepads) return out;
    var list;
    try { list = nativeGetGamepads(); } catch (e) { return out; }
    for (var i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g || !g.connected) continue;
      var b = [], a = [];
      for (var j = 0; j < 17; j++) {
        var bt = g.buttons[j];
        b.push(bt ? (typeof bt === 'object' ? (bt.pressed ? Math.max(bt.value, 1) : bt.value) : bt) : 0);
      }
      for (var k = 0; k < 4; k++) a.push(g.axes[k] || 0);
      out.push({ id: g.index, name: g.id, b: b, a: a });
    }
    return out;
  }

  function k(code) { return keys[code] ? 1 : 0; }

  function keyboardPad(n) {
    var b = [], i;
    for (i = 0; i < 17; i++) b.push(0);
    var a = [0, 0, 0, 0];
    if (n === 0) {
      a[0] = k('KeyD') - k('KeyA'); a[1] = k('KeyS') - k('KeyW');
      a[2] = k('KeyL') - k('KeyJ'); a[3] = k('KeyK') - k('KeyI');
      b[0] = k('Space'); b[1] = k('KeyQ'); b[2] = k('KeyE'); b[3] = k('KeyR');
      b[9] = k('Enter') || k('Escape');
      b[8] = k('Tab');
      b[12] = k('KeyW'); b[13] = k('KeyS'); b[14] = k('KeyA'); b[15] = k('KeyD');
    } else {
      a[0] = k('ArrowRight') - k('ArrowLeft'); a[1] = k('ArrowDown') - k('ArrowUp');
      b[0] = k('ControlRight') || k('Numpad0') || k('ShiftRight');
      b[1] = k('Backspace'); b[9] = k('KeyP');
      b[12] = k('ArrowUp'); b[13] = k('ArrowDown'); b[14] = k('ArrowLeft'); b[15] = k('ArrowRight');
    }
    return { id: 'kb' + n, name: 'Tastiera ' + (n + 1), b: b, a: a, keyboard: true };
  }

  var P1KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'Space', 'KeyQ', 'KeyE', 'KeyR', 'Enter', 'Escape', 'Tab'];
  var P2KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlRight', 'Numpad0', 'ShiftRight', 'Backspace', 'KeyP'];

  function codeOf(e) {
    if (e.code) return e.code;
    // vecchi WebView: ricava il codice da keyCode
    var m = { 87: 'KeyW', 65: 'KeyA', 83: 'KeyS', 68: 'KeyD', 73: 'KeyI', 74: 'KeyJ', 75: 'KeyK', 76: 'KeyL',
      32: 'Space', 81: 'KeyQ', 69: 'KeyE', 82: 'KeyR', 13: 'Enter', 27: 'Escape', 9: 'Tab',
      38: 'ArrowUp', 40: 'ArrowDown', 37: 'ArrowLeft', 39: 'ArrowRight', 96: 'Numpad0', 8: 'Backspace', 80: 'KeyP' };
    return m[e.keyCode] || '';
  }

  window.addEventListener('keydown', function (e) {
    var c = codeOf(e);
    if (!c) return;
    keys[c] = true;
    if (P1KEYS.indexOf(c) >= 0) kbUsed[0] = true;
    if (P2KEYS.indexOf(c) >= 0) kbUsed[1] = true;
    if (P1KEYS.indexOf(c) >= 0 || P2KEYS.indexOf(c) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { var c = codeOf(e); if (c) keys[c] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  function dz(x, y) {
    var m = Math.sqrt(x * x + y * y);
    if (m < DEAD) return { x: 0, y: 0, m: 0 };
    var s = Math.min(1, (m - DEAD) / (1 - DEAD)) / m;
    return { x: x * s, y: y * s, m: Math.min(1, m) };
  }

  var MG4Pad = {
    A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9,
    L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15, HOME: 16,
    inApp: !!host,

    poll: function () {
      prev = [];
      for (var i = 0; i < pads.length; i++) prev.push(pads[i].b.slice(0));
      var list = host ? readHost() : readBrowser();
      if (kbUsed[0]) list.push(keyboardPad(0));
      if (kbUsed[1]) list.push(keyboardPad(1));
      pads = list;
    },

    count: function () { return pads.length; },
    name: function (i) { return pads[i] ? pads[i].name : ''; },
    isKeyboard: function (i) { return !!(pads[i] && pads[i].keyboard); },

    value: function (i, btn) { var p = pads[i]; return p ? (p.b[btn] || 0) : 0; },
    down: function (i, btn) { return MG4Pad.value(i, btn) > 0.5; },
    hit: function (i, btn) {
      var was = prev[i] ? (prev[i][btn] || 0) > 0.5 : false;
      return MG4Pad.down(i, btn) && !was;
    },
    /** true se un qualsiasi pad ha appena premuto il tasto; restituisce l'indice o -1 */
    anyHit: function (btn) {
      for (var i = 0; i < pads.length; i++) if (MG4Pad.hit(i, btn)) return i;
      return -1;
    },

    /** Stick con zona morta. n = 0 sinistro, 1 destro. Lo stick sinistro include la croce. */
    stick: function (i, n) {
      var p = pads[i];
      if (!p) return { x: 0, y: 0, m: 0 };
      var s = dz(p.a[n * 2] || 0, p.a[n * 2 + 1] || 0);
      if (n === 0 && s.m === 0) {
        var x = (p.b[15] > 0.5 ? 1 : 0) - (p.b[14] > 0.5 ? 1 : 0);
        var y = (p.b[13] > 0.5 ? 1 : 0) - (p.b[12] > 0.5 ? 1 : 0);
        if (x || y) { var l = Math.sqrt(x * x + y * y); return { x: x / l, y: y / l, m: 1 }; }
      }
      return s;
    },

    /** Direzione "a scatti" per i menu: -1, 0, 1 (croce o stick), solo quando cambia. */
    menuY: function (i) {
      var p = pads[i]; if (!p) return 0;
      if (MG4Pad.hit(i, MG4Pad.UP)) return -1;
      if (MG4Pad.hit(i, MG4Pad.DOWN)) return 1;
      var y = p.a[1] || 0, py = (MG4Pad._lastY && MG4Pad._lastY[i]) || 0;
      if (!MG4Pad._lastY) MG4Pad._lastY = [];
      MG4Pad._lastY[i] = y;
      if (y < -0.6 && py >= -0.6) return -1;
      if (y > 0.6 && py <= 0.6) return 1;
      return 0;
    },

    /** Da chiamare quando si apre un menu: uno stick gia' inclinato non conta come spostamento. */
    resetMenu: function () {
      MG4Pad._lastY = [];
      for (var i = 0; i < pads.length; i++) MG4Pad._lastY[i] = pads[i].a[1] || 0;
    },

    exit: function () {
      if (host) { try { host.exit(); return; } catch (e) {} }
      if (window.history.length > 1) window.history.back();
    }
  };

  // I giochi che leggono navigator.getGamepads() direttamente ricevono i pad dell'app.
  if (host) {
    try {
      navigator.getGamepads = function () {
        var out = [], list = readHost(); // lettura fresca: il gioco potrebbe non chiamare poll()
        for (var i = 0; i < list.length; i++) {
          var p = list[i], buttons = [];
          for (var j = 0; j < p.b.length; j++) buttons.push({ pressed: p.b[j] > 0.5, touched: p.b[j] > 0.5, value: p.b[j] });
          out.push({ id: p.name, index: i, connected: true, mapping: 'standard', timestamp: Date.now(), axes: p.a.slice(0), buttons: buttons });
        }
        return out;
      };
    } catch (e) {}
  }

  window.MG4Pad = MG4Pad;
})();
