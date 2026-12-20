// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.Duration

/**
 * 0.7.6: schermate senza auto (Home con X e ingranaggio, Impostazioni → Sistema con la voce Licenza, velo «nessuna
 * fonte»), di giorno e di notte. Le immagini vanno in app/build/schermate/. Senza l'App vera (che parla con l'auto).
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(application = android.app.Application::class)
class SchermateTest {

    private fun salva(a: Activity, nome: String) {
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(500))
        val v = a.window.decorView
        val b = Bitmap.createBitmap(1920, 720, Bitmap.Config.ARGB_8888)
        v.measure(android.view.View.MeasureSpec.makeMeasureSpec(1920, android.view.View.MeasureSpec.EXACTLY),
            android.view.View.MeasureSpec.makeMeasureSpec(720, android.view.View.MeasureSpec.EXACTLY))
        v.layout(0, 0, 1920, 720)
        v.draw(Canvas(b))
        val dir = File("build/schermate").apply { mkdirs() }
        File(dir, "$nome.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        assertTrue(File(dir, "$nome.png").length() > 1000)
    }

    private fun home(nome: String) {
        Diag.init(org.robolectric.RuntimeEnvironment.getApplication())
        val a = Robolectric.buildActivity(HomeActivity::class.java).setup().get()
        salva(a, nome)
        println("$nome: verifica.tasti = " + Diag.get("verifica.tasti"))
    }

    private fun sistema(nome: String) {
        val a = Robolectric.buildActivity(SettingsActivity::class.java).setup().get()
        // sezione Sistema (l'ultima a sinistra)
        a.javaClass.getDeclaredField("section").apply { isAccessible = true }.setInt(a, 4)
        a.javaClass.getDeclaredMethod("render").apply { isAccessible = true }.invoke(a)
        salva(a, nome)
    }

    private fun licenza(nome: String) = salva(Robolectric.buildActivity(LicenzaActivity::class.java).setup().get(), nome)

    /** Il velo vero di GameActivity (buildDriveOverlay + testi con «nessuna fonte»), mostrato da solo. */
    private fun velo(nome: String) {
        val g = Robolectric.buildActivity(GameActivity::class.java).create().get()
        val box = GameActivity::class.java.getDeclaredMethod("buildDriveOverlay").apply { isAccessible = true }.invoke(g) as android.view.View
        GameActivity::class.java.getDeclaredMethod("driveTexts").apply { isAccessible = true }.invoke(g)
        (box.parent as? android.view.ViewGroup)?.removeView(box)
        box.visibility = android.view.View.VISIBLE
        val a = Robolectric.buildActivity(Activity::class.java).setup().get()
        a.setContentView(android.widget.FrameLayout(a).apply { setBackgroundColor(Theme.of(a).bg); addView(box) })
        assertTrue(Guida.stato.fonte == Fonte.NESSUNA)
        salva(a, nome)
    }

    @Test @Config(qualifiers = "w1920dp-h720dp-land-notnight-mdpi") fun homeGiorno() = home("home-giorno")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-night-mdpi") fun homeNotte() = home("home-notte")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-notnight-mdpi") fun sistemaGiorno() = sistema("impostazioni-sistema-giorno")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-night-mdpi") fun sistemaNotte() = sistema("impostazioni-sistema-notte")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-notnight-mdpi") fun licenzaGiorno() = licenza("licenza-giorno")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-night-mdpi") fun licenzaNotte() = licenza("licenza-notte")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-notnight-mdpi") fun veloGiorno() = velo("nessuna-fonte-giorno")
    @Test @Config(qualifiers = "w1920dp-h720dp-land-night-mdpi") fun veloNotte() = velo("nessuna-fonte-notte")
}
