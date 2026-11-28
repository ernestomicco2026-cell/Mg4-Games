/*
 * mg4lang.js - lingua dei giochi di MG4 Games: it, en, es, de, fr, pl, tr, pt (altre lingue: inglese).
 * Dentro l'app la lingua arriva da MG4Host.lang() (lingua dell'auto), fuori dall'app dal browser.
 *   MG4Lang.code                 -> "it", "en", ...
 *   MG4Lang.pick({it: {...}, en: {...}, ...})  -> la tabella della lingua dell'auto (o inglese, o italiano)
 * Scritto in ES5 per funzionare anche con la WebView di serie dell'auto.
 */
(function () {
  'use strict';
  var LINGUE = ['it', 'en', 'es', 'de', 'fr', 'pl', 'tr', 'pt'];
  var l = 'it';
  try {
    var h = window.MG4Host;
    l = String((h && h.lang ? h.lang() : (navigator.language || 'it')) || 'it').slice(0, 2).toLowerCase();
  } catch (e) {}
  if (LINGUE.indexOf(l) < 0) l = 'en';
  window.MG4Lang = {
    code: l,
    list: LINGUE,
    pick: function (tab) { return tab[l] || tab.en || tab.it; }
  };
  try { document.documentElement.lang = l; } catch (e) {}
})();
