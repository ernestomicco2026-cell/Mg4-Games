package com.mg4.games

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent

/**
 * Comandi al volante della MG4 usati come un piccolo pad.
 *
 * Codici dei tasti del volante (ricavati dal progetto MG4Control di Slice Denkins, che li documenta):
 *   joystick destro  297 su · 298 giù · 299 sinistra · 300 destra · 301 OK
 *   tasti stella     17 stella sinistra · 286 (o 18) stella destra
 * Normalmente il sistema li usa per volume e brani. Con il servizio di accessibilità di MG4 Games
 * attivo, SOLO mentre è aperta una schermata di MG4 Games vengono tenuti dall'app e non cambiano
 * volume o brano. Fuori dall'app passano tutti al sistema, come sempre.
 */
object WheelKeys {

    const val UP = 297
    const val DOWN = 298
    const val LEFT = 299
    const val RIGHT = 300
    const val OK = 301
    const val STAR_LEFT = 17
    const val STAR_RIGHT = 286
    const val STAR_RIGHT_ALT = 18

    fun isWheel(code: Int) = code in UP..OK || code == STAR_LEFT || code == STAR_RIGHT || code == STAR_RIGHT_ALT

    /** Tasto del pad "standard" corrispondente (stessa numerazione di PadManager / mg4pad.js). */
    fun padButton(code: Int): Int = when (code) {
        UP -> 12
        DOWN -> 13
        LEFT -> 14
        RIGHT -> 15
        OK -> 0          // A
        STAR_LEFT -> 1   // B
        STAR_RIGHT, STAR_RIGHT_ALT -> 9 // Start
        else -> -1
    }

    /** Tasto Android equivalente, per muoversi nei menu dell'app. */
    private fun menuKey(code: Int): Int = when (code) {
        UP -> KeyEvent.KEYCODE_DPAD_UP
        DOWN -> KeyEvent.KEYCODE_DPAD_DOWN
        LEFT -> KeyEvent.KEYCODE_DPAD_LEFT
        RIGHT -> KeyEvent.KEYCODE_DPAD_RIGHT
        OK -> KeyEvent.KEYCODE_BUTTON_A
        STAR_LEFT -> KeyEvent.KEYCODE_BUTTON_B
        STAR_RIGHT, STAR_RIGHT_ALT -> KeyEvent.KEYCODE_BUTTON_X
        else -> KeyEvent.KEYCODE_UNKNOWN
    }

    /** Chi riceve i tasti del volante dentro l'app (es. il gioco aperto). */
    interface Sink {
        fun onWheelKey(code: Int, down: Boolean)
    }

    /** Schermata di MG4 Games in primo piano, aggiornata da App. null = l'app non è in primo piano. */
    @Volatile var current: Activity? = null

    /** La schermata di prova del volante vuole vedere tutto, anche i tasti che non tratteniamo. */
    @Volatile var testListener: ((String, KeyEvent) -> Unit)? = null

    @Volatile var serviceConnected = false

    private val ui = Handler(Looper.getMainLooper())

    /**
     * Chiamato dal servizio di accessibilità per ogni tasto, PRIMA dell'app in primo piano e del sistema.
     * Restituisce true se il tasto è stato usato da MG4 Games (e quindi non cambia volume o brano).
     */
    fun fromService(e: KeyEvent): Boolean {
        testListener?.invoke(Txt.s(R.string.kt_access), e)
        val act = current ?: return false
        if (!isWheel(e.keyCode)) return false
        if (e.action != KeyEvent.ACTION_DOWN && e.action != KeyEvent.ACTION_UP) return false
        val down = e.action == KeyEvent.ACTION_DOWN
        ui.post { deliver(act, e.keyCode, down, e.repeatCount) }
        return true
    }

    /** Tasto del volante arrivato direttamente all'app (senza servizio). */
    fun fromActivity(act: Activity, e: KeyEvent): Boolean {
        if (!isWheel(e.keyCode)) return false
        if (e.action != KeyEvent.ACTION_DOWN && e.action != KeyEvent.ACTION_UP) return false
        deliver(act, e.keyCode, e.action == KeyEvent.ACTION_DOWN, e.repeatCount)
        return true
    }

    private fun deliver(act: Activity, code: Int, down: Boolean, repeat: Int) {
        if (act.isFinishing) return
        if (act is Sink) {
            act.onWheelKey(code, down)
            return
        }
        if (act is KeyTestActivity) return
        // menu dell'app: il joystick si muove tra le tessere, OK apre, stella sinistra torna indietro
        val k = menuKey(code)
        if (k == KeyEvent.KEYCODE_UNKNOWN) return
        val now = SystemClock.uptimeMillis()
        act.dispatchKeyEvent(KeyEvent(now, now, if (down) KeyEvent.ACTION_DOWN else KeyEvent.ACTION_UP, k, repeat))
    }
}
