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
class GameActivity : Activity(), InputManager.InputDeviceListener, WheelKeys.Sink {

    companion object {
        const val EXTRA_ID = "id"
        /** Percorso di una ROM scelta in Retro: apre l'emulatore invece di un gioco HTML5. */
        const val EXTRA_ROM = "rom"
        private const val HOST = "appassets.androidplatform.net"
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

        web = WebView(this)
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
        gameId = id
        openedAt = System.currentTimeMillis()
        Diag.event(if (romFile != null) "apre emulatore ${emu?.name}" else "apre gioco $id ${game?.version}")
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
                Diag.error("webview $id", if (detail.didCrash()) "processo grafico andato in crash" else "processo grafico chiuso per memoria")
                finish()
                return true
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                // Solo i file dell'app: niente richieste verso internet per ora.
                if (request.url.host != HOST) return WebResourceResponse("text/plain", "utf-8", null)
                return loader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                request.url.host != HOST
        }
        web.addJavascriptInterface(Host(), "MG4Host")
        setContentView(web)
        if (romFile != null) {
            web.loadUrl("https://$HOST/" + Emulators.page(emu ?: Emulators.SYSTEMS[0]) + "?rom=" + Uri.encode("/rom/corrente." + romFile.extension.lowercase()))
        } else {
            val base = if (game!!.downloaded) "dl" else "assets"
            web.loadUrl("https://$HOST/$base/games/$id/index.html")
        }
        web.requestFocus()

        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(this, null)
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
        @JavascriptInterface fun lang(): String = java.util.Locale.getDefault().language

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

    override fun onWheelKey(code: Int, down: Boolean) {
        pads.wheel(WheelKeys.padButton(code), down)
        if (down && seenKeys.add(code)) Diag.event("volante usato nel gioco: tasto $code")
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (WheelKeys.fromActivity(this, event)) return true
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
        if (pads.onMotion(ev)) return true
        return super.dispatchGenericMotionEvent(ev)
    }

    override fun onInputDeviceAdded(deviceId: Int) = pads.refresh()
    override fun onInputDeviceRemoved(deviceId: Int) = pads.refresh()
    override fun onInputDeviceChanged(deviceId: Int) = pads.refresh()

    private fun askExit() {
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
        callJs("window.mg4OnPause && mg4OnPause()")
        if (::web.isInitialized) web.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (::web.isInitialized) web.onResume()
        hideBars()
    }

    override fun onDestroy() {
        if (gameId.isNotEmpty()) {
            val sec = (System.currentTimeMillis() - openedAt) / 1000
            Diag.event("chiude gioco $gameId dopo ${sec}s" + if (jsErrors > 0) ", $jsErrors errori js" else "")
            LogUploader.requestNow()
        }
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(this)
        if (::web.isInitialized) {
            web.removeJavascriptInterface("MG4Host")
            web.destroy()
        }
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
