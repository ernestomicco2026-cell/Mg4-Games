# MG4 Games: compiti

Comando di compilazione: `gradle assembleRelease -q --no-daemon --max-workers=1` (ripetere fino a 3 volte se Maven non risponde).
Log dell'auto: repo `ernestomicco2026-cell/mg4-launcher-logs`, cartella `GAMES/43a15971/<data>/`.
Pubblicazione di ogni versione: APK in `releases/`, `latest.json`, changelog del README (IT + EN), poi Store (`apk/games/` con solo l'ultima versione e `fonti.json`, sempre `"beta": true`).

---

## Fase 1: Pad

### T1: Release v0.4.15 su GitHub
**Descrizione:** il 25/11 la Release automatica è fallita per un errore dei server GitHub (HTTP 500). Va rilanciata l'Action `release.yml`.
**Criteri di accettazione:**
- [ ] Esiste la Release `v0.4.15` con `MG4Games-0.4.15.apk` allegato
- [ ] Le note sono quelle del changelog 0.4.15
**Verifica:**
- [ ] `gh api repos/ernestomicco2026-cell/Mg4-Games/releases/tags/v0.4.15` mostra l'asset
**Dipendenze:** nessuna
**File:** nessuno (solo l'Action)
**Dimensione:** XS

### T2: Prova del pad USB in auto
**Descrizione:** capire se il kernel va in panic anche con un pad USB. Pad spento, selettore su X, cavo nella presa USB dati dell'auto, poi aprire MG4 Games. Nessun codice.
**Criteri di accettazione:**
- [ ] Si sa se l'auto si riavvia o no
- [ ] Se non si riavvia: il pad compare in basso nella Home e "Prova pad" (catalogo) legge tasti e levette
**Verifica:**
- [ ] Log dell'auto subito dopo: `===== CRASH E RIAVVII RECENTI =====` senza un nuovo `SYSTEM_LAST_KMSG`, e il pad tra i dispositivi di input
**Dipendenze:** nessuna (serve Ernesto in auto)
**File:** nessuno
**Dimensione:** XS

### T3: Pad Bluetooth bloccati e ripristino automatico (0.4.16)
**Descrizione:** nella schermata "Collega pad Bluetooth" si toglie il collegamento e resta una spiegazione chiara (il kernel dell'auto si blocca con i pad Bluetooth; usa un pad USB se T2 è andata bene). Al primo avvio della 0.4.16 l'app fa da sola il ripristino: overlay spento e disinstallato, HidHostService di fabbrica, pad associati dimenticati.
**Criteri di accettazione:**
- [ ] Dalla schermata non si può più associare né collegare un pad
- [ ] Al primo avvio il ripristino parte una volta sola e il log lo riporta con l'esito
- [ ] Accendere il pad già associato non fa più ripartire l'auto
**Verifica:**
- [ ] Compilazione ok
- [ ] Log dopo l'aggiornamento: `bt.hid.overlay = non installato · servizio di fabbrica`, nessun dispositivo associato con classe 0x5xx
- [ ] Prova in auto: pad acceso in modalità S vicino all'auto per 2 minuti, nessun riavvio
**Dipendenze:** nessuna (i testi dipendono da T2)
**File:** `BtPadActivity.kt`, `SystemHid.kt`, `App.kt`, `InfoActivity.kt`, `README.md`
**Dimensione:** M

### T4: Pad USB rifiniti (solo se T2 va bene)
**Descrizione:** la Home mostra il pad USB col suo nome. La mappa dei tasti è corretta per Xbox (X) e Switch (S), con A/B e X/Y nella posizione giusta. Le istruzioni in Info spiegano come collegarlo.
**Criteri di accettazione:**
- [ ] In "Prova pad" tutti i 17 tasti e le due levette corrispondono a quelli stampati sul pad, in modalità X
- [ ] In modalità S, A/B e X/Y non sono invertiti
**Verifica:**
- [ ] Compilazione ok, prova in auto con "Prova pad"
**Dipendenze:** T2
**File:** `PadManager.kt`, `InfoActivity.kt`, `assets/lib/mg4pad.js`
**Dimensione:** S

## Checkpoint 1
- [ ] Nessun riavvio aprendo "Collega pad" o accendendo il pad già associato
- [ ] Log dell'auto pulito (overlay spento, servizio HID di fabbrica)
- [ ] Deciso con Ernesto il messaggio per gli utenti nel gruppo Telegram

---

## Fase 2: Lingue

### T5: Struttura delle lingue + Home, Giochi, Info
**Descrizione:** le frasi di Home, Giochi e Info passano dal codice a `res/values/strings.xml` (italiano) e `res/values-en/strings.xml` (inglese). È la fetta che fissa il modo di lavorare per le altre schermate.
**Criteri di accettazione:**
- [ ] Con l'auto in inglese, Home, Giochi e Info sono tutte in inglese
- [ ] Con l'auto in italiano nulla cambia rispetto a oggi
**Verifica:**
- [ ] Compilazione ok, `lint` senza `MissingTranslation`
- [ ] Prova in auto cambiando lingua di sistema
**Dipendenze:** domanda aperta 1 (lingue)
**File:** `HomeActivity.kt`, `GamesActivity.kt`, `InfoActivity.kt`, `res/values/strings.xml`, `res/values-en/strings.xml`
**Dimensione:** M

### T6: Lingue nelle altre schermate
**Descrizione:** come T5, per Scarica giochi, Retro, Collega pad, Prova volante e i dialoghi del gioco.
**Criteri di accettazione:**
- [ ] `grep` sulle classi Kotlin non trova più frasi italiane per l'utente (restano solo i messaggi di log)
- [ ] Tutte le schermate seguono la lingua dell'auto
**Verifica:**
- [ ] Compilazione ok, prova in auto in inglese
**Dipendenze:** T5
**File:** `CatalogActivity.kt`, `RetroActivity.kt`, `BtPadActivity.kt`, `KeyTestActivity.kt`, `GameActivity.kt` (+ strings)
**Dimensione:** M

### T7: Nome e descrizione dei giochi in più lingue
**Descrizione:** in `game.json`, `nome` e `descrizione` accettano anche `{ "it": ..., "en": ... }`. `crea_catalogo.py` li copia in `catalog.json`, e app e catalogo scelgono la lingua dell'auto, con l'italiano come riserva. I giochi esistenti si aggiornano con entrambe le lingue.
**Criteri di accettazione:**
- [ ] Un `game.json` con stringa semplice funziona come oggi
- [ ] In inglese la griglia Giochi e Scarica giochi mostrano i nomi inglesi
**Verifica:**
- [ ] `python3 catalogo/crea_catalogo.py` senza errori, Action `catalogo.yml` verde
- [ ] `curl -A "MG4Games/x" -H "X-Auto-Id: mg4g-prova-claude-01" https://mg4-games.ernesto-micco2026.workers.dev/catalog.json` mostra i campi
**Dipendenze:** T5
**File:** `catalogo/crea_catalogo.py`, `catalogo/giochi/*/game.json`, `GameLibrary.kt`, `CatalogActivity.kt`
**Dimensione:** M

## Checkpoint 2
- [ ] Nessun testo italiano con l'auto in inglese, e viceversa
- [ ] I giochi già scaricati si aprono come prima

---

## Fase 3: Giochi

### T8: Lingua dentro i giochi
**Descrizione:** `MG4Host.lang()` restituisce la lingua dell'auto e `mg4-bridge.js` la passa ai giochi. Arena e i giochi del catalogo traducono titolo, istruzioni e messaggi a schermo con una tabella per gioco.
**Criteri di accettazione:**
- [ ] In inglese Arena e gli 8 giochi del catalogo mostrano testi inglesi
- [ ] Senza `MG4Host` (browser normale) i giochi usano l'italiano
**Verifica:**
- [ ] Compilazione ok, catalogo ripubblicato, prova di 2 giochi in auto per lingua
**Dipendenze:** T7
**File:** `GameActivity.kt`, `catalogo/strumenti/mg4-bridge.js`, `assets/games/arena/game.js`, testi dei giochi
**Dimensione:** M

### T9: Catalogo, gruppo 2a: Brickout, 2048, Sokoban
**Descrizione:** portare tre giochi di LittleJS Arcade (Frank Force, MIT) con `porta-littlejs.js`, testi in IT/EN, `game.json` con autore, licenza, sorgente e adattamento, e `LICENSE.txt`.
**Criteri di accettazione:**
- [ ] I tre giochi compaiono in Scarica giochi, si scaricano e si giocano con il pad
- [ ] FPS nei log sopra 50 sulla WebView 66
**Verifica:**
- [ ] Prova in Chromium a 1920×720 con Playwright, poi Action `catalogo.yml` verde e prova in auto
**Dipendenze:** T8
**File:** `catalogo/giochi/{brickout,2048,sokoban}/*`
**Dimensione:** M

### T10: Catalogo, gruppo 2b: Reversi, Sudoku, Klondike
**Descrizione:** come T9, per altri tre giochi (o quelli scelti da Ernesto).
**Criteri di accettazione:** come T9
**Verifica:** come T9
**Dipendenze:** T9
**File:** `catalogo/giochi/{reversi,sudoku,klondike}/*`
**Dimensione:** M

## Checkpoint 3
- [ ] Catalogo aggiornato senza nuova versione dell'app
- [ ] Ogni gioco nuovo ha autore, licenza e sorgente
- [ ] Revisione con Ernesto prima di altri giochi
