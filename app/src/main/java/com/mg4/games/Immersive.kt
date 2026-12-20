// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.app.AlertDialog
import android.view.View
import android.view.Window
import android.view.WindowManager

/**
 * Tutto schermo per ogni schermata di MG4 Games (come il launcher): niente barra di stato né barra di navigazione.
 * Se il sistema le rimostra, dopo 2,5 secondi vengono nascoste di nuovo. Collegato a tutte le schermate da App.
 */
object Immersive {
    @Suppress("DEPRECATION")
    private const val FLAGS = (View.SYSTEM_UI_FLAG_FULLSCREEN
        or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN)

    @Suppress("DEPRECATION")
    fun apply(w: Window?) {
        w?.decorView?.systemUiVisibility = FLAGS
    }

    /** Prima volta: flag subito, poi riapplicate quando le barre ricompaiono o la finestra riprende il focus. */
    @Suppress("DEPRECATION")
    fun attach(a: Activity) {
        val w = a.window ?: return
        val decor = w.decorView
        apply(w)
        decor.setOnSystemUiVisibilityChangeListener { vis ->
            if (vis and View.SYSTEM_UI_FLAG_FULLSCREEN == 0) decor.postDelayed({ if (!a.isFinishing) apply(w) }, 2500)
        }
        decor.viewTreeObserver.addOnWindowFocusChangeListener { has -> if (has) apply(w) }
    }

    /**
     * Mostra una finestra di conferma senza far ricomparire le barre: la finestra nasce non attivabile,
     * prende le flag del tutto schermo e solo dopo diventa attivabile. Alla chiusura la schermata sotto
     * riprende il focus e attach() rinasconde le barre.
     */
    fun show(b: AlertDialog.Builder): AlertDialog {
        val d = b.create()
        val w = d.window
        w?.setFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)
        d.show()
        apply(w)
        w?.clearFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE)
        return d
    }
}
