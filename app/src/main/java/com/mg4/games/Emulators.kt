// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context

/**
 * Console della sezione Emulatori. NES e Game Boy sono dentro l'app (licenze MIT/Apache);
 * Master System e Mega Drive sono pacchetti del catalogo a parte (licenze GPL-3 e AGPL-3, con i loro sorgenti).
 * Le ROM le mette sempre l'utente.
 */
object Emulators {
    /** [twoPlayers]: l'emulatore usa il secondo pad come giocatore 2 (schermata Giocatori). */
    data class Sys(val id: String, val name: String, val icon: String, val exts: Set<String>, val packageId: String?, val twoPlayers: Boolean = false)

    val SYSTEMS = listOf(
        Sys("nes", "NES", "nes", setOf("nes"), null, twoPlayers = true),
        Sys("gb", "Game Boy / Color", "gb", setOf("gb", "gbc"), null),
        Sys("sms", "Master System / Game Gear", "sms", setOf("sms", "gg"), "emu-sms", twoPlayers = true),
        Sys("md", "Mega Drive", "md", setOf("md", "gen", "smd"), "emu-md"),
    )

    enum class State { READY, DOWNLOAD, SOON }

    fun state(ctx: Context, s: Sys, catalog: List<CatalogEntry>): State = when {
        s.packageId == null || Installer.isInstalled(ctx, s.packageId) -> State.READY
        catalog.any { it.id == s.packageId } -> State.DOWNLOAD
        else -> State.SOON
    }

    fun forExt(ext: String): Sys? = SYSTEMS.firstOrNull { ext.lowercase() in it.exts }

    /** Pagina dell'emulatore, relativa al dominio interno del WebView. */
    fun page(s: Sys): String = if (s.packageId == null) "assets/emu/${s.id}/index.html" else "dl/games/${s.packageId}/index.html"
}
