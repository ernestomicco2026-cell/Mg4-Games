# Piano di lavoro: MG4 Games dopo la 0.4.15

Spec di partenza: non c'è uno SPEC.md. Il piano nasce dalle richieste fatte in chat e dallo stato del repo al 26/11/2026 (versione 0.4.15, nello Store come BETA).

## Panoramica

Restano aperti tre fronti:

1. **Pad.** Il log del 25/11 alle 16:46 ha chiarito i riavvii. È il kernel dell'auto ad andare in panic (`Unable to handle kernel NULL pointer dereference` in `hid_add_device`, chiamata da `uhid_device_add_worker`) quando Android crea il dispositivo di input per un pad Bluetooth. Non c'entrano l'app né il Bluetooth: con il kernel di fabbrica ogni pad Bluetooth fa riavviare l'auto. Il pad USB segue un'altra strada nel kernel (`usbhid`, non `uhid`), quindi è la prima cosa da verificare.
2. **Lingue.** Tutto deve essere multilingua, giochi compresi. Oggi l'app ha circa 104 frasi italiane scritte direttamente nel codice Kotlin e 3 in `strings.xml`. Nome e descrizione dei giochi in `game.json` sono solo in italiano.
3. **Catalogo.** Il secondo gruppo di giochi LittleJS (MIT, autori citati) va nel catalogo, senza nuove versioni dell'app.

WebView, giochi con AI e prova 3D restano fuori da questo piano (vedi "Fuori dal piano").

## Decisioni

- **Pad Bluetooth senza il kernel (scelta del 26/11).** Il crash avviene solo quando Android crea il dispositivo di input (`uhid`). L'app quindi apre da sola i due canali L2CAP del profilo HID del pad (0x11 controllo, 0x13 dati), legge i pacchetti e li passa a `PadManager` come un pad in più. Il profilo pad di sistema resta spento. Si parte dalla modalità Switch (S), che ha un formato documentato; la modalità Xbox (X) per ora viene solo registrata nel log.
- **Ripristino automatico al primo avvio della versione nuova.** Con l'overlay acceso, un pad già associato si ricollega da solo appena viene acceso e fa ripartire l'auto in loop. Quindi la versione nuova spegne l'overlay, rimette il servizio HID di fabbrica e dimentica i pad associati, una volta sola, scrivendolo nel log.
- **Lingue con il sistema Android standard.** `values/` per l'italiano (lingua base, come oggi) e `values-en/` per l'inglese. L'app segue la lingua dell'auto. Nei giochi la lingua passa da `MG4Host.lang()`. In `game.json` i campi `nome` e `descrizione` possono diventare oggetti `{ "it": ..., "en": ... }`, e la stringa semplice continua a funzionare per i giochi già pubblicati.
- **Le fette sono verticali.** Ogni compito lascia una versione installabile e provabile in auto (schermate tradotte a gruppi, giochi portati a gruppi di tre).
- **Il repo non ha test automatici.** La verifica di ogni compito è: compilazione (`gradle assembleRelease -q --no-daemon --max-workers=1`), installazione dallo Store e controllo del log dell'auto in `mg4-launcher-logs/GAMES/<id>/`.

## Grafo delle dipendenze

```
T1 Release 0.4.15 su GitHub (indipendente)

T2 Prova pad USB (in auto, nessun codice)
 ├── T3 Pad Bluetooth bloccati + ripristino automatico  (si fa comunque, l'esito di T2 cambia solo i testi)
 └── T4 Pad USB rifiniti (solo se T2 va bene)

T5 Lingue: struttura + Home/Giochi/Info
 ├── T6 Lingue: tutte le altre schermate
 └── T7 Lingue: nome e descrizione dei giochi (game.json, catalogo, app)
      └── T8 Lingue dentro i giochi (MG4Host.lang + giochi già pubblicati)
           └── T9, T10 Nuovi giochi del catalogo, già multilingua
```

## Elenco dei compiti

### Fase 1: Pad (rischio alto, prima di tutto)
- [ ] T1: Release v0.4.15 su GitHub
- [ ] T3: Ripristino automatico del profilo pad e collegamento diretto (0.4.16)
- [ ] T3b: Lettura dei tasti in modalità Switch rifinita con i dati del log (assi, croce, A/B)
- [ ] T2: Prova del pad USB in auto (facoltativa, serve solo se il diretto non va)
- [ ] T4: Pad USB rifiniti (solo se si usa l'USB)

### Checkpoint 1
- [ ] Nessun riavvio aprendo "Collega pad" o accendendo il pad già associato
- [ ] Log dell'auto: overlay spento, servizio HID di fabbrica, nessun pad associato
- [ ] Deciso con Ernesto cosa dire agli utenti sui pad (solo USB?)

### Fase 2: Lingue
- [ ] T5: Struttura delle lingue + Home, Giochi, Info
- [ ] T6: Lingue nelle altre schermate
- [ ] T7: Nome e descrizione dei giochi in più lingue

### Checkpoint 2
- [ ] Con l'auto in inglese nessuna schermata mostra testo italiano (e viceversa)
- [ ] I giochi già scaricati continuano a funzionare

### Fase 3: Giochi
- [ ] T8: Lingua dentro i giochi (bridge + giochi già pubblicati)
- [ ] T9: Catalogo, gruppo 2a: Brickout, 2048, Sokoban
- [ ] T10: Catalogo, gruppo 2b: Reversi, Sudoku, Klondike

### Checkpoint 3
- [ ] Catalogo aggiornato senza nuova versione dell'app
- [ ] Ogni gioco nuovo ha autore, licenza e sorgente in game.json e LICENSE.txt

### Fase AI (richiesta del 26/11, dopo l'aggiornamento della WebView a 138)
- [ ] A1: Worker `mg4-games`: rotte `/ai/quiz`, `/ai/storia`, `/ai/immagine`, `/ai/stato` con Workers AI, limiti per auto e totali, riuso delle domande (codice in `cloudflare/ai.js`, da pubblicare con `cloudflare/prompt-cloudflare-ai.md`)
- [ ] A2: App 0.4.17: ponte `MG4Host.ai(id, percorso, json)` che chiama il Worker con l'ID dell'auto e restituisce il risultato al gioco; `MG4Host.lang()`
- [ ] A3: Quiz AI nel catalogo (1–4 giocatori, categorie, difficoltà, round con immagine)
- [ ] A4: Avventura illustrata nel catalogo (5 generi, 3 scelte col pad, voto in più giocatori, un'immagine per scena)

### Checkpoint AI
- [ ] Le quattro rotte rispondono con l'ID di prova e rifiutano senza ID
- [ ] Una partita di quiz e una di avventura complete in auto, in italiano e in inglese
- [ ] Contatori del giorno sotto i limiti, nessun costo su Cloudflare

### Fase 3D (richiesta del 26/11)
- [ ] G1: Kart elettrico (three.js, low-poly, piste inventate, 1–4 giocatori a schermo diviso, potenziamenti; modelli CC0 di Kenney/Quaternius con autori citati)
- [ ] G2: Arena laser (prima persona stile laser game, niente sangue, contro il computer o in 2 a schermo diviso)

### Fase giochi PC liberi (WebAssembly)
- [ ] P1: Freedoom (motore Doom libero + dati Freedoom BSD) come prova delle prestazioni WebAssembly sull'auto
- [ ] P2: OpenArena (ioquake3 + dati liberi), se P1 gira bene
- [ ] P3: valutare SuperTuxKart (probabilmente troppo pesante)
- Regola: solo giochi con codice e dati liberi, oppure motori liberi con i dati messi dall'utente (come le ROM). Mai reverse engineering di giochi commerciali.

## Rischi

| Rischio | Impatto | Cosa si fa |
|---|---|---|
| Anche il pad USB manda in panic il kernel (il problema sta in `hid_add_device`, che usa anche `usbhid`) | Alto | T2 viene prima di tutto. Se succede, i pad si possono usare solo con un kernel corretto: fuori dalla portata di un'app. Si ripiega su volante e touch |
| L'auto si riavvia di nuovo durante T2 | Medio | Prova ad auto ferma. Con la 0.4.15 il log parte da solo dopo il riavvio e contiene `SYSTEM_LAST_KMSG` |
| Il ripristino automatico non riesce a togliere l'overlay | Medio | Il log riporta l'esito. Resta il pulsante "Ripristina" a mano |
| I giochi LittleJS hanno testi nel codice, difficili da tradurre | Basso | Si traduce solo il testo a schermo (titolo, istruzioni, punteggio) con una piccola tabella per gioco |
| L'AI sbaglia una risposta del quiz | Medio | Modello grande (Llama 3.3 70B), regola "non inventare", controllo del formato. Più avanti, segnalazione col pad |
| Quota gratuita di Workers AI finita | Medio | Limiti per auto e totali, riuso delle serie di domande, messaggio chiaro nel gioco |
| Il catalogo pubblica un gioco rotto per tutti | Medio | Prima si prova con l'ID di prova `mg4g-prova-claude-01`, poi si pubblica |

## Domande aperte

1. **Lingue:** solo italiano e inglese, o anche altre (tedesco, francese, spagnolo)? Ogni lingua in più vuol dire tradurre circa 110 frasi dell'app e i testi di ogni gioco.
2. **Pad Bluetooth:** blocco totale, come proposto, o un interruttore nascosto per chi vuole provare a suo rischio? Io proporrei il blocco totale, perché un riavvio in marcia, anche se l'app si usa da fermi, non è accettabile.
3. **Giochi del gruppo 2:** vanno bene questi sei, o preferisci altri titoli dalla lista (Speedway, Powerwing, Protector, Astroblast, Moon Lander)? Gli ultimi sono più "da pad" e senza pad hanno poco senso.
4. **Pad USB:** hai un cavo USB-C per il pad e una presa USB dati in auto? Senza, T2 non si può fare.

## Fuori dal piano

- Aggiornamento WebView: dipende dal progetto MG4 Browser.
- Giochi con AI (Workers AI): ancora un'idea, va scelto prima il gioco.
- Prova 3D (three.js): dopo l'aggiornamento della WebView.
- Emulatore NES nel catalogo invece che nell'app.
