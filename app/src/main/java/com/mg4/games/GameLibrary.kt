// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import org.json.JSONObject
import java.io.File

/** Un gioco HTML5: cartella con index.html e game.json, dentro l'app o scaricata dal catalogo. */
data class GameInfo(
    val id: String,
    val name: String,
    val version: String,
    val description: String,
    val players: String,
    val author: String,
    val license: String,
    val source: String,
    val color: Int?,
    val order: Int,
    val downloaded: Boolean,
    val group: String = "arcade",
    val twoPlayers: Boolean = false,
)

object GameLibrary {

    private val ID_OK = Regex("^[a-z0-9_-]+$")

    /** Giochi inclusi + scaricati. Se un gioco scaricato ha lo stesso id di uno incluso, vince lo scaricato. */
    fun list(ctx: Context): List<GameInfo> {
        val byId = LinkedHashMap<String, GameInfo>()
        ctx.assets.list("games")?.forEach { id ->
            if (ID_OK.matches(id)) readAsset(ctx, id)?.let { byId[id] = it }
        }
        Installer.gamesDir(ctx).listFiles()?.forEach { dir ->
            if (dir.isDirectory && ID_OK.matches(dir.name)) readInstalled(ctx, dir)?.let { byId[dir.name] = it }
        }
        return byId.values.sortedWith(compareBy({ it.order }, { it.name.lowercase() }))
    }

    fun find(ctx: Context, id: String): GameInfo? = list(ctx).firstOrNull { it.id == id }

    private fun readAsset(ctx: Context, id: String): GameInfo? = try {
        val txt = ctx.assets.open("games/$id/game.json").bufferedReader().use { it.readText() }
        parse(id, txt, null, false)
    } catch (e: Exception) {
        null
    }

    private fun readInstalled(ctx: Context, dir: File): GameInfo? = try {
        if (!File(dir, "index.html").isFile) null
        else parse(dir.name, File(dir, "game.json").readText(), Installer.installedVersion(ctx, dir.name), true)
    } catch (e: Exception) {
        null
    }

    private fun parse(id: String, txt: String, versionOverride: String?, downloaded: Boolean): GameInfo {
        val j = JSONObject(txt)
        return GameInfo(
            id = id, // il nome della cartella è quello che conta per aprire il gioco
            name = Txt.pick(j, "nome", "nomi", id),
            version = versionOverride ?: j.optString("versione", ""),
            description = Txt.pick(j, "descrizione", "descrizioni"),
            players = j.optString("giocatori", "1"),
            author = j.optString("autore", ""),
            license = j.optString("licenza", ""),
            source = j.optString("sorgente", ""),
            color = j.optString("colore", "").takeIf { it.startsWith("#") }?.let {
                try { android.graphics.Color.parseColor(it) } catch (e: Exception) { null }
            },
            order = j.optInt("ordine", 100),
            downloaded = downloaded,
            group = j.optString("gruppo", "arcade"),
            twoPlayers = j.optBoolean("due_giocatori", false),
        )
    }
}
