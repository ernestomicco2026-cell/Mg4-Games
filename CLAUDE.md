# MG4 Games — regole del progetto

## Che cos'è
- MG4 Games (pacchetto `com.mg4.games`): un solo APK di giochi per l'infotainment MG4 (SWI68, SWI69, SWI132, SWI133),
  da usare **solo ad auto ferma** con pad USB o Bluetooth, anche in due giocatori.
- Giochi web (HTML5, nostri e liberi di altri autori, sempre citati) ed emulatori leggeri (NES, Master System, ROM degli
  utenti). I giochi web richiedono la WebView 138, che MG4 Games scarica e installa da sé (pezzi dal repository Store).
- Catalogo dei giochi scaricabili su Cloudflare (bucket R2 "mg4-games" + Worker "mg4-games"); i sorgenti dei giochi del
  catalogo stanno in `catalogo/`. Si distribuisce dallo Store MG4 (repository `Store`) ed è ancora **BETA**.
- Compiti e note di lavoro: `tasks/todo.md`.

## Come rispondere
- Rispondere sempre in italiano, in modo leggibile, con spiegazioni semplici.
- Se manca qualcosa (un file, un APK da analizzare, uno strumento), fermarsi e chiedere a Ernesto. Non inventare.

## Git e GitHub
- Niente va su GitHub (codice, APK, README, `releases/latest.json`) senza l'ok esplicito di Ernesto.
  Prima si consegna l'APK da provare (nome con `-prova`), poi, solo dopo l'ok, si fa commit e push.
  L'avviso automatico «ci sono modifiche non salvate» non è un ok.
- Messaggio di commit sempre generico: `Aggiornamento`.
  Autore: `ernestomicco2026-cell <ernesto.micco@gmail.com>`.
  I dettagli delle modifiche vanno solo nel changelog del README.
- Non toccare gli APK vecchi in `releases/` né le Release di GitHub: restano tutti.
  La Release su GitHub la crea da sola l'azione `.github/workflows/release.yml` quando si pubblica un
  `releases/latest.json` nuovo (con `version`, `apk`, `size`, `sha256`, `notes`): non crearla a mano.

## File segreti ed esclusi da git
- `tools/keystore.properties`, `tools/platform.p12` (chiave platform comune a tutte le app MG4, alias `platform`; la
  copia di riferimento è in `keys/` del repository del Clima), `tools/log-token.txt`, `tools/log-relay.txt` e ogni
  altro `tools/*.txt` sono esclusi da git (vedi `.gitignore`): mai committarli, mai stamparli, mai scriverli in file del
  repository, nei messaggi o nei log.
- Il token dei log si prende da `tools/log-token.txt` oppure da `MG4_LOG_TOKEN`; l'indirizzo del ponte da
  `tools/log-relay.txt` oppure da `MG4_LOG_RELAY`. La chiave dei log serve solo ai log.
- La chiave dello Store non va mai dentro l'APK di MG4 Games.

## Come compilare
```bash
export ANDROID_HOME=<cartella dell'Android SDK 34>
gradle assembleRelease --no-daemon --max-workers=1 -q    # versione per l'auto
gradle assembleDebug   --no-daemon --max-workers=1 -q    # versione di PROVA per l'emulatore: mai da consegnare come finale
```
- Serve JDK 17, Gradle e l'Android SDK 34 (compileSdk/targetSdk 34, minSdk 28). Se Maven non risponde, ripetere fino a 3 volte.
- Firma: con `tools/keystore.properties` + `tools/platform.p12` si firma con la chiave platform (certificato SHA-256
  `c8a2e9bccf597c2fb6dc66bee293fc13f2fc47ec77bc6b2b0d52c11f51192ab8`); senza, Gradle usa la chiave di test e l'APK
  non va bene per l'auto.
- Controllo: in `app/build/generated/source/buildConfig/release/com/mg4/games/BuildConfig.java` non deve esserci
  `LOG_TOKEN = ""` (altrimenti l'APK non manda i log).
- L'APK esce in `app/build/outputs/apk/release/MG4Games-<versione>.apk`. Va in `releases/` solo per una nuova versione,
  e solo con l'ok di Ernesto.
- Durante la compilazione il task `controllaSintassi` (`strumenti/controlla-sintassi.js`) avvisa dei file dei giochi
  che non partirebbero con la WebView 66 (non blocca la compilazione).

## Testi e grafica
- Testi in 8 lingue (it, en, es, de, fr, pl, tr, pt), mai scritti nel codice: si aggiungono in `strumenti/testi.py` e
  poi si lancia `python3 strumenti/testi.py`. Controllo dei testi dei giochi: `python3 strumenti/controlla-testi.py`.
- Palette MG4 e tema giorno/notte del launcher (`Theme.kt`, non aggiungere colori senza chiedere), schermo 1920×720.
- X di chiusura e ingranaggio uguali al MG4 Launcher (`ic_close.xml`, `ic_gear.xml`, `Ui.iconButton`;
  modello in `docs/modello-x-ingranaggio.md` del launcher SWI68).
- Impostazioni sul modello comune: Giochi, Pad e comandi, Retro, Aspetto e lingua, Sistema; versione in fondo al menu;
  Disinstalla rosso in fondo a Sistema. Icona sul modello di MG4 Energia.

## Sicurezza (non si discute)
- Si gioca solo ad auto ferma: `Guida.kt` legge marcia e velocità dal servizio dell'auto (come il launcher), il GPS
  solo come riserva; senza dati validi l'auto è considerata in marcia. In marcia il gioco va in pausa sotto il velo.
- Nessun comando all'auto, solo letture. Il riavvio dell'infotainment solo in P e sotto 1 km/h.
- Pad Bluetooth: è l'app a leggere direttamente il pad (solo dentro MG4 Games); mai uhid; il Bluetooth di sistema
  non si tocca; il telefono collegato non deve mai cadere.
- Wi-Fi/dati: in Wi-Fi gli scaricamenti partono da soli; con i dati si chiede l'ok con i MB, «Più tardi» di serie,
  anche per gli obbligatori.

## Log e verifiche
- Log solo tramite il ponte Cloudflare (`LogUploader`), senza dati personali; pad solo con gli ultimi 4 caratteri;
  mai log di prova nella cartella vera (gli id di prova iniziano con `prova-`; dall'emulatore non partono).
- Log dell'auto: repository privato `ernestomicco2026-cell/mg4-launcher-logs`, cartella `GAMES/<id auto>/<data>/`.
- Ogni punto nuovo ha la sua verifica nel sistema (`Diag.put("verifica.…")`): ✓, ✗ solo se l'errore è nostro,
  ⏳ per un lavoro ancora da fare, «non disponibile». Le chiavi `verifica.`, `pad.`, `guida.` ecc. vanno anche nel
  logcat (etichetta `MG4Games`) per MG4 Collaudo.
- Ogni versione ha il suo copione di MG4 Collaudo (`copioni/com.mg4.games/<versione>.json` nel repository
  MG4-Collaudo; dopo ogni modifica `python3 tools/indice.py` e `tools/prova-copioni.sh`).

## A ogni nuova versione
- Alzare `versionCode` e `versionName` in `app/build.gradle`.
- Changelog del README in italiano («Versioni») e in inglese («Changelog»): solo numeri di versione, niente date.
- `releases/MG4Games-<versione>.apk` e `releases/latest.json` (size e sha256), pulsante e link del README alla versione.
- Controllo finale: compilazione, `controlla-testi`, `controlla-sintassi`, rilettura delle modifiche, con le tabelle
  «Errori trovati → corretti», «Errori rimasti (e perché)», «Controllo danni» (pad Bluetooth e USB, due giocatori,
  emulatori).
- Cartella Occorrente aggiornata (`ProgettiMG4/MG4 gmaes/Occorrente` sul Mac di Ernesto).

## Pubblicazione nello Store (solo dopo l'ok di Ernesto)
- Repository `Store`: clone nuovo e `git pull --rebase` prima di ogni push (riceve commit continui da altre parti;
  la storia è stata riscritta: mai spingere da copie vecchie).
- In `apk/games/` resta solo l'ultima versione (`MG4Games-<versione>.apk`); in `fonti.json` si aggiornano `versione` e
  `note` della voce `com.mg4.games`, sempre con `"beta": true`. `apps.json` lo rifà l'azione dello Store.

## README
- Il README resta corto: in "Versioni" e "Changelog" c'è solo l'ultima versione. A ogni nuova versione la sezione precedente
  si sposta in cima a `CHANGELOG.md` (italiano e inglese), poi si scrive quella nuova.

## Licenza
- Il codice è con licenza GNU GPL-3.0 (file `LICENSE`, paragrafo nel README): non toglierli. Il codice sorgente resta pubblico.
