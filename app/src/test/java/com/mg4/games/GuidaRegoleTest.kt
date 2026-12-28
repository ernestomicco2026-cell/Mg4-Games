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
        assertEquals(listOf(Fonte.CARSERVICE, Fonte.ADATTATORE, Fonte.SAIC), GuidaRegole.ordine(Modello.SWI69))
        assertEquals(listOf(Fonte.CARSERVICE, Fonte.ADATTATORE, Fonte.SAIC), GuidaRegole.ordine(Modello.SWI132))
    }

    @Test fun `SWI68 e SWI133 provano prima il servizio SAIC`() {
        assertEquals(listOf(Fonte.SAIC, Fonte.ADATTATORE, Fonte.CARSERVICE), GuidaRegole.ordine(Modello.SWI68))
        assertEquals(listOf(Fonte.SAIC, Fonte.ADATTATORE, Fonte.CARSERVICE), GuidaRegole.ordine(Modello.SWI133))
    }

    @Test fun `se la fonte del modello non risponde si usa l'altra`() {
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggiSolo(Fonte.SAIC, 1, 0f), null, 1L)
        assertEquals(Fonte.SAIC, s.fonte)
        assertFalse(s.inMarcia)
    }

    @Test fun `una lettura senza velocita non vale e si passa all'altra fonte`() {
        // 1.0.0: dopo il CarService viene la fonte «stato auto SAIC», poi il servizio SAIC
        val leggi: (Fonte) -> Pair<Int, Float>? = { f -> if (f == Fonte.CARSERVICE) Pair(4, Float.NaN) else Pair(1, 0f) }
        assertEquals(Fonte.ADATTATORE, GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggi, null, 1L).fonte)
        val soloSaic: (Fonte) -> Pair<Int, Float>? = { f -> if (f == Fonte.SAIC) Pair(1, 0f) else if (f == Fonte.CARSERVICE) Pair(4, Float.NaN) else null }
        assertEquals(Fonte.SAIC, GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), soloSaic, null, 1L).fonte)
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

    // ------------------------------------------------------------ 1.0.0: marcia sconosciuta del CarService e stato auto SAIC

    @Test fun `CarService CURRENT_GEAR 0 usa GEAR_SELECTION`() {
        assertEquals(4, GuidaRegole.marciaCarService(0, 4))
        assertEquals(8, GuidaRegole.marciaCarService(8, null))
    }

    @Test fun `CarService con marcia sconosciuta passa alla fonte stato auto SAIC`() {
        val leggi: (Fonte) -> Pair<Int, Float>? = { f -> when (f) {
            Fonte.CARSERVICE -> Pair(GuidaRegole.marciaCarService(0, 0), 0f)
            Fonte.ADATTATORE -> Pair(GuidaRegole.marciaAdattatore(1), 0f)
            else -> null } }
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI69), leggi, null, 1L)
        assertEquals(Fonte.ADATTATORE, s.fonte)
        assertFalse(s.inMarcia)
        assertEquals("P", s.marciaNome())
    }

    @Test fun `stato auto SAIC in R e tra due marce`() {
        assertTrue(Stato(Fonte.ADATTATORE, GuidaRegole.marciaAdattatore(2), 0f, 1L).inMarcia)
        assertEquals(Int.MIN_VALUE, GuidaRegole.marciaAdattatore(0))
        assertEquals(Int.MIN_VALUE, GuidaRegole.marciaAdattatore(null))
    }

    @Test fun `nessuna fonte con marcia valida e nessun GPS = in marcia`() {
        val leggi: (Fonte) -> Pair<Int, Float>? = { Pair(Int.MIN_VALUE, 0f) }
        val s = GuidaRegole.scegli(GuidaRegole.ordine(Modello.SWI133), leggi, null, 1L)
        assertEquals(Fonte.NESSUNA, s.fonte)
        assertTrue(s.inMarcia)
    }
}
