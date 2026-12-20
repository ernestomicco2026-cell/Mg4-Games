// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.content.res.Configuration

/**
 * Palette MG4 giorno/notte, fissa e uguale al MG4 Launcher: non aggiungere colori senza chiedere a Ernesto.
 * Il giorno/notte arriva dal launcher (modalità notte di sistema).
 */
class Theme(val night: Boolean) {
    val bg = if (night) 0xFF0A0B0D.toInt() else 0xFFE6E8EB.toInt()
    val panel = if (night) 0xFF15171B.toInt() else 0xFFFFFFFF.toInt()
    val chip = if (night) 0xFF1E2126.toInt() else 0xFFF1F3F5.toInt()
    val track = if (night) 0xFF262A30.toInt() else 0xFFE1E4E8.toInt()
    val text = if (night) 0xFFF2F3F5.toInt() else 0xFF111318.toInt()
    val sub = if (night) 0xFF9BA1A9.toInt() else 0xFF555C66.toInt()
    val glow = if (night) 0xFF1F2A3A.toInt() else 0xFFC9D3E0.toInt()
    val battery = if (night) 0xFF34C77B.toInt() else 0xFF1E9E5A.toInt()
    /** Accento = colore del testo. */
    val accent = text
    /** Caldo (stato attivo) e il suo sfondo. */
    val warm = 0xFFFF7A3D.toInt()
    val warmBg = if (night) 0xFF2E241F.toInt() else 0xFFFFF1EA.toInt()

    /** Nomi vecchi, tenuti per non toccare tutte le schermate. */
    val panelDisabled get() = chip
    val textDim get() = sub

    companion object {
        fun of(ctx: Context): Theme {
            val mode = ctx.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
            return Theme(mode == Configuration.UI_MODE_NIGHT_YES)
        }
    }
}
