// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.view.Gravity
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Schermata Giocatori: chi è il giocatore 1 e chi il 2.
 * Si preme A sul pad che vuole giocare: il primo libero diventa giocatore 1, poi giocatore 2.
 * X scambia, Y azzera, Start apre il collegamento dei pad Bluetooth, B torna indietro.
 * Ogni giocatore ha il suo colore (palette MG4: caldo per il giocatore 1, verde per il 2)
 * e il disegno del pad si illumina con i tasti premuti.
 */
class PlayersActivity : Activity() {

    private lateinit var theme: Theme
    private val pads = PadManager()
    private val ui = Handler(Looper.getMainLooper())
    private val views = arrayOfNulls<PadView>(2)
    private val names = arrayOfNulls<TextView>(2)
    private lateinit var others: TextView
    private lateinit var hint: TextView
    private val prevA = HashMap<String, Boolean>()
    private val prevX = HashMap<String, Boolean>()
    private val prevY = HashMap<String, Boolean>()
    private var running = false

    private fun dp(v: Int) = Ui.dp(this, v)
    private fun colorOf(slot: Int) = if (slot == 0) theme.warm else theme.battery

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        theme = Theme.of(this)
        Diag.event("pad.giocatori: schermata aperta")
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(26), dp(48), dp(20))
        }
        root.addView(Ui.text(this, getString(R.string.pl_title), 32f, theme.text, true))
        hint = Ui.text(this, getString(R.string.pl_help), 18f, theme.sub).apply { setPadding(0, dp(6), 0, dp(14)) }
        root.addView(hint)

        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        for (slot in 0..1) {
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER_HORIZONTAL
                background = Ui.round(theme.panel, dp(22).toFloat())
                setPadding(dp(24), dp(16), dp(24), dp(16))
            }
            card.addView(Ui.text(this, getString(R.string.pl_player, slot + 1), 24f, colorOf(slot), true))
            val pv = PadView(this, theme, colorOf(slot))
            card.addView(pv, LinearLayout.LayoutParams(dp(300), LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8); bottomMargin = dp(8) })
            val nm = Ui.text(this, "", 19f, theme.text).apply { gravity = Gravity.CENTER; maxLines = 1; ellipsize = TextUtils.TruncateAt.END }
            card.addView(nm)
            views[slot] = pv; names[slot] = nm
            row.addView(card, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                if (slot == 0) marginEnd = dp(12) else marginStart = dp(12)
            })
        }
        root.addView(row)
        others = Ui.text(this, "", 17f, theme.sub).apply { setPadding(dp(4), dp(12), 0, dp(8)) }
        root.addView(others)

        val buttons = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        fun button(label: String, action: () -> Unit) {
            buttons.addView(Ui.text(this, label, 18f, theme.text, true).apply {
                setPadding(dp(20), dp(12), dp(20), dp(12))
                background = Ui.round(theme.panel, dp(14).toFloat())
                isClickable = true
                setOnClickListener { action() }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(12) })
        }
        button(getString(R.string.pl_swap)) { Players.swap(); refresh() }
        button(getString(R.string.pl_clear)) { Players.clear(); refresh() }
        button(getString(R.string.pl_bt)) { startActivity(Intent(this, BtPadActivity::class.java)) }
        button(getString(R.string.pl_back)) { finish() }
        root.addView(buttons, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f).apply { topMargin = dp(6) })
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        running = true
        tick()
    }

    override fun onPause() {
        running = false
        ui.removeCallbacksAndMessages(null)
        super.onPause()
    }

    override fun onDestroy() {
        Diag.event("pad.giocatori: schermata chiusa")
        Players.padsChanged()
        LogUploader.onScreenClosed()
        super.onDestroy()
    }

    /** 30 volte al secondo: tasti premuti, disegni e assegnazioni. */
    private fun tick() {
        if (!running) return
        pads.refresh()
        val list = pads.entries().filter { it.id != PadManager.WHEEL_ID }
        val info = PadManager.allPads().associateBy { it.key }
        for (e in list) {
            val a = e.b[0] > 0.5f; val x = e.b[2] > 0.5f; val y = e.b[3] > 0.5f
            if (a && prevA[e.key] != true) pressA(e.key, info[e.key]?.logName ?: e.name)
            if (x && prevX[e.key] != true) { Players.swap() }
            if (y && prevY[e.key] != true) { Players.clear() }
            prevA[e.key] = a; prevX[e.key] = x; prevY[e.key] = y
        }
        val byKey = list.associateBy { it.key }
        for (slot in 0..1) {
            val k = Players.key(slot)
            val e = k?.let { byKey[it] }
            views[slot]?.present = e != null
            views[slot]?.set(e?.b, e?.a)
            names[slot]?.text = when {
                e != null -> e.name
                k != null -> getString(R.string.pl_missing)
                else -> getString(R.string.pl_free)
            }
        }
        val rest = list.filter { Players.slotOf(it.key) < 0 }.map { it.name }
        val all = PadManager.allPads()
        others.text = when {
            all.isEmpty() && list.isEmpty() -> getString(R.string.pl_none)
            rest.isEmpty() -> ""
            else -> getString(R.string.pl_others, rest.joinToString(", "))
        }
        ui.postDelayed({ tick() }, 33)
    }

    /** A su un pad non assegnato: prende il primo posto libero (o con il pad scollegato), altrimenti il 2. */
    private fun pressA(key: String, logName: String) {
        if (Players.slotOf(key) >= 0) return
        val present = PadManager.allPads().map { it.key }.toSet()
        val slot = (0..1).firstOrNull { Players.key(it) == null || Players.key(it) !in present } ?: 1
        Players.assign(slot, key, logName)
    }

    private fun refresh() { Players.padsChanged() }

    // I tasti dei pad USB servono a questa schermata solo come stato (letto in tick):
    // A, X e Y non devono anche "cliccare" i pulsanti. B e Start sì.
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (WheelKeys.fromActivity(this, event)) return true
        val fromPad = PadManager.isPadDevice(event.device)
        if (fromPad) pads.onKey(event)
        val down = event.action == KeyEvent.ACTION_DOWN
        when (event.keyCode) {
            KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_BUTTON_X, KeyEvent.KEYCODE_BUTTON_Y -> return true
            KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BACK -> { if (!down) finish(); return true }
            KeyEvent.KEYCODE_BUTTON_START -> { if (!down) startActivity(Intent(this, BtPadActivity::class.java)); return true }
        }
        if (fromPad) return true
        return super.dispatchKeyEvent(event)
    }

    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        if (pads.onMotion(ev)) return true
        return super.dispatchGenericMotionEvent(ev)
    }
}
