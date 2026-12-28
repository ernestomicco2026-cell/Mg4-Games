// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.graphics.Typeface
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import java.text.DateFormat
import java.util.Date

/**
 * 1.0.0: menu di pausa degli emulatori Retro (Select + Start insieme, tasto Home del pad o Indietro):
 * Riprendi · Salva · Carica · Esci. «Salva» e «Carica» mostrano i 3 slot (Carica anche il salvataggio automatico)
 * con anteprima e data. Col pad: croce per scegliere, A conferma, B torna indietro.
 * Per gli emulatori senza salvataggio di stato (Master System) «Salva» salva solo la memoria della cartuccia.
 */
class RetroMenu(
    private val act: Activity,
    private val conStato: Boolean,
    private val slot: () -> List<Salvataggi.Slot>,
    private val riprendi: () -> Unit,
    private val salva: (String) -> Unit,
    private val carica: (String) -> Unit,
    private val esci: () -> Unit,
) {
    private val th = Theme.of(act)
    private fun dp(v: Int) = Ui.dp(act, v)
    val vista: FrameLayout = FrameLayout(act).apply { setBackgroundColor(0xD9000000.toInt()); visibility = View.GONE; isClickable = true }
    private val card = LinearLayout(act).apply {
        orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
        background = Ui.round(th.panel, dp(28).toFloat())
        setPadding(dp(44), dp(30), dp(44), dp(30))
    }
    private val titolo = Ui.text(act, "", 32f, th.text, true)
    private val nota = Ui.text(act, "", 18f, th.sub).apply { gravity = Gravity.CENTER; setPadding(0, dp(8), 0, 0) }
    private val corpo = LinearLayout(act).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER }
    /** «menu», «salva», «carica». */
    var pagina = "menu"; private set

    init {
        card.addView(titolo)
        card.addView(corpo, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(22) })
        card.addView(nota)
        vista.addView(card, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER))
    }

    val aperto get() = vista.visibility == View.VISIBLE

    fun apri() { vista.visibility = View.VISIBLE; vista.bringToFront(); menu() }
    fun chiudi() { vista.visibility = View.GONE }

    /** B: dagli slot torna al menu, dal menu riprende il gioco. */
    fun indietro() { if (pagina == "menu") riprendi() else menu() }

    fun avviso(t: String) { nota.text = t }

    private fun menu() {
        pagina = "menu"
        titolo.text = act.getString(R.string.rm_title)
        nota.text = act.getString(R.string.rm_hint)
        corpo.removeAllViews()
        val tasti = listOf(
            act.getString(R.string.rm_resume) to { riprendi() },
            act.getString(R.string.rm_save) to { if (conStato) slotPagina(true) else salva("1") },
            act.getString(R.string.rm_load) to { if (conStato) slotPagina(false) else avviso(act.getString(R.string.rm_no_state)) },
            act.getString(R.string.rm_exit) to { esci() },
        )
        var primo: View? = null
        for ((t, f) in tasti) {
            val b = tasto(t, f)
            corpo.addView(b, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8); marginEnd = dp(8) })
            if (primo == null) primo = b
        }
        primo?.post { primo.requestFocus() }
    }

    private fun tasto(t: String, f: () -> Unit): TextView = TextView(act).apply {
        text = t; textSize = 21f; gravity = Gravity.CENTER; typeface = Typeface.DEFAULT_BOLD
        setPadding(dp(30), dp(14), dp(30), dp(14)); minWidth = dp(180)
        isFocusable = true; isClickable = true
        fun paint(fo: Boolean) { setTextColor(if (fo) 0xFFFFFFFF.toInt() else th.text); background = Ui.round(if (fo) th.warm else th.chip, dp(26).toFloat()) }
        paint(false)
        setOnFocusChangeListener { _, fo -> paint(fo) }
        setOnClickListener { f() }
    }

    private fun slotPagina(salvare: Boolean) {
        pagina = if (salvare) "salva" else "carica"
        titolo.text = act.getString(if (salvare) R.string.rm_save_title else R.string.rm_load_title)
        nota.text = act.getString(R.string.rm_slot_hint)
        corpo.removeAllViews()
        val presenti = slot().associateBy { it.nome }
        val nomi = if (salvare) listOf("1", "2", "3") else listOf("1", "2", "3", "auto")
        var primo: View? = null
        for (n in nomi) {
            val s = presenti[n]
            val box = LinearLayout(act).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(dp(14), dp(14), dp(14), dp(14)) }
            val img = ImageView(act).apply { scaleType = ImageView.ScaleType.FIT_CENTER; background = Ui.round(0xFF000000.toInt(), dp(12).toFloat()) }
            Salvataggi.miniatura(s?.anteprima)?.let { img.setImageBitmap(it) }
            Ui.clip(img, dp(12).toFloat())
            box.addView(img, LinearLayout.LayoutParams(dp(224), dp(196)))
            val nome = if (n == "auto") act.getString(R.string.rm_slot_auto) else act.getString(R.string.rm_slot, n)
            box.addView(Ui.text(act, nome, 19f, th.text, true).apply { gravity = Gravity.CENTER; setPadding(0, dp(10), 0, dp(2)) })
            val quando = if (s == null) act.getString(R.string.rm_empty) else DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(s.quando))
            box.addView(Ui.text(act, quando, 15f, th.sub).apply { gravity = Gravity.CENTER })
            val vuoto = s == null && !salvare
            Ui.focusable(box, box, th, dp(20).toFloat(), th.chip)
            box.alpha = if (vuoto) 0.5f else 1f
            box.setOnClickListener { if (vuoto) avviso(act.getString(R.string.rm_empty_slot)) else if (salvare) salva(n) else carica(n) }
            corpo.addView(box, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(8); marginEnd = dp(8) })
            if (primo == null) primo = box
        }
        primo?.post { primo.requestFocus() }
    }

    /** Ridisegna la pagina degli slot dopo un salvataggio (anteprima e data nuove). */
    fun aggiorna() { if (pagina == "salva") slotPagina(true) }
}
