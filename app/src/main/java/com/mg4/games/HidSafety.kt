package com.mg4.games

import android.bluetooth.BluetoothAdapter
import android.content.Context
import android.os.SystemClock

/**
 * Spegne una volta per tutte il profilo pad di sistema acceso dalle versioni 0.4.5–0.4.15.
 *
 * Con quel profilo acceso, un pad associato che si accende fa creare ad Android un dispositivo uhid e
 * il kernel della MG4 va in panic (log del 25/11/2026): l'auto si riavvia, anche di continuo.
 * Dalla 0.4.16 il pad lo legge l'app (DirectPad), quindi il profilo deve restare spento.
 * Ripristino: overlay spento e tolto, HidHostService di fabbrica, Bluetooth spento e riacceso
 * perché il cambio valga subito (il telefono si ricollega da solo).
 */
object HidSafety {
    private const val KEY = "profilo_pad_spento_v1"

    fun run(c: Context) {
        val app = c.applicationContext
        val prefs = app.getSharedPreferences("hid_safety", 0)
        if (prefs.getBoolean(KEY, false)) return
        Thread({
            try {
                val overlay = SystemHid.overlayInstalled(app)
                val service = SystemHid.hidServiceEnabled(app)
                if (overlay || service) {
                    val r = SystemHid.restore(app)
                    Diag.event("pad: ripristino automatico del profilo pad di sistema (overlay $overlay, servizio $service): $r")
                    restartBluetooth()
                } else {
                    Diag.event("pad: profilo pad di sistema già spento, nessun ripristino")
                }
                prefs.edit().putBoolean(KEY, true).apply()
            } catch (e: Throwable) {
                Diag.error("pad", "ripristino automatico: $e")
            }
        }, "hid-safety").start()
    }

    private fun restartBluetooth() {
        val a = BluetoothAdapter.getDefaultAdapter() ?: return
        if (!a.isEnabled) return
        @Suppress("DEPRECATION") a.disable()
        var t = 0
        while (a.state != BluetoothAdapter.STATE_OFF && t < 30) { SystemClock.sleep(500); t++ }
        SystemClock.sleep(1_000)
        @Suppress("DEPRECATION") val ok = a.enable()
        Diag.event("pad: Bluetooth riavviato per spegnere il profilo pad (riacceso: $ok)")
    }
}
