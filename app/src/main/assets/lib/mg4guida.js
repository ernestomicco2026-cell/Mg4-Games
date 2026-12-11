/*
 * MG4 Games 0.7.4: pausa dell'audio quando l'auto va in marcia.
 * L'app carica questo file per primo in ogni pagina di gioco e chiama mg4Stop() / mg4Go().
 * Tiene il conto degli AudioContext e degli elementi audio/video del gioco; in pausa li ferma
 * e non lascia ripartire niente finché non si chiama mg4Go(). Scritto in ES5 (anche per il motore 66).
 */
(function () {
  if (window.mg4Stop) return;
  var ctxs = [], media = [], stopped = [], fermo = false;

  function wrap(name) {
    var Orig = window[name];
    if (!Orig) return;
    var Wrapped = function () {
      var args = [null].concat(Array.prototype.slice.call(arguments));
      var c = new (Function.prototype.bind.apply(Orig, args))();
      ctxs.push(c);
      return c;
    };
    Wrapped.prototype = Orig.prototype;
    try { window[name] = Wrapped; } catch (e) {}
  }
  wrap('AudioContext');
  wrap('webkitAudioContext');

  // in pausa nessun suono può ripartire da solo
  try {
    var AC = window.AudioContext && window.AudioContext.prototype;
    if (AC && AC.resume) {
      var origResume = AC.resume;
      AC.resume = function () { return fermo ? Promise.resolve() : origResume.apply(this, arguments); };
    }
  } catch (e) {}
  try {
    var MP = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
    if (MP && MP.play) {
      var origPlay = MP.play;
      MP.play = function () {
        if (media.indexOf(this) < 0) media.push(this);
        if (fermo) { if (stopped.indexOf(this) < 0) stopped.push(this); return Promise.resolve(); }
        return origPlay.apply(this, arguments);
      };
    }
  } catch (e) {}

  window.mg4Stop = function () {
    if (fermo) return;
    fermo = true;
    stopped = [];
    var i;
    for (i = 0; i < ctxs.length; i++) {
      try { if (ctxs[i].state === 'running') { ctxs[i].suspend(); stopped.push(ctxs[i]); } } catch (e) {}
    }
    var all = media.slice();
    try {
      var els = document.querySelectorAll('audio,video');
      for (i = 0; i < els.length; i++) if (all.indexOf(els[i]) < 0) all.push(els[i]);
    } catch (e) {}
    for (i = 0; i < all.length; i++) {
      try { if (!all[i].paused) { all[i].pause(); stopped.push(all[i]); } } catch (e) {}
    }
  };

  window.mg4Go = function () {
    if (!fermo) return;
    fermo = false;
    var list = stopped;
    stopped = [];
    for (var i = 0; i < list.length; i++) {
      try {
        if (list[i].resume) list[i].resume();
        else if (list[i].play) list[i].play();
      } catch (e) {}
    }
  };
})();
