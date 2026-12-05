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
        PadTestFlag.afterBoot(this)
        HidSafety.run(this)
        HidSafety.watch(this)
        DirectPad.start(this)
        // tutto schermo in ogni schermata; i comandi al volante vanno alla schermata di MG4 Games in primo piano, e a nessun'altra
        registerActivityLifecycleCallbacks(object : ActivityLifecycleCallbacks {
            override fun onActivityResumed(a: android.app.Activity) { WheelKeys.current = a; Immersive.apply(a.window) }
            override fun onActivityPaused(a: android.app.Activity) { if (WheelKeys.current === a) WheelKeys.current = null }
            override fun onActivityCreated(a: android.app.Activity, b: android.os.Bundle?) { Immersive.attach(a) }
            override fun onActivityStarted(a: android.app.Activity) {}
            override fun onActivityStopped(a: android.app.Activity) {}
            override fun onActivitySaveInstanceState(a: android.app.Activity, b: android.os.Bundle) {}
            override fun onActivityDestroyed(a: android.app.Activity) {}
        })
        Diag.put("volante.servizio", if (WheelKeyService.isEnabled(this)) "abilitato nelle impostazioni" else "non attivo")
    }
}
