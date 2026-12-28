/* MG4 Games - ponte tra i giochi LittleJS e l'app: FPS ed errori nei log. ES5. */
(function () {
  'use strict';
  var host = window.MG4Host;
  if (!host) return;
  var samples = [];
  setInterval(function () {
    try {
      if (typeof averageFPS === 'number' && averageFPS > 0) {
        samples.push(averageFPS);
        if (samples.length > 12) samples.shift();
        var sum = 0;
        for (var i = 0; i < samples.length; i++) sum += samples[i];
        host.value('fps', Math.round(sum / samples.length) + ' (min ' + Math.round(Math.min.apply(null, samples)) + ')');
      }
    } catch (e) {}
  }, 5000);
  window.addEventListener('error', function (e) {
    try { host.log('errore: ' + e.message + ' (' + (e.filename || '').split('/').pop() + ':' + e.lineno + ')'); } catch (x) {}
  });
})();
