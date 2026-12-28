// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.view.KeyEvent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** 1.0.0: prove senza Android delle parti nuove (volante, officina, tema, record, recenti, salvataggi, pad, log, Novità). */
class NuoviTest {

    // ---------------------------------------------------------------- comandi al volante
    @Test fun `volante trattiene solo i suoi tasti e solo con MG4 Games davanti`() {
        assertEquals(Volante.Esito.TRATTIENI, Volante.decidi(297, KeyEvent.ACTION_DOWN, true))
        assertEquals(Volante.Esito.TRATTIENI, Volante.decidi(286, KeyEvent.ACTION_UP, true))
        assertEquals(Volante.Esito.PASSA, Volante.decidi(297, KeyEvent.ACTION_DOWN, false))
        assertEquals(Volante.Esito.PASSA, Volante.decidi(KeyEvent.KEYCODE_VOLUME_UP, KeyEvent.ACTION_DOWN, true))
        assertEquals(Volante.Esito.PASSA, Volante.decidi(18, KeyEvent.ACTION_DOWN, true))   // mai visto nei nostri log
    }

    @Test fun `volante mappa i tasti visti nei log`() {
        assertEquals(listOf(297, 298, 299, 300, 301, 17, 286), Volante.TASTI.map { it.codice })
        assertEquals(0, Volante.tasto(301)!!.pad)
        assertEquals(1, Volante.tasto(17)!!.pad)
        assertEquals(9, Volante.tasto(286)!!.pad)
        assertEquals(KeyEvent.KEYCODE_DPAD_UP, Volante.tasto(297)!!.menu)
    }

    // ---------------------------------------------------------------- officina comune
    @Test fun `officina lettura della chiave`() {
        val ora = 1_000_000L
        assertNull(OfficinaRegole.fine(null, ora))
        assertNull(OfficinaRegole.fine("", ora))
        assertNull(OfficinaRegole.fine("0", ora))
        assertNull(OfficinaRegole.fine("domani", ora))
        assertNull(OfficinaRegole.fine("999999", ora))          // già passata
        assertEquals(2_000_000L, OfficinaRegole.fine("2000000", ora))
        assertEquals(2_000_000L, OfficinaRegole.fine(" 2000000 ", ora))
    }

    @Test fun `officina scadenza e passaggio dalla vecchia`() {
        assertEquals(1_000L + 3 * 86_400_000L, OfficinaRegole.fineTra(3, 1_000L))
        assertEquals(5_000L, OfficinaRegole.passaggio(5_000L, null, 1_000L))
        assertEquals(5_000L, OfficinaRegole.passaggio(5_000L, "3000", 1_000L))
        assertNull(OfficinaRegole.passaggio(5_000L, "9000", 1_000L))   // la comune è più lontana
        assertNull(OfficinaRegole.passaggio(500L, null, 1_000L))       // la vecchia è già scaduta
        assertNull(OfficinaRegole.passaggio(null, null, 1_000L))
    }

    // ---------------------------------------------------------------- tema dal launcher
    @Test fun `tema dal launcher`() {
        assertTrue(TemaRegole.scegli("notte", false).notte)
        assertEquals("launcher", TemaRegole.scegli("notte", false).fonte)
        assertFalse(TemaRegole.scegli("giorno", true).notte)
        assertTrue(TemaRegole.scegli("", true).notte)
        assertEquals("sistema", TemaRegole.scegli("", true).fonte)
        assertFalse(TemaRegole.scegli("blu", false).notte)
        assertEquals("sistema", TemaRegole.scegli(null, false).fonte)
        assertTrue(TemaRegole.launcherPresente("giorno"))
        assertFalse(TemaRegole.launcherPresente("strano"))
    }

    // ---------------------------------------------------------------- record
    @Test fun `record solo se migliore`() {
        assertTrue(RecordRegole.batte(null, 10.0, false))
        assertTrue(RecordRegole.batte(10.0, 11.0, false))
        assertFalse(RecordRegole.batte(10.0, 10.0, false))
        assertFalse(RecordRegole.batte(null, 0.0, false))
        assertTrue(RecordRegole.batte(60.0, 55.5, true))
        assertFalse(RecordRegole.batte(60.0, 61.0, true))
        assertFalse(RecordRegole.batte(null, Double.NaN, false))
        assertFalse(RecordRegole.batte(null, -3.0, false))
    }

    @Test fun `record chiave e testo`() {
        assertEquals("kart-elettrico|pista 1 3 giri", RecordRegole.chiave("kart-elettrico", "Pista 1 · 3 giri"))
        assertEquals("sokoban", RecordRegole.chiave("sokoban", ""))
        assertEquals("1234", RecordRegole.testo(1234.0, false))
        assertEquals("1:05.3", RecordRegole.testo(65.3, true))
        assertEquals("9.5 s", RecordRegole.testo(9.5, true))
    }

    // ---------------------------------------------------------------- continua a giocare
    @Test fun `recenti in cima senza doppioni e al massimo cinque`() {
        var l = emptyList<Recenti.Voce>()
        for (i in 1..7) l = Recenti.aggiungi(l, Recenti.Voce("gioco", "g$i", "G$i", "", i.toLong()))
        assertEquals(5, l.size)
        assertEquals("g7", l.first().id)
        l = Recenti.aggiungi(l, Recenti.Voce("gioco", "g5", "G5", "", 9))
        assertEquals(listOf("g5", "g7", "g6", "g4", "g3"), l.map { it.id })
    }

    // ---------------------------------------------------------------- salvataggi retro
    @Test fun `salvataggi controlli`() {
        assertTrue(SalvataggiRegole.slotValido("auto"))
        assertFalse(SalvataggiRegole.slotValido("4"))
        assertFalse(SalvataggiRegole.slotValido("../x"))
        assertTrue(SalvataggiRegole.consoleValida("nes"))
        assertFalse(SalvataggiRegole.consoleValida("../"))
        assertTrue(SalvataggiRegole.improntaValida("a".repeat(64)))
        assertFalse(SalvataggiRegole.improntaValida("a".repeat(63)))
        assertNull(SalvataggiRegole.anteprima("data:image/jpeg;base64,AAAA"))
        assertNull(SalvataggiRegole.anteprima(null))
    }

    // ---------------------------------------------------------------- pad USB X/S
    @Test fun `modalita X e S`() {
        assertTrue(PadModo.switch(PadModo.AUTO, 0x057E, "Gamepad"))
        assertTrue(PadModo.switch(PadModo.AUTO, 0x1234, "Pro Controller"))
        assertFalse(PadModo.switch(PadModo.AUTO, 0x045E, "Xbox 360 Controller"))
        assertTrue(PadModo.switch(PadModo.S, 0x045E, "Xbox"))
        assertFalse(PadModo.switch(PadModo.X, 0x057E, "Pro Controller"))
        assertEquals(listOf(1, 0, 3, 2, 4, 16), listOf(0, 1, 2, 3, 4, 16).map { PadModo.scambia(it) })
    }

    // ---------------------------------------------------------------- righe della WebView di sistema
    @Test fun `righe WV al massimo una al giorno`() {
        val r = "I com.mg4.games: Rejecting re-init on previously-failed class java.lang.Class<WV.hx>: x"
        val testo = "a\n$r\n$r\nb\n$r"
        val (f, tolte) = LogPolicy.filtraWebView(testo, false)
        assertEquals(2, tolte)
        assertEquals(1, f.split('\n').count { it.contains("Rejecting re-init") })
        val (f2, tolte2) = LogPolicy.filtraWebView(testo, true)
        assertEquals(3, tolte2)
        assertEquals(0, f2.split('\n').count { it.contains("Rejecting re-init") })
        assertTrue(f2.contains("a") && f2.contains("b"))
    }

    // ---------------------------------------------------------------- Novità
    @Test fun `Novita una volta per versione e mai alla prima installazione`() {
        assertTrue(Novita.daMostrare("1.0.0", "0.7", false))
        assertFalse(Novita.daMostrare("1.0.0", "1.0.0", false))
        assertFalse(Novita.daMostrare("1.0.0", null, false))
        assertFalse(Novita.daMostrare("1.0.0", "0.7", true))
    }
}
