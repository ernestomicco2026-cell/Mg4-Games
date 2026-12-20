// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ModelloTest {

    @Test fun `il nome del software dice il modello`() {
        assertEquals(Modello.SWI68, Modello.daSoftware("SWI68-29176-1100R69"))
        assertEquals(Modello.SWI69, Modello.daSoftware("SWI69-29176-1100R45"))
        assertEquals(Modello.SWI132, Modello.daSoftware("SWI132-29958-1300R12"))
        assertEquals(Modello.SWI133, Modello.daSoftware("swi133_29176"))
    }

    @Test fun `i software della stessa famiglia vanno al modello giusto`() {
        assertEquals(Modello.SWI68, Modello.daSoftware("SWI165-29176-1100R05"))
        assertEquals(Modello.SWI68, Modello.daSoftware("DBI68-29558-1X00RXX"))
        assertEquals(Modello.SWI69, Modello.daSoftware("SWI131-29958-1100R05"))
    }

    @Test fun `un nome sconosciuto o vuoto non dice niente`() {
        assertNull(Modello.daSoftware(""))
        assertNull(Modello.daSoftware("SWI6"))
        assertNull(Modello.daSoftware("XYZ-1"))
    }
}
