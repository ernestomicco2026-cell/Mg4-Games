package com.mg4.games

import android.content.Context

/** Registrazione dell'auto: una volta per avvio dell'app, in background. */
object Registration {
    @Volatile var lastResult: String = "non ancora fatta"
        private set
    @Volatile private var done = false
    private val lock = Any()

    /** Bloccante: da chiamare fuori dal thread principale. */
    fun ensure(ctx: Context): String {
        synchronized(lock) {
            if (done) return lastResult
            lastResult = try {
                Net.register(ctx.applicationContext)
            } catch (e: Exception) {
                Net.friendly(e)
            }
            done = lastResult == "ok"
            Diag.put("store.registrazione", lastResult)
            Diag.event("registrazione allo store: $lastResult")
            return lastResult
        }
    }

    fun startInBackground(ctx: Context) {
        val app = ctx.applicationContext
        Thread({ ensure(app) }, "mg4-registra").start()
    }
}
