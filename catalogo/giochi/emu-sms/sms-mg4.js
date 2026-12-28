/*
 * MG4 Games - emulatore Master System / Game Gear (jsSMS di Guillaume Marty, GPL-3) con i pad dell'app.
 * Questo file è distribuito con la stessa licenza GPL-3 (vedi LICENSE-jsSMS.txt).
 * Sorgente di jsSMS: https://github.com/gmarty/jsSMS · sorgente di questo pacchetto:
 * https://github.com/ernestomicco2026-cell/Mg4-Games/tree/main/catalogo/giochi/emu-sms
 * La ROM la fornisce l'app a /rom/corrente.<estensione> (file scelto dall'utente). ES5 per il WebView di Android 9.
 */
(function () {
  'use strict';
  var T = MG4Lang.pick({
    it: { load: 'Carico la ROM…', help: 'A = tasto 1 · B o X = tasto 2 · Start = pausa (Start sul Game Gear)', exit: 'Uscita: tasto Home del pad, oppure Select + Start insieme', err: 'ROM non supportata', missing: 'ROM non disponibile (%s)' },
    en: { load: 'Loading the ROM…', help: 'A = button 1 · B or X = button 2 · Start = pause (Start on Game Gear)', exit: 'Exit: pad Home button, or Select + Start together', err: 'ROM not supported', missing: 'ROM not available (%s)' },
    es: { load: 'Cargando la ROM…', help: 'A = botón 1 · B o X = botón 2 · Start = pausa (Start en Game Gear)', exit: 'Salir: botón Home del mando, o Select + Start a la vez', err: 'ROM no compatible', missing: 'ROM no disponible (%s)' },
    de: { load: 'ROM wird geladen…', help: 'A = Taste 1 · B oder X = Taste 2 · Start = Pause (Start beim Game Gear)', exit: 'Beenden: Home-Taste am Controller oder Select + Start zusammen', err: 'ROM nicht unterstützt', missing: 'ROM nicht verfügbar (%s)' },
    fr: { load: 'Chargement de la ROM…', help: 'A = bouton 1 · B ou X = bouton 2 · Start = pause (Start sur Game Gear)', exit: 'Quitter : touche Home de la manette, ou Select + Start ensemble', err: 'ROM non prise en charge', missing: 'ROM indisponible (%s)' },
    pl: { load: 'Wczytuję ROM…', help: 'A = przycisk 1 · B lub X = przycisk 2 · Start = pauza (Start w Game Gear)', exit: 'Wyjście: przycisk Home na padzie lub Select + Start razem', err: 'Nieobsługiwany ROM', missing: 'ROM niedostępny (%s)' },
    tr: { load: 'ROM yükleniyor…', help: 'A = 1. tuş · B veya X = 2. tuş · Start = duraklat (Game Gear\'da Start)', exit: 'Çıkış: oyun kolunun Home tuşu veya birlikte Select + Start', err: 'ROM desteklenmiyor', missing: 'ROM kullanılamıyor (%s)' },
    pt: { load: 'A carregar a ROM…', help: 'A = botão 1 · B ou X = botão 2 · Start = pausa (Start na Game Gear)', exit: 'Sair: botão Home do comando, ou Select + Start juntos', err: 'ROM não suportada', missing: 'ROM indisponível (%s)' }
  });
  var host = window.MG4Host || null;
  var msg = document.getElementById('msg'), aiuto = document.getElementById('aiuto');
  var lcd = document.getElementById('lcd'), out = lcd.getContext('2d');
  function log(t) { try { if (host && host.log) host.log(t); } catch (e) {} }
  function show(t) { msg.textContent = t; msg.style.display = t ? 'block' : 'none'; }
  show(T.load);
  aiuto.appendChild(document.createTextNode(T.help)); aiuto.appendChild(document.createElement('br')); aiuto.appendChild(document.createTextNode(T.exit));

  // schermo di lavoro 256x192 dove scrive il VDP; sul Game Gear se ne mostra solo la parte 160x144
  var work = document.createElement('canvas'); work.width = SMS_WIDTH; work.height = SMS_HEIGHT;
  var wctx = work.getContext('2d');
  out.imageSmoothingEnabled = false;
  var paused = false, nextAudio = 0;

  function MG4UI(sms) {
    this.main = sms;
    this.screen = lcd;
    this.canvasContext = wctx;
    this.canvasImageData = wctx.getImageData(0, 0, SMS_WIDTH, SMS_HEIGHT);
    this.requestAnimationFrame = function (cb) { window.requestAnimationFrame(cb); };
  }
  MG4UI.prototype = {
    reset: function () {},
    updateStatus: function () {},
    updateDisassembly: function () {},
    writeFrame: function () {
      wctx.putImageData(this.canvasImageData, 0, 0);
      if (this.main.is_gg) out.drawImage(work, GG_X_OFFSET, GG_Y_OFFSET, GG_WIDTH, GG_HEIGHT, 0, 0, GG_WIDTH, GG_HEIGHT);
      else out.drawImage(work, 0, 0);
    },
    writeAudio: function (buffer) {
      // i pezzi di suono si mettono in fila invece di partire tutti subito: niente scricchiolii
      var ac = this.main.audioContext;
      if (!ac || paused) return;
      var src = ac.createBufferSource();
      src.buffer = buffer; src.connect(ac.destination);
      var now = ac.currentTime;
      if (nextAudio < now + 0.02 || nextAudio > now + 0.25) nextAudio = now + 0.05;
      src.start(nextAudio);
      nextAudio += buffer.duration;
    }
  };

  var sms = new JSSMS({ ui: MG4UI, ENABLE_COMPILER: false });
  // writeAudio riusa lo stesso AudioBuffer: ne serve una copia per ogni pezzo messo in fila
  var origOut = sms.audioOutput;
  sms.audioOutput = function (buffer) {
    var ac = sms.audioContext; if (!ac) return;
    var copy = ac.createBuffer(1, buffer.length, buffer.sampleRate);
    copy.getChannelData(0).set(buffer.getChannelData(0));
    sms.ui.writeAudio(copy);
  };
  void origOut;

  // pad: giocatore 1 e 2 (A/Y = tasto 1, B/X = tasto 2)
  var P = [
    { up: [1, 0x01], down: [1, 0x02], left: [1, 0x04], right: [1, 0x08], f1: [1, 0x10], f2: [1, 0x20] },
    { up: [1, 0x40], down: [1, 0x80], left: [2, 0x01], right: [2, 0x02], f1: [2, 0x04], f2: [2, 0x08] }
  ];
  var startWas = false;
  function poll() {
    MG4Pad.poll();
    var c1 = 0xff, c2 = 0xff, start = false, n = Math.min(2, MG4Pad.count());
    for (var i = 0; i < n; i++) {
      var m = P[i], s = MG4Pad.stick(i, 0), press = [];
      if (MG4Pad.down(i, MG4Pad.UP) || s.y < -0.45) press.push(m.up);
      if (MG4Pad.down(i, MG4Pad.DOWN) || s.y > 0.45) press.push(m.down);
      if (MG4Pad.down(i, MG4Pad.LEFT) || s.x < -0.45) press.push(m.left);
      if (MG4Pad.down(i, MG4Pad.RIGHT) || s.x > 0.45) press.push(m.right);
      if (MG4Pad.down(i, MG4Pad.A) || MG4Pad.down(i, MG4Pad.Y)) press.push(m.f1);
      if (MG4Pad.down(i, MG4Pad.B) || MG4Pad.down(i, MG4Pad.X)) press.push(m.f2);
      if (MG4Pad.down(i, MG4Pad.START) && !MG4Pad.down(i, MG4Pad.SELECT)) start = true;
      for (var k = 0; k < press.length; k++) { if (press[k][0] === 1) c1 &= ~press[k][1]; else c2 &= ~press[k][1]; }
    }
    sms.keyboard.controller1 = c1;
    sms.keyboard.controller2 = c2;
    if (sms.is_gg) sms.keyboard.ggstart = start ? (0xff & ~GG_KEY_START) : 0xff;
    else if (start && !startWas) sms.pause_button = true;
    startWas = start;
    if (MG4Pad.anyHit(MG4Pad.A) >= 0 || MG4Pad.anyHit(MG4Pad.START) >= 0) aiuto.className = 'via';
  }

  function romUrl() { var m = /[?&]rom=([^&]+)/.exec(location.search); return m ? decodeURIComponent(m[1]) : '/rom/corrente.sms'; }
  var url = romUrl();
  var x = new XMLHttpRequest();
  x.open('GET', url); x.responseType = 'arraybuffer';
  x.onload = function () {
    if (x.status !== 200 || !x.response || x.response.byteLength < 0x2000) { show(T.missing.replace('%s', x.status)); return; }
    var b = new Uint8Array(x.response), s = '';
    // alcune ROM hanno 512 byte di intestazione del copiatore: si tolgono
    var skip = (b.length % 16384) === 512 ? 512 : 0;
    for (var i = skip; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, Math.min(b.length, i + 8192)));
    var gg = /\.gg$/i.test(url);
    if (gg) { lcd.width = GG_WIDTH; lcd.height = GG_HEIGHT; }
    out = lcd.getContext('2d'); out.imageSmoothingEnabled = false;
    try {
      if (!sms.readRomDirectly(s, gg ? 'rom.gg' : 'rom.sms')) throw new Error('lettura');
      sms.reset();
      caricaBatteria();
      sms.vdp.forceFullRedraw();
      sms.start();
    } catch (e) { show(T.err); log('Master System: ROM non supportata: ' + e.message); return; }
    show('');
    log((gg ? 'Game Gear' : 'Master System') + ' avviato, ROM ' + (b.length - skip) + ' byte');
    setInterval(poll, 8);
    setInterval(salvaBatteria, 15000);
    setTimeout(function () { aiuto.className = 'via'; }, 8000);
  };
  x.onerror = function () { show(T.missing.replace('%s', 'rete')); };
  x.send();
  // 1.0.0 (MG4 Games, modifica a jsSMS segnata come chiede la GPL-3.0): jsSMS non ha i salvataggi di stato, quindi si
  // salva la memoria della cartuccia (SRAM, «batteria») nella memoria dell'app tramite MG4Host, ogni 15 s e all'uscita.
  var ultimaBatteria = '';
  function leggiByte(i) { var r = sms.cpu.sram; return r.getUint8 ? r.getUint8(i) : (r[i] | 0); }
  function scriviByte(i, v) { var r = sms.cpu.sram; if (r.setUint8) r.setUint8(i, v); else r[i] = v; }
  function salvaBatteria() {
    try {
      if (!host || !host.salvaBatteria || !sms.cpu || !sms.cpu.useSRAM) return 'no';
      var s = '';
      for (var i = 0; i < 32768; i++) s += String.fromCharCode(leggiByte(i));
      var b = btoa(s);
      if (b === ultimaBatteria) return 'ok';
      ultimaBatteria = b;
      return host.salvaBatteria(b) ? 'ok' : 'errore';
    } catch (e) { return 'errore'; }
  }
  function caricaBatteria() {
    try {
      var b = host && host.caricaBatteria ? host.caricaBatteria() : '';
      if (!b) return;
      var s = atob(b);
      for (var i = 0; i < s.length && i < 32768; i++) scriviByte(i, s.charCodeAt(i));
      sms.cpu.useSRAM = true;
      ultimaBatteria = b;
      log('Master System: memoria della cartuccia ripresa');
    } catch (e) { log('Master System: memoria della cartuccia non leggibile'); }
  }
  // gli slot di stato non ci sono: «Salva» salva solo la cartuccia, l'app lo dice nel menu
  window.mg4Salva = function (slot) { return salvaBatteria() === 'errore' ? 'errore' : 'batteria'; };
  window.mg4Carica = function () { return 'non supportato'; };
  window.mg4OnPause = function () { paused = true; salvaBatteria(); try { sms.stop(); } catch (e) {} };
  window.mg4OnResume = function () { paused = false; try { sms.start(); } catch (e) {} };
})();
