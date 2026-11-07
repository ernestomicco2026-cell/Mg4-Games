package com.mg4.games

import android.app.Activity
import android.content.Intent
import android.graphics.Typeface
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Bundle
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.widget.LinearLayout
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Prova dei comandi al volante: mostra e scrive nei log ogni tasto che arriva all'app,
 * sia come tasto normale sia come tasto "multimediale" (passato da una sessione media).
 * Serve a scoprire quali tasti del volante l'auto lascia usare alle app.
 * Uscita: tasto indietro dell'auto, oppure tenere premuto un tasto qualsiasi per 3 secondi.
 */
class KeyTestActivity : Activity() {

    private lateinit var list: TextView
    private val lines = ArrayDeque<String>()
    private var session: MediaSession? = null
    private val clock = SimpleDateFormat("HH:mm:ss", Locale.ROOT)
    private var count = 0

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val theme = Theme.of(this)
        val dp = { v: Int -> Tiles.dp(this, v) }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(28), dp(48), dp(20))
        }
        root.addView(TextView(this).apply {
            text = "Prova comandi al volante"
            setTextColor(theme.text)
            textSize = 32f
            typeface = Typeface.DEFAULT_BOLD
        })
        root.addView(TextView(this).apply {
            text = "Premi uno alla volta i tasti del volante (frecce, OK, brano avanti/indietro, volume, voce, telefono). " +
                "Ogni tasto che arriva all'app compare qui sotto e finisce nei log. Se un tasto non compare, l'auto non lo passa alle app.\n" +
                "Per uscire: tasto indietro dell'auto, oppure tieni premuto un tasto per 3 secondi. All'uscita il log parte da solo."
            setTextColor(theme.textDim)
            textSize = 17f
            setPadding(0, dp(8), 0, dp(12))
        })
        list = TextView(this).apply {
            setTextColor(theme.text)
            textSize = 18f
            typeface = Typeface.MONOSPACE
        }
        root.addView(list, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
        Diag.event("prova volante: aperta")
        add("In attesa dei tasti…")
        startMediaSession()
        WheelKeys.testListener = { via, e -> runOnUiThread { record(via, e) } }
        add(if (WheelKeys.serviceConnected) "Servizio comandi al volante: attivo (vede i tasti prima del sistema)"
            else "Servizio comandi al volante: non attivo (si vede solo quello che arriva all'app)")
    }

    /** Alcune auto mandano i tasti multimediali solo all'app che ha una sessione media attiva. */
    private fun startMediaSession() {
        try {
            val s = MediaSession(this, "MG4GamesProvaVolante")
            s.setCallback(object : MediaSession.Callback() {
                override fun onMediaButtonEvent(i: Intent): Boolean {
                    @Suppress("DEPRECATION")
                    val ev = i.getParcelableExtra<KeyEvent>(Intent.EXTRA_KEY_EVENT)
                    if (ev != null) record("SESSIONE MEDIA", ev)
                    return true
                }
            })
            s.setPlaybackState(
                PlaybackState.Builder()
                    .setActions(PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS)
                    .setState(PlaybackState.STATE_PLAYING, 0, 1f)
                    .build()
            )
            @Suppress("DEPRECATION")
            s.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS or MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS)
            s.isActive = true
            session = s
        } catch (e: Exception) {
            Diag.error("prova volante", "sessione media: $e")
        }
    }

    private var holdCode = -1
    private var holdSince = 0L

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP &&
            !PadManager.isPadDevice(event.device)) {
            record("TASTO", event)
            finish()
            return true
        }
        record("TASTO", event)
        if (event.action == KeyEvent.ACTION_DOWN) {
            if (event.repeatCount == 0) { holdCode = event.keyCode; holdSince = System.currentTimeMillis() }
            else if (event.keyCode == holdCode && System.currentTimeMillis() - holdSince > 3000) finish()
        }
        return true // li teniamo tutti: in questa schermata nessun tasto deve fare altro
    }

    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        val dev = ev.device
        if (!PadManager.isPadDevice(dev) && ev.action == MotionEvent.ACTION_SCROLL) {
            add("${clock.format(Date())}  ROTELLA  v=${ev.getAxisValue(MotionEvent.AXIS_VSCROLL)} h=${ev.getAxisValue(MotionEvent.AXIS_HSCROLL)}  ${dev?.name}")
            Diag.event("prova volante ROTELLA v=${ev.getAxisValue(MotionEvent.AXIS_VSCROLL)} dispositivo=${dev?.name}")
        }
        return super.dispatchGenericMotionEvent(ev)
    }

    private fun record(via: String, e: KeyEvent) {
        if (e.action == KeyEvent.ACTION_DOWN && e.repeatCount > 0) return
        val dev = e.device
        val src = sourceName(e.source)
        val act = if (e.action == KeyEvent.ACTION_DOWN) "giù" else if (e.action == KeyEvent.ACTION_UP) "su" else "az${e.action}"
        val name = KeyEvent.keyCodeToString(e.keyCode).removePrefix("KEYCODE_")
        val line = "$via $name ($act) codice=${e.keyCode} scan=${e.scanCode} fonte=$src dispositivo=${dev?.name ?: "?"} id=${e.deviceId}"
        if (e.action == KeyEvent.ACTION_DOWN) add("${clock.format(Date())}  $line")
        if (count++ < 300) Diag.event("prova volante $line")
    }

    private fun sourceName(s: Int): String {
        val names = ArrayList<String>()
        if (s and InputDevice.SOURCE_KEYBOARD == InputDevice.SOURCE_KEYBOARD) names.add("tastiera")
        if (s and InputDevice.SOURCE_GAMEPAD == InputDevice.SOURCE_GAMEPAD) names.add("pad")
        if (s and InputDevice.SOURCE_DPAD == InputDevice.SOURCE_DPAD) names.add("dpad")
        if (s and InputDevice.SOURCE_JOYSTICK == InputDevice.SOURCE_JOYSTICK) names.add("joystick")
        if (s and InputDevice.SOURCE_ROTARY_ENCODER == InputDevice.SOURCE_ROTARY_ENCODER) names.add("rotella")
        return if (names.isEmpty()) "0x" + Integer.toHexString(s) else names.joinToString("+")
    }

    private fun add(t: String) {
        runOnUiThread {
            lines.addFirst(t)
            while (lines.size > 14) lines.removeLast()
            list.text = lines.joinToString("\n")
        }
    }

    override fun onDestroy() {
        WheelKeys.testListener = null
        session?.let { it.isActive = false; it.release() }
        Diag.event("prova volante: chiusa, $count eventi")
        LogUploader.requestNow(force = true)
        super.onDestroy()
    }
}
