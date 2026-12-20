// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.graphics.Typeface
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Domanda nello stile delle app MG4: riquadro della palette sopra la schermata, due pulsanti.
 * Sta dentro la finestra dell'attività (non è un Dialog), così la usano anche il pad diretto e il volante.
 * Il pulsante selezionato all'inizio è quello prudente ([safe]); B o Indietro valgono come [safe].
 */
object Ask {

    class Choice(val label: String, val danger: Boolean = false, val action: () -> Unit)

    /** Mostra la domanda. [safe] è il pulsante di serie (es. "Più tardi"), [other] l'altro. */
    fun show(act: Activity, title: String, message: String, safe: Choice, other: Choice): View? {
        if (act.isFinishing) return null
        val root = act.findViewById<ViewGroup>(android.R.id.content) ?: return null
        if (root.findViewWithTag<View>(TAG) != null) lastClose?.invoke() // una domanda alla volta
        val th = Theme.of(act)
        fun dp(v: Int) = Ui.dp(act, v)

        val shade = FrameLayout(act).apply {
            tag = TAG
            setBackgroundColor(0xB3000000.toInt())
            isClickable = true // il tocco fuori non arriva alla schermata sotto
        }
        val card = LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL
            background = Ui.round(th.panel, dp(24).toFloat())
            setPadding(dp(36), dp(30), dp(36), dp(28))
        }
        card.addView(Ui.text(act, title, 26f, th.text, true))
        card.addView(Ui.text(act, message, 19f, th.sub).apply { setPadding(0, dp(14), 0, dp(26)); setLineSpacing(0f, 1.15f) })
        val row = LinearLayout(act).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.END }
        card.addView(row, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        // finché la domanda è aperta la schermata sotto non può prendere la selezione
        // (uscendo dalla modalità tocco Android la darebbe alla prima voce, cambiando sezione)
        val blocked = (0 until root.childCount).map { root.getChildAt(it) }.filterIsInstance<ViewGroup>().map { it to it.descendantFocusability }
        blocked.forEach { it.first.descendantFocusability = ViewGroup.FOCUS_BLOCK_DESCENDANTS }
        fun close() {
            root.removeView(shade)
            blocked.forEach { it.first.descendantFocusability = it.second }
            lastClose = null
        }
        lastClose = { close() }
        val buttons = ArrayList<TextView>()
        for (ch in listOf(safe, other)) {
            val b = TextView(act).apply {
                id = View.generateViewId()
                text = ch.label; textSize = 19f; gravity = Gravity.CENTER
                typeface = Typeface.DEFAULT_BOLD
                setPadding(dp(30), dp(14), dp(30), dp(14)); minWidth = dp(170)
                isFocusable = true; isClickable = true
            }
            fun paint(f: Boolean) {
                val base = if (ch.danger) DANGER else th.chip
                b.setTextColor(if (f || ch.danger) 0xFFFFFFFF.toInt() else th.text)
                b.background = Ui.round(if (f && !ch.danger) th.warm else base, dp(24).toFloat(), th.text, if (f && ch.danger) dp(3) else 0)
            }
            paint(false)
            b.setOnFocusChangeListener { _, f -> paint(f) }
            b.setOnClickListener { close(); ch.action() }
            // conta solo il rilascio di un tasto premuto qui: il rilascio di A che ha aperto la domanda non risponde
            var downHere = -1
            b.setOnKeyListener { v, code, e ->
                when (code) {
                    KeyEvent.KEYCODE_BUTTON_A, KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BACK -> {
                        if (e.action == KeyEvent.ACTION_DOWN) downHere = code
                        else if (e.action == KeyEvent.ACTION_UP && downHere == code) {
                            downHere = -1
                            if (code == KeyEvent.KEYCODE_BUTTON_A) v.performClick() else { close(); safe.action() }
                        }
                        true
                    }
                    else -> false
                }
            }
            row.addView(b, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(14) })
            buttons.add(b)
        }
        // la selezione resta dentro la domanda: frecce solo tra i due pulsanti
        val (a, o) = buttons
        for (b in buttons) { b.nextFocusUpId = b.id; b.nextFocusDownId = b.id }
        a.nextFocusLeftId = a.id; a.nextFocusRightId = o.id
        o.nextFocusLeftId = a.id; o.nextFocusRightId = o.id

        shade.addView(card, FrameLayout.LayoutParams(dp(820), ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
        root.addView(shade, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        a.requestFocusFromTouch()
        a.requestFocus()
        return shade
    }

    fun isShown(act: Activity) = act.findViewById<ViewGroup>(android.R.id.content)?.findViewWithTag<View>(TAG) != null

    private const val TAG = "mg4-domanda"
    private var lastClose: (() -> Unit)? = null

    /** Rosso degli avvisi della palette MG4 (Confirm.DANGER del launcher SWI68). */
    const val DANGER = 0xFFE5484D.toInt()
}
