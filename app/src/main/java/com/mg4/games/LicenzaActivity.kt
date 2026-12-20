// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Typeface
import android.os.Bundle
import android.view.KeyEvent
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * 0.7.6: voce «Licenza» (Impostazioni → Sistema), regola comune delle app MG4. Funziona senza internet: copyright, GNU
 * GPL-3.0 o successive, nessuna garanzia, indirizzo del codice sorgente, parti di terzi; con «testo=true» mostra il
 * file LICENSE copiato negli assets (in inglese, com'è l'originale). X piccola in alto a destra, B o indietro chiude.
 */
class LicenzaActivity : Activity() {

    companion object {
        const val SORGENTE = "https://github.com/ernestomicco2026-cell/Mg4-Games"
        private const val TESTO = "testo"
        const val FILE = "LICENSE"

        /** Parti di terzi incluse o scaricabili: nome · autore · licenza (nomi propri e sigle: non si traducono). */
        private val TERZI = listOf(
            "three.js · MIT",
            "LittleJS, LittleJS Arcade (Tank Combat, Gem Fighter, …) · Frank Force · MIT",
            "Twemoji · Twitter, Inc · CC-BY 4.0",
            "Radius Raid · Jack Rugile · MIT",
            "Hextris · Logan Engstrom, Garrett Finucane · GPL-3.0",
            "2048 · Gabriele Cirulli · MIT",
            "JSNES · Ben Firshman · Apache-2.0",
            "GameBoy-Online · Grant Galitz · MIT",
            "jsSMS · Guillaume Marty, Chris White (JavaGear) · GPL-3.0",
            "MG4Control · Slice Denkins")

        fun apri(c: Context, testo: Boolean = false) = c.startActivity(Intent(c, LicenzaActivity::class.java).putExtra(TESTO, testo))

        /** Testo completo della licenza dagli assets, o null se manca. */
        fun leggi(c: Context): String? = try { c.assets.open(FILE).bufferedReader().use { it.readText() } } catch (e: Exception) { null }
    }

    private fun dp(v: Int) = Ui.dp(this, v)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val t = Theme.of(this)
        val testo = intent.getBooleanExtra(TESTO, false)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(t.bg); setPadding(dp(40), dp(26), dp(40), dp(20)) }
        val head = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL; setPadding(0, 0, 0, dp(16)) }
        head.addView(Ui.text(this, getString(if (testo) R.string.lic_full_title else R.string.lic_title), 30f, t.text, true),
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        val x = Ui.iconButton(this, t, R.drawable.ic_close, getString(R.string.close)) { finish() }
        head.addView(x, LinearLayout.LayoutParams(dp(64), dp(64)).apply { marginStart = dp(12) })
        root.addView(head)

        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        if (testo) {
            col.addView(Ui.text(this, leggi(this) ?: getString(R.string.lic_missing), 15f, t.text).apply { typeface = Typeface.MONOSPACE })
        } else {
            fun riga(s: String, size: Float = 19f, color: Int = t.text, bold: Boolean = false) =
                col.addView(Ui.text(this, s, size, color, bold).apply { setPadding(0, 0, 0, dp(12)) })
            riga(getString(R.string.lic_copyright, getString(R.string.app_name)), 22f, bold = true)
            riga(getString(R.string.lic_free))
            riga(getString(R.string.lic_warranty))
            riga(getString(R.string.lic_source, SORGENTE))
            val leggiTutto = TextView(this).apply {
                text = getString(R.string.lic_read_full); textSize = 18f; setTextColor(t.text)
                setPadding(dp(24), dp(12), dp(24), dp(12))
            }
            Ui.focusable(leggiTutto, leggiTutto, t, dp(18).toFloat(), t.chip)
            leggiTutto.setOnClickListener { apri(this, true) }
            col.addView(leggiTutto, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(20) })
            riga(getString(R.string.lic_third_title), 20f, bold = true)
            for (p in TERZI) riga("• $p", 17f, t.sub)
            riga("• " + getString(R.string.lic_btfix), 17f, t.sub)
            riga(getString(R.string.lic_trademarks), 17f, t.sub)
        }
        val scroll = ScrollView(this).apply { isVerticalScrollBarEnabled = true; isFocusable = true; addView(col) }
        root.addView(scroll, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
        (if (testo) scroll else x).requestFocus()
        Diag.event("licenza: aperta" + if (testo) " (testo completo)" else "")
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BUTTON_B || keyCode == KeyEvent.KEYCODE_BACK) { finish(); return true }
        return super.onKeyDown(keyCode, event)
    }
}
