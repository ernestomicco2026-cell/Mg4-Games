/*
 * MG4 Games - emulatore Game Boy / Game Boy Color (GameBoy-Online di Grant Galitz, MIT) con i pad dell'app.
 * Licenza MIT per questo file. La ROM la fornisce l'app a /rom/corrente (file scelto dall'utente).
 * I salvataggi delle cartucce restano nel WebView (localStorage), per gioco.
 * ES5 per il WebView di Android 9.
 */
(function () {
  'use strict';
  var T = MG4Lang.pick({
    it: { load: 'Carico la ROM…', help: 'A = A · B o X = B · Select e Start come sul Game Boy', exit: 'Uscita: tasto Home del pad, oppure Select + Start insieme', err: 'ROM non supportata', missing: 'ROM non disponibile (%s)' },
    en: { load: 'Loading the ROM…', help: 'A = A · B or X = B · Select and Start as on the Game Boy', exit: 'Exit: pad Home button, or Select + Start together', err: 'ROM not supported', missing: 'ROM not available (%s)' },
    es: { load: 'Cargando la ROM…', help: 'A = A · B o X = B · Select y Start como en la Game Boy', exit: 'Salir: botón Home del mando, o Select + Start a la vez', err: 'ROM no compatible', missing: 'ROM no disponible (%s)' },
    de: { load: 'ROM wird geladen…', help: 'A = A · B oder X = B · Select und Start wie beim Game Boy', exit: 'Beenden: Home-Taste am Controller oder Select + Start zusammen', err: 'ROM nicht unterstützt', missing: 'ROM nicht verfügbar (%s)' },
    fr: { load: 'Chargement de la ROM…', help: 'A = A · B ou X = B · Select et Start comme sur la Game Boy', exit: 'Quitter : touche Home de la manette, ou Select + Start ensemble', err: 'ROM non prise en charge', missing: 'ROM indisponible (%s)' },
    pl: { load: 'Wczytuję ROM…', help: 'A = A · B lub X = B · Select i Start jak w Game Boyu', exit: 'Wyjście: przycisk Home na padzie lub Select + Start razem', err: 'Nieobsługiwany ROM', missing: 'ROM niedostępny (%s)' },
    tr: { load: 'ROM yükleniyor…', help: 'A = A · B veya X = B · Select ve Start Game Boy\'daki gibi', exit: 'Çıkış: oyun kolunun Home tuşu veya birlikte Select + Start', err: 'ROM desteklenmiyor', missing: 'ROM kullanılamıyor (%s)' },
    pt: { load: 'A carregar a ROM…', help: 'A = A · B ou X = B · Select e Start como na Game Boy', exit: 'Sair: botão Home do comando, ou Select + Start juntos', err: 'ROM não suportada', missing: 'ROM indisponível (%s)' }
  });
  var host = window.MG4Host || null;
  var msg = document.getElementById('msg'), aiuto = document.getElementById('aiuto');
  function log(t) { try { if (host && host.log) host.log(t); } catch (e) {} }
  function show(t) { msg.textContent = t; msg.style.display = t ? 'block' : 'none'; }
  show(T.load);
  aiuto.appendChild(document.createTextNode(T.help)); aiuto.appendChild(document.createElement('br')); aiuto.appendChild(document.createTextNode(T.exit));

  // salvataggi usati da GameBoyIO.js
  window.findValue = function (k) { try { var v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } };
  window.setValue = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  window.deleteValue = function (k) { try { localStorage.removeItem(k); } catch (e) {} };
  settings[1] = false;   // niente boot ROM (non è inclusa)
  settings[12] = false;  // lo schermo lo ingrandisce il browser
  settings[13] = false;  // pixel netti

  var MAP = [[MG4Pad.A, 4], [MG4Pad.Y, 4], [MG4Pad.B, 5], [MG4Pad.X, 5], [MG4Pad.SELECT, 6], [MG4Pad.START, 7]];
  var state = {};
  function set(k, down) { if (!!state[k] === down) return; state[k] = down; GameBoyJoyPadEvent(k, down); }
  function poll() {
    MG4Pad.poll();
    var p = {}, n = MG4Pad.count();
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < MAP.length; j++) if (MG4Pad.down(i, MAP[j][0])) p[MAP[j][1]] = true;
      var s = MG4Pad.stick(i, 0);
      if (s.x > 0.45) p[0] = true; if (s.x < -0.45) p[1] = true; if (s.y < -0.45) p[2] = true; if (s.y > 0.45) p[3] = true;
    }
    if (MG4Pad.anyHit(MG4Pad.A) >= 0 || MG4Pad.anyHit(MG4Pad.START) >= 0) aiuto.className = 'via';
    for (var k = 0; k < 8; k++) set(k, !!p[k]);
  }
  function romUrl() { var m = /[?&]rom=([^&]+)/.exec(location.search); return m ? decodeURIComponent(m[1]) : '/rom/corrente'; }
  var x = new XMLHttpRequest();
  x.open('GET', romUrl()); x.responseType = 'arraybuffer';
  x.onload = function () {
    if (x.status !== 200 || !x.response || x.response.byteLength < 0x150) { show(T.missing.replace('%s', x.status)); return; }
    var b = new Uint8Array(x.response), s = '';
    for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, Math.min(b.length, i + 8192)));
    try { start(document.getElementById('lcd'), s); } catch (e) { show(T.err); log('Game Boy: ROM non supportata: ' + e.message); return; }
    show('');
    log('Game Boy avviato, ROM ' + b.length + ' byte, ' + (gameboy && gameboy.cGBC ? 'a colori' : 'classico'));
    setInterval(poll, 8);
    setInterval(function () { try { autoSave(); } catch (e) {} }, 15000);
    setTimeout(function () { aiuto.className = 'via'; }, 8000);
  };
  x.onerror = function () { show(T.missing.replace('%s', 'rete')); };
  x.send();
  // 1.0.0: salvataggi di stato (GameBoy-Online saveState/returnFromState) nella memoria dell'app, tramite MG4Host.
  // La ROM non si salva nello stato (è già sulla chiavetta): al caricamento si rimette quella aperta.
  function anteprima() {
    try {
      var c = document.getElementById('lcd'), t = document.createElement('canvas'); t.width = 160; t.height = 144;
      t.getContext('2d').drawImage(c, 0, 0, 160, 144);
      return t.toDataURL('image/png');
    } catch (e) { return ''; }
  }
  window.mg4Salva = function (slot) {
    if (typeof gameboy === 'undefined' || !gameboy || !host || !host.salvaStato) return 'no';
    try { var st = gameboy.saveState(); st[0] = null; return host.salvaStato(String(slot), JSON.stringify(st), anteprima()) ? 'ok' : 'errore'; }
    catch (e) { log('salvataggio Game Boy non riuscito: ' + e.message); return 'errore'; }
  };
  window.mg4Carica = function (slot) {
    if (typeof gameboy === 'undefined' || !gameboy || !host || !host.caricaStato) return 'no';
    var t = host.caricaStato(String(slot));
    if (!t) return 'vuoto';
    try {
      var st = JSON.parse(t), rom = gameboy.ROM;
      clearLastEmulation();
      gameboy = new GameBoyCore(document.getElementById('lcd'), '');
      gameboy.openMBC = openSRAM; gameboy.openRTC = openRTC;
      st[0] = rom;
      gameboy.returnFromState(st);
      run();
      return 'ok';
    } catch (e) { log('caricamento Game Boy non riuscito: ' + e.message); return 'errore'; }
  };
  window.mg4OnPause = function () { try { pause(); } catch (e) {} };
  window.mg4OnResume = function () { try { run(); } catch (e) {} };
})();
