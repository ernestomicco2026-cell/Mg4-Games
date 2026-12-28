// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.hardware.input.InputManager
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.TextView
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

/**
 * Apre un gioco HTML5: incluso (assets/games/<id>/) o scaricato dal catalogo.
 * I file sono serviti in locale (funziona offline) e il WebView non può
 * navigare altrove. Il pad lo legge l'app e lo passa al gioco (mg4pad.js).
 */
class GameActivity : Activity(), InputManager.InputDeviceListener, Volante.Ricevitore {

    companion object {
        const val EXTRA_ID = "id"
        /** Percorso di una ROM scelta in Retro: apre l'emulatore invece di un gioco HTML5. */
        const val EXTRA_ROM = "rom"
        private const val HOST = "appassets.androidplatform.net"
        private val LANGS = setOf("it", "en", "es", "de", "fr", "pl", "tr", "pt")
    }

    private lateinit var web: WebView
    private val pads = PadManager()

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val romFile = intent.getStringExtra(EXTRA_ROM)?.let { java.io.File(it) }?.takeIf { RomScanner.isAllowed(it) }
        val emu = romFile?.let { Emulators.forExt(it.extension) }
        val id = if (romFile != null) (emu?.id ?: "nes") else intent.getStringExtra(EXTRA_ID)?.takeIf { it.matches(Regex("[a-z0-9_-]+")) }
        if (id == null) { finish(); return }

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideBars()

        val game = if (romFile != null) null else GameLibrary.find(this, id)
        if (romFile == null && game == null) { finish(); return }
        // 0.7.2: con il motore web vecchio i giochi web non partono (restano gli emulatori): si torna alla Home,
        // dove la scheda propone di scaricare il motore aggiornato
        if (romFile == null && WebEngine.blocks(this)) { Diag.event("gioco $id non aperto: serve il motore web aggiornato"); finish(); return }
        // 0.7.4: si gioca solo ad auto ferma; in marcia non si apre nessun gioco nuovo
        if (Guida.inMarciaOra()) {
            Diag.event("guida: gioco $id non aperto, auto in marcia (${Guida.stato.fonte.log}, marcia ${Guida.stato.marciaNome()}, ${Guida.stato.kmhNome()})")
            // 0.7.6: senza nessuna fonte il blocco non dipende dalla marcia: lo si dice chiaramente
            android.widget.Toast.makeText(this, if (Guida.stato.fonte == Fonte.NESSUNA) R.string.drive_no_source else R.string.drive_only_parked,
                android.widget.Toast.LENGTH_LONG).show()
            finish(); return
        }

        // Giochi inclusi:   /assets/games/<id>/   (lib in /assets/lib/)
        // Giochi scaricati: /dl/games/<id>/       (lib in /dl/lib/, stessa struttura)
        val gamesDir = Installer.gamesDir(this).apply { mkdirs() }
        val loader = WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/dl/lib/", LibPathHandler())
            .addPathHandler("/dl/games/", WebViewAssetLoader.InternalStoragePathHandler(this, gamesDir))
            .addPathHandler("/rom/", RomPathHandler(romFile))
            .build()

        gameId = id
        gameVersion = game?.version ?: (emu?.name ?: "")
        // 1.0.0: ultimi giocati e salvataggi retro (impronta della ROM calcolata in un thread di lavoro)
        if (romFile != null) {
            romConsole = emu?.id
            Thread({ romImpronta = Salvataggi.impronta(romFile); Diag.put("retro.salvataggi", if (romImpronta != null) "impronta della ROM pronta" else "impronta della ROM non calcolata") }, "impronta-rom").start()
            Recenti.segna(this, Recenti.Voce("rom", romFile.path, romFile.nameWithoutExtension, emu?.id ?: "", System.currentTimeMillis()))
        } else Recenti.segna(this, Recenti.Voce("gioco", id, game!!.name, "", System.currentTimeMillis()))
        openedAt = System.currentTimeMillis()
        Diag.event(if (romFile != null) "apre emulatore ${emu?.name}" else "apre gioco $id ${game?.version}")
        gameUrl = if (romFile != null) "https://$HOST/" + Emulators.page(emu ?: Emulators.SYSTEMS[0]) + "?rom=" + Uri.encode("/rom/corrente." + romFile.extension.lowercase())
            else "https://$HOST/${if (game!!.downloaded) "dl" else "assets"}/games/$id/index.html"
        webLoader = loader
        web = createWeb()
        root = android.widget.FrameLayout(this)
        root.addView(web)
        root.addView(buildPauseOverlay())
        if (romFile != null) {
            val m = RetroMenu(this, conStato = emu?.id != "sms",
                slot = { val c = romConsole; val i = romImpronta; if (c != null && i != null) Salvataggi.slot(this, c, i) else emptyList() },
                riprendi = { chiudiMenu() }, salva = { salvaSlot(it) }, carica = { caricaSlot(it) }, esci = { esciDalRetro("Esci nel menu") })
            retroMenu = m
            root.addView(m.vista)
        }
        root.addView(buildDriveOverlay())
        recordBanner = Ui.text(this, getString(R.string.rec_new), 30f, 0xFFFFFFFF.toInt(), true).apply {
            gravity = android.view.Gravity.CENTER
            background = Ui.round(0xFFFF7A3D.toInt(), Ui.dp(this@GameActivity, 30).toFloat())
            setPadding(Ui.dp(this@GameActivity, 40), Ui.dp(this@GameActivity, 16), Ui.dp(this@GameActivity, 40), Ui.dp(this@GameActivity, 16))
            visibility = View.GONE
        }
        root.addView(recordBanner, android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
            android.view.Gravity.TOP or android.view.Gravity.CENTER_HORIZONTAL).apply { topMargin = Ui.dp(this@GameActivity, 40) })
        crashMsg = Ui.text(this, "", 26f, 0xFFFFFFFF.toInt(), true).apply {
            gravity = android.view.Gravity.CENTER
            background = Ui.round(0xE6111318.toInt(), Ui.dp(this@GameActivity, 24).toFloat())
            setPadding(Ui.dp(this@GameActivity, 40), Ui.dp(this@GameActivity, 26), Ui.dp(this@GameActivity, 40), Ui.dp(this@GameActivity, 26))
            visibility = View.GONE
        }
        root.addView(crashMsg, android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, android.view.Gravity.CENTER))
        setContentView(root)
        // 0.7.4: il gioco si carica solo con una lettura recente che dice «auto ferma»; prima resta nero (al massimo 3 s
        // all'avvio delle letture), in marcia resta sotto il velo finché l'auto non è ferma in P
        if (Guida.fermaOra()) web.loadUrl(gameUrl) else { pendingLoad = true; Diag.event("gioco $id: aspetto la lettura di marcia e velocità prima di caricarlo") }
        lastFreshAt = android.os.SystemClock.uptimeMillis()
        web.requestFocus()
        if (romFile == null && WebEngine.oldEngineWarning(this)) showOldEngineNote()

        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(this, null)
    }

    private var gameUrl = ""
    private var gameVersion = ""
    private lateinit var webLoader: WebViewAssetLoader
    private lateinit var root: android.widget.FrameLayout
    private lateinit var crashMsg: TextView
    /** Crash del motore web di fila in questa partita (0.7.3): al primo si riapre, al secondo si torna all'elenco. */
    private var crashes = 0
    private var reopenedAt = 0L
    @Volatile private var closing = false

    /** WebView del gioco, con le sue impostazioni; si rifà uguale dopo un crash del processo grafico. */
    private fun createWeb(): WebView {
        val id = gameId
        val loader = webLoader
        val web = WebView(this)
        web.setBackgroundColor(Color.BLACK)
        web.isFocusable = true
        web.isFocusableInTouchMode = true
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            setSupportZoom(false)
            builtInZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = true
        }
        web.webChromeClient = object : android.webkit.WebChromeClient() {
            override fun onConsoleMessage(m: android.webkit.ConsoleMessage): Boolean {
                if (m.messageLevel() == android.webkit.ConsoleMessage.MessageLevel.ERROR && jsErrors < 30) {
                    jsErrors++
                    val src = (m.sourceId() ?: "").substringAfterLast('/')
                    Diag.error("js $id", "${m.message()} ($src:${m.lineNumber()})")
                }
                return true
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                renderGone(view, detail.didCrash())
                return true   // l'app non si chiude mai per questo
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                // Solo i file dell'app: niente richieste verso internet per ora.
                if (request.url.host != HOST) return WebResourceResponse("text/plain", "utf-8", null)
                val r = loader.shouldInterceptRequest(request.url) ?: return null
                return if ((request.url.path ?: "").endsWith(".html")) withDriveScript(r) else r
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                request.url.host != HOST
        }
        web.addJavascriptInterface(Host(), "MG4Host")
        return web
    }

    /**
     * Il processo grafico del motore web si è chiuso (crash o memoria). Mai schermo nero né app chiusa:
     * si toglie la WebView rotta, se ne fa una nuova e si riapre il gioco UNA volta; al secondo crash di fila
     * si torna all'elenco. Durante la chiusura del gioco è normale e non conta.
     */
    private fun renderGone(view: WebView, crashed: Boolean) {
        if (closing || isFinishing || isDestroyed) { Diag.event("chiude gioco $gameId: processo grafico chiuso insieme al gioco (normale)"); return }
        val now = System.currentTimeMillis()
        if (crashes > 0 && now - reopenedAt > 5 * 60_000L) crashes = 0   // 5 minuti di gioco senza crash: si riparte da zero
        crashes++
        val sec = (now - (if (reopenedAt > 0) reopenedAt else openedAt)) / 1000
        val mi = android.app.ActivityManager.MemoryInfo()
        (getSystemService(ACTIVITY_SERVICE) as android.app.ActivityManager).getMemoryInfo(mi)
        val reopen = crashes == 1
        val line = "$gameId $gameVersion · ${sec} s di gioco · memoria libera ${mi.availMem / 1048576} MB" +
            (if (mi.lowMemory) " (poca)" else "") + " · " + (if (crashed) "crash" else "chiuso per memoria") + " · riaperto " + (if (reopen) "sì" else "no")
        Diag.put("gioco.crash", line)
        Diag.event("gioco.crash: $line")
        Diag.put("verifica.giochiWeb", if (reopen) "✓ crash del motore in $gameId dopo $sec s, gioco riaperto" else "✗ $gameId: due crash di fila, tornato all'elenco")
        try { root.removeView(view); view.destroy() } catch (e: Throwable) {}
        if (!reopen) {
            showCrashMsg(getString(R.string.gp_crash_back))
            ui.postDelayed({ if (!isFinishing) finish() }, 2500)
            return
        }
        showCrashMsg(getString(R.string.gp_crash_reopen))
        reopenedAt = now
        ui.postDelayed({
            if (isFinishing || isDestroyed) return@postDelayed
            web = createWeb()
            root.addView(web, 0)
            if (drivePaused || pendingLoad) pendingLoad = true else web.loadUrl(gameUrl)
            web.requestFocus()
            ui.postDelayed({ crashMsg.visibility = View.GONE }, 1500)
        }, 1200)
    }

    private fun showCrashMsg(t: String) { crashMsg.text = t; crashMsg.visibility = View.VISIBLE; crashMsg.bringToFront() }

    /**
     * 0.7.4: ogni pagina di gioco carica per prima /assets/lib/mg4guida.js, che ferma e riprende l'audio del gioco
     * (AudioContext e audio/video) quando l'auto va in marcia. Se qualcosa non va, la pagina resta quella originale.
     */
    private fun withDriveScript(r: WebResourceResponse): WebResourceResponse = try {
        val html = r.data.use { it.readBytes().toString(Charsets.UTF_8) }
        val tag = "<script src=\"/assets/lib/mg4guida.js\"></script>"
        val m = Regex("<head[^>]*>", RegexOption.IGNORE_CASE).find(html)
        val out = if (m != null) html.substring(0, m.range.last + 1) + tag + html.substring(m.range.last + 1) else tag + html
        WebResourceResponse("text/html", "utf-8", java.io.ByteArrayInputStream(out.toByteArray(Charsets.UTF_8)))
    } catch (e: Throwable) {
        Diag.error("mg4guida", e.javaClass.simpleName); r
    }

    /** Serve solo la ROM scelta dall'utente, a un indirizzo fisso. Nient'altro della memoria. */
    private class RomPathHandler(private val rom: java.io.File?) : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? {
            if (rom == null || (path != "corrente" && !path.startsWith("corrente."))) return null
            return try {
                WebResourceResponse("application/octet-stream", null, rom.inputStream())
            } catch (e: Exception) {
                Diag.error("rom", e.toString())
                null
            }
        }
    }

    /** Serve la libreria comune (mg4pad.js) anche ai giochi scaricati. */
    private inner class LibPathHandler : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? {
            if (!path.matches(Regex("[a-z0-9._-]+")) || path.contains("..")) return null
            return try {
                val type = if (path.endsWith(".js")) "application/javascript" else "application/octet-stream"
                WebResourceResponse(type, "utf-8", assets.open("lib/$path"))
            } catch (e: Exception) {
                null
            }
        }
    }

    /** Funzioni che il gioco può chiamare da JavaScript. */
    inner class Host {
        @JavascriptInterface fun pads(): String = pads.json()
        @JavascriptInterface fun exit() { runOnUiThread { finish() } }
        @JavascriptInterface fun version(): String = AppInfo.versionName(this@GameActivity)
        /** Il gioco può scrivere nel log (es. FPS medi, eventi importanti). */
        @JavascriptInterface fun log(msg: String?) { Diag.event("[$gameId] " + (msg ?: "").take(300)) }
        /** Valore da tenere aggiornato nel log (es. fps). */
        @JavascriptInterface fun value(key: String?, v: String?) {
            if (key != null && key.matches(Regex("[a-z0-9._-]{1,30}"))) Diag.put("gioco.$gameId.$key", (v ?: "").take(100))
        }
        /** Lingua dell'auto ("it", "en", ...), per i testi dei giochi. */
        @JavascriptInterface fun lang(): String {
            val l = java.util.Locale.getDefault().language
            val shown = if (l in LANGS) l else "en"
            Diag.put("verifica.lingua", "✓ $gameId chiede la lingua: $l (testi in $shown)")
            return l
        }

        /**
         * Giochi AI: il gioco chiede una cosa al Worker (percorso /ai/...), l'app la invia con l'ID dell'auto
         * (che il gioco non vede). Quando arriva la risposta l'app chiama mg4AiReady(id) nel gioco,
         * che la prende con aiTake(id). Così anche le immagini grandi non passano da evaluateJavascript.
         */
        @JavascriptInterface fun ai(id: String?, path: String?, body: String?) {
            val rid = (id ?: "").take(40)
            val p = path ?: ""
            if (!p.matches(Regex("/ai/[a-z]{2,20}")) || rid.isEmpty()) return
            Thread({
                val res = try {
                    val (code, txt) = Net.aiPost(this@GameActivity, p, (body ?: "{}").take(20_000))
                    "{\"stato\":$code,\"corpo\":" + org.json.JSONObject.quote(txt) + "}"
                } catch (e: Exception) {
                    Diag.event("[$gameId] AI $p non riuscita: ${e.javaClass.simpleName}")
                    "{\"stato\":0,\"corpo\":" + org.json.JSONObject.quote(Net.friendly(e)) + "}"
                }
                aiResults[rid] = res
                runOnUiThread {
                    if (!isFinishing) web.evaluateJavascript("window.mg4AiReady&&mg4AiReady(" + org.json.JSONObject.quote(rid) + ")", null)
                }
            }, "gioco-ai").start()
        }

        @JavascriptInterface fun aiTake(id: String?): String = aiResults.remove(id ?: "") ?: ""

        /** 1.0.0: tema in uso («giorno» o «notte»), per i giochi che seguono il tema. */
        @JavascriptInterface fun tema(): String = if (Theme.of(this@GameActivity).night) "notte" else "giorno"

        /** 1.0.0: record. Si salva solo se migliore (più alto = meglio). true = nuovo record. */
        @JavascriptInterface fun punteggio(id: String?, valore: Double, modalita: String?): Boolean = record(id, valore, modalita, false)
        /** 1.0.0: record a tempo (più basso = meglio, in secondi). */
        @JavascriptInterface fun punteggioTempo(id: String?, valore: Double, modalita: String?): Boolean = record(id, valore, modalita, true)

        /** 1.0.0: salvataggi di stato degli emulatori (solo con una ROM aperta). */
        @JavascriptInterface fun salvaStato(slot: String?, stato: String?, anteprima: String?): Boolean {
            val c = romConsole ?: return false; val i = romImpronta ?: return false
            return Salvataggi.salva(this@GameActivity, c, i, slot ?: "", stato ?: "", anteprima)
        }
        @JavascriptInterface fun caricaStato(slot: String?): String {
            val c = romConsole ?: return ""; val i = romImpronta ?: return ""
            return Salvataggi.carica(this@GameActivity, c, i, slot ?: "") ?: ""
        }
        /** 1.0.0: memoria della cartuccia (SRAM) per gli emulatori senza stato. */
        @JavascriptInterface fun salvaBatteria(dati: String?): Boolean {
            val c = romConsole ?: return false; val i = romImpronta ?: return false
            return Salvataggi.salvaBatteria(this@GameActivity, c, i, dati ?: "")
        }
        @JavascriptInterface fun caricaBatteria(): String {
            val c = romConsole ?: return ""
            val i = romImpronta ?: run { // all'avvio l'impronta può arrivare un attimo dopo: si aspetta al massimo 2 s
                val fine = android.os.SystemClock.uptimeMillis() + 2000
                while (romImpronta == null && android.os.SystemClock.uptimeMillis() < fine) android.os.SystemClock.sleep(50)
                romImpronta
            } ?: return ""
            return Salvataggi.caricaBatteria(this@GameActivity, c, i) ?: ""
        }
    }

    private fun record(id: String?, valore: Double, modalita: String?, minore: Boolean): Boolean {
        // solo il gioco aperto può scrivere il proprio record
        if (id != gameId || romConsole != null) return false
        val nuovo = Record.proponi(gameId, modalita, valore, minore)
        if (nuovo) runOnUiThread { mostraRecord() }
        Diag.put("verifica.record.api", "✓ MG4Host.punteggio usata da $gameId" + if (nuovo) " (nuovo record)" else "")
        return nuovo
    }

    private lateinit var recordBanner: TextView
    private fun mostraRecord() {
        if (isFinishing) return
        recordBanner.visibility = View.VISIBLE
        recordBanner.bringToFront()
        ui.removeCallbacks(nascondiRecord)
        ui.postDelayed(nascondiRecord, 3500)
    }
    private val nascondiRecord = Runnable { recordBanner.visibility = View.GONE }

    // ------------------------------------------------------------------ 1.0.0: salvataggi retro
    @Volatile private var romConsole: String? = null
    @Volatile private var romImpronta: String? = null
    private var retroMenu: RetroMenu? = null

    fun menuAperto() = retroMenu?.aperto == true

    private fun apriMenu() {
        val m = retroMenu ?: return
        if (m.aperto || drivePaused || pendingLoad) return
        callJs("window.mg4OnPause && mg4OnPause()")
        m.apri()
        Diag.event("retro: menu di pausa aperto")
    }

    private fun chiudiMenu() {
        val m = retroMenu ?: return
        m.chiudi()
        if (drivePaused) return
        callJs("window.mg4OnResume && mg4OnResume()")
        web.requestFocus()
    }

    private fun salvaSlot(slot: String) {
        if (romImpronta == null) { retroMenu?.avviso(getString(R.string.rm_wait)); return }
        web.evaluateJavascript("(window.mg4Salva ? mg4Salva('$slot') : 'no')") { r ->
            val ok = r?.contains("ok") == true || r?.contains("batteria") == true
            retroMenu?.avviso(getString(when {
                r?.contains("batteria") == true -> R.string.rm_saved_battery
                ok -> R.string.rm_saved
                else -> R.string.rm_save_failed
            }))
            retroMenu?.aggiorna()
            Diag.event("retro: salvataggio slot $slot " + if (ok) "riuscito" else "non riuscito (${r ?: "?"})")
            Diag.put("verifica.salvataggi", if (ok) "✓ ${romConsole} slot $slot salvato nella memoria dell'app" else "✗ ${romConsole} slot $slot non salvato (${r ?: "?"})")
        }
    }

    private fun caricaSlot(slot: String) {
        web.evaluateJavascript("(window.mg4Carica ? mg4Carica('$slot') : 'no')") { r ->
            val ok = r?.contains("ok") == true
            Diag.event("retro: caricamento slot $slot " + if (ok) "riuscito" else "non riuscito (${r ?: "?"})")
            if (ok) { chiudiMenu(); Diag.put("verifica.salvataggi", "✓ ${romConsole} slot $slot caricato") }
            else retroMenu?.avviso(getString(R.string.rm_load_failed))
        }
    }

    /** Uscita da un gioco retro: prima il salvataggio automatico (se acceso), poi si chiude (al massimo 2 s). */
    private var uscendo = false
    private fun esciDalRetro(perche: String) {
        if (uscendo) return
        uscendo = true
        if (!Salvataggi.automatico(this) || romImpronta == null || pendingLoad) { finish(); return }
        val chiudi = Runnable { if (!isFinishing) finish() }
        ui.postDelayed(chiudi, 2000)
        web.evaluateJavascript("(window.mg4Salva ? mg4Salva('auto') : 'no')") { r ->
            Diag.event("retro: salvataggio automatico all'uscita ($perche): ${r ?: "?"}")
            ui.removeCallbacks(chiudi); if (!isFinishing) finish()
        }
    }

    private fun salvaAuto(perche: String) {
        if (romConsole == null || romImpronta == null || !Salvataggi.automatico(this) || pendingLoad) return
        web.evaluateJavascript("(window.mg4Salva ? mg4Salva('auto') : 'no')") { r -> Diag.event("retro: salvataggio automatico ($perche): ${r ?: "?"}") }
    }

    private val aiResults = java.util.concurrent.ConcurrentHashMap<String, String>()
    private var gameId = ""
    private var openedAt = 0L
    private var jsErrors = 0

    // --- Pad: gli eventi vengono intercettati prima del WebView ---

    private val seenKeys = HashSet<Int>()
    private var selectDown = false
    private var startDown = false
    private var exitAsked = false

    override fun tastoVolante(t: Volante.Tasto, giu: Boolean) {
        if (drivePaused || pendingLoad) return
        if (menuAperto()) { Nav.key(this, t.menu, giu); return }
        pads.wheel(t.pad, giu)
        if (giu && seenKeys.add(t.codice)) Diag.event("volante usato nel gioco: tasto ${t.codice} (${t.nome})")
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (drivePaused || pendingLoad) {
            if (event.keyCode == KeyEvent.KEYCODE_BACK || event.keyCode == KeyEvent.KEYCODE_BUTTON_MODE || event.keyCode == KeyEvent.KEYCODE_BUTTON_B) {
                if (event.action == KeyEvent.ACTION_UP) finish()
            }
            return true
        }
        if (Volante.daSchermata(this, event)) return true
        // 1.0.0: menu di pausa retro aperto: croce per scegliere, A conferma, B indietro
        retroMenu?.let { m ->
            if (m.aperto) {
                val su = event.action == KeyEvent.ACTION_UP
                when (event.keyCode) {
                    KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER -> { if (su) currentFocus?.performClick(); return true }
                    KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BACK, KeyEvent.KEYCODE_BUTTON_MODE -> { if (su) m.indietro(); return true }
                    KeyEvent.KEYCODE_BUTTON_SELECT, KeyEvent.KEYCODE_BUTTON_START -> return true
                }
                return super.dispatchKeyEvent(event)
            }
        }
        // Uscita col pad, per i giochi che non hanno un'uscita propria:
        // tasto Home del pad, oppure Select e Start premuti insieme.
        val down = event.action == KeyEvent.ACTION_DOWN
        when (event.keyCode) {
            KeyEvent.KEYCODE_BUTTON_SELECT -> selectDown = down
            KeyEvent.KEYCODE_BUTTON_START -> startDown = down
            KeyEvent.KEYCODE_BUTTON_MODE -> {
                if (!down) askExit()
                return true
            }
        }
        if (selectDown && startDown && !exitAsked) {
            selectDown = false; startDown = false
            askExit()
            return true
        }
        if (pads.onKey(event)) return true
        // tasti che non vengono dal pad (es. volante): annotati nel log una volta per tipo
        if (down && event.repeatCount == 0 && event.keyCode != KeyEvent.KEYCODE_BACK && seenKeys.add(event.keyCode)) {
            Diag.event("tasto non del pad nel gioco: ${KeyEvent.keyCodeToString(event.keyCode)} scan=${event.scanCode} da ${event.device?.name}")
        }
        if (event.keyCode == KeyEvent.KEYCODE_BACK) {
            if (event.action == KeyEvent.ACTION_UP) askExit()
            return true
        }
        return super.dispatchKeyEvent(event)
    }

    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        if (drivePaused || pendingLoad) return true
        if (menuAperto()) return super.dispatchGenericMotionEvent(ev)
        if (pads.onMotion(ev)) return true
        return super.dispatchGenericMotionEvent(ev)
    }

    override fun onInputDeviceAdded(deviceId: Int) = pads.refresh()
    override fun onInputDeviceRemoved(deviceId: Int) = pads.refresh()
    override fun onInputDeviceChanged(deviceId: Int) = pads.refresh()

    private fun askExit() {
        if (retroMenu != null) { apriMenu(); return }   // 1.0.0: nei giochi retro si apre il menu di pausa
        if (exitAsked) return
        exitAsked = true
        callJs("window.mg4OnPause && mg4OnPause()")
        Immersive.show(AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle(getString(R.string.game_exit_q))
            .setPositiveButton(getString(R.string.game_exit)) { _, _ -> finish() }
            .setNegativeButton(getString(R.string.game_continue), null)
            .setOnDismissListener { exitAsked = false; hideBars(); callJs("window.mg4OnResume && mg4OnResume()") })
    }

    private fun callJs(code: String) {
        if (::web.isInitialized) web.evaluateJavascript(code, null)
    }

    override fun onPause() {
        watching = false
        ui.removeCallbacks(watch)
        // 1.0.0: un gioco retro lasciato con il tasto Home dell'auto si salva come all'uscita
        if (!isFinishing && !uscendo && !drivePaused) salvaAuto("app in secondo piano")
        callJs("window.mg4OnPause && mg4OnPause()")
        if (::web.isInitialized) web.onPause()
        // timer di tutta l'app: con il gioco in secondo piano non restano fermi per le altre schermate
        if (::web.isInitialized && drivePaused) web.resumeTimers()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::web.isInitialized && !padPaused && !drivePaused) web.onResume()
        if (::web.isInitialized && drivePaused && !pendingLoad) web.pauseTimers()
        hideBars()
        watching = true
        ui.post(watch)
    }

    // --- Pad staccato durante il gioco: pausa finché non torna (o finché si preme A su un altro pad) ---

    private val ui = android.os.Handler(android.os.Looper.getMainLooper())
    private var watching = false
    private var padPaused = false
    /** Pad visti nel gioco: chiave → (da quando, numero del giocatore). */
    private val padSeen = HashMap<String, Pair<Long, Int>>()
    private var lostKey: String? = null
    private var lostSlot = 0
    private var aWasDown = true
    private lateinit var pauseBox: View
    private lateinit var pauseMsg: android.widget.TextView

    private fun buildPauseOverlay(): View {
        val t = Theme.of(this)
        val box = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER
            setBackgroundColor(0xCC000000.toInt())
            visibility = View.GONE
            isClickable = true
        }
        val card = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER_HORIZONTAL
            background = Ui.round(t.panel, Ui.dp(this@GameActivity, 24).toFloat())
            setPadding(Ui.dp(this@GameActivity, 40), Ui.dp(this@GameActivity, 28), Ui.dp(this@GameActivity, 40), Ui.dp(this@GameActivity, 28))
        }
        card.addView(Ui.text(this, getString(R.string.gp_paused), 34f, t.text, true))
        pauseMsg = Ui.text(this, "", 22f, t.text).apply { gravity = android.view.Gravity.CENTER; setPadding(0, Ui.dp(this@GameActivity, 10), 0, Ui.dp(this@GameActivity, 6)) }
        card.addView(pauseMsg)
        card.addView(Ui.text(this, getString(R.string.gp_resume_hint), 18f, t.sub).apply { gravity = android.view.Gravity.CENTER })
        card.addView(Ui.text(this, getString(R.string.game_continue), 22f, 0xFFFFFFFF.toInt(), true).apply {
            background = Ui.round(t.warm, Ui.dp(this@GameActivity, 30).toFloat())
            setPadding(Ui.dp(this@GameActivity, 34), Ui.dp(this@GameActivity, 12), Ui.dp(this@GameActivity, 34), Ui.dp(this@GameActivity, 12))
            isClickable = true
            setOnClickListener { resumeFromPad("tocco su Continua") }
        }, android.widget.LinearLayout.LayoutParams(android.widget.LinearLayout.LayoutParams.WRAP_CONTENT, android.widget.LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = Ui.dp(this@GameActivity, 18) })
        box.addView(card)
        pauseBox = box
        return box
    }

    private val watch = object : Runnable {
        override fun run() {
            if (!watching) return
            checkDrive()
            if (!drivePaused && !pendingLoad) checkPads()
            ui.postDelayed(this, 300)
        }
    }

    private fun checkPads() {
        pads.refresh()
        val now = android.os.SystemClock.uptimeMillis()
        val list = pads.entries().filter { it.id != PadManager.WHEEL_ID }
        val keys = list.map { it.key }.toSet()
        if (padPaused) {
            if (lostKey != null && lostKey in keys) { resumeFromPad("pad ricollegato"); return }
            val a = list.any { it.b[0] > 0.5f }
            if (a && !aWasDown) { resumeFromPad("A premuto su un altro pad"); return }
            aWasDown = a
            return
        }
        list.forEachIndexed { i, e -> padSeen[e.key] = Pair(padSeen[e.key]?.first ?: now, i) }
        val lost = padSeen.entries.firstOrNull { it.key !in keys && now - it.value.first > 1_500 }
        padSeen.keys.retainAll(keys + listOfNotNull(lost?.key))
        if (lost != null) {
            padSeen.remove(lost.key)
            pauseForPad(lost.key, lost.value.second)
        }
    }

    private fun pauseForPad(key: String, slot: Int) {
        padPaused = true
        lostKey = key
        lostSlot = slot
        aWasDown = true
        pauseMsg.text = getString(R.string.gp_pad_lost, slot + 1)
        pauseBox.visibility = View.VISIBLE
        callJs("window.mg4OnPause && mg4OnPause()")
        web.onPause()
        Diag.event("pad.giocatori: pad del giocatore ${slot + 1} staccato nel gioco $gameId, pausa")
        Players.padsChanged()
    }

    private fun resumeFromPad(why: String) {
        if (!padPaused) return
        padPaused = false
        lostKey = null
        pauseBox.visibility = View.GONE
        if (drivePaused) return
        web.onResume()
        callJs("window.mg4OnResume && mg4OnResume()")
        Diag.event("pad.giocatori: si riprende il gioco $gameId ($why)")
        web.requestFocus()
    }

    // --- 0.7.4: solo ad auto ferma. In marcia il gioco va in pausa sotto un velo; da fermi in P riprende ---

    private var drivePaused = false
    private var pendingLoad = false
    private var lastFreshAt = 0L
    private lateinit var driveBox: View
    private lateinit var driveTitle: android.widget.TextView
    private lateinit var driveHint: android.widget.TextView

    private fun buildDriveOverlay(): View {
        val t = Theme.of(this)
        val box = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER
            setBackgroundColor(0xF0000000.toInt())
            visibility = View.GONE
            isClickable = true
        }
        val card = android.widget.LinearLayout(this).apply {
            orientation = android.widget.LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER_HORIZONTAL
            background = Ui.round(t.panel, Ui.dp(this@GameActivity, 24).toFloat())
            setPadding(Ui.dp(this@GameActivity, 48), Ui.dp(this@GameActivity, 30), Ui.dp(this@GameActivity, 48), Ui.dp(this@GameActivity, 30))
        }
        driveTitle = Ui.text(this, getString(R.string.drive_only_parked), 34f, t.text, true).apply { gravity = android.view.Gravity.CENTER }
        driveHint = Ui.text(this, getString(R.string.drive_resume_hint), 20f, t.sub).apply {
            gravity = android.view.Gravity.CENTER; setPadding(0, Ui.dp(this@GameActivity, 12), 0, 0)
        }
        card.addView(driveTitle)
        card.addView(driveHint)
        box.addView(card, android.widget.LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        driveBox = box
        return box
    }

    /** Ogni 300 ms mentre il gioco è in primo piano (le letture vere sono una al secondo, in Guida). */
    private fun checkDrive() {
        if (!::driveBox.isInitialized) return   // 0.7.6: schermata chiusa in onCreate prima di costruire il velo
        val now = android.os.SystemClock.uptimeMillis()
        val ferma = Guida.fermaOra()
        val marcia = Guida.inMarciaOra()
        if (ferma || marcia) lastFreshAt = now
        if (drivePaused) driveTexts()
        when {
            marcia && !drivePaused -> pauseForDrive("auto in marcia")
            // nessuna lettura recente per più di 5 s durante il gioco: per sicurezza si considera in marcia
            !ferma && !marcia && !drivePaused && now - lastFreshAt > 5000 -> pauseForDrive("nessuna lettura di marcia e velocità")
            ferma && drivePaused -> resumeFromDrive()
            ferma && pendingLoad -> { pendingLoad = false; if (::web.isInitialized) { web.loadUrl(gameUrl); web.requestFocus() } }
        }
    }

    /** 0.7.6: con nessuna fonte valida il velo spiega che i giochi restano bloccati per sicurezza. */
    private fun driveTexts() {
        val nessuna = Guida.stato.fonte == Fonte.NESSUNA
        val titolo = getString(if (nessuna) R.string.drive_no_source_title else R.string.drive_only_parked)
        val testo = getString(if (nessuna) R.string.drive_no_source else R.string.drive_resume_hint)
        if (driveTitle.text.toString() != titolo) driveTitle.text = titolo
        if (driveHint.text.toString() != testo) driveHint.text = testo
    }

    private fun pauseForDrive(why: String) {
        salvaAuto("pausa per la marcia")
        drivePaused = true
        driveTexts()
        driveBox.visibility = View.VISIBLE
        driveBox.bringToFront()
        if (!pendingLoad && ::web.isInitialized) {
            callJs("window.mg4OnPause && mg4OnPause()")
            web.evaluateJavascript("(window.mg4Stop ? (mg4Stop(), 'ferma') : 'assente')") { r ->
                Diag.event("guida: audio del gioco $gameId: " + if (r?.contains("ferma") == true) "fermato" else "pausa audio non presente nella pagina")
            }
            web.onPause()
            web.pauseTimers()
        }
        val s = Guida.stato
        Guida.pausaInMarcia()
        Diag.event("guida: gioco $gameId in pausa ($why; fonte ${s.fonte.log}, marcia ${s.marciaNome()}, ${s.kmhNome()})")
    }

    private fun resumeFromDrive() {
        drivePaused = false
        driveBox.visibility = View.GONE
        web.resumeTimers()   // i timer del motore web sono di tutta l'app: si riaccendono sempre
        if (pendingLoad) { pendingLoad = false; web.loadUrl(gameUrl); web.requestFocus(); Diag.event("guida: auto ferma in P, carico il gioco $gameId"); return }
        callJs("window.mg4Go && mg4Go()")
        if (!padPaused) {
            web.onResume()
            callJs("window.mg4OnResume && mg4OnResume()")
            web.requestFocus()
        }
        Diag.event("guida: auto ferma in P, riprende il gioco $gameId")
    }

    /** Motore web vecchio (66): una riga in alto per 8 s, perché alcuni giochi non partono. */
    private fun showOldEngineNote() {
        val note = Ui.text(this, getString(R.string.gp_old_engine), 18f, 0xFFFFFFFF.toInt()).apply {
            background = Ui.round(0xE6111318.toInt(), Ui.dp(this@GameActivity, 18).toFloat())
            setPadding(Ui.dp(this@GameActivity, 24), Ui.dp(this@GameActivity, 10), Ui.dp(this@GameActivity, 24), Ui.dp(this@GameActivity, 10))
        }
        root.addView(note, android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT,
            android.view.Gravity.TOP or android.view.Gravity.CENTER_HORIZONTAL).apply { topMargin = Ui.dp(this@GameActivity, 20) })
        ui.postDelayed({ root.removeView(note) }, 8000)
    }

    override fun finish() { closing = true; super.finish() }

    override fun onDestroy() {
        if (gameId.isNotEmpty()) {
            val sec = (System.currentTimeMillis() - openedAt) / 1000
            Diag.event("chiude gioco $gameId dopo ${sec}s" + if (jsErrors > 0) ", $jsErrors errori js" else "")
            LogUploader.onScreenClosed()
        }
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(this)
        ui.removeCallbacksAndMessages(null)
        closing = true
        if (::web.isInitialized) {
            try {
                (web.parent as? ViewGroup)?.removeView(web)
                web.stopLoading()
                web.onPause()
                if (drivePaused) web.resumeTimers()
                web.removeJavascriptInterface("MG4Host")
                web.destroy()
            } catch (e: Throwable) { Diag.error("chiusura gioco", e.javaClass.simpleName) }
        }
        if (gameId.isNotEmpty() && crashes == 0)
            Diag.put("verifica.giochiWeb", "✓ nessun crash del motore web (ultimo gioco: $gameId, ${(System.currentTimeMillis() - openedAt) / 1000} s)")
        super.onDestroy()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideBars()
    }

    @Suppress("DEPRECATION")
    private fun hideBars() {
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN
            or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN)
    }
}
