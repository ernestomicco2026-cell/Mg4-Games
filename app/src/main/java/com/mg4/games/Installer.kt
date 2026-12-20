// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import java.util.zip.ZipInputStream

/** Una voce del catalogo online. */
data class CatalogEntry(
    val id: String,
    val name: String,
    val version: String,
    val description: String,
    val players: String,
    val author: String,
    val license: String,
    val source: String,
    val color: String,
    val zip: String,
    val sha256: String,
    val size: Long,
    val group: String = "arcade",
    val order: Int = 99,
    val cover: String = "",
    /** Gioco adattato a due pad (etichetta "2 giocatori" nella scheda). */
    val twoPlayers: Boolean = false,
)

/** Scarica, verifica e installa i giochi del catalogo nello spazio interno dell'app. */
object Installer {

    private val ID_OK = Regex("^[a-z0-9_-]+$")
    private val VERSION_OK = Regex("^[0-9][0-9a-z.-]*$")
    private const val MAX_ZIP = 50L * 1024 * 1024
    private const val MAX_UNZIPPED = 200L * 1024 * 1024
    private const val MAX_FILES = 3000

    fun gamesDir(ctx: Context) = File(ctx.filesDir, "games")

    fun parseCatalog(txt: String): List<CatalogEntry> {
        val j = JSONObject(txt)
        val arr = j.optJSONArray("giochi") ?: return emptyList()
        val out = ArrayList<CatalogEntry>()
        for (i in 0 until arr.length()) {
            val g = arr.optJSONObject(i) ?: continue
            val id = g.optString("id")
            val version = g.optString("versione")
            val zip = g.optString("zip")
            val sha = g.optString("sha256").lowercase()
            val size = g.optLong("dimensione", -1)
            // voci incomplete o sospette vengono ignorate
            if (!ID_OK.matches(id) || !VERSION_OK.matches(version)) continue
            if (zip != "games/$id/$version.zip") continue
            if (!sha.matches(Regex("^[0-9a-f]{64}$")) || size <= 0 || size > MAX_ZIP) continue
            out.add(
                CatalogEntry(
                    id, Txt.pick(g, "nome", "nomi", id), version, Txt.pick(g, "descrizione", "descrizioni"),
                    g.optString("giocatori", "1"), g.optString("autore"), g.optString("licenza"),
                    g.optString("sorgente"), g.optString("colore"), zip, sha, size,
                    g.optString("gruppo", "arcade"), g.optInt("ordine", 99),
                    g.optString("copertina").takeIf { it == "games/$id/cover.png" } ?: "",
                    g.optBoolean("due_giocatori", false),
                )
            )
        }
        return out
    }

    /** Versione installata (dal catalogo) o null. */
    fun installedVersion(ctx: Context, id: String): String? = try {
        JSONObject(File(File(gamesDir(ctx), id), ".mg4.json").readText()).optString("versione", "").ifEmpty { null }
    } catch (e: Exception) {
        null
    }

    fun isInstalled(ctx: Context, id: String) = File(File(gamesDir(ctx), id), "index.html").isFile

    fun uninstall(ctx: Context, id: String) {
        if (!ID_OK.matches(id)) return
        File(gamesDir(ctx), id).deleteRecursively()
    }

    /** File parziale di uno scaricamento (resta se si ferma a metà, per riprendere). */
    fun partFile(ctx: Context, e: CatalogEntry) = File(ctx.cacheDir, "dl-${e.id}-${e.version}.part")

    /** Byte già scaricati di [e] (scaricamento fermato a metà). */
    fun partBytes(ctx: Context, e: CatalogEntry) = partFile(ctx, e).let { if (it.isFile) it.length() else 0L }

    /**
     * Bloccante: da chiamare fuori dal thread principale.
     * Se [stop] ferma lo scaricamento, lancia Net.Stopped e lascia il file parziale per [resume].
     */
    fun install(ctx: Context, e: CatalogEntry, resume: Boolean = false, stop: () -> Boolean = { false }, progress: (Int) -> Unit) {
        val tmpZip = partFile(ctx, e)
        val base = gamesDir(ctx).apply { mkdirs() }
        val tmpDir = File(base, ".tmp-${e.id}")
        var keepPart = false
        try {
            try {
                Net.download(ctx, e.zip, tmpZip, e.size, resume, stop) { got -> progress(((got * 100) / e.size).toInt().coerceIn(0, 100)) }
            } catch (x: Net.Stopped) {
                keepPart = true
                throw x
            }
            if (tmpZip.length() != e.size) throw IOException(Txt.s(R.string.inst_size))
            if (sha256(tmpZip) != e.sha256) throw IOException(Txt.s(R.string.inst_sha))

            tmpDir.deleteRecursively()
            tmpDir.mkdirs()
            unzipSafely(tmpZip, tmpDir)
            if (!File(tmpDir, "index.html").isFile || !File(tmpDir, "game.json").isFile) {
                throw IOException(Txt.s(R.string.inst_missing))
            }
            File(tmpDir, ".mg4.json").writeText(
                JSONObject()
                    .put("versione", e.version).put("sha256", e.sha256)
                    .put("autore", e.author).put("licenza", e.license).put("sorgente", e.source)
                    .toString()
            )
            val dest = File(base, e.id)
            dest.deleteRecursively()
            if (!tmpDir.renameTo(dest)) throw IOException(Txt.s(R.string.inst_fail))
        } finally {
            if (!keepPart) tmpZip.delete()
            tmpDir.deleteRecursively()
        }
    }

    private fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { input ->
            val buf = ByteArray(64 * 1024)
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                md.update(buf, 0, n)
            }
        }
        return md.digest().joinToString("") { String.format(java.util.Locale.US, "%02x", it) }
    }

    /** Scompatta impedendo percorsi fuori dalla cartella (zip slip) e archivi enormi. */
    private fun unzipSafely(zip: File, dir: File) {
        val root = dir.canonicalPath + File.separator
        var total = 0L
        var count = 0
        ZipInputStream(zip.inputStream().buffered()).use { zin ->
            while (true) {
                val entry = zin.nextEntry ?: break
                val name = entry.name
                if (name.startsWith("/") || name.contains("\\") || name.split('/').any { it == ".." } || name.startsWith(".mg4")) {
                    throw IOException(Txt.s(R.string.inst_path, name))
                }
                val out = File(dir, name)
                if (!out.canonicalPath.startsWith(root)) throw IOException(Txt.s(R.string.inst_path, name))
                if (++count > MAX_FILES) throw IOException(Txt.s(R.string.inst_files))
                if (entry.isDirectory) { out.mkdirs(); continue }
                out.parentFile?.mkdirs()
                out.outputStream().use { o ->
                    val buf = ByteArray(32 * 1024)
                    while (true) {
                        val n = zin.read(buf)
                        if (n < 0) break
                        total += n
                        if (total > MAX_UNZIPPED) throw IOException(Txt.s(R.string.inst_unzip))
                        o.write(buf, 0, n)
                    }
                }
            }
        }
    }
}
