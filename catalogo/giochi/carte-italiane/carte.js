// Carte italiane - MG4 Games (MIT). Scopa e Briscola contro il computer, con il pad.
// Le carte sono disegnate dal codice (semi e figure originali, nessuna immagine esterna) e preparate una volta
// sola in memoria: durante il gioco si copiano soltanto, quindi il gioco è leggerissimo anche sull'auto.
'use strict';
(function () {
  const P = window.MG4Pad;
  const host = window.MG4Host || null;
  const T = (window.MG4Lang ? MG4Lang.pick : (t => t.it))({
    it: { title: 'Carte italiane', sub: 'Scopa e Briscola contro il computer', game: 'Gioco', level: 'Avversario', goal: 'Obiettivo', start: 'Inizia',
      easy: 'Facile', normal: 'Normale', hard: 'Esperto', p11: '11 punti', p21: '21 punti', one: '1 partita', bo3: '2 vinte su 3',
      hint: 'Croce: scegli · A: inizia · tieni premuto B per uscire', ctrl: 'Croce: scegli la carta · A: gioca · Start: menu',
      you: 'Tu', cpu: 'Computer', yourTurn: 'Tocca a te', cpuTurn: 'Il computer pensa…', choose: 'Cosa prendi? Croce per scegliere, A per confermare, B per annullare',
      scopa: 'Scopa!', cards: 'Carte', coins: 'Denari', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'Questa mano', match: 'Partita',
      cont: 'A: continua', menu: 'A: torna al menu', win: 'Hai vinto!', lose: 'Ha vinto il computer', draw: 'Pareggio', points: 'Punti', brisc: 'Briscola',
      takeYou: 'Prendi tu', takeCpu: 'Prende il computer', games: 'Partite vinte', to: 'a' },
    en: { title: 'Italian cards', sub: 'Scopa and Briscola against the computer', game: 'Game', level: 'Opponent', goal: 'Goal', start: 'Start',
      easy: 'Easy', normal: 'Normal', hard: 'Expert', p11: '11 points', p21: '21 points', one: '1 game', bo3: 'Best of 3',
      hint: 'D-pad: choose · A: start · hold B to exit', ctrl: 'D-pad: pick a card · A: play · Start: menu',
      you: 'You', cpu: 'Computer', yourTurn: 'Your turn', cpuTurn: 'The computer is thinking…', choose: 'What do you take? D-pad to choose, A to confirm, B to cancel',
      scopa: 'Scopa!', cards: 'Cards', coins: 'Coins', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'This hand', match: 'Match',
      cont: 'A: continue', menu: 'A: back to menu', win: 'You win!', lose: 'The computer wins', draw: 'Draw', points: 'Points', brisc: 'Trump',
      takeYou: 'You take it', takeCpu: 'The computer takes it', games: 'Games won', to: 'to' },
    es: { title: 'Cartas italianas', sub: 'Escoba y Brisca contra el ordenador', game: 'Juego', level: 'Rival', goal: 'Objetivo', start: 'Empezar',
      easy: 'Fácil', normal: 'Normal', hard: 'Experto', p11: '11 puntos', p21: '21 puntos', one: '1 partida', bo3: 'Al mejor de 3',
      hint: 'Cruceta: elegir · A: empezar · mantén B para salir', ctrl: 'Cruceta: elige carta · A: jugar · Start: menú',
      you: 'Tú', cpu: 'Ordenador', yourTurn: 'Te toca', cpuTurn: 'El ordenador piensa…', choose: '¿Qué te llevas? Cruceta para elegir, A para confirmar, B para cancelar',
      scopa: '¡Escoba!', cards: 'Cartas', coins: 'Oros', sette: 'Siete de oros', prim: 'Primera', scope: 'Escobas', round: 'Esta mano', match: 'Partida',
      cont: 'A: continuar', menu: 'A: volver al menú', win: '¡Has ganado!', lose: 'Gana el ordenador', draw: 'Empate', points: 'Puntos', brisc: 'Triunfo',
      takeYou: 'Te la llevas tú', takeCpu: 'Se la lleva el ordenador', games: 'Partidas ganadas', to: 'a' },
    de: { title: 'Italienische Karten', sub: 'Scopa und Briscola gegen den Computer', game: 'Spiel', level: 'Gegner', goal: 'Ziel', start: 'Start',
      easy: 'Leicht', normal: 'Normal', hard: 'Profi', p11: '11 Punkte', p21: '21 Punkte', one: '1 Spiel', bo3: '2 Siege aus 3',
      hint: 'Steuerkreuz: wählen · A: starten · B halten zum Beenden', ctrl: 'Steuerkreuz: Karte wählen · A: spielen · Start: Menü',
      you: 'Du', cpu: 'Computer', yourTurn: 'Du bist dran', cpuTurn: 'Der Computer denkt…', choose: 'Was nimmst du? Steuerkreuz wählen, A bestätigen, B abbrechen',
      scopa: 'Scopa!', cards: 'Karten', coins: 'Münzen', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'Diese Runde', match: 'Partie',
      cont: 'A: weiter', menu: 'A: zum Menü', win: 'Gewonnen!', lose: 'Der Computer gewinnt', draw: 'Unentschieden', points: 'Punkte', brisc: 'Trumpf',
      takeYou: 'Dein Stich', takeCpu: 'Stich für den Computer', games: 'Gewonnene Spiele', to: 'bis' },
    fr: { title: 'Cartes italiennes', sub: 'Scopa et Briscola contre l\'ordinateur', game: 'Jeu', level: 'Adversaire', goal: 'Objectif', start: 'Commencer',
      easy: 'Facile', normal: 'Normal', hard: 'Expert', p11: '11 points', p21: '21 points', one: '1 partie', bo3: '2 gagnées sur 3',
      hint: 'Croix : choisir · A : commencer · maintenez B pour quitter', ctrl: 'Croix : choisir la carte · A : jouer · Start : menu',
      you: 'Vous', cpu: 'Ordinateur', yourTurn: 'À vous', cpuTurn: 'L\'ordinateur réfléchit…', choose: 'Que prenez-vous ? Croix pour choisir, A pour valider, B pour annuler',
      scopa: 'Scopa !', cards: 'Cartes', coins: 'Deniers', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'Cette manche', match: 'Partie',
      cont: 'A : continuer', menu: 'A : retour au menu', win: 'Gagné !', lose: 'L\'ordinateur gagne', draw: 'Égalité', points: 'Points', brisc: 'Atout',
      takeYou: 'Pli pour vous', takeCpu: 'Pli pour l\'ordinateur', games: 'Parties gagnées', to: 'en' },
    pl: { title: 'Karty włoskie', sub: 'Scopa i Briscola przeciw komputerowi', game: 'Gra', level: 'Przeciwnik', goal: 'Cel', start: 'Start',
      easy: 'Łatwy', normal: 'Normalny', hard: 'Ekspert', p11: '11 punktów', p21: '21 punktów', one: '1 partia', bo3: '2 wygrane z 3',
      hint: 'Krzyżak: wybór · A: start · przytrzymaj B, aby wyjść', ctrl: 'Krzyżak: wybierz kartę · A: zagraj · Start: menu',
      you: 'Ty', cpu: 'Komputer', yourTurn: 'Twój ruch', cpuTurn: 'Komputer myśli…', choose: 'Co bierzesz? Krzyżak – wybór, A – potwierdź, B – anuluj',
      scopa: 'Scopa!', cards: 'Karty', coins: 'Denary', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'To rozdanie', match: 'Mecz',
      cont: 'A: dalej', menu: 'A: do menu', win: 'Wygrałeś!', lose: 'Wygrywa komputer', draw: 'Remis', points: 'Punkty', brisc: 'Atut',
      takeYou: 'Bierzesz ty', takeCpu: 'Bierze komputer', games: 'Wygrane partie', to: 'do' },
    tr: { title: 'İtalyan kartları', sub: 'Bilgisayara karşı Scopa ve Briscola', game: 'Oyun', level: 'Rakip', goal: 'Hedef', start: 'Başla',
      easy: 'Kolay', normal: 'Normal', hard: 'Uzman', p11: '11 puan', p21: '21 puan', one: '1 oyun', bo3: '3 oyunda 2',
      hint: 'Yön tuşu: seç · A: başla · çıkmak için B\'yi basılı tut', ctrl: 'Yön tuşu: kart seç · A: oyna · Start: menü',
      you: 'Sen', cpu: 'Bilgisayar', yourTurn: 'Sıra sende', cpuTurn: 'Bilgisayar düşünüyor…', choose: 'Ne alıyorsun? Yön tuşuyla seç, A onayla, B iptal',
      scopa: 'Scopa!', cards: 'Kartlar', coins: 'Paralar', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'Bu el', match: 'Maç',
      cont: 'A: devam', menu: 'A: menüye dön', win: 'Kazandın!', lose: 'Bilgisayar kazandı', draw: 'Berabere', points: 'Puan', brisc: 'Koz',
      takeYou: 'Sen aldın', takeCpu: 'Bilgisayar aldı', games: 'Kazanılan oyun', to: 'hedef' },
    pt: { title: 'Cartas italianas', sub: 'Scopa e Bisca contra o computador', game: 'Jogo', level: 'Adversário', goal: 'Objetivo', start: 'Começar',
      easy: 'Fácil', normal: 'Normal', hard: 'Perito', p11: '11 pontos', p21: '21 pontos', one: '1 jogo', bo3: 'Melhor de 3',
      hint: 'Cruzeta: escolher · A: começar · mantém B para sair', ctrl: 'Cruzeta: escolhe a carta · A: jogar · Start: menu',
      you: 'Tu', cpu: 'Computador', yourTurn: 'É a tua vez', cpuTurn: 'O computador está a pensar…', choose: 'O que levas? Cruzeta para escolher, A para confirmar, B para cancelar',
      scopa: 'Scopa!', cards: 'Cartas', coins: 'Ouros', sette: 'Settebello', prim: 'Primiera', scope: 'Scope', round: 'Esta mão', match: 'Partida',
      cont: 'A: continuar', menu: 'A: voltar ao menu', win: 'Ganhaste!', lose: 'Ganha o computador', draw: 'Empate', points: 'Pontos', brisc: 'Trunfo',
      takeYou: 'Levas tu', takeCpu: 'Leva o computador', games: 'Jogos ganhos', to: 'a' }
  });

  // ------------------------------------------------------------------ disegno
  const BW = 1920, BH = 720;          // spazio di disegno fisso, adattato allo schermo
  const CW = 128, CH = 190, M = 16;   // carta e margine per l'ombra
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  let SC = 1, OX = 0, OY = 0, Q = 1;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(window.innerWidth * dpr); cv.height = Math.round(window.innerHeight * dpr);
    SC = Math.min(cv.width / BW, cv.height / BH); OX = (cv.width - BW * SC) / 2; OY = (cv.height - BH * SC) / 2;
    Q = Math.max(1, Math.min(2, SC * 1.2));
    makeArt();
  }
  function rnd(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const SUIT_COL = ['#b8860b', '#b3262b', '#2f5fa8', '#3d7a2e'];

  // semi (denari, coppe, spade, bastoni): disegni originali, centrati in (x, y), grandi s
  function suit(c, s, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k / 100, k / 100);
    if (s === 0) {          // denari: moneta d'oro con rosetta
      let g = c.createRadialGradient(-14, -16, 4, 0, 0, 48); g.addColorStop(0, '#fff2a8'); g.addColorStop(0.5, '#e7b22a'); g.addColorStop(1, '#9a6a08');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill();
      c.lineWidth = 5; c.strokeStyle = '#7a5206'; c.stroke();
      c.lineWidth = 3; c.strokeStyle = 'rgba(122,82,6,.8)'; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.stroke();
      c.fillStyle = '#b3262b';
      for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); c.beginPath(); c.ellipse(0, -15, 6, 12, 0, 0, 7); c.fill(); c.restore(); }
      c.fillStyle = '#2f5fa8'; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill();
    } else if (s === 1) {   // coppe: calice rosso con bordo d'oro
      let g = c.createLinearGradient(-40, 0, 40, 0); g.addColorStop(0, '#7a1014'); g.addColorStop(0.45, '#d8383c'); g.addColorStop(1, '#7a1014');
      c.fillStyle = g; c.beginPath(); c.moveTo(-38, -40); c.quadraticCurveTo(-40, 8, 0, 14); c.quadraticCurveTo(40, 8, 38, -40); c.closePath(); c.fill();
      c.fillStyle = '#e8b830'; c.beginPath(); c.ellipse(0, -40, 38, 9, 0, 0, 7); c.fill(); c.fillStyle = '#5a0c10'; c.beginPath(); c.ellipse(0, -40, 31, 5, 0, 0, 7); c.fill();
      c.fillStyle = '#e8b830'; c.fillRect(-6, 12, 12, 22); c.beginPath(); c.ellipse(0, 18, 11, 5, 0, 0, 7); c.fill();
      g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#a87a10'); g.addColorStop(0.5, '#ffe07a'); g.addColorStop(1, '#a87a10');
      c.fillStyle = g; c.beginPath(); c.moveTo(-30, 46); c.quadraticCurveTo(0, 26, 30, 46); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-18, -18, 5, 14, 0.2, 0, 7); c.fill();
    } else if (s === 2) {   // spade: spada blu con elsa d'oro
      let g = c.createLinearGradient(-9, 0, 9, 0); g.addColorStop(0, '#3a5f9a'); g.addColorStop(0.5, '#dfe8f6'); g.addColorStop(1, '#3a5f9a');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -52); c.lineTo(9, -40); c.lineTo(8, 22); c.lineTo(-8, 22); c.lineTo(-9, -40); c.closePath(); c.fill();
      c.strokeStyle = '#1f3c6a'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#e8b830'; rr(c, -28, 20, 56, 9, 4); c.fill(); c.strokeStyle = '#8a6208'; c.stroke();
      c.fillStyle = '#6a3e1e'; c.fillRect(-5, 29, 10, 18); c.fillStyle = '#e8b830'; c.beginPath(); c.arc(0, 51, 7, 0, 7); c.fill();
    } else {                // bastoni: bastone nodoso verde con foglie
      c.rotate(-0.25);
      let g = c.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, '#2a5a1e'); g.addColorStop(0.45, '#6aa84a'); g.addColorStop(1, '#2a5a1e');
      c.fillStyle = g; c.beginPath(); c.moveTo(-15, -50); c.quadraticCurveTo(0, -58, 15, -50); c.lineTo(8, 50); c.quadraticCurveTo(0, 55, -8, 50); c.closePath(); c.fill();
      c.strokeStyle = '#1e4214'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#244e18'; for (const [x, y] of [[-6, -26], [5, -4], [-3, 20], [3, 38]]) { c.beginPath(); c.ellipse(x, y, 4, 2.5, 0, 0, 7); c.fill(); }
      c.fillStyle = '#7fc24a'; for (const [x, y, r] of [[14, -30, 0.7], [-13, 6, -0.7], [11, 26, 0.6]]) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.ellipse(6 * Math.sign(r), 0, 9, 4, 0, 0, 7); c.fill(); c.restore(); }
    }
    c.restore();
  }
  // figure originali: fante (paggio col cappello piumato), cavallo (testa di cavallo), re (corona e mantello)
  function figure(c, s, v) {
    const col = SUIT_COL[s];
    c.save();
    rr(c, 20, 34, CW - 40, CH - 68, 10); c.clip();
    let g = c.createLinearGradient(0, 34, 0, CH - 34); g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#f0dfb8'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
    const cx = CW / 2;
    if (v === 9) {          // cavallo
      c.fillStyle = '#8a5a32';
      c.beginPath(); c.moveTo(cx - 30, 160); c.quadraticCurveTo(cx - 34, 110, cx - 10, 82); c.quadraticCurveTo(cx - 4, 66, cx + 6, 60);
      c.lineTo(cx + 2, 52); c.lineTo(cx + 12, 58); c.quadraticCurveTo(cx + 34, 70, cx + 38, 98); c.quadraticCurveTo(cx + 40, 108, cx + 30, 110);
      c.quadraticCurveTo(cx + 20, 104, cx + 10, 102); c.quadraticCurveTo(cx + 6, 126, cx + 16, 160); c.closePath(); c.fill();
      c.fillStyle = '#3a2412'; c.beginPath(); c.moveTo(cx - 8, 76); c.quadraticCurveTo(cx - 34, 96, cx - 30, 150); c.lineTo(cx - 22, 150); c.quadraticCurveTo(cx - 24, 104, cx, 84); c.closePath(); c.fill();
      c.fillStyle = '#1a1008'; c.beginPath(); c.arc(cx + 16, 78, 3.5, 0, 7); c.fill();
      c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(cx + 2, 92); c.lineTo(cx + 30, 100); c.stroke();
      c.fillStyle = col; c.fillRect(cx - 26, 132, 46, 10);
      suit(c, s, cx - 26, 64, 34);
    } else {
      const king = v === 10;
      c.fillStyle = col; c.beginPath(); c.moveTo(cx - 36, CH - 34); c.quadraticCurveTo(cx - 34, 106, cx, 100); c.quadraticCurveTo(cx + 34, 106, cx + 36, CH - 34); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(cx - 2, 104, 4, CH - 138);
      if (king) { c.fillStyle = '#fbfbf6'; c.beginPath(); c.ellipse(cx, 106, 26, 9, 0, 0, 7); c.fill(); c.fillStyle = '#222'; for (let i = -2; i <= 2; i++) c.fillRect(cx + i * 9 - 1, 104, 2.5, 4); }
      else { c.fillStyle = '#e8b830'; c.fillRect(cx - 30, 128, 60, 6); }
      c.fillStyle = '#f1c9a0'; c.beginPath(); c.arc(cx, 82, 17, 0, 7); c.fill();
      c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(cx - 6, 80, 2, 0, 7); c.arc(cx + 6, 80, 2, 0, 7); c.fill();
      if (king) {
        c.fillStyle = '#8a8a8a'; c.beginPath(); c.moveTo(cx - 15, 86); c.quadraticCurveTo(cx, 112, cx + 15, 86); c.quadraticCurveTo(cx, 94, cx - 15, 86); c.fill();
        g = c.createLinearGradient(0, 50, 0, 70); g.addColorStop(0, '#fff0a0'); g.addColorStop(1, '#c8920e'); c.fillStyle = g;
        c.beginPath(); c.moveTo(cx - 17, 70); c.lineTo(cx - 19, 52); c.lineTo(cx - 9, 61); c.lineTo(cx, 48); c.lineTo(cx + 9, 61); c.lineTo(cx + 19, 52); c.lineTo(cx + 17, 70); c.closePath(); c.fill();
        c.fillStyle = '#b3262b'; c.beginPath(); c.arc(cx, 64, 3, 0, 7); c.fill();
      } else {
        c.fillStyle = col; c.beginPath(); c.ellipse(cx + 2, 68, 22, 8, -0.15, 0, 7); c.fill();
        c.strokeStyle = '#e8b830'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 14, 64); c.quadraticCurveTo(cx + 30, 44, cx + 22, 36); c.stroke();
        c.fillStyle = '#6a3e1e'; c.beginPath(); c.arc(cx - 15, 80, 6, 0, 7); c.arc(cx + 15, 80, 6, 0, 7); c.fill();
      }
      suit(c, s, cx + 30, 130, 30);
    }
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; rr(c, 20, 34, CW - 40, CH - 68, 10); c.stroke();
  }
  const PIPS = {
    1: [[64, 95]], 2: [[64, 60], [64, 130]], 3: [[64, 52], [64, 95], [64, 138]], 4: [[42, 62], [86, 62], [42, 128], [86, 128]],
    5: [[42, 58], [86, 58], [64, 95], [42, 132], [86, 132]], 6: [[42, 52], [86, 52], [42, 95], [86, 95], [42, 138], [86, 138]],
    7: [[42, 50], [86, 50], [64, 73], [42, 100], [86, 100], [42, 142], [86, 142]]
  };
  function cardCanvas(draw) {
    const k = document.createElement('canvas'); k.width = Math.ceil((CW + M * 2) * Q); k.height = Math.ceil((CH + M * 2) * Q);
    const c = k.getContext('2d'); c.scale(Q, Q); c.translate(M, M);
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 5; c.shadowOffsetX = 2;
    rr(c, 0, 0, CW, CH, 11); c.fillStyle = '#fff'; c.fill(); c.restore();
    draw(c);
    return k;
  }
  function face(id) {
    const s = Math.floor(id / 10), v = id % 10 + 1;
    return cardCanvas(c => {
      let g = c.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#efe3c8');
      rr(c, 0, 0, CW, CH, 11); c.fillStyle = g; c.fill();
      c.lineWidth = 2; c.strokeStyle = '#c4ad80'; c.stroke();
      c.strokeStyle = SUIT_COL[s]; c.globalAlpha = 0.45; rr(c, 6, 6, CW - 12, CH - 12, 8); c.stroke(); c.globalAlpha = 1;
      if (v <= 7) { const big = v === 1 ? 74 : 34; for (const [x, y] of PIPS[v]) suit(c, s, x, y, big); }
      else figure(c, s, v);
      c.fillStyle = SUIT_COL[s]; c.font = 'bold 24px "Segoe UI", Roboto, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(v), 17, 19); suit(c, s, 17, 38, 15);
      c.save(); c.translate(CW, CH); c.rotate(Math.PI); c.fillText(String(v), 17, 19); suit(c, s, 17, 38, 15); c.restore();
      // riflesso della carta plastificata
      g = c.createLinearGradient(0, 0, CW, CH * 0.6); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.4, 'rgba(255,255,255,0)');
      rr(c, 0, 0, CW, CH, 11); c.fillStyle = g; c.fill();
    });
  }
  function back() {
    return cardCanvas(c => {
      rr(c, 0, 0, CW, CH, 11); c.fillStyle = '#f4efe2'; c.fill();
      rr(c, 7, 7, CW - 14, CH - 14, 7); c.save(); c.clip();
      let g = c.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, '#1d6a52'); g.addColorStop(1, '#0d3a2c'); c.fillStyle = g; c.fillRect(0, 0, CW, CH);
      c.strokeStyle = 'rgba(160,230,200,.28)'; c.lineWidth = 2;
      for (let i = -CH; i < CW + CH; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + CH, CH); c.stroke(); c.beginPath(); c.moveTo(i + CH, 0); c.lineTo(i, CH); c.stroke(); }
      c.restore();
      c.fillStyle = '#0d3a2c'; c.beginPath(); c.arc(CW / 2, CH / 2, 30, 0, 7); c.fill();
      c.strokeStyle = '#e8c860'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#e8c860';
      c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(CW / 2 + Math.cos(a) * r, CH / 2 + Math.sin(a) * r); } c.closePath(); c.fill();
      c.strokeStyle = '#c4ad80'; c.lineWidth = 2; rr(c, 0, 0, CW, CH, 11); c.stroke();
    });
  }
  let FACES = [], BACK = null, FELT = null, GLOW = null;
  function makeArt() {
    FACES = []; for (let i = 0; i < 40; i++) FACES.push(face(i));
    BACK = back();
    // tavolo: panno verde con grana e vignettatura
    FELT = document.createElement('canvas'); FELT.width = 960; FELT.height = 360;
    const f = FELT.getContext('2d'), r = rnd(5);
    let g = f.createRadialGradient(480, 170, 40, 480, 180, 560); g.addColorStop(0, '#2f8a5e'); g.addColorStop(0.6, '#1d6a48'); g.addColorStop(1, '#0a3020');
    f.fillStyle = g; f.fillRect(0, 0, 960, 360);
    for (let i = 0; i < 9000; i++) { f.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)'; f.fillRect(r() * 960, r() * 360, 1.5, 1.5); }
    GLOW = document.createElement('canvas'); GLOW.width = GLOW.height = 128;
    const gg = GLOW.getContext('2d'); g = gg.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,100,.9)'); g.addColorStop(1, 'rgba(255,220,100,0)');
    gg.fillStyle = g; gg.fillRect(0, 0, 128, 128);
  }

  // ------------------------------------------------------------------ carte in movimento
  // ogni carta ha una posizione attuale che insegue quella voluta (le animazioni vengono da sole)
  const SPR = [];
  function spr(id) { return SPR[id] || (SPR[id] = { x: 150, y: 360, r: 0, f: 0, tx: 150, ty: 360, tr: 0, tf: 0, z: 0, hi: 0 }); }
  function place(id, x, y, faceUp, r, z) { const s = spr(id); s.tx = x; s.ty = y; s.tf = faceUp ? 1 : 0; s.tr = r || 0; s.z = z || 0; s.on = true; }
  function stepSprites(dt) {
    const k = 1 - Math.pow(0.0008, dt), kf = 1 - Math.pow(0.002, dt);
    for (const s of SPR) if (s) { s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.r += (s.tr - s.r) * k; s.f += (s.tf - s.f) * kf; }
  }

  // ------------------------------------------------------------------ stato del gioco
  const opt = { game: 0, level: 1, goal: 0 };
  let G = null, state = 'menu', row = 0, holdB = 0, queue = [], banner = null, panel = null, sel = 0, choice = null, stickX = [];
  const val = id => id % 10 + 1, su = id => Math.floor(id / 10);
  function shuffle() { const d = []; for (let i = 0; i < 40; i++) d.push(i); for (let i = 39; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
  function later(t, fn) { queue.push({ t, fn }); }
  function log(m) { try { if (host && host.log) host.log(m); } catch (e) {} }
  function say(text, t) { banner = { text, t: t || 1.4, max: t || 1.4 }; }

  function newMatch() {
    G = { mode: opt.game === 0 ? 'scopa' : 'briscola', score: [0, 0], wins: [0, 0], starter: 0, seen: [] };
    for (const s of SPR) if (s) { s.on = false; }
    newRound();
    state = 'play';
  }
  function newRound() {
    queue = []; panel = null; sel = 0; choice = null;
    G.deck = shuffle(); G.hands = [[], []]; G.table = []; G.piles = [[], []]; G.scope = [0, 0]; G.trick = []; G.lastTaker = -1; G.seen = [];
    for (const id of G.deck) { const s = spr(id); s.x = s.tx = 150; s.y = s.ty = 360; s.f = s.tf = 0; s.r = s.tr = 0; s.on = true; s.hi = 0; }
    G.turn = G.starter; G.starter = 1 - G.starter;
    if (G.mode === 'scopa') {
      do { G.deck = shuffle(); G.table = G.deck.splice(-4); } while (G.table.filter(id => val(id) === 10).length >= 3);
      G.table.forEach(id => G.seen.push(id));
      deal();
    } else {
      deal();
      const b = G.deck.pop(); G.deck.unshift(b); G.brisc = b; G.seen.push(b);
    }
    G.busy = false;
  }
  function deal() { for (let k = 0; k < 3; k++) for (const p of [G.turn, 1 - G.turn]) if (G.deck.length) G.hands[p].push(G.deck.pop()); }

  // ------------------------------------------------------------------ scopa
  function captures(v, table) {
    const same = table.filter(id => val(id) === v).map(id => [id]);
    if (same.length) return same;
    const res = [], n = table.length;
    for (let m = 1; m < (1 << n); m++) {
      let sum = 0, cnt = 0; const pick = [];
      for (let i = 0; i < n; i++) if (m & (1 << i)) { sum += val(table[i]); cnt++; pick.push(table[i]); }
      if (cnt >= 2 && sum === v) res.push(pick);
    }
    return res;
  }
  function lastPlay() { return G.deck.length === 0 && G.hands[0].length + G.hands[1].length === 0; }
  function playScopa(p, id, take) {
    G.busy = true;
    G.hands[p].splice(G.hands[p].indexOf(id), 1); G.seen.push(id);
    G.table.push(id);
    if (take && take.length) {
      for (const t of take) spr(t).hi = 1;
      spr(id).hi = 1;
      later(0.9, () => {
        G.table = G.table.filter(t => t !== id && take.indexOf(t) < 0);
        G.piles[p].push(id, ...take); G.lastTaker = p;
        for (const t of [id, ...take]) spr(t).hi = 0;
        if (G.table.length === 0 && !lastPlay()) { G.scope[p]++; say(T.scopa, 1.6); log('scopa di ' + (p ? 'computer' : 'giocatore')); }
        later(0.5, () => nextScopa(p));
      });
    } else later(0.6, () => nextScopa(p));
  }
  function nextScopa(p) {
    G.turn = 1 - p; G.busy = false; sel = 0;
    if (G.hands[0].length + G.hands[1].length === 0) {
      if (G.deck.length) { G.busy = true; deal(); later(0.8, () => { G.busy = false; }); }
      else {
        if (G.table.length && G.lastTaker >= 0) { G.piles[G.lastTaker].push(...G.table); G.table = []; }
        later(1.0, endScopaRound);
        G.busy = true;
      }
    }
  }
  const PRIM = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 };
  function primiera(pile) { let t = 0; for (let s = 0; s < 4; s++) { let b = 0; for (const id of pile) if (su(id) === s) b = Math.max(b, PRIM[val(id)]); if (!b) return 0; t += b; } return t; }
  function endScopaRound() {
    const pl = G.piles, rows = [], pts = [0, 0];
    const cmp = (a, b, label, show) => { const w = a > b ? 0 : b > a ? 1 : -1; if (w >= 0) pts[w]++; rows.push([label, show ? show[0] : a, show ? show[1] : b, w]); };
    cmp(pl[0].length, pl[1].length, T.cards);
    cmp(pl[0].filter(id => su(id) === 0).length, pl[1].filter(id => su(id) === 0).length, T.coins);
    const s7 = pl[0].indexOf(6) >= 0 ? 0 : 1; pts[s7]++; rows.push([T.sette, s7 === 0 ? '✓' : '', s7 === 1 ? '✓' : '', s7]);
    const p0 = primiera(pl[0]), p1 = primiera(pl[1]); cmp(p0, p1, T.prim, [p0 || '—', p1 || '—']);
    pts[0] += G.scope[0]; pts[1] += G.scope[1]; rows.push([T.scope, G.scope[0], G.scope[1], -1]);
    G.score[0] += pts[0]; G.score[1] += pts[1];
    rows.push([T.round, pts[0], pts[1], -2]); rows.push([T.match, G.score[0], G.score[1], -2]);
    const goal = [11, 21][opt.goal], over = (G.score[0] >= goal || G.score[1] >= goal) && G.score[0] !== G.score[1];
    panel = { rows, over, title: over ? (G.score[0] > G.score[1] ? T.win : T.lose) : 'Scopa' };
    log('scopa: mano finita ' + pts[0] + '-' + pts[1] + (over ? ', partita finita ' + G.score[0] + '-' + G.score[1] : ''));
    state = 'panel';
  }
  // computer: valuta ogni carta (prese, denari, settebello, sette, scope) e il rischio di lasciare una scopa
  function scopaRisk(table) {
    if (!table.length) return 0;
    const sum = table.reduce((a, id) => a + val(id), 0);
    let risk = 0;
    const left = v => { let n = 4; for (const id of G.seen) if (val(id) === v) n--; for (const id of G.hands[1]) if (val(id) === v) n--; return Math.max(0, n); };
    if (table.length === 1) risk = opt.level === 2 ? left(val(table[0])) * 4 : 8;
    else if (sum <= 10) risk = opt.level === 2 ? left(sum) * 4 : 7;
    return risk;
  }
  function aiScopa() {
    const hand = G.hands[1], moves = [];
    for (const id of hand) {
      const opts = captures(val(id), G.table);
      if (opts.length) for (const o of opts) {
        let s = 2 + o.length;
        for (const c of [id, ...o]) { if (su(c) === 0) s += 1.2; if (val(c) === 7) s += 2.5; if (c === 6) s += 14; }
        const rest = G.table.filter(t => o.indexOf(t) < 0);
        if (!rest.length && !(G.deck.length === 0 && hand.length === 1 && G.hands[0].length === 0)) s += 25;
        s -= scopaRisk(rest) * 0.8;
        moves.push({ id, take: o, s });
      } else {
        let s = -scopaRisk([...G.table, id]);
        if (val(id) === 7) s -= 5; if (su(id) === 0) s -= 1.5; if (id === 6) s -= 20;
        s += val(id) >= 8 ? 0.5 : 0;
        moves.push({ id, take: null, s });
      }
    }
    if (opt.level === 0 && Math.random() < 0.45) return moves[Math.floor(Math.random() * moves.length)];
    moves.sort((a, b) => b.s - a.s);
    return moves[0];
  }

  // ------------------------------------------------------------------ briscola
  const STR = { 1: 10, 3: 9, 10: 8, 9: 7, 8: 6, 7: 5, 6: 4, 5: 3, 4: 2, 2: 1 }, PTS = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
  const pts = id => PTS[val(id)] || 0;
  function beats(a, b) { // a giocata dopo b (b ha aperto): vince a?
    if (su(a) === su(b)) return STR[val(a)] > STR[val(b)];
    return su(a) === su(G.brisc);
  }
  function playBriscola(p, id) {
    G.busy = true;
    G.hands[p].splice(G.hands[p].indexOf(id), 1); G.seen.push(id);
    G.trick.push({ p, id });
    if (G.trick.length === 1) { later(0.5, () => { G.turn = 1 - p; G.busy = false; sel = 0; }); return; }
    later(1.1, () => {
      const [a, b] = G.trick, win = beats(b.id, a.id) ? b.p : a.p;
      say(win === 0 ? T.takeYou : T.takeCpu, 1.0);
      later(0.7, () => {
        G.piles[win].push(a.id, b.id); G.trick = [];
        for (const q of [win, 1 - win]) if (G.deck.length) G.hands[q].push(G.deck.pop());
        if (G.hands[0].length + G.hands[1].length === 0) { later(0.9, endBriscola); return; }
        later(0.6, () => { G.turn = win; G.busy = false; sel = 0; });
      });
    });
  }
  function endBriscola() {
    const a = G.piles[0].reduce((s, id) => s + pts(id), 0), b = G.piles[1].reduce((s, id) => s + pts(id), 0);
    const w = a > b ? 0 : b > a ? 1 : -1;
    if (w >= 0) G.wins[w]++;
    const need = [1, 2][opt.goal], over = G.wins[0] >= need || G.wins[1] >= need;
    panel = { rows: [[T.points, a, b, w], [T.games, G.wins[0], G.wins[1], -2]], over,
      title: w < 0 ? T.draw : over ? (G.wins[0] > G.wins[1] ? T.win : T.lose) : (w === 0 ? T.win : T.lose) };
    if (over) log('briscola finita ' + G.wins[0] + '-' + G.wins[1]);
    state = 'panel';
  }
  function aiBriscola() {
    const hand = G.hands[1].slice(), B = su(G.brisc);
    const cheap = (a, b) => (pts(a) - pts(b)) || ((su(a) === B) - (su(b) === B)) || (STR[val(a)] - STR[val(b)]);
    if (opt.level === 0 && Math.random() < 0.5) return hand[Math.floor(Math.random() * hand.length)];
    if (G.trick.length === 1) {
      const lead = G.trick[0].id, wins = hand.filter(c => beats(c, lead));
      const plain = wins.filter(c => su(c) !== B).sort((a, b) => pts(b) - pts(a));
      if (plain.length && pts(lead) + pts(plain[0]) > 0) return plain[0];
      const trumps = wins.filter(c => su(c) === B).sort(cheap);
      if (trumps.length && (pts(lead) >= 10 || (opt.level === 2 && pts(lead) >= 3 && G.deck.length < 8))) return trumps[0];
      return hand.sort(cheap)[0];
    }
    const lisci = hand.filter(c => !pts(c) && su(c) !== B).sort(cheap);
    if (lisci.length) return lisci[0];
    return hand.sort(cheap)[0];
  }

  // ------------------------------------------------------------------ disposizione delle carte sul tavolo
  function layout() {
    if (!G) return;
    for (const s of SPR) if (s) s.on = false;
    const deckX = 150, deckY = 360;
    G.deck.forEach((id, i) => {
      if (G.mode === 'briscola' && id === G.brisc) place(id, deckX + 105, deckY, true, Math.PI / 2, 0);
      else place(id, deckX - i * 0.35, deckY - i * 0.35, false, 0, 1 + i);
    });
    const handX = (n, i, gap) => 960 + (i - (n - 1) / 2) * gap;
    G.hands[1].forEach((id, i) => place(id, handX(G.hands[1].length, i, 150), 100, false, 0, 50 + i));
    G.hands[0].forEach((id, i) => {
      const up = (state === 'play' && G.turn === 0 && !G.busy && i === sel && !choice) ? -34 : 0;
      place(id, handX(G.hands[0].length, i, 170), 612 + up, true, 0, 60 + i);
    });
    if (G.mode === 'scopa') {
      const n = G.table.length, gap = Math.min(148, 1180 / Math.max(1, n));
      G.table.forEach((id, i) => place(id, handX(n, i, gap), 362, true, 0, 30 + i));
    } else {
      G.trick.forEach((t, i) => place(t.id, 900 + i * 120, 362 + (t.p ? -18 : 18), true, (t.p ? -0.06 : 0.07), 30 + i));
    }
    G.piles.forEach((pile, p) => pile.forEach((id, i) => place(id, 1785 - i * 0.3, (p ? 100 : 612) - i * 0.3, false, p ? 0.04 : -0.05, 10 + i)));
  }

  // ------------------------------------------------------------------ input
  function anyHit(b) { for (let i = 0; i < Math.max(1, P.count()); i++) if (P.hit(i, b)) return true; return false; }
  function dirX() {
    let d = 0;
    for (let i = 0; i < Math.max(1, P.count()); i++) {
      if (P.hit(i, P.LEFT)) d = -1; if (P.hit(i, P.RIGHT)) d = 1;
      const x = P.stick(i, 0).x, px = stickX[i] || 0; stickX[i] = x;
      if (x < -0.6 && px >= -0.6) d = -1; if (x > 0.6 && px <= 0.6) d = 1;
    }
    return d;
  }
  function dirY() { let d = 0; for (let i = 0; i < Math.max(1, P.count()); i++) d = d || P.menuY(i); return d; }

  function menuInput() {
    const dy = dirY(); if (dy) row = (row + dy + 4) % 4;
    const dx = dirX();
    if (dx) { if (row === 0) opt.game = 1 - opt.game; if (row === 1) opt.level = (opt.level + dx + 3) % 3; if (row === 2) opt.goal = 1 - opt.goal; }
    if (anyHit(P.A)) { newMatch(); log('nuova partita: ' + G.mode + ', livello ' + opt.level); }
  }
  function playInput() {
    if (anyHit(P.START)) { state = 'menu'; G = null; P.resetMenu(); return; }
    if (G.busy || queue.length || G.turn !== 0) return;
    const hand = G.hands[0]; if (!hand.length) return;
    if (choice) {
      const d = dirX(); if (d) choice.i = (choice.i + d + choice.opts.length) % choice.opts.length;
      if (anyHit(P.B)) { choice = null; return; }
      if (anyHit(P.A)) { const c = choice; choice = null; playScopa(0, c.id, c.opts[c.i]); }
      return;
    }
    const d = dirX(); if (d) sel = (sel + d + hand.length) % hand.length;
    sel = Math.min(sel, hand.length - 1);
    if (anyHit(P.A)) {
      const id = hand[sel];
      if (G.mode === 'scopa') {
        const opts = captures(val(id), G.table);
        if (opts.length > 1) choice = { id, opts, i: 0 };
        else playScopa(0, id, opts[0] || null);
      } else playBriscola(0, id);
    }
  }
  function cpuTurn() {
    if (G.busy || queue.length || G.turn !== 1 || !G.hands[1].length) return;
    G.busy = true;
    later(0.9 + Math.random() * 0.5, () => {
      if (G.mode === 'scopa') { const m = aiScopa(); playScopa(1, m.id, m.take); }
      else playBriscola(1, aiBriscola());
    });
  }

  // ------------------------------------------------------------------ disegno del fotogramma
  function text(t, x, y, size, color, align, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px "Segoe UI", Roboto, sans-serif'; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y);
  }
  function drawCard(id, s) {
    const fx = Math.cos(s.f * Math.PI), img = fx < 0 ? FACES[id] : BACK;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.scale(Math.max(0.02, Math.abs(fx)), 1);
    if (s.hi > 0) { const k = 0.6 + 0.4 * Math.sin(performance.now() / 150); ctx.globalAlpha = k; ctx.drawImage(GLOW, -CW * 0.9, -CH * 0.75, CW * 1.8, CH * 1.5); ctx.globalAlpha = 1; }
    ctx.drawImage(img, -CW / 2 - M, -CH / 2 - M, CW + M * 2, CH + M * 2);
    ctx.restore();
  }
  function drawTable() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(FELT, 0, 0, cv.width, cv.height);
    ctx.setTransform(SC, 0, 0, SC, OX, OY);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 3; rr(ctx, 300, 250, 1320, 224, 26); ctx.stroke();
  }
  function frameDraw(now) {
    drawTable();
    if (state === 'menu' || !G) { drawMenu(now); return; }
    layout();
    const list = []; SPR.forEach((s, id) => { if (s && s.on) list.push([s.z, id, s]); });
    list.sort((a, b) => a[0] - b[0]);
    // carte da prendere evidenziate mentre si sceglie
    if (choice) { for (const id of G.table) spr(id).hi = 0; for (const id of choice.opts[choice.i]) spr(id).hi = 1; spr(choice.id).hi = 1; }
    for (const [, id, s] of list) drawCard(id, s);
    if (choice) { for (const id of G.table) spr(id).hi = 0; spr(choice.id).hi = 0; }
    // pile e punteggi
    text(T.cpu, 1785, 222, 20, '#d9efe4', 'center'); if (G.piles[1].length) text(String(G.piles[1].length), 1690, 100, 28, '#fff', 'right', 800);
    text(T.you, 1785, 498, 20, '#d9efe4', 'center'); if (G.piles[0].length) text(String(G.piles[0].length), 1690, 612, 28, '#fff', 'right', 800);
    if (G.mode === 'scopa') {
      for (const p of [0, 1]) if (G.scope[p]) { ctx.fillStyle = '#e8b830'; ctx.beginPath(); ctx.arc(1860, p ? 40 : 552, 22, 0, 7); ctx.fill(); text(String(G.scope[p]), 1860, p ? 40 : 552, 22, '#3a2600', 'center', 800); }
      text('Scopa · ' + T.you + ' ' + G.score[0] + ' — ' + G.score[1] + ' ' + T.cpu + ' · ' + T.to + ' ' + [11, 21][opt.goal], 30, 34, 24, '#fff', 'left', 700);
    } else {
      text('Briscola · ' + T.games + ': ' + G.wins[0] + ' — ' + G.wins[1], 30, 34, 24, '#fff', 'left', 700);
      text(T.brisc, 255, 445, 20, '#d9efe4', 'center');
    }
    if (G.deck.length) text(String(G.deck.length), 150, 470, 22, '#d9efe4', 'center', 700);
    const msg = choice ? T.choose : (state === 'play' && !G.busy && !queue.length) ? (G.turn === 0 ? T.yourTurn : T.cpuTurn) : (G.turn === 1 && state === 'play' ? T.cpuTurn : '');
    if (msg) text(msg, 960, 486, 24, '#ffe9a8', 'center', 700);
    text(T.ctrl, 30, 700, 18, 'rgba(255,255,255,.55)');
    if (banner) {
      const k = banner.t / banner.max, s = 1 + (1 - k) * 0.25;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 3); ctx.translate(960, 362); ctx.scale(s, s);
      ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.font = '900 96px "Segoe UI", Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeText(banner.text, 0, 0); ctx.fillStyle = '#ffd34a'; ctx.fillText(banner.text, 0, 0); ctx.restore();
    }
    if (state === 'panel' && panel) drawPanel();
  }
  function drawPanel() {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, BW, BH);
    const h = 185 + panel.rows.length * 50, y0 = 360 - h / 2;
    ctx.fillStyle = '#123a2b'; rr(ctx, 560, y0, 800, h, 24); ctx.fill(); ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 3; ctx.stroke();
    text(panel.title, 960, y0 + 50, 40, '#ffd34a', 'center', 800);
    text(T.you, 1110, y0 + 100, 22, '#d9efe4', 'center'); text(T.cpu, 1260, y0 + 100, 22, '#d9efe4', 'center');
    panel.rows.forEach((r, i) => {
      const y = y0 + 145 + i * 50, bold = r[3] === -2;
      text(r[0], 610, y, 26, bold ? '#ffe9a8' : '#fff', 'left', bold ? 800 : 500);
      text(String(r[1]), 1110, y, 28, r[3] === 0 ? '#7cff9c' : '#fff', 'center', 700);
      text(String(r[2]), 1260, y, 28, r[3] === 1 ? '#7cff9c' : '#fff', 'center', 700);
    });
    text(panel.over ? T.menu : T.cont, 960, y0 + h - 28, 22, 'rgba(255,255,255,.75)', 'center');
  }
  let demo = null;
  function drawMenu(now) {
    if (!demo) { demo = shuffle().slice(0, 7); }
    const t = now / 1000;
    demo.forEach((id, i) => {
      const a = (i - 3) * 0.16 + Math.sin(t * 0.6 + i) * 0.01, s = spr(id);
      s.x = 1450 + Math.sin(a) * 520; s.y = 560 - Math.cos(a) * 520 + 300; s.r = a; s.f = 1; s.hi = 0;
      drawCard(id, s);
    });
    text(T.title, 120, 120, 64, '#fff', 'left', 800);
    text(T.sub, 122, 178, 26, '#cfe9dc', 'left', 500);
    const rows = [[T.game, ['Scopa', 'Briscola'][opt.game]], [T.level, [T.easy, T.normal, T.hard][opt.level]], [T.goal, opt.game === 0 ? [T.p11, T.p21][opt.goal] : [T.one, T.bo3][opt.goal]]];
    rows.forEach((r, i) => {
      const y = 250 + i * 86;
      ctx.fillStyle = row === i ? 'rgba(232,200,96,.22)' : 'rgba(0,0,0,.28)'; rr(ctx, 120, y, 760, 68, 16); ctx.fill();
      if (row === i) { ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 3; ctx.stroke(); }
      text(r[0], 150, y + 34, 28, '#fff', 'left', 600); text('◀  ' + r[1] + '  ▶', 850, y + 34, 28, '#ffd34a', 'right', 700);
    });
    const y = 250 + 3 * 86;
    ctx.fillStyle = row === 3 ? '#e8c860' : 'rgba(0,0,0,.28)'; rr(ctx, 120, y, 760, 68, 16); ctx.fill();
    text(T.start, 500, y + 34, 30, row === 3 ? '#1a2a10' : '#fff', 'center', 800);
    text(T.hint, 120, 640, 20, 'rgba(255,255,255,.6)');
  }

  // ------------------------------------------------------------------ ciclo
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    P.poll();
    let b = false; for (let i = 0; i < P.count(); i++) b = b || P.down(i, P.B);
    if (b && state === 'menu') { holdB += dt; if (holdB > 2) P.exit(); } else holdB = 0;
    if (state === 'menu') menuInput();
    else if (state === 'play') {
      for (const q of queue) q.t -= dt;
      const due = queue.filter(q => q.t <= 0); queue = queue.filter(q => q.t > 0);
      for (const q of due) q.fn();
      if (state === 'play') { playInput(); if (G) cpuTurn(); }
    } else if (state === 'panel') {
      if (anyHit(P.A)) {
        if (panel.over) { state = 'menu'; G = null; P.resetMenu(); }
        else { newRound(); state = 'play'; }
      }
    }
    if (banner && (banner.t -= dt) <= 0) banner = null;
    stepSprites(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    frameDraw(now);
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', resize);
  resize();
  P.poll();
  requestAnimationFrame(loop);
})();
