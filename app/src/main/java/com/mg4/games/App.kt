package com.mg4.games

import android.app.Application

/** Avvio dell'app: diagnostica e invio dei log partono subito, prima di qualsiasi schermata. */
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        Diag.init(this)
        LogUploader.start(this)
    }
}
