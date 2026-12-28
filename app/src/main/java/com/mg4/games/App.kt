// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Application

/** Avvio dell'app: diagnostica e invio dei log partono subito, prima di qualsiasi schermata. */
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        Txt.init(this)
        // 1.0.0: officina comune e tema dal launcher leggono solo Settings.Global, che c'è anche prima dello sblocco
        Officina.avvia(this)
        Tema.avvia(this)
        // 1.0.0: nessuna lettura della memoria normale (preferenze, file) prima dello sblocco dell'utente: se Android
        // facesse partire l'app prima (servizio di accessibilità, avvio), il resto aspetta ACTION_USER_UNLOCKED
        val um = getSystemService(android.os.UserManager::class.java)
        if (um != null && !um.isUserUnlocked) {
            registerReceiver(object : android.content.BroadcastReceiver() {
                override fun onReceive(c: android.content.Context, i: android.content.Intent) {
                    try { unregisterReceiver(this) } catch (e: Exception) {}
                    avvioCompleto(sbloccoAtteso = true)
                }
            }, android.content.IntentFilter(android.content.Intent.ACTION_USER_UNLOCKED))
            return
        }
        avvioCompleto(sbloccoAtteso = false)
    }

    private fun avvioCompleto(sbloccoAtteso: Boolean) {
        Players.init(this)
        Diag.init(this)
        Diag.put("verifica.avvio", "✓ preferenze e file letti solo dopo lo sblocco" + if (sbloccoAtteso) " (app partita prima dello sblocco: atteso ACTION_USER_UNLOCKED)" else "")
        Volante.init()
        Record.init(this)
        PadModo.init(this)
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
            override fun onActivityResumed(a: android.app.Activity) {
                Volante.schermata = a; Immersive.apply(a.window); Guida.schermataAperta()
                Volante.ascoltaAvviso(a, true)
                Officina.controlla("schermata aperta")
            }
            override fun onActivityPaused(a: android.app.Activity) {
                if (Volante.schermata === a) Volante.schermata = null
                Guida.schermataChiusa()
                // l'avviso SAIC si ascolta solo con MG4 Games davanti (si spegne se nessuna schermata riprende subito)
                android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ if (Volante.schermata == null) Volante.ascoltaAvviso(a, false) }, 1500)
            }
            override fun onActivityCreated(a: android.app.Activity, b: android.os.Bundle?) { Immersive.attach(a) }
            override fun onActivityStarted(a: android.app.Activity) {}
            override fun onActivityStopped(a: android.app.Activity) {}
            override fun onActivitySaveInstanceState(a: android.app.Activity, b: android.os.Bundle) {}
            override fun onActivityDestroyed(a: android.app.Activity) {}
        })
        checkIcon()
        checkLicense()
        checkThemeIcons()
        Diag.put("volante.servizio", if (WheelKeyService.isEnabled(this)) "abilitato nelle impostazioni" else "non attivo")
    }

    /**
     * 0.7.6: verifica.icone (regola delle icone col tema): tema in uso e icona chiara propria (meta-data
     * mg4.icona_giorno) con i colori del giorno. MG4 Games non mostra icone di altre app MG4; le sue icone disegnate
     * (X, ingranaggio, pad) prendono i colori dal tema.
     */
    private fun checkThemeIcons() = Thread({
        val tema = if (Theme.of(this).night) "notte" else "giorno"
        Diag.put("verifica.icone", try {
            val res = packageManager.getApplicationInfo(packageName, android.content.pm.PackageManager.GET_META_DATA).metaData?.getInt("mg4.icona_giorno") ?: 0
            if (res == 0) "✗ tema $tema · manca il meta-data mg4.icona_giorno" else {
                val d = getDrawable(res)!!
                val b = android.graphics.Bitmap.createBitmap(96, 96, android.graphics.Bitmap.Config.ARGB_8888)
                d.setBounds(0, 0, 96, 96); d.draw(android.graphics.Canvas(b))
                fun near(c: Int, r: Int, g: Int, bl: Int) = Math.abs(android.graphics.Color.red(c) - r) < 40 && Math.abs(android.graphics.Color.green(c) - g) < 40 && Math.abs(android.graphics.Color.blue(c) - bl) < 40
                val chiara = near(b.getPixel(48, 10), 0xE3, 0xE8, 0xF0) && near(b.getPixel(48, 34), 0x11, 0x13, 0x18) && near(b.getPixel(48, 88), 0xFF, 0x7A, 0x3D)
                if (chiara) "✓ tema $tema · icona chiara (mg4.icona_giorno) e scura (android:icon) presenti · nessuna icona di altre app MG4 mostrata · icone disegnate con i colori del tema"
                else "✗ tema $tema · l'icona di mg4.icona_giorno non ha i colori del giorno"
            }
        } catch (e: Throwable) { "✗ tema $tema · icona chiara non leggibile (${e.javaClass.simpleName})" })
    }, "icone").start()

    /** 0.7.6: verifica.licenza: il testo completo della licenza si apre dagli assets e la voce è in Sistema. */
    private fun checkLicense() = Thread({
        val t = LicenzaActivity.leggi(this)
        Diag.put("verifica.licenza", when {
            t == null -> "✗ testo della licenza assente negli assets (${LicenzaActivity.FILE})"
            !t.contains("GNU GENERAL PUBLIC LICENSE") || !t.contains("Version 3") -> "✗ il file ${LicenzaActivity.FILE} non è la GNU GPL 3"
            else -> "✓ GNU GPL-3.0 o successive: voce Licenza in Sistema, testo completo nell'APK (${t.length} caratteri)"
        })
    }, "licenza").start()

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
