/*
 * 2048 per MG4 Games: testi nella lingua dell'auto e comandi col pad (croce o levetta per spostare,
 * A per nuova partita o per continuare dopo il 2048, Start per una partita nuova).
 * Il gioco originale (Gabriele Cirulli, MIT) è nei file js/: qui si aggiunge solo il pad.
 */
(function () {
  'use strict';
  var T = window.MG4_2048_T, P = window.MG4Pad;
  function set(id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; }
  set('t-intro', T.intro); set('t-new', T.newGame); set('t-how', T.how); set('t-keys', T.keys);
  set('t-credits', T.credits); set('t-keep', T.keep); set('t-retry', T.retry);
  var st = document.createElement('style');
  st.textContent = '.score-container:after{content:' + JSON.stringify(T.score) + '}.best-container:after{content:' + JSON.stringify(T.best) + '}';
  document.head.appendChild(st);

  var gm = null;
  window.requestAnimationFrame(function () {
    gm = new GameManager(4, KeyboardInputManager, HTMLActuator, LocalStorageManager);
    loop();
  });

  var wait = 0;      // fotogrammi prima della prossima mossa con la levetta tenuta inclinata
  var lastDir = -1;
  function loop() {
    P.poll();
    var dir = -1, again = false;
    for (var i = 0; i < P.count(); i++) {
      if (P.hit(i, P.UP)) dir = 0; else if (P.hit(i, P.RIGHT)) dir = 1;
      else if (P.hit(i, P.DOWN)) dir = 2; else if (P.hit(i, P.LEFT)) dir = 3;
      var s = P.stick(i, 0);
      if (dir < 0 && s.m > 0.6) {
        var d = Math.abs(s.x) > Math.abs(s.y) ? (s.x > 0 ? 1 : 3) : (s.y > 0 ? 2 : 0);
        if (d !== lastDir || wait <= 0) { dir = d; wait = 18; }
        lastDir = d;
      } else if (s.m < 0.3) { lastDir = -1; }
      if (P.hit(i, P.A)) again = true;
      if (P.hit(i, P.START)) gm && gm.inputManager.emit('restart');
    }
    if (wait > 0) wait--;
    if (gm) {
      if (dir >= 0 && !gm.isGameTerminated()) gm.inputManager.emit('move', dir);
      if (again) {
        if (gm.won && !gm.keepPlaying) gm.inputManager.emit('keepPlaying');
        else if (gm.over) gm.inputManager.emit('restart');
      }
    }
    window.requestAnimationFrame(loop);
  }
  window.addEventListener('error', function (e) {
    try { window.MG4Host && MG4Host.log('errore: ' + e.message); } catch (x) {}
  });
})();
