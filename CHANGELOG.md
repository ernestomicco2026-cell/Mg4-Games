# MG4 Games — versioni / changelog

[Italiano](#italiano) · [English](#english)

## Italiano

#### 0.7.6
- **Solo ad auto ferma**: su SWI69 e SWI132 marcia e velocità arrivano dal CarService dell'auto, così da fermi in P i giochi si sbloccano. Se l'auto non dà nessun dato, la schermata lo dice e i giochi restano bloccati per sicurezza.
- **Schermata principale**: X per chiudere l'app e ingranaggio nel formato comune delle app MG4, raggiungibili anche con il pad.
- **Licenza**: nuova voce in Impostazioni → Sistema con la licenza GNU GPL-3.0 o successive, il codice sorgente e le parti di terzi.
- **Icona**: versione chiara per il tema giorno.

#### 0.7.5
- **Log**: invio automatico solo in presenza di novità (errori, nuova versione), altrimenti al massimo uno al giorno; log più leggeri; «Invia log ora» sempre disponibile.
- **Pad Bluetooth**: se l'accoppiamento non riesce, l'app indica il motivo e come rimettere il pad in accoppiamento.

#### 0.7.4
- **Solo ad auto ferma, davvero**: MG4 Games legge marcia e velocità dall'auto (come il MG4 Launcher, con il GPS solo come riserva). Se la leva non è in P o si va sopra 8 km/h, il gioco va in pausa, anche l'audio, sotto un velo «Solo ad auto ferma»; da fermi in P riprende da solo. In marcia non si aprono giochi nuovi. Se l'auto non dà nessun dato, per sicurezza si considera in marcia.
- **Riavvio dell'infotainment** (schermata del pad Bluetooth): ora si fa solo in P e sotto 1 km/h, altrimenti l'app dice «Solo ad auto ferma».
- **Ingranaggio e X uguali al launcher**: stesso disegno, misura e colori del MG4 Launcher; la X chiude le Impostazioni.
- **Motore web**: prima dell'aggiornamento al 138 la verifica non segna più un errore ma «da fare»; con un motore vecchio la schermata del gioco avvisa che alcuni giochi potrebbero non partire.

#### 0.7.3
- **Giochi che si chiudevano**: il "crash" del motore web visto nei log arrivava alla chiusura del gioco, perché la pagina veniva distrutta mentre era ancora sullo schermo. Ora il gioco si chiude nell'ordine giusto. Se il motore web si ferma davvero durante una partita, l'app non si chiude più: scrive "Il gioco si è chiuso, lo riapro" e lo riapre una volta; se succede di nuovo subito, torna all'elenco dei giochi.
- **Icone dei giochi**: se un'icona non arriva, al suo posto c'è quella di riserva e l'app riprova da sola dopo 2, 10, 30 e 120 minuti, solo quando c'è rete. Le icone scaricate restano sull'auto. Attesa più lunga per le reti lente dell'auto; nel log al massimo una riga al giorno per icona.
- **Pad Bluetooth**: dopo l'accoppiamento l'app non chiama più il pad nello stesso momento in cui il pad chiama l'auto, perché i due tentativi si bloccavano a vicenda. Ora l'app aspetta: basta premere Home (o PS) sul pad. Un solo tentativo alla volta, mai durante un accoppiamento. I pad ricordati si ricollegano quando li accendi; il tasto A nella schermata del pad prova ancora a chiamarlo dall'auto. Se l'accoppiamento non riesce, l'app lo dice e spiega come mettere in accoppiamento quel tipo di pad (Switch, Xbox, PS); il pad viene dimenticato una volta sola, mai da solo di continuo. Il Bluetooth dell'auto non viene toccato e il telefono resta collegato.
- **Log e verifiche**: nuove verifiche sui crash dei giochi, sulle icone e sull'accoppiamento dei pad; righe dei pad più chiare, sempre con gli ultimi 4 caratteri soltanto.

#### 0.7.2
- **Motore web aggiornato**: il motore web aggiornato si installa anche da MG4 Games, così Kart elettrico e gli altri giochi web funzionano su tutte le auto. È la stessa WebView 138 di MG4 Browser (243 MB, a pezzi da 8 MB con controllo di ciascuno): se c'è già, non si scarica niente. In Wi-Fi si scarica e si installa da sola alla prima apertura; con la connessione dati l'app chiede prima. Finché manca, la scheda dei giochi web dice "Serve il motore web aggiornato (243 MB) — Scarica"; gli emulatori funzionano anche senza. Non si installa mai durante una partita.
- **Catalogo**: se il servizio risponde "auto non riconosciuta", l'app rifà la registrazione e riprova una volta.

#### 0.7.1
- **Wi-Fi o dati**: in Wi-Fi giochi, emulatori e copertine si scaricano da soli. Con la connessione dati dell'auto l'app chiede prima, con il peso in MB ("Più tardi" di serie). Se a metà il Wi-Fi passa ai dati, lo scaricamento va in pausa e l'app chiede; quando torna il Wi-Fi riparte da solo. Nuova voce in **Impostazioni → Sistema**.
- **Prima apertura**: sulle auto nuove il catalogo veniva chiesto prima che l'auto finisse di registrarsi, e il servizio rispondeva "auto non riconosciuta". Ora aspetta la registrazione, così i giochi del catalogo compaiono subito.
- **Icona nuova** sul modello delle altre app MG4: riquadro scuro, pad bianco, riga arancione.
- **Disinstalla** in fondo a Impostazioni → Sistema ora è rosso e chiede conferma. Prima di togliere l'app rimette tutto com'era: MG4 Games esce dall'accessibilità, profilo pad e fix Bluetooth tornano di fabbrica se erano stati toccati.
- **Log**: anche i pad USB compaiono solo con il tipo, mai con il nome. Senza pad la verifica dice "non disponibile" invece di dare errore.

#### 0.7.0
- **Pad Bluetooth**: se il primo collegamento non riesce l'app riprova da sola; si ricorda i pad già collegati e li ricollega quando li accendi con MG4 Games aperta. Legge i formati Switch, Xbox e PS4; se il formato non è conosciuto lo dice. Si collegano solo i pad, mai telefoni o altri dispositivi. In "Collega pad Bluetooth" c'è il disegno del pad che si illumina con i tasti.
- **Due pad insieme** e nuova schermata **Giocatori** (giocatore 1 arancione, giocatore 2 verde). Se un pad si stacca durante un gioco, il gioco va in pausa e lo dice. Etichetta **2 giocatori** nella scheda dei giochi adatti.
- **Sicurezza**: se il profilo pad di sistema si riaccende o un pad si collega "da Android", l'app lo stacca subito e lo scrive nel log.
- **Giochi nuovi** nel catalogo: Scia luminosa e Calcio elettrico (nostri, anche in due), Radius Raid (Jack Rugile, MIT), Hextris (Logan Engstrom e Garrett Finucane, GPL-3.0), 2048 (Gabriele Cirulli, MIT). Da Hextris sono stati tolti pubblicità, statistiche e invii in rete.
- **Lingue**: tutti i giochi hanno i testi in 8 lingue; i giochi LittleJS hanno le scritte che mancavano e scrivono nel log quelle ancora senza traduzione. Controllo automatico in `strumenti/controlla-testi.py`.
- **Log**: niente più nomi dei pad né indirizzi Bluetooth completi, solo tipo e ultimi 4 caratteri. Verifiche automatiche (pad, giocatori, lingua, giochi nuovi, profilo pad) nel log e per MG4 Collaudo.
- **Touch**: le schede in alto nella Home ora cambiano anche al tocco.

#### 0.6.1
- **Touch**: nella Home il carosello si ferma sul gioco dove stacchi il dito e lo sceglie. Il primo tocco su un'icona la sceglie, il secondo la apre. Il pulsante arancione si può toccare e si cambia gioco anche trascinando sotto la fila. Nelle Impostazioni le sezioni a sinistra si aprono col dito.

#### 0.6.0
- **Nuova Home a carosello**: schede per gruppo in alto, icone grandi al centro, sotto nome, dettagli e pulsante. I giochi da scaricare sono nella stessa fila.
- **Icone nuove** per tutti i giochi e le console.
- **Emulatori**: oltre al NES c'è il **Game Boy / Color** (GameBoy-Online, MIT). **Master System / Game Gear** (jsSMS, GPL-3) si scarica a parte dal catalogo, con licenza e sorgenti.
- **Impostazioni** rifatte come nel launcher: sezioni a sinistra, interruttori e pulsanti a destra. Da qui si tolgono i giochi scaricati e si disinstalla l'app.

#### 0.5.9
- **Pad Bluetooth funzionanti** (sperimentale, solo firmware SWI68 R69): in **Info → Collega pad Bluetooth** c'è **Installa fix**. Aggiorna l'app Bluetooth dell'auto perché accetti i pad, senza toccare i file di sistema. Si toglie con **Ripristina Bluetooth originale**. Provato con un pad Xbox compatibile.
- L'app legge i pad **Xbox** (anche compatibili) oltre allo Switch Pro Controller.
- Nei menu il pad e i tasti del volante **muovono la selezione** e si vede dove sei; tenendo premuto scorre da sola.
- Il pad comanda solo MG4 Games.
- Nel log c'è anche lo stato del fix Bluetooth e il testo dei crash del Bluetooth.

#### 0.5.1
- Invio dei log più sicuro (tramite server ponte).
- **App e giochi in 8 lingue**: italiano, inglese, spagnolo, tedesco, francese, polacco, turco e portoghese. Si usa la lingua dell'auto; per le altre lingue, l'inglese.
- Quiz AI e Avventura illustrata scrivono nella lingua dell'auto.
- Il riquadro **AI** della home apre il catalogo dei giochi.
- Icona con i colori MG4.
- Tolto il vecchio codice che attivava il profilo pad di sistema: resta solo il ripristino. L'app non chiede più il permesso di installare app.

#### 0.5.0
- **Quattro giochi nuovi** nel catalogo: **Kart elettrico** e **Arena laser** in 3D, **Quiz AI** e **Avventura illustrata** con l'intelligenza artificiale (servono internet; gratis, con un limite al giorno per auto).
- I giochi possono usare l'AI tramite l'app, senza vedere l'identificativo dell'auto, e conoscono la lingua dell'auto.
- I giochi 3D chiedono una WebView aggiornata: con quella di serie dell'auto possono non partire.

#### 0.4.16
- **Pad Bluetooth collegato direttamente dall'app**: il pad non passa più dal profilo pad di Android, che sulla MG4 fa andare in errore il kernel e riavviare l'infotainment. L'app legge da sola i tasti del pad (per ora in modalità Switch).
- Al primo avvio l'app spegne il profilo pad di sistema acceso dalle versioni precedenti e riavvia il Bluetooth una volta.
- Tolto il pulsante "Attiva profilo pad".

#### 0.4.15
- **Log**: se l'infotainment si riavvia durante la prova del pad, al riavvio l'app manda il log da sola; nei log ci sono l'elenco dei crash e il dettaglio di riavvii e crash del sistema.

#### 0.4.14
- **Log**: ora leggono davvero i crash salvati da Android e riportano il motivo dell'ultimo riavvio dell'infotainment.

#### 0.4.13
- **Tutto schermo in ogni schermata**: niente barra di stato né barra di navigazione anche nei menu, nelle impostazioni e nelle finestre di conferma; se il sistema le rimostra, l'app le nasconde di nuovo.

#### 0.4.12
- **Log**: ogni invio riporta i crash e i riavvii recenti dell'infotainment.

#### 0.4.11
- **Collega pad Bluetooth**: dopo l'associazione l'app aspetta che l'auto legga il pad prima di collegarlo, e riprova se serve. Corretta la schermata che restava aperta due volte. Il log riporta anche crash e riavvii recenti.

#### 0.4.10
- **Collega pad Bluetooth**: scritte più grandi e messaggio chiaro quando l'auto rifiuta il pad nella modalità in cui è acceso.

#### 0.4.9
- **Collega pad Bluetooth**: ricerca e associazione solo in Bluetooth classico, con un secondo tentativo automatico. Il log riporta anche la configurazione del Bluetooth dell'auto.

#### 0.4.8
- **Collega pad Bluetooth**: mentre la schermata è aperta l'app registra tutti i messaggi del Bluetooth dell'auto, per capire perché l'associazione del pad viene annullata.

#### 0.4.7
- **Collega pad Bluetooth**: associazione solo su Bluetooth classico dopo aver fermato la ricerca; se l'auto la rifiuta, l'app prova a collegare direttamente il pad. Il log riporta il motivo dell'errore e i messaggi del Bluetooth dell'auto.

#### 0.4.6
- **Attiva profilo pad**: corretta l'installazione del pacchetto, che il sistema dell'auto rifiutava ("Not allowed to install non-system apps on internal storage"). L'esito resta scritto nella schermata.

#### 0.4.5
- **Attiva profilo pad** (Info → Collega pad Bluetooth): il Bluetooth dell'auto ha già il supporto per pad e tastiere, ma
  il produttore lo tiene spento. MG4 Games lo accende con un piccolo pacchetto firmato e, dopo un riavvio, il pad si può
  associare. Sperimentale e reversibile con **Ripristina**.

#### 0.4.4
- **Collega pad Bluetooth** (in Info): cerca, associa e collega il pad direttamente dall'app, anche se le impostazioni
  dell'auto mostrano solo i telefoni. Serve che il sistema dell'auto abbia il profilo per i pad (HID): la schermata lo dice.

#### 0.4.3
- **Registrazione dell'auto** sul servizio dei giochi, senza chiavi dentro l'app; scritta "Registrazione auto" in Info.

#### 0.4.2
- **Comandi al volante**: il joystick destro del volante fa da pad nei giochi e nei menu. Si attiva da Info.

#### 0.4.1
- **Prova volante** in Info: mostra quali tasti del volante arrivano all'app.

#### 0.4.0
- **Log automatici**, come nelle altre app MG4, e nuova schermata **Info** con stato dei log, pad, WebView e crediti.
- **Sette giochi liberi** nel catalogo: Tank Combat, Gem Fighter, Emoji Survivors, Snake, Scacchi, Dama, Forza quattro.
- **Retro**: emulatore NES con le tue ROM, da memoria interna o chiavetta USB.
- **Uscita col pad** da qualsiasi gioco: tasto Home, oppure Select + Start.

#### 0.3.1
- Firmata con la stessa chiave delle altre app MG4.

#### 0.3.0
- **Scarica giochi**: catalogo online con installazione, aggiornamento e rimozione dei giochi.
- Primo gioco del catalogo: **Prova pad**.

#### 0.2.0
- Elenco giochi e primo gioco, **Arena**, con avversario al computer, potenziamenti e pausa.

#### 0.1.0
- Prima versione: home a tessere navigabile con il pad.

## English

#### 0.7.6
- **Parked only**: on SWI69 and SWI132 gear and speed come from the car's CarService, so games unlock when parked in P. If the car gives no data, the screen says so and games stay locked for safety.
- **Main screen**: X to close the app and gear in the common MG4 app format, also reachable with the pad.
- **Licence**: new item in Settings → System with the GNU GPL-3.0 or later licence, the source code and the third-party parts.
- **Icon**: light version for the day theme.

#### 0.7.5
- **Logs**: automatic upload only when something new happens (errors, new version), otherwise at most once a day; lighter logs; "Send logs now" always available.
- **Bluetooth pad**: when pairing fails, the app shows the reason and how to put the pad back in pairing mode.

#### 0.7.4
- **Parked only, for real**: MG4 Games reads the gear and speed from the car (like MG4 Launcher, with GPS only as a fallback). If the selector is not in P or the car goes above 8 km/h, the game pauses, sound included, under a "Only when the car is parked" veil; it resumes by itself when stopped in P. No new games can be opened while driving. If the car gives no data at all, it is treated as moving for safety.
- **Infotainment restart** (Bluetooth pad screen): now only in P and below 1 km/h, otherwise the app says "Only when the car is parked".
- **Gear and X like the launcher**: same drawing, size and colours as MG4 Launcher; the X closes Settings.
- **Web engine**: before the update to 138 the check no longer reports an error but "to do"; with an old engine the game screen warns that some games may not start.

#### 0.7.3
- **Games closing**: the web engine "crash" seen in the logs happened when a game was closed, because the page was destroyed while still on screen. Games now close in the right order. If the web engine really stops during a game, the app no longer closes: it shows "The game closed, reopening it" and reopens it once; if it happens again straight away, it goes back to the game list.
- **Game icons**: if an icon does not arrive, a fallback icon is shown and the app retries by itself after 2, 10, 30 and 120 minutes, only when there is a network. Downloaded icons stay on the car. Longer wait for the car's slow networks; at most one log line per day per icon.
- **Bluetooth pads**: after pairing the app no longer calls the pad at the same moment the pad calls the car, because the two attempts blocked each other. The app now waits: just press Home (or PS) on the pad. One attempt at a time, never during pairing. Remembered pads reconnect when you switch them on; the A button on the pad screen still tries to call it from the car. If pairing fails, the app says so and explains how to put that kind of pad in pairing mode (Switch, Xbox, PS); the pad is forgotten only once, never over and over by itself. The car's Bluetooth is not touched and the phone stays connected.
- **Logs and checks**: new checks for game crashes, icons and pad pairing; clearer pad lines, always with the last 4 characters only.

#### 0.7.2
- **Updated web engine**: the updated web engine is now installed by MG4 Games too, so Electric kart and the other web games work on every car. It is the same WebView 138 as MG4 Browser (243 MB, in 8 MB pieces, each one checked): if it is already there, nothing is downloaded. On Wi-Fi it downloads and installs by itself at first start; on the data connection the app asks first. Until it is there, web game cards say "Needs the updated web engine (243 MB) — Download"; emulators work without it. It never installs during a game.
- **Catalogue**: if the service answers "car not recognised", the app registers again and retries once.

#### 0.7.1
- **Wi-Fi or data**: on Wi-Fi games, emulators and covers download by themselves. On the car's data connection the app asks first and shows the size in MB ("Later" is the default). If Wi-Fi drops to data halfway through, the download pauses and the app asks; when Wi-Fi is back it resumes by itself. New option in **Settings → System**.
- **First start**: on new cars the catalogue was requested before the car had finished registering, and the service answered "car not recognised". Now it waits for the registration, so the catalogue games show up at once.
- **New icon** matching the other MG4 apps: dark tile, white pad, orange line.
- **Uninstall** at the bottom of Settings → System is now red and asks for confirmation. Before removing the app it puts everything back: MG4 Games leaves accessibility, and the pad profile and Bluetooth fix go back to factory if they had been changed.
- **Logs**: USB pads also appear only with their type, never their name. With no pad the check says "not available" instead of failing.

#### 0.7.0
- **Bluetooth pads**: if the first connection fails the app retries by itself; it remembers the pads already connected and reconnects them when you switch them on with MG4 Games open. It reads Switch, Xbox and PS4 formats and says so when a format is unknown. Only pads are connected, never phones or other devices. "Connect Bluetooth pad" shows a pad drawing that lights up with the buttons.
- **Two pads together** and a new **Players** screen (player 1 orange, player 2 green). If a pad disconnects during a game, the game pauses and says so. **2 players** label on the games that support it.
- **Safety**: if the system pad profile comes back on or a pad connects "through Android", the app disconnects it at once and logs it.
- **New games** in the catalogue: Light trail and Electric football (ours, two players too), Radius Raid (Jack Rugile, MIT), Hextris (Logan Engstrom and Garrett Finucane, GPL-3.0), 2048 (Gabriele Cirulli, MIT). Ads, analytics and network calls were removed from Hextris.
- **Languages**: every game has its texts in 8 languages; the LittleJS games got their missing texts and log any text still untranslated. Automatic check in `strumenti/controlla-testi.py`.
- **Logs**: no more pad names or full Bluetooth addresses, only type and last 4 characters. Automatic checks (pads, players, language, new games, pad profile) in the log and for MG4 Collaudo.
- **Touch**: the tabs at the top of Home now switch on touch too.

#### 0.6.1
- **Touch**: on the Home screen the carousel stops on the game where you lift your finger and selects it. The first tap on an icon selects it, the second opens it. The orange button can be tapped, and you can switch game by swiping below the row too. In Settings, the sections on the left open with a tap.

#### 0.6.0
- **New carousel home**: group tabs at the top, big icons in the middle, name, details and button below. Games to download sit in the same row.
- **New icons** for every game and console.
- **Emulators**: **Game Boy / Color** (GameBoy-Online, MIT) joins the NES. **Master System / Game Gear** (jsSMS, GPL-3) is a separate catalog download, with licence and sources.
- **Settings** redone like the launcher: sections on the left, switches and buttons on the right. Remove downloaded games and uninstall the app from here.

#### 0.5.9
- **Bluetooth pads working** (experimental, SWI68 R69 firmware only): **Info → Connect Bluetooth pad** has **Install fix**. It updates the car Bluetooth app so it accepts pads, without touching system files. Remove it with **Restore original Bluetooth**. Tested with a compatible Xbox pad.
- The app reads **Xbox** pads (compatible ones too) besides the Switch Pro Controller.
- In menus the pad and the steering wheel keys **move the selection** and you can see where you are; holding scrolls by itself.
- The pad controls MG4 Games only.
- The log also has the Bluetooth fix status and the text of Bluetooth crashes.

#### 0.5.1
- Safer log upload (through a relay server).
- **App and games in 8 languages**: Italian, English, Spanish, German, French, Polish, Turkish and Portuguese. The car language is used; for other languages, English.
- AI Quiz and Illustrated adventure write in the car language.
- The home **AI** tile opens the games catalogue.
- Icon in MG4 colours.
- Removed the old code that turned on the system pad profile: only the restore is left. The app no longer asks for permission to install apps.

#### 0.5.0
- **Four new games** in the catalogue: **Electric kart** and **Laser arena** in 3D, **AI Quiz** and **Illustrated adventure** with artificial intelligence (internet needed; free, with a daily limit per car).
- Games can use the AI through the app, without seeing the car identifier, and know the car language.
- The 3D games need an updated WebView: with the car's stock one they may not start.

#### 0.4.16
- **Bluetooth pad connected directly by the app**: the pad no longer goes through Android's pad profile, which on the MG4 crashes the kernel and reboots the infotainment. The app reads the pad's buttons itself (Switch mode for now).
- On first start the app turns off the system pad profile enabled by earlier versions and restarts Bluetooth once.
- Removed the "Enable pad profile" button.

#### 0.4.15
- **Logs**: if the infotainment reboots while testing the pad, the app sends the log by itself after the reboot; logs list all crashes and give details of reboots and system crashes.

#### 0.4.14
- **Logs**: they now actually read the crashes saved by Android and record why the infotainment last rebooted.

#### 0.4.13
- **Full screen on every screen**: no status bar or navigation bar in menus, settings and confirmation dialogs too; if the system shows them again, the app hides them.

#### 0.4.12
- **Logs**: every upload includes recent infotainment crashes and reboots.

#### 0.4.11
- **Connect Bluetooth pad**: after pairing the app waits for the car to read the pad before connecting it, and retries if needed. Fixed the screen staying open twice. The log also records recent crashes and reboots.

#### 0.4.10
- **Connect Bluetooth pad**: larger text and a clear message when the car rejects the pad in its current mode.

#### 0.4.9
- **Connect Bluetooth pad**: search and pairing over classic Bluetooth only, with an automatic second attempt. The log also records the car's Bluetooth configuration.

#### 0.4.8
- **Connect Bluetooth pad**: while the screen is open the app records all of the car's Bluetooth messages, to find out why pad pairing gets cancelled.

#### 0.4.7
- **Connect Bluetooth pad**: pairing over classic Bluetooth only, after the scan has stopped; if the car rejects it, the app tries to connect the pad directly. The log records the failure reason and the car's Bluetooth messages.

#### 0.4.6
- **Enable pad profile**: fixed the package install, which the car system rejected ("Not allowed to install non-system apps on internal storage"). The result now stays on screen.

#### 0.4.5
- **Enable pad profile** (Info → Collega pad Bluetooth): the car's Bluetooth already supports pads and keyboards, but the
  manufacturer keeps it switched off. MG4 Games switches it on with a small signed package and, after a restart, the pad
  can be paired. Experimental, and reversible with **Ripristina**.

#### 0.4.4
- **Pair a Bluetooth pad** (in Info): searches, pairs and connects the pad straight from the app, even though the car's
  settings only show phones. The car's system needs the pad (HID) profile: the screen tells you.

#### 0.4.3
- **Car registration** on the games service, with no keys inside the app; "Registrazione auto" line in Info.

#### 0.4.2
- **Steering wheel controls**: the wheel's right joystick works as a pad in games and menus. Turn it on from Info.

#### 0.4.1
- **Steering wheel test** in Info: shows which wheel keys reach the app.

#### 0.4.0
- **Automatic logs**, as in the other MG4 apps, and a new **Info** screen with log status, pads, WebView and credits.
- **Seven free games** in the catalogue: Tank Combat, Gem Fighter, Emoji Survivors, Snake, Chess, Checkers, Connect four.
- **Retro**: NES emulator with your own ROMs, from internal storage or a USB stick.
- **Leave any game with the pad**: Home button, or Select + Start.

#### 0.3.1
- Signed with the same key as the other MG4 apps.

#### 0.3.0
- **Scarica giochi**: online catalogue to install, update and remove games.
- First catalogue game: **Pad test**.

#### 0.2.0
- Game list and first game, **Arena**, with a computer opponent, power-ups and pause.

#### 0.1.0
- First version: tile home screen navigable with the pad.
