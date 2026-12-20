// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View

/**
 * Navigazione dei menu con i tasti "simulati" (pad diretto e tasti del volante).
 *
 * Android sposta la selezione con le frecce dentro il sistema, PRIMA di consegnare i tasti all'app:
 * i tasti che mandiamo noi con dispatchKeyEvent arrivano dopo quel punto, quindi la selezione non si
 * muoverebbe e, in modalità tocco, non si vedrebbe nemmeno. Qui lo facciamo noi:
 *  - alla prima freccia si esce dalla modalità tocco e si accende la tessera selezionata (o la prima);
 *  - le frecce successive passano alla tessera vicina in quella direzione.
 * Gli altri tasti (A, B, Start...) vanno alla schermata come prima.
 */
object Nav {

    fun key(act: Activity, code: Int, down: Boolean, repeat: Int = 0) {
        val dir = when (code) {
            KeyEvent.KEYCODE_DPAD_UP -> View.FOCUS_UP
            KeyEvent.KEYCODE_DPAD_DOWN -> View.FOCUS_DOWN
            KeyEvent.KEYCODE_DPAD_LEFT -> View.FOCUS_LEFT
            KeyEvent.KEYCODE_DPAD_RIGHT -> View.FOCUS_RIGHT
            else -> 0
        }
        if (dir != 0) {
            if (down) move(act, dir)
            return
        }
        val t = SystemClock.uptimeMillis()
        act.dispatchKeyEvent(KeyEvent(t, t, if (down) KeyEvent.ACTION_DOWN else KeyEvent.ACTION_UP, code, repeat))
    }

    private fun move(act: Activity, dir: Int) {
        val root = act.window?.decorView ?: return
        val cur = root.findFocus()
        if (cur == null || root.isInTouchMode) {
            // prima pressione: mostra dove si è, senza ancora spostarsi
            (cur ?: first(root))?.requestFocusFromTouch()
            return
        }
        val next = cur.focusSearch(dir)
        if (next == null || (act as? NavFallback)?.navFallback(cur, next, dir) == true) {
            if (next == null) (act as? NavFallback)?.navFallback(cur, null, dir)
            return
        }
        next.requestFocus(dir)
    }

    private fun first(root: View): View? {
        val list = ArrayList<View>()
        root.addFocusables(list, View.FOCUS_DOWN, View.FOCUSABLES_ALL)
        return list.firstOrNull { it.isShown && it.isEnabled }
    }
}

/** Schermate con una barra laterale: decidono loro dove va la selezione quando la ricerca normale non basta. */
interface NavFallback {
    /** true = spostamento gestito qui. [next] è dove andrebbe Android (null se da nessuna parte). */
    fun navFallback(cur: android.view.View, next: android.view.View?, dir: Int): Boolean
}
