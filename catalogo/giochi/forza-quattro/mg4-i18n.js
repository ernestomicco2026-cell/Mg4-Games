/*
 * mg4-i18n.js - traduce le scritte dei giochi LittleJS di MG4 Games senza toccare il codice originale.
 * Va caricato dopo mg4lang.js e mg4-testi.js, prima del gioco.
 * Il testo originale è in inglese: se la lingua dell'auto è l'inglese (o una lingua non prevista) non fa niente.
 * Traduce:
 *   - le scritte disegnate sul canvas (fillText, strokeText, measureText, così l'allineamento resta giusto);
 *   - i testi dei menu HTML (nodi di testo e attributi title/placeholder/aria-label).
 * Nel dizionario (mg4-testi.js, MG4_TESTI) "#" sta per un numero (anche 1:23 o 4.5) e "{}" per un pezzo di testo
 * che a sua volta viene tradotto (per esempio un nome di arma).
 * MG4_PAROLE: nomi (armi, eroi, colori...) sostituiti anche dentro scritte composte.
 */
(function () {
  'use strict';
  var ORD = ['it', 'es', 'de', 'fr', 'pl', 'tr', 'pt'];
  var L = (window.MG4Lang && window.MG4Lang.code) || 'en';
  var col = ORD.indexOf(L);
  var D = window.MG4_TESTI || {};
  window.MG4I18N = { lang: L, t: function (s) { return s; } };
  if (col < 0) return;

  var NUM = /\d+(?:[.:,]\d+)*/g;
  var cache = new Map();
  var pats = [];
  Object.keys(D).forEach(function (k) {
    if (k.indexOf('{}') < 0) return;
    var re = '^' + k.split('{}').map(function (p) {
      return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/#/g, '(\\d+(?:[.:,]\\d+)*)');
    }).join('(.+?)') + '$';
    pats.push({ re: new RegExp(re), k: k, n: k.replace(/\{\}|#/g, '').length });
  });
  // prima i modelli più specifici (con più testo fisso)
  pats.sort(function (a, b) { return b.n - a.n; });

  // parole e nomi da sostituire dentro le scritte composte (armi, eroi, colori...), prima le più lunghe
  var W = window.MG4_PAROLE || {};
  var wk = Object.keys(W).sort(function (a, b) { return b.length - a.length; });
  var wre = wk.length ? new RegExp('\\b(' + wk.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'g') : null;
  function value(k) { var v = D[k] || W[k]; return v ? (v[col] || null) : null; }
  function words(s) { return wre ? s.replace(wre, function (m) { return (W[m] && W[m][col]) || m; }) : s; }


  function fill(tpl, nums, parts) {
    var n = 0, p = 0;
    return tpl.replace(/\{\}|#/g, function (m) { return m === '#' ? (nums[n++] || '') : tr(parts[p++] || ''); });
  }

  function core(s) {
    var v = value(s);
    if (v) return v;
    var nums = s.match(NUM);
    if (nums) { v = value(s.replace(NUM, '#')); if (v) return fill(v, nums, []); }
    for (var i = 0; i < pats.length; i++) {
      var m = pats[i].re.exec(s);
      if (!m) continue;
      var k = pats[i].k, tv = value(k);
      if (!tv) continue;
      // separa numeri e pezzi di testo nell'ordine del modello
      var order = k.match(/\{\}|#/g) || [], ns = [], ps = [];
      for (var j = 0; j < order.length; j++) (order[j] === '#' ? ns : ps).push(m[j + 1]);
      return fill(tv, ns, ps);
    }
    var w = words(s);
    return w !== s ? w : null;
  }

  // scritte rimaste in inglese: nel log dell'app (le prime 8) e il conteggio, per completare il dizionario
  var miss = 0, missSeen = {};
  function missing(s) {
    if (s.length < 3 || !/[A-Za-z]{3}/.test(s) || missSeen[s]) return;
    missSeen[s] = true; miss++;
    var h = window.MG4Host;
    try {
      if (h && h.value) h.value('testi.mancanti', String(miss));
      if (h && h.log && miss <= 8) h.log('testo senza traduzione (' + L + '): ' + s.slice(0, 80));
    } catch (e) {}
  }

  function tr(s) {
    if (typeof s !== 'string' || !/[A-Za-z]/.test(s)) return s;
    var c = cache.get(s);
    if (c !== undefined) return c;
    var lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], body = s.trim();
    var out = core(body);
    if (out == null) missing(body);
    out = out == null ? s : lead + out + tail;
    if (cache.size > 5000) cache.clear();
    cache.set(s, out);
    return out;
  }
  window.MG4I18N.t = tr;

  // ---- canvas
  var P = CanvasRenderingContext2D.prototype;
  ['fillText', 'strokeText', 'measureText'].forEach(function (name) {
    var f = P[name];
    P[name] = function (t) {
      var a = Array.prototype.slice.call(arguments);
      a[0] = tr(String(t));
      return f.apply(this, a);
    };
  });

  // ---- HTML
  var done = new WeakMap();
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName)) return;
      var v = n.nodeValue;
      if (done.get(n) === v) return;
      var t = tr(v);
      if (t !== v) n.nodeValue = t;
      done.set(n, t);
    } else if (n.nodeType === 1) {
      ['title', 'placeholder', 'aria-label'].forEach(function (a) {
        var v = n.getAttribute(a);
        if (v) { var t = tr(v); if (t !== v) n.setAttribute(a, t); }
      });
      for (var c = n.firstChild; c; c = c.nextSibling) node(c);
    }
  }
  function start() {
    node(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'characterData') node(m.target);
        else if (m.type === 'attributes') node(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) node(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ['title', 'placeholder', 'aria-label'] });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  try { document.documentElement.lang = L; } catch (e) {}
})();
