// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GuidaRegoleTest {

    private fun leggiSolo(fonte: Fonte, marcia: Int, kmh: Float): (Fonte) -> Pair<Int, Float>? =
        { f -> if (f == fonte) Pair(marcia, kmh) else null }

    private val nessunaLettura: (Fonte) -> Pair<Int, Float>? = { null }

    // ------------------------------------------------------------ servizio SAIC (SWI68, SWI133): P = 1

    @Test fun `SAIC in P a 0 km h e ferma`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI68), leggiSolo(Fonte.SAIC, 1, 0f), null, 1L)
        assertEquals(Fonte.SAIC, s.fonte)
        assertFalse(s.inMarcia)
    }

    @Test fun `SAIC in D e in marcia`() {
        assertTrue(GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI68), leggiSolo(Fonte.SAIC, 4, 0f), null, 1L).inMarcia)
    }

    @Test fun `SAIC in P a 12 km h e in marcia`() {
        assertTrue(GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI133), leggiSolo(Fonte.SAIC, 1, 12f), null, 1L).inMarcia)
    }

    // ------------------------------------------------------------ CarService (SWI69, SWI132): VehicleGear, P = 4

    @Test fun `CarService in P a 0 km h e ferma`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggiSolo(Fonte.CARSERVICE, 4, 0f), null, 1L)
        assertEquals(Fonte.CARSERVICE, s.fonte)
        assertFalse(s.inMarcia)
        assertEquals("P", s.marciaNome())
    }

    @Test fun `CarService in D e in marcia`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI132), leggiSolo(Fonte.CARSERVICE, 8, 0f), null, 1L)
        assertTrue(s.inMarcia)
        assertEquals("D", s.marciaNome())
    }

    @Test fun `CarService in P a 12 km h e in marcia`() {
        assertTrue(GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggiSolo(Fonte.CARSERVICE, 4, 12f), null, 1L).inMarcia)
    }

    @Test fun `CarService con marcia 1 (folle per Android) non e P`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggiSolo(Fonte.CARSERVICE, 1, 0f), null, 1L)
        assertTrue(s.inMarcia)
        assertEquals("N", s.marciaNome())
    }

    // ------------------------------------------------------------ scelta della fonte

    @Test fun `SWI69 e SWI132 provano prima il CarService`() {
        assertEquals(listOf(Fonte.CARSERVICE, Fonte.SAIC), GuidaRegole.ordine(Modello.SWI69))
        assertEquals(listOf(Fonte.CARSERVICE, Fonte.SAIC), GuidaRegole.ordine(Modello.SWI132))
    }

    @Test fun `SWI68 e SWI133 provano prima il servizio SAIC`() {
        assertEquals(listOf(Fonte.SAIC, Fonte.CARSERVICE), GuidaRegole.ordine(Modello.SWI68))
        assertEquals(listOf(Fonte.SAIC, Fonte.CARSERVICE), GuidaRegole.ordine(Modello.SWI133))
    }

    @Test fun `se la fonte del modello non risponde si usa l'altra`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggiSolo(Fonte.SAIC, 1, 0f), null, 1L)
        assertEquals(Fonte.SAIC, s.fonte)
        assertFalse(s.inMarcia)
    }

    @Test fun `una lettura senza velocita non vale e si passa all'altra fonte`() {
        val leggi: (Fonte) -> Pair<Int, Float>? = { f -> if (f == Fonte.CARSERVICE) Pair(4, Float.NaN) else Pair(1, 0f) }
        assertEquals(Fonte.SAIC, GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggi, null, 1L).fonte)
    }

    @Test fun `senza fonti dell'auto si usa il GPS solo per la velocita`() {
        val ferma = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), nessunaLettura, 2f, 1L)
        assertEquals(Fonte.GPS, ferma.fonte)
        assertFalse(ferma.inMarcia)
        assertTrue(GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), nessunaLettura, 30f, 1L).inMarcia)
    }

    @Test fun `nessuna fonte vuol dire in marcia`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI132), nessunaLettura, null, 1L)
        assertEquals(Fonte.NESSUNA, s.fonte)
        assertTrue(s.inMarcia)
    }

    // ------------------------------------------------------------ riavvio dell'infotainment

    @Test fun `riavvio solo in P e sotto 1 km h con una fonte dell'auto`() {
        assertTrue(GuidaRegole.riavvioPermesso(Stato(Fonte.CARSERVICE, 4, 0.2f, 1L)))
        assertTrue(GuidaRegole.riavvioPermesso(Stato(Fonte.SAIC, 1, 0f, 1L)))
        assertFalse(GuidaRegole.riavvioPermesso(Stato(Fonte.CARSERVICE, 1, 0f, 1L)))
        assertFalse(GuidaRegole.riavvioPermesso(Stato(Fonte.SAIC, 1, 3f, 1L)))
        assertFalse(GuidaRegole.riavvioPermesso(Stato(Fonte.GPS, Int.MIN_VALUE, 0f, 1L)))
        assertFalse(GuidaRegole.riavvioPermesso(null))
    }
}
