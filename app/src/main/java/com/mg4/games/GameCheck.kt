// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.webkit.WebViewAssetLoader

/**
 * verifica.giochi: ogni gioco web installato si carica una volta in una WebView nascosta (2×2 px, trasparente) e si
 * guardano gli errori JavaScript dei primi secondi. Gira solo con il motore web aggiornato, una volta per versione
 * dell'app, del motore e per elenco di giochi; si ferma se si apre un gioco. Gli errori che dipendono solo dall'assenza
 * del ponte MG4Host (che qui non c'è) non contano.
 */
object GameCheck {
    private const val HOST = "appassets.androidplatform.net"
    /** Dopo il caricamento della pagina si guardano gli errori per 5 s; al massimo 30 s per gioco (auto lenta). */
    private const val AFTER_LOAD_MS = 5000L
    private const val MAX_MS = 30000L
    private val ui = Handler(Looper.getMainLooper())
    @Volatile private var runningNow = false
    private var onLoaded: (() -> Unit)? = null

    fun maybeRun(act: Activity) {
        if (runningNow) return
        if (WebEngine.blocks(act)) { Diag.put("verifica.giochi", "non disponibile (motore web vecchio: si controlla dopo l'aggiornamento)"); return }
        val wv = WebEngine.current(act)
        if (wv == null || (WebEngine.code(wv) < WebEngine.TARGET_CODE && !BuildConfig.DEBUG)) {
            Diag.put("verifica.giochi", "non disponibile (motore web vecchio)")
            return
        }
        val games = GameLibrary.list(act).filter { !it.id.startsWith("emu-") }
        if (games.isEmpty()) return
        val key = "${AppInfo.versionCode(act)}|${WebEngine.code(wv)}|" + games.joinToString(",") { it.id + "@" + it.version }
        val sp = act.getSharedPreferences("verifica_giochi", 0)
        if (sp.getString("fatto", "") == key) return
        runningNow = true
        Diag.event("verifica.giochi: inizio, ${games.size} giochi")
        val gamesDir = Installer.gamesDir(act)
        val loader = WebViewAssetLoader.Builder().setDomain(HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(act))
            .addPathHandler("/dl/lib/", WebViewAssetLoader.PathHandler { path ->
                if (!path.matches(Regex("[a-z0-9._-]+"))) null
                else try { WebResourceResponse(if (path.endsWith(".js")) "application/javascript" else "application/octet-stream", "utf-8", act.assets.open("lib/$path")) } catch (e: Exception) { null }
            })
            .addPathHandler("/dl/games/", WebViewAssetLoader.InternalStoragePathHandler(act, gamesDir))
            .build()
        val root = act.findViewById<ViewGroup>(android.R.id.content)
        val web = WebView(act)
        web.alpha = 0f
        web.isFocusable = false
        with(web.settings) { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = true; allowFileAccess = false; allowContentAccess = false }
        root.addView(web, FrameLayout.LayoutParams(2, 2))
        val errors = LinkedHashMap<String, String>()
        var current = ""
        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR && current.isNotEmpty() && !errors.containsKey(current)) {
                    val msg = m.message() ?: ""
                    if (!msg.contains("MG4Host")) errors[current] = "$msg (${(m.sourceId() ?: "").substringAfterLast('/')}:${m.lineNumber()})".take(160)
                }
                return true
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                if (request.url.host != HOST) WebResourceResponse("text/plain", "utf-8", null) else loader.shouldInterceptRequest(request.url)
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = request.url.host != HOST
            override fun onPageFinished(view: WebView, url: String) {
                if (url.startsWith("https://$HOST/")) onLoaded?.invoke()
            }
            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                if (current.isNotEmpty()) errors[current] = "processo grafico chiuso"
                finish(act, web, root, games.size, errors, null, null)
                return true
            }
        }
        var i = 0
        var step: Runnable? = null
        fun next() {
            if (act.isFinishing || act.isDestroyed || WheelKeys.current !== act) {   // si è aperto un gioco: ci si ferma
                finish(act, web, root, i, errors, null, null)
                return
            }
            if (i >= games.size) { finish(act, web, root, games.size, errors, sp, key); return }
            val g = games[i++]
            current = g.id
            val go = Runnable { onLoaded = null; next() }
            step = go
            onLoaded = { ui.removeCallbacks(go); onLoaded = null; ui.postDelayed(go, AFTER_LOAD_MS) }
            web.loadUrl("https://$HOST/${if (g.downloaded) "dl" else "assets"}/games/${g.id}/index.html")
            ui.postDelayed(go, MAX_MS)
        }
        next()
    }

    private fun finish(act: Activity, web: WebView, root: ViewGroup, checked: Int, errors: Map<String, String>,
                       sp: android.content.SharedPreferences?, key: String?) {
        if (!runningNow) return
        runningNow = false
        try { web.stopLoading(); web.loadUrl("about:blank"); root.removeView(web); web.destroy() } catch (e: Throwable) {}
        val complete = sp != null
        val v = when {
            errors.isNotEmpty() -> "✗ " + errors.entries.joinToString("; ") { "${it.key}: ${it.value}" }
            complete -> "✓ $checked giochi web caricati senza errori"
            else -> "non disponibile (verifica interrotta dopo $checked giochi: si è aperto un gioco)"
        }
        Diag.put("verifica.giochi", v.take(600))
        Diag.event("verifica.giochi: " + v.take(300))
        if (complete) sp!!.edit().putString("fatto", key).apply()
    }
}
