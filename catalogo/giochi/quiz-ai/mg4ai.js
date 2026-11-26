/*
 * mg4ai.js - richieste all'AI per i giochi di MG4 Games (Quiz AI, Avventura illustrata).
 * Dentro l'app passa da MG4Host.ai: l'app aggiunge l'ID dell'auto e chiama il Worker.
 * Fuori dall'app (browser, prove) risponde con dati di esempio, così il gioco si può provare.
 *
 *   MG4AI.lang                       -> "it" o "en" (lingua dell'auto)
 *   MG4AI.ask("/ai/quiz", {...})     -> Promise {ok, stato, dati, errore}
 *   MG4AI.online                     -> true se dentro l'app con ponte AI
 */
(function () {
  'use strict';
  var host = (typeof window.MG4Host !== 'undefined' && window.MG4Host) ? window.MG4Host : null;
  var online = !!(host && host.ai && host.aiTake);
  var lang = 'it';
  try { lang = (host && host.lang ? host.lang() : (navigator.language || 'it')).slice(0, 2).toLowerCase(); } catch (e) {}
  if (lang !== 'it') lang = 'en';
  var seq = 0, waiting = {};

  window.mg4AiReady = function (id) {
    var cb = waiting[id];
    delete waiting[id];
    var raw = '';
    try { raw = host.aiTake(id); } catch (e) {}
    if (cb) cb(raw);
  };

  function wrap(raw) {
    var o = null, d = null;
    try { o = JSON.parse(raw); } catch (e) {}
    if (!o) return { ok: false, stato: 0, errore: 'rete' };
    try { d = JSON.parse(o.corpo); } catch (e) {}
    var err = null;
    if (o.stato === 0) err = 'rete';
    else if (o.stato === 429) err = (d && d.errore) || 'limite_auto';
    else if (o.stato === 403) err = 'auto_non_riconosciuta';
    else if (o.stato < 200 || o.stato > 299) err = (d && d.errore) || ('http_' + o.stato);
    return { ok: !err && !!d, stato: o.stato, dati: d, errore: err };
  }

  function ask(path, body) {
    return new Promise(function (resolve) {
      if (!online) { setTimeout(function () { resolve(demo(path, body)); }, 700); return; }
      var id = 'r' + (++seq) + '_' + Date.now();
      var done = false;
      waiting[id] = function (raw) { if (!done) { done = true; resolve(wrap(raw)); } };
      try { host.ai(id, path, JSON.stringify(body || {})); }
      catch (e) { delete waiting[id]; done = true; resolve({ ok: false, stato: 0, errore: 'ponte' }); return; }
      setTimeout(function () { if (!done) { done = true; delete waiting[id]; resolve({ ok: false, stato: 0, errore: 'tempo' }); } }, 75000);
    });
  }

  // ---------- dati di esempio (solo fuori dall'app) ----------
  var DQ = {
    it: [['Qual è la capitale della Norvegia?', ['Oslo', 'Bergen', 'Stoccolma', 'Helsinki'], 0],
         ['Quante zampe ha un ragno?', ['Sei', 'Otto', 'Dieci', 'Dodici'], 1],
         ['Di che colore è il cielo su Marte al tramonto?', ['Rosso', 'Verde', 'Blu', 'Giallo'], 2],
         ['Chi ha dipinto la Gioconda?', ['Raffaello', 'Michelangelo', 'Caravaggio', 'Leonardo'], 3],
         ['Qual è il pianeta più grande?', ['Giove', 'Saturno', 'Terra', 'Nettuno'], 0]],
    en: [['What is the capital of Norway?', ['Oslo', 'Bergen', 'Stockholm', 'Helsinki'], 0],
         ['How many legs does a spider have?', ['Six', 'Eight', 'Ten', 'Twelve'], 1],
         ['What colour is the Martian sky at sunset?', ['Red', 'Green', 'Blue', 'Yellow'], 2],
         ['Who painted the Mona Lisa?', ['Raphael', 'Michelangelo', 'Caravaggio', 'Leonardo'], 3],
         ['Which is the largest planet?', ['Jupiter', 'Saturn', 'Earth', 'Neptune'], 0]]
  };
  var DS = {
    it: ['Ti svegli in una radura. Davanti a te un sentiero sale verso un castello, a destra scorre un fiume luccicante e a sinistra un vecchio carro è fermo con una ruota rotta.',
         'Il cammino ti porta più vicino al cuore dell\'avventura. Senti un rumore strano dietro di te e il vento porta un profumo di pane appena sfornato.',
         'Con un ultimo passo coraggioso trovi ciò che cercavi. La giornata finisce con un sorriso e tanta voglia di ripartire.'],
    en: ['You wake up in a clearing. A path climbs towards a castle, a shining river flows on your right and an old cart with a broken wheel waits on your left.',
         'The path takes you closer to the heart of the adventure. You hear a strange noise behind you and the wind carries the smell of fresh bread.',
         'With one last brave step you find what you were looking for. The day ends with a smile and a wish to set off again.']
  };
  var DC = { it: ['Sali verso il castello', 'Segui il fiume', 'Aggiusta il carro'], en: ['Climb to the castle', 'Follow the river', 'Fix the cart'] };

  function svg(seed) {
    var h = (seed * 47) % 360;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="hsl(' + h + ',60%,60%)"/><stop offset="1" stop-color="hsl(' + ((h + 60) % 360) + ',50%,25%)"/></linearGradient></defs>' +
      '<rect width="512" height="512" fill="url(#g)"/><circle cx="380" cy="130" r="60" fill="#ffe9a8"/>' +
      '<path d="M0 400 L140 260 L260 360 L380 240 L512 380 L512 512 L0 512Z" fill="rgba(0,0,0,.35)"/></svg>';
    return 'data:image/svg+xml;base64,' + btoa(s);
  }

  function demo(path, body) {
    var L = MG4AI.lang;
    if (path === '/ai/quiz') {
      return { ok: true, stato: 200, dati: { domande: DQ[L].map(function (q) { return { d: q[0], r: q[1], giusta: q[2] }; }) } };
    }
    if (path === '/ai/storia') {
      var n = (body.passi || []).length;
      var fine = n >= 2;
      return { ok: true, stato: 200, dati: { testo: DS[L][Math.min(n, 2)], scelte: fine ? [] : DC[L], fine: fine, immagine: 'demo scene' } };
    }
    if (path === '/ai/immagine') return { ok: true, stato: 200, dati: { img: svg(String(body.descrizione || '').length) } };
    if (path === '/ai/stato') return { ok: true, stato: 200, dati: { usati: {}, limiti: {} } };
    return { ok: false, stato: 404, errore: 'non_trovato' };
  }

  var MESSAGGI = {
    it: { rete: 'Serve internet: controlla la connessione dell\'auto.', limite_auto: 'Hai usato tutte le richieste AI di oggi. Riprova domani!',
          limite_totale: 'Oggi l\'AI ha lavorato troppo per tutti. Riprova domani!', auto_non_riconosciuta: 'Auto non riconosciuta dal servizio.',
          ai_non_configurata: 'Il servizio AI non è ancora attivo.', tempo: 'L\'AI non ha risposto in tempo. Riprova.', generico: 'Qualcosa è andato storto. Riprova.' },
    en: { rete: 'Internet needed: check the car connection.', limite_auto: 'You used all of today\'s AI requests. Try again tomorrow!',
          limite_totale: 'The AI worked too hard today. Try again tomorrow!', auto_non_riconosciuta: 'Car not recognised by the service.',
          ai_non_configurata: 'The AI service is not active yet.', tempo: 'The AI did not answer in time. Try again.', generico: 'Something went wrong. Try again.' }
  };

  var MG4AI = {
    lang: lang,
    online: online,
    ask: ask,
    message: function (err) { var m = MESSAGGI[MG4AI.lang]; return m[err] || m.generico; }
  };
  window.MG4AI = MG4AI;
})();
