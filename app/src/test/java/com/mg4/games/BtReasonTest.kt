// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BtReasonTest {

    @Test fun `il motivo 9 visto nei log è scritto in chiaro`() {
        val t = BtReason.inChiaro(9)
        assertTrue(t, t.startsWith("9 = "))
        assertTrue(t, t.contains("interrotto"))
    }

    @Test fun `il motivo 9 chiede di rimettere il pad in accoppiamento`() {
        assertEquals(BtReason.Consiglio.MODALITA, BtReason.consiglio(9))
    }

    @Test fun `pad che rifiuta, annulla o Bluetooth occupato hanno consigli diversi`() {
        assertEquals(BtReason.Consiglio.RIFIUTATO, BtReason.consiglio(1))
        assertEquals(BtReason.Consiglio.RIFIUTATO, BtReason.consiglio(2))
        assertEquals(BtReason.Consiglio.ANNULLATO, BtReason.consiglio(8))
        assertEquals(BtReason.Consiglio.OCCUPATO, BtReason.consiglio(7))
    }

    @Test fun `codice sconosciuto o mancante non rompe niente`() {
        assertEquals(BtReason.Consiglio.MODALITA, BtReason.consiglio(-1))
        assertTrue(BtReason.inChiaro(42).startsWith("42 = "))
    }
}
