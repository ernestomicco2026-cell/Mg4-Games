// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class LogPolicyTest {

    // ------------------------------------------------------------ invii automatici

    @Test fun `primo controllo del giorno senza fatti manda il log giornaliero`() {
        val g = LogPolicy.oggi(null, "2026-12-14")
        assertEquals(LogPolicy.GIORNALIERO, LogPolicy.motivoAutomatico(g, emptyList()))
    }

    @Test fun `app aperta 2 ore senza eventi manda un solo log`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        var inviati = 0
        repeat(5) { i ->  // controllo dopo 1 minuto e poi ogni 30 minuti: 5 controlli in 2 ore
            val motivo = LogPolicy.motivoAutomatico(g, emptyList())
            if (motivo != null) { inviati++; g = LogPolicy.registra(g, "08:${10 + i}", motivo, manuale = false, chiavi = emptyList()) }
        }
        assertEquals(1, inviati)
    }

    @Test fun `un fatto nuovo manda un log anche dopo il giornaliero`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        g = LogPolicy.registra(g, "08:00", LogPolicy.GIORNALIERO, manuale = false, chiavi = emptyList())
        assertEquals("crash di MG4 Games", LogPolicy.motivoAutomatico(g, listOf("crash di MG4 Games")))
    }

    @Test fun `lo stesso fatto non conta due volte nello stesso giorno`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        g = LogPolicy.registra(g, "08:00", "verifica.pad ✗", manuale = false, chiavi = listOf("verifica.pad"))
        assertFalse(LogPolicy.fattoNuovo(g, "verifica.pad", sempre = false))
        assertTrue(LogPolicy.fattoNuovo(g, "js kart-elettrico", sempre = false))
    }

    @Test fun `il crash di MG4 Games conta sempre`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        g = LogPolicy.registra(g, "08:00", "crash di MG4 Games", manuale = false, chiavi = listOf("crash"))
        assertTrue(LogPolicy.fattoNuovo(g, "crash", sempre = true))
    }

    @Test fun `il giorno nuovo azzera conteggi e fatti`() {
        var g = LogPolicy.oggi(null, "2026-12-13")
        g = LogPolicy.registra(g, "08:00", "verifica.pad ✗", manuale = false, chiavi = listOf("verifica.pad"))
        val domani = LogPolicy.oggi(g, "2026-12-14")
        assertEquals(0, domani.auto)
        assertTrue(LogPolicy.fattoNuovo(domani, "verifica.pad", sempre = false))
    }

    @Test fun `oltre il tetto giornaliero gli automatici si fermano`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        repeat(LogPolicy.MAX_AUTO_AL_GIORNO) { g = LogPolicy.registra(g, "09:00", "fatto $it", manuale = false, chiavi = listOf("f$it")) }
        assertNull(LogPolicy.motivoAutomatico(g, listOf("altro fatto")))
    }

    @Test fun `gli invii a mano non consumano il tetto e non tolgono il giornaliero`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        repeat(20) { g = LogPolicy.registra(g, "09:00", LogPolicy.MANUALE, manuale = true, chiavi = emptyList()) }
        assertEquals(20, g.manuali)
        assertEquals(LogPolicy.GIORNALIERO, LogPolicy.motivoAutomatico(g, emptyList()))
    }

    @Test fun `verifica log dice quanti log oggi e perché`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        g = LogPolicy.registra(g, "08:01", LogPolicy.GIORNALIERO, manuale = false, chiavi = emptyList())
        g = LogPolicy.registra(g, "09:30", LogPolicy.MANUALE, manuale = true, chiavi = emptyList())
        val v = LogPolicy.verifica(g)
        assertTrue(v, v.startsWith("✓ oggi 2 log"))
        assertTrue(v, v.contains("08:01 giornaliero"))
        assertTrue(v, v.contains("09:30 a mano"))
    }

    // ------------------------------------------------------------ crash e riavvii del sistema

    private val dump = """
Drop box contents: 4 entries
Max entries: 1000

========================================
2026-12-11 19:50:01 system_server_wtf (text, 1172 bytes)
Process: system_server
wtf qualunque
========================================
2026-12-11 19:52:00 system_app_crash (text, 900 bytes)
Process: com.android.bluetooth
java.lang.NullPointerException
========================================
2026-12-11 19:55:00 data_app_crash (text, 800 bytes)
Process: com.mg4.games
java.lang.IllegalStateException
========================================
2026-12-11 19:58:00 data_app_crash (text, 800 bytes)
Process: com.saicmotor.mapservice
java.lang.RuntimeException
""".trimIndent()

    @Test fun `solo le voci di Games e del Bluetooth`() {
        val r = LogPolicy.crashNuovi(dump, null, ADESSO)
        assertTrue(r.testo, r.testo.contains("com.android.bluetooth"))
        assertTrue(r.testo, r.testo.contains("com.mg4.games"))
        assertFalse(r.testo, r.testo.contains("system_server_wtf"))
        assertFalse(r.testo, r.testo.contains("mapservice"))
    }

    @Test fun `solo le voci nuove dall'ultimo invio`() {
        val r = LogPolicy.crashNuovi(dump, "2026-12-11 19:52:00", ADESSO)
        assertFalse(r.testo, r.testo.contains("com.android.bluetooth"))
        assertTrue(r.testo, r.testo.contains("com.mg4.games"))
    }

    @Test fun `il segno avanza fino all'ultima voce anche se non interessa`() {
        assertEquals("2026-12-11 19:58:00", LogPolicy.crashNuovi(dump, null, ADESSO).ultima)
    }

    @Test fun `niente di nuovo dice nessuno`() {
        val r = LogPolicy.crashNuovi(dump, "2026-12-11 19:58:00", ADESSO)
        assertEquals("nessuna voce nuova di MG4 Games o del Bluetooth\n", r.testo)
        assertEquals("2026-12-11 19:58:00", r.ultima)
    }

    private val ADESSO = "2026-12-11 21:00:00"

    @Test fun `un segno nel futuro (orologio sbagliato) viene ignorato`() {
        val r = LogPolicy.crashNuovi(dump, "2027-05-01 10:00:00", ADESSO)
        assertTrue(r.testo, r.testo.contains("com.mg4.games"))
        assertEquals("2026-12-11 19:58:00", r.ultima)
    }

    @Test fun `il segno non va mai oltre l'ora attuale`() {
        assertEquals("2026-12-11 19:56:00", LogPolicy.crashNuovi(dump, null, "2026-12-11 19:56:00").ultima)
    }

    @Test fun `oltre 5 voci nuove lo dice`() {
        val molte = (1..7).joinToString("\n") { "2026-12-11 20:0$it:00 data_app_crash (text, 10 bytes)\nProcess: com.mg4.games" }
        val r = LogPolicy.crashNuovi(molte, null, ADESSO)
        assertTrue(r.testo, r.testo.contains("(+2 voci più vecchie non incluse)"))
    }

    @Test fun `verifica log resta corta anche con molti invii`() {
        var g = LogPolicy.oggi(null, "2026-12-14")
        repeat(20) { g = LogPolicy.registra(g, "09:00", "verifica.giocatori ✗, errore js un-gioco-dal-nome-molto-lungo, crash di un gioco", manuale = true, chiavi = emptyList()) }
        assertTrue(LogPolicy.verifica(g).length <= 400)
    }
}
