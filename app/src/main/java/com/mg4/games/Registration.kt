// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context

/** Registrazione dell'auto: una volta per avvio dell'app, in background. */
object Registration {
    @Volatile var lastResult: String = Txt.s(R.string.reg_not_yet)
        private set
    @Volatile private var done = false
    /** true quando l'auto è registrata (in questo avvio). */
    val ok get() = done
    private val lock = Any()

    /** Bloccante: da chiamare fuori dal thread principale. */
    fun ensure(ctx: Context): String {
        synchronized(lock) {
            if (done) return lastResult
            var ok = false
            lastResult = try {
                val r = Net.register(ctx.applicationContext)
                ok = r == null
                r ?: Txt.s(R.string.reg_ok)
            } catch (e: Exception) {
                Net.friendly(e)
            }
            done = ok
            Diag.put("registrazione", lastResult)
            Diag.event("registrazione auto: $lastResult")
            return lastResult
        }
    }

    /** Il servizio ha detto "auto non riconosciuta": la prossima ensure() rifà la registrazione. */
    fun forget() = synchronized(lock) { done = false }

    fun startInBackground(ctx: Context) {
        val app = ctx.applicationContext
        Thread({ ensure(app) }, "mg4-registra").start()
    }
}
