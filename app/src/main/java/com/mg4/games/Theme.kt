package com.mg4.games

import android.content.Context
import android.content.res.Configuration

/** Palette giorno/notte, la stessa del MG4 Launcher. */
class Theme(val night: Boolean) {
    val bg = if (night) 0xFF0A0B0D.toInt() else 0xFFE6E8EB.toInt()
    val panel = if (night) 0xFF15171B.toInt() else 0xFFFFFFFF.toInt()
    val panelDisabled = if (night) 0xFF101215.toInt() else 0xFFF2F3F5.toInt()
    val glow = if (night) 0xFF1F2A3A.toInt() else 0xFFD6E4FF.toInt()
    val accent = 0xFF3D8BFF.toInt()
    val text = if (night) 0xFFF2F3F5.toInt() else 0xFF15171B.toInt()
    val textDim = if (night) 0xFF8A9099.toInt() else 0xFF6B717A.toInt()

    companion object {
        fun of(ctx: Context): Theme {
            val mode = ctx.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
            return Theme(mode == Configuration.UI_MODE_NIGHT_YES)
        }
    }
}
