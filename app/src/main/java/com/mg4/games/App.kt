package com.mg4.games

import android.app.Application

/** Avvio dell'app: diagnostica e invio dei log partono subito, prima di qualsiasi schermata. */
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        Txt.init(this)
        Players.init(this)
        Diag.init(this)
        LogUploader.start(this)
        Rete.start(this)
        Downloader.start(this)
        WebEngine.start(this)
        PadTestFlag.afterBoot(this)
        HidSafety.run(this)
        HidSafety.watch(this)
        DirectPad.start(this)
        Guida.init(this)
        // tutto schermo in ogni schermata; i comandi al volante vanno alla schermata di MG4 Games in primo piano, e a nessun'altra
        registerActivityLifecycleCallbacks(object : ActivityLifecycleCallbacks {
            override fun onActivityResumed(a: android.app.Activity) { WheelKeys.current = a; Immersive.apply(a.window); Guida.schermataAperta() }
            override fun onActivityPaused(a: android.app.Activity) { if (WheelKeys.current === a) WheelKeys.current = null; Guida.schermataChiusa() }
            override fun onActivityCreated(a: android.app.Activity, b: android.os.Bundle?) { Immersive.attach(a) }
            override fun onActivityStarted(a: android.app.Activity) {}
            override fun onActivityStopped(a: android.app.Activity) {}
            override fun onActivitySaveInstanceState(a: android.app.Activity, b: android.os.Bundle) {}
            override fun onActivityDestroyed(a: android.app.Activity) {}
        })
        checkIcon()
        Diag.put("volante.servizio", if (WheelKeyService.isEnabled(this)) "abilitato nelle impostazioni" else "non attivo")
    }

    /** Verifica nel log: l'icona è quella nuova delle app MG4 (riquadro scuro, pad bianco, riga arancione). */
    private fun checkIcon() = Thread({
        Diag.put("verifica.icona", try {
            val d = packageManager.getApplicationIcon(packageName)
            val b = android.graphics.Bitmap.createBitmap(96, 96, android.graphics.Bitmap.Config.ARGB_8888)
            d.setBounds(0, 0, 96, 96); d.draw(android.graphics.Canvas(b))
            fun near(c: Int, r: Int, g: Int, bl: Int) = Math.abs(android.graphics.Color.red(c) - r) < 40 && Math.abs(android.graphics.Color.green(c) - g) < 40 && Math.abs(android.graphics.Color.blue(c) - bl) < 40
            val bar = near(b.getPixel(48, 88), 0xFF, 0x7A, 0x3D)
            val tile = near(b.getPixel(48, 10), 0x15, 0x17, 0x1B)
            val pad = near(b.getPixel(48, 34), 0xF2, 0xF3, 0xF5)
            if (bar && tile && pad) "✓ riquadro scuro, pad bianco, riga arancione" else "✗ icona diversa (riga $bar, fondo $tile, pad $pad)"
        } catch (e: Throwable) { "non disponibile (${e.javaClass.simpleName})" })
    }, "verifica-icona").start()
}
