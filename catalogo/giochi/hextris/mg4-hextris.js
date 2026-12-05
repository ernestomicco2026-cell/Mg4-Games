/*
 * Hextris per MG4 Games: testi della pagina nella lingua dell'auto e comandi col pad.
 * Croce o levetta destra/sinistra: gira l'esagono (tenendo premuto ripete). Giù o A tenuto: blocchi più veloci.
 * A: inizia, riprende dalla pausa, gioca ancora. Start: pausa (in pausa: ricomincia). Home: esce (lo fa l'app).
 * Il gioco originale (Logan Engstrom, Garrett Finucane, GPL-3.0) è nei file js/; qui si aggiunge solo il pad.
 */
(function () {
  'use strict';
  var T = window.MG4_HEX_T, P = window.MG4Pad;
  function set(id, t) { var e = document.getElementById(id); if (e) e.textContent = t; }
  set('HIGHSCORE', T.highScore); set('highScoreInGameTextHeader', T.highScore);
  set('gameOverBox', T.gameOver); set('highScoresTitle', T.highScores);
  var hint = document.getElementById('mg4-hint');

  var rep = { l: 0, r: 0 }, fast = false;
  function rotate(dir) { if (window.MainHex && window.gameState !== 0) MainHex.rotate(dir); }
  function rush(on) {
    if (on === fast || !window.MainHex) return;
    if (on && window.gameState === 1 && !settings.speedUpKeyHeld) { settings.speedUpKeyHeld = true; window.rush *= 4; fast = true; }
    else if (!on && fast) { window.rush /= 4; settings.speedUpKeyHeld = false; fast = false; }
  }
  function held(i, btn, axis, sign) {
    var s = P.stick(i, 0);
    return P.down(i, btn) || (axis === 'x' ? s.x * sign > 0.6 : s.y * sign > 0.6);
  }
  function loop() {
    P.poll();
    var left = false, right = false, down = false, a = false, start = false;
    for (var i = 0; i < P.count(); i++) {
      left = left || held(i, P.LEFT, 'x', -1);
      right = right || held(i, P.RIGHT, 'x', 1);
      down = down || held(i, P.DOWN, 'y', 1) || P.down(i, P.A);
      a = a || P.hit(i, P.A);
      start = start || P.hit(i, P.START);
    }
    // girare: subito alla pressione, poi ripete ogni 9 fotogrammi dopo una pausa
    if (left) { if (rep.l === 0 || (rep.l > 14 && rep.l % 9 === 0)) rotate(1); rep.l++; } else rep.l = 0;
    if (right) { if (rep.r === 0 || (rep.r > 14 && rep.r % 9 === 0)) rotate(-1); rep.r++; } else rep.r = 0;
    var gs = window.gameState;
    if (a) {
      if (gs === 2) { init(); $('#gameoverscreen').fadeOut(); }
      else if (gs === 0) { resumeGame(); }
      else if (gs !== 1) { $('#startBtn').trigger('mousedown'); }
    }
    rush(down && gs === 1 && !a);
    if (start) {
      if (gs === 1) pause();
      else if (gs === 0) { init(1); }
    }
    hint.style.display = gs === 2 ? 'block' : 'none';
    if (gs === 2) hint.textContent = T.restartHint;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.addEventListener('error', function (e) {
    try { window.MG4Host && MG4Host.log('errore: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'); } catch (x) {}
  });
})();
