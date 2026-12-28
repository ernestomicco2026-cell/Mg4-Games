// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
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
    private val clock = SimpleDateFormat("HH:mm:ss", Locale.US)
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
            text = getString(R.string.kt_title)
            setTextColor(theme.text)
            textSize = 32f
            typeface = Typeface.DEFAULT_BOLD
        })
        root.addView(TextView(this).apply {
            text = getString(R.string.kt_help)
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
        add(getString(R.string.kt_waiting))
        startMediaSession()
        Volante.ascoltoProva = { via, e -> runOnUiThread { record(via, e) } }
        // 1.0.0: anche l'avviso di sistema SAIC dei tasti (stesso codice Android), per ricavare i codici dai log
        Volante.ascoltoAvviso = { codice, giu, lungo -> runOnUiThread { avviso(codice, giu, lungo) } }
        add(getString(if (Volante.servizioCollegato) R.string.kt_service_on else R.string.kt_service_off))
    }

    /** Alcune auto mandano i tasti multimediali solo all'app che ha una sessione media attiva. */
    private fun startMediaSession() {
        try {
            val s = MediaSession(this, "MG4GamesProvaVolante")
            s.setCallback(object : MediaSession.Callback() {
                override fun onMediaButtonEvent(i: Intent): Boolean {
                    @Suppress("DEPRECATION")
                    val ev = i.getParcelableExtra<KeyEvent>(Intent.EXTRA_KEY_EVENT)
                    if (ev != null) record(getString(R.string.kt_media), ev)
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
            record(getString(R.string.kt_key), event)
            finish()
            return true
        }
        record(getString(R.string.kt_key), event)
        if (event.action == KeyEvent.ACTION_DOWN) {
            if (event.repeatCount == 0) { holdCode = event.keyCode; holdSince = System.currentTimeMillis() }
            else if (event.keyCode == holdCode && System.currentTimeMillis() - holdSince > 3000) finish()
        }
        return true // li teniamo tutti: in questa schermata nessun tasto deve fare altro
    }

    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        val dev = ev.device
        if (!PadManager.isPadDevice(dev) && ev.action == MotionEvent.ACTION_SCROLL) {
            add("${clock.format(Date())}  ${getString(R.string.kt_wheel_scroll)}  v=${ev.getAxisValue(MotionEvent.AXIS_VSCROLL)} h=${ev.getAxisValue(MotionEvent.AXIS_HSCROLL)}  ${dev?.name}")
            Diag.event("prova volante ROTELLA v=${ev.getAxisValue(MotionEvent.AXIS_VSCROLL)} dispositivo=${dev?.name}")
        }
        return super.dispatchGenericMotionEvent(ev)
    }

    private fun record(via: String, e: KeyEvent) {
        if (e.action == KeyEvent.ACTION_DOWN && e.repeatCount > 0) return
        val dev = e.device
        val src = sourceName(e.source)
        val act = if (e.action == KeyEvent.ACTION_DOWN) getString(R.string.kt_down) else if (e.action == KeyEvent.ACTION_UP) getString(R.string.kt_up) else "${e.action}"
        val name = KeyEvent.keyCodeToString(e.keyCode).removePrefix("KEYCODE_")
        val line = getString(R.string.kt_line, via, name, act, e.keyCode, e.scanCode, src, dev?.name ?: "?", e.deviceId)
        if (e.action == KeyEvent.ACTION_DOWN) add("${clock.format(Date())}  $line")
        if (count++ < 300) Diag.event("prova volante $line")
    }

    /** Tasto arrivato con l'avviso SAIC com.saic.keyevent.hardkey.report: nome dal nostro elenco, se c'è. */
    private fun avviso(codice: Int, giu: Boolean, lungo: Boolean) {
        val nome = Volante.tasto(codice)?.nome ?: "?"
        val line = getString(R.string.kt_report, codice, nome, getString(if (giu) R.string.kt_down else R.string.kt_up)) + if (lungo) " · " + getString(R.string.kt_long) else ""
        if (giu) add("${clock.format(Date())}  $line")
        if (count++ < 300) Diag.event("prova volante AVVISO SAIC codice=$codice nome=$nome ${if (giu) "giù" else "su"}${if (lungo) " lungo" else ""}")
    }

    private fun sourceName(s: Int): String {
        val names = ArrayList<String>()
        if (s and InputDevice.SOURCE_KEYBOARD == InputDevice.SOURCE_KEYBOARD) names.add(getString(R.string.src_keyboard))
        if (s and InputDevice.SOURCE_GAMEPAD == InputDevice.SOURCE_GAMEPAD) names.add(getString(R.string.src_pad))
        if (s and InputDevice.SOURCE_DPAD == InputDevice.SOURCE_DPAD) names.add(getString(R.string.src_dpad))
        if (s and InputDevice.SOURCE_JOYSTICK == InputDevice.SOURCE_JOYSTICK) names.add(getString(R.string.src_joystick))
        if (s and InputDevice.SOURCE_ROTARY_ENCODER == InputDevice.SOURCE_ROTARY_ENCODER) names.add(getString(R.string.src_rotary))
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
        Volante.ascoltoProva = null
        Volante.ascoltoAvviso = null
        session?.let { it.isActive = false; it.release() }
        Diag.event("prova volante: chiusa, $count eventi")
        LogUploader.onScreenClosed()
        super.onDestroy()
    }
}
