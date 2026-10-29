package com.mg4.games

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.hardware.input.InputManager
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
class GameActivity : Activity(), InputManager.InputDeviceListener {

    companion object {
        const val EXTRA_ID = "id"
        private const val HOST = "appassets.androidplatform.net"
    }

    private lateinit var web: WebView
    private val pads = PadManager()

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val id = intent.getStringExtra(EXTRA_ID)?.takeIf { it.matches(Regex("[a-z0-9_-]+")) }
        if (id == null) { finish(); return }

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideBars()

        val game = GameLibrary.find(this, id)
        if (game == null) { finish(); return }

        // Giochi inclusi:   /assets/games/<id>/   (lib in /assets/lib/)
        // Giochi scaricati: /dl/games/<id>/       (lib in /dl/lib/, stessa struttura)
        val gamesDir = Installer.gamesDir(this).apply { mkdirs() }
        val loader = WebViewAssetLoader.Builder()
            .setDomain(HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/dl/lib/", LibPathHandler())
            .addPathHandler("/dl/games/", WebViewAssetLoader.InternalStoragePathHandler(this, gamesDir))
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
        web.webViewClient = object : WebViewClient() {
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
        val base = if (game.downloaded) "dl" else "assets"
        web.loadUrl("https://$HOST/$base/games/$id/index.html")
        web.requestFocus()

        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(this, null)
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
    }

    // --- Pad: gli eventi vengono intercettati prima del WebView ---

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (pads.onKey(event)) return true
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
        callJs("window.mg4OnPause && mg4OnPause()")
        AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle("Uscire dal gioco?")
            .setPositiveButton("Esci") { _, _ -> finish() }
            .setNegativeButton("Continua", null)
            .setOnDismissListener { hideBars() }
            .show()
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
