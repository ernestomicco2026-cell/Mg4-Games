/*
 * MG4 Games - emulatore NES (JSNES) con i pad dell'app. Licenza MIT per questo file.
 * La ROM la fornisce l'app all'indirizzo /rom/corrente.nes (file scelto dall'utente).
 * Nelle prove nel browser si può passare ?rom=<indirizzo>.
 * ES5 per il WebView di Android 9.
 */
(function () {
  'use strict';

  var T = MG4Lang.pick({
    it: { load: 'Carico la ROM…', help: 'A = A · B o X = B · Select e Start come sul NES', exit: 'Uscita: tasto Home del pad, oppure Select + Start insieme',
          err: 'Errore dell\'emulatore', unsupported: 'ROM non supportata', missing: 'ROM non disponibile (%s)', unreachable: 'ROM non raggiungibile' },
    en: { load: 'Loading the ROM…', help: 'A = A · B or X = B · Select and Start as on the NES', exit: 'Exit: pad Home button, or Select + Start together',
          err: 'Emulator error', unsupported: 'ROM not supported', missing: 'ROM not available (%s)', unreachable: 'ROM not reachable' },
    es: { load: 'Cargando la ROM…', help: 'A = A · B o X = B · Select y Start como en la NES', exit: 'Salir: botón Home del mando, o Select + Start a la vez',
          err: 'Error del emulador', unsupported: 'ROM no compatible', missing: 'ROM no disponible (%s)', unreachable: 'ROM no accesible' },
    de: { load: 'ROM wird geladen…', help: 'A = A · B oder X = B · Select und Start wie beim NES', exit: 'Beenden: Home-Taste am Controller oder Select + Start zusammen',
          err: 'Emulatorfehler', unsupported: 'ROM nicht unterstützt', missing: 'ROM nicht verfügbar (%s)', unreachable: 'ROM nicht erreichbar' },
    fr: { load: 'Chargement de la ROM…', help: 'A = A · B ou X = B · Select et Start comme sur la NES', exit: 'Quitter : touche Home de la manette, ou Select + Start ensemble',
          err: 'Erreur de l\'émulateur', unsupported: 'ROM non prise en charge', missing: 'ROM indisponible (%s)', unreachable: 'ROM inaccessible' },
    pl: { load: 'Wczytuję ROM…', help: 'A = A · B lub X = B · Select i Start jak w NES', exit: 'Wyjście: przycisk Home na padzie lub Select + Start razem',
          err: 'Błąd emulatora', unsupported: 'Nieobsługiwany ROM', missing: 'ROM niedostępny (%s)', unreachable: 'ROM nieosiągalny' },
    tr: { load: 'ROM yükleniyor…', help: 'A = A · B veya X = B · Select ve Start NES\'teki gibi', exit: 'Çıkış: oyun kolunun Home tuşu veya birlikte Select + Start',
          err: 'Emülatör hatası', unsupported: 'ROM desteklenmiyor', missing: 'ROM kullanılamıyor (%s)', unreachable: 'ROM\'a ulaşılamıyor' },
    pt: { load: 'A carregar a ROM…', help: 'A = A · B ou X = B · Select e Start como na NES', exit: 'Sair: botão Home do comando, ou Select + Start juntos',
          err: 'Erro do emulador', unsupported: 'ROM não suportada', missing: 'ROM indisponível (%s)', unreachable: 'ROM inacessível' }
  });
  var host = window.MG4Host || null;
  var msg = document.getElementById('msg');
  var aiuto = document.getElementById('aiuto');
  msg.textContent = T.load;
  aiuto.innerHTML = '';
  aiuto.appendChild(document.createTextNode(T.help));
  aiuto.appendChild(document.createElement('br'));
  aiuto.appendChild(document.createTextNode(T.exit));
  var C = jsnes.Controller;
  var browser = null;
  var running = false;

  function log(t) { try { if (host && host.log) host.log(t); } catch (e) {} }
  function value(k, v) { try { if (host && host.value) host.value(k, v); } catch (e) {} }
  function show(t) { msg.textContent = t; msg.style.display = t ? 'block' : 'none'; }

  function romUrl() {
    var m = /[?&]rom=([^&]+)/.exec(location.search);
    return m ? decodeURIComponent(m[1]) : '/rom/corrente.nes';
  }

  function loadRom(url, done) {
    var x = new XMLHttpRequest();
    x.open('GET', url);
    x.responseType = 'arraybuffer';
    x.onload = function () {
      if (x.status === 200 && x.response && x.response.byteLength > 16) done(null, new Uint8Array(x.response));
      else done(new Error(T.missing.replace('%s', x.status)));
    };
    x.onerror = function () { done(new Error(T.unreachable)); };
    x.send();
  }

  // ---- pad: due giocatori, mappa fissa ----
  var MAP = [
    [MG4Pad.A, C.BUTTON_A],
    [MG4Pad.B, C.BUTTON_B],
    [MG4Pad.X, C.BUTTON_B],
    [MG4Pad.Y, C.BUTTON_A],
    [MG4Pad.SELECT, C.BUTTON_SELECT],
    [MG4Pad.START, C.BUTTON_START]
  ];
  var state = [{}, {}];

  function set(player, button, down) {
    var key = String(button);
    var s = state[player];
    if (!!s[key] === down) return;
    s[key] = down;
    if (down) browser.nes.buttonDown(player + 1, button);
    else browser.nes.buttonUp(player + 1, button);
  }

  function pollPads() {
    MG4Pad.poll();
    for (var p = 0; p < 2; p++) {
      var present = p < MG4Pad.count();
      var pressed = {};
      if (present) {
        for (var i = 0; i < MAP.length; i++) if (MG4Pad.down(p, MAP[i][0])) pressed[MAP[i][1]] = true;
        var st = MG4Pad.stick(p, 0);
        if (st.y < -0.45) pressed[C.BUTTON_UP] = true;
        if (st.y > 0.45) pressed[C.BUTTON_DOWN] = true;
        if (st.x < -0.45) pressed[C.BUTTON_LEFT] = true;
        if (st.x > 0.45) pressed[C.BUTTON_RIGHT] = true;
        if (MG4Pad.anyHit(MG4Pad.A) >= 0 || MG4Pad.anyHit(MG4Pad.START) >= 0) aiuto.className = 'via';
      }
      var all = [C.BUTTON_A, C.BUTTON_B, C.BUTTON_SELECT, C.BUTTON_START, C.BUTTON_UP, C.BUTTON_DOWN, C.BUTTON_LEFT, C.BUTTON_RIGHT];
      for (var j = 0; j < all.length; j++) set(p, all[j], !!pressed[all[j]]);
    }
  }

  function start(data) {
    browser = new jsnes.Browser({
      container: document.getElementById('schermo'),
      onError: function (e) {
        show(T.err);
        log('errore emulatore: ' + (e && e.message));
      }
    });
    // input: solo i pad dell'app (niente tastiera e polling interni di JSNES)
    try { browser._gamepadPolling.stop(); } catch (e) {}
    document.removeEventListener('keydown', browser.keyboard.handleKeyDown);
    document.removeEventListener('keyup', browser.keyboard.handleKeyUp);
    document.removeEventListener('keypress', browser.keyboard.handleKeyPress);
    try {
      browser.nes.loadROM(data);
    } catch (e) {
      show(T.unsupported);
      log('ROM non supportata: ' + e.message);
      return;
    }
    browser.start();
    running = true;
    show('');
    log('NES avviato, ROM ' + data.length + ' byte, mapper ' + (browser.nes.rom && browser.nes.rom.mapperType));
    window.addEventListener('resize', function () { browser.fitInParent(); });
    setInterval(function () { if (running) pollPads(); }, 8);
    // FPS contati qui (getFPS di JSNES viene azzerato ogni secondo dalla sua interfaccia)
    var frames = 0, t0 = Date.now(), realFrame = browser.nes.frame.bind(browser.nes);
    browser.nes.frame = function () { frames++; return realFrame(); };
    setInterval(function () {
      var now = Date.now();
      if (running) value('fps', String(Math.round(frames * 1000 / (now - t0))));
      frames = 0; t0 = now;
    }, 5000);
    setTimeout(function () { aiuto.className = 'via'; }, 8000);
  }

  // 1.0.0: salvataggi di stato (JSNES toJSON/fromJSON) nella memoria dell'app, tramite MG4Host. Slot 1, 2, 3 e «auto».
  function anteprima() {
    try {
      var c = document.querySelector('#schermo canvas');
      if (!c) return '';
      var t = document.createElement('canvas'); t.width = 256; t.height = 240;
      t.getContext('2d').drawImage(c, 0, 0, 256, 240);
      return t.toDataURL('image/png');
    } catch (e) { return ''; }
  }
  window.mg4Salva = function (slot) {
    if (!browser || !host || !host.salvaStato) return 'no';
    try { return host.salvaStato(String(slot), JSON.stringify(browser.nes.toJSON()), anteprima()) ? 'ok' : 'errore'; }
    catch (e) { log('salvataggio NES non riuscito: ' + e.message); return 'errore'; }
  };
  window.mg4Carica = function (slot) {
    if (!browser || !host || !host.caricaStato) return 'no';
    var t = host.caricaStato(String(slot));
    if (!t) return 'vuoto';
    try { browser.nes.fromJSON(JSON.parse(t)); return 'ok'; }
    catch (e) { log('caricamento NES non riuscito: ' + e.message); return 'errore'; }
  };

  // L'app avvisa quando si apre il dialogo di uscita o va in secondo piano
  window.mg4OnPause = function () { if (browser && running) { browser.stop(); running = false; } };
  window.mg4OnResume = function () { if (browser && !running) { browser.start(); running = true; } };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) window.mg4OnPause(); else window.mg4OnResume();
  });

  loadRom(romUrl(), function (err, data) {
    if (err) { show(err.message); log(err.message); return; }
    start(data);
  });
})();
