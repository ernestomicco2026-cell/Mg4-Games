// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.SystemClock

/**
 * Se l'infotainment si riavvia durante una prova del pad Bluetooth, al riavvio successivo MG4 Games manda da sola
 * il log (con i crash salvati da Android), senza che l'utente debba aprire l'app.
 */
object PadTestFlag {
    private const val PREFS = "pad_test"
    private const val KEY = "at"

    /** Chiamato appena prima di collegare il pad. */
    fun mark(c: Context) {
        c.getSharedPreferences(PREFS, 0).edit().putLong(KEY, System.currentTimeMillis()).commit()
    }

    /** All'avvio dell'app: se l'auto è appena ripartita e c'era una prova pad in corso, manda il log. */
    fun afterBoot(c: Context) {
        val prefs = c.getSharedPreferences(PREFS, 0)
        val at = prefs.getLong(KEY, 0)
        if (at == 0L) return
        val bootAt = System.currentTimeMillis() - SystemClock.elapsedRealtime()
        if (bootAt < at) return                       // nessun riavvio dopo la prova
        prefs.edit().remove(KEY).apply()
        if (bootAt - at > 15 * 60_000L) return        // prova troppo vecchia: riavvio non collegato al pad
        Diag.event("bt pad: l'infotainment si è riavviato durante la prova del pad (${(bootAt - at) / 1000} s dopo il collegamento)")
        LogUploader.fact("riavvio prova pad", "riavvio durante la prova del pad")
    }
}

/** Avvia il processo dell'app all'accensione, così afterBoot() può controllare la prova del pad. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) { /* il lavoro lo fa App.onCreate */ }
}
