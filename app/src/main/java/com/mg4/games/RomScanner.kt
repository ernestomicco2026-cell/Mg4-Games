// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.os.Environment
import java.io.File
import java.util.Locale

/** Una ROM trovata in memoria o su chiavetta. */
data class RomFile(val file: File, val system: String, val where: String) {
    val title: String get() = file.nameWithoutExtension.replace('_', ' ').trim()
}

/**
 * Cerca le ROM dell'utente nella memoria interna e sulle chiavette USB.
 * Nessuna ROM è inclusa nell'app: le mette l'utente, ad esempio in una cartella "ROM".
 */
object RomScanner {

    /** Estensione → sistema (vedi Emulators). */
    val SYSTEMS: Map<String, String> = Emulators.SYSTEMS.flatMap { s -> s.exts.map { it to s.name } }.toMap()

    private const val MAX_DEPTH = 4
    private const val MAX_FILES = 2000
    private const val MAX_ROM_BYTES = 4L * 1024 * 1024
    private val SKIP = setOf("android", "lost.dir", ".thumbnails", "dcim", "music", "movies", "alarms", "notifications", "ringtones", "podcasts")

    fun roots(): List<Pair<File, String>> {
        val out = ArrayList<Pair<File, String>>()
        val internal = Environment.getExternalStorageDirectory()
        if (internal.canRead()) out.add(internal to Txt.s(R.string.rom_internal))
        File("/storage").listFiles()?.forEach { d ->
            val n = d.name.lowercase(Locale.ROOT)
            if (n == "emulated" || n == "self" || !d.isDirectory || !d.canRead()) return@forEach
            out.add(d to Txt.s(R.string.rom_usb, d.name))
        }
        // alcune unità montano le chiavette altrove
        listOf("/mnt/usb", "/mnt/udisk", "/mnt/media_rw/udisk", "/storage/udisk").forEach { p ->
            val d = File(p)
            if (d.isDirectory && d.canRead() && out.none { it.first.canonicalPath == d.canonicalPath }) out.add(d to Txt.s(R.string.rom_usb, d.name))
        }
        return out
    }

    fun scan(): List<RomFile> {
        val found = ArrayList<RomFile>()
        for ((root, label) in roots()) {
            walk(root, label, 0, found)
            if (found.size >= MAX_FILES) break
        }
        return found.distinctBy { it.file.canonicalPath }
            .sortedWith(compareBy({ it.system }, { it.title.lowercase(Locale.ROOT) }))
    }

    private fun walk(dir: File, label: String, depth: Int, out: MutableList<RomFile>) {
        if (depth > MAX_DEPTH || out.size >= MAX_FILES) return
        val items = dir.listFiles() ?: return
        for (f in items) {
            if (out.size >= MAX_FILES) return
            if (f.name.startsWith(".")) continue
            if (f.isDirectory) {
                if (f.name.lowercase(Locale.ROOT) !in SKIP) walk(f, label, depth + 1, out)
            } else {
                val sys = SYSTEMS[f.extension.lowercase(Locale.ROOT)] ?: continue
                if (f.length() in 17..MAX_ROM_BYTES) out.add(RomFile(f, sys, label))
            }
        }
    }

    /** Controllo di sicurezza prima di servire un file al WebView: deve essere una ROM vera trovata qui. */
    fun isAllowed(f: File): Boolean {
        if (!f.isFile || f.length() !in 17..MAX_ROM_BYTES) return false
        if (SYSTEMS[f.extension.lowercase(Locale.ROOT)] == null) return false
        val path = f.canonicalPath
        return roots().any { path.startsWith(it.first.canonicalPath + File.separator) }
    }
}
