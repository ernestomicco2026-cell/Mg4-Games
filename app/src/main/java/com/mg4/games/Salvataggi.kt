// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.File
import java.security.MessageDigest

/**
 * 1.0.0: salvataggi degli emulatori Retro, nella memoria interna dell'app (mai sulla chiavetta):
 *   files/salvataggi/<console>/<impronta della ROM>/<slot>.json  (stato dell'emulatore)
 *                                                  /<slot>.png   (anteprima)
 *                                                  /batteria.txt (memoria della cartuccia, SRAM)
 * Slot: «1», «2», «3» scelti dall'utente e «auto» (all'uscita e quando il gioco va in pausa per la marcia).
 * L'impronta è lo SHA-256 della ROM: la stessa ROM ritrova i suoi salvataggi anche da un'altra chiavetta.
 */
object SalvataggiRegole {
    val SLOT = listOf("1", "2", "3", "auto")

    fun slotValido(s: String?) = s != null && s in SLOT
    fun consoleValida(s: String?) = s != null && s.matches(Regex("[a-z]{2,4}"))
    fun improntaValida(s: String?) = s != null && s.matches(Regex("[0-9a-f]{64}"))

    /** Anteprima: solo un'immagine PNG in base64 («data:image/png;base64,…»), al massimo 400 KB. */
    fun anteprima(dataUrl: String?): ByteArray? {
        if (dataUrl == null || !dataUrl.startsWith("data:image/png;base64,") || dataUrl.length > 550_000) return null
        return try { android.util.Base64.decode(dataUrl.substringAfter(','), android.util.Base64.DEFAULT) } catch (e: Exception) { null }
    }
}

object Salvataggi {
    /** Stato al massimo 12 MB (un Game Boy Color sta sotto 1 MB, un NES sotto 2 MB). */
    const val MAX_STATO = 12 * 1024 * 1024

    class Slot(val nome: String, val quando: Long, val anteprima: File?)

    fun radice(c: Context) = File(c.filesDir, "salvataggi")

    fun cartella(c: Context, console: String, impronta: String): File? {
        if (!SalvataggiRegole.consoleValida(console) || !SalvataggiRegole.improntaValida(impronta)) return null
        return File(File(radice(c), console), impronta)
    }

    /** SHA-256 del file della ROM (da un thread di lavoro). */
    fun impronta(f: File): String? = try {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { s -> val buf = ByteArray(65536); while (true) { val n = s.read(buf); if (n < 0) break; md.update(buf, 0, n) } }
        md.digest().joinToString("") { "%02x".format(it) }
    } catch (e: Exception) { null }

    fun salva(c: Context, console: String, impronta: String, slot: String, stato: String, anteprimaUrl: String?): Boolean {
        if (!SalvataggiRegole.slotValido(slot) || stato.isEmpty() || stato.length > MAX_STATO) return false
        val d = cartella(c, console, impronta) ?: return false
        return try {
            d.mkdirs()
            val tmp = File(d, "$slot.json.tmp")
            tmp.writeText(stato)
            if (!tmp.renameTo(File(d, "$slot.json"))) return false
            SalvataggiRegole.anteprima(anteprimaUrl)?.let { File(d, "$slot.png").writeBytes(it) }
            true
        } catch (e: Exception) { Diag.error("salvataggi", e.javaClass.simpleName); false }
    }

    fun carica(c: Context, console: String, impronta: String, slot: String): String? {
        if (!SalvataggiRegole.slotValido(slot)) return null
        val f = File(cartella(c, console, impronta) ?: return null, "$slot.json")
        return try { if (f.isFile) f.readText() else null } catch (e: Exception) { null }
    }

    fun slot(c: Context, console: String, impronta: String): List<Slot> {
        val d = cartella(c, console, impronta) ?: return emptyList()
        return SalvataggiRegole.SLOT.mapNotNull { n ->
            val f = File(d, "$n.json")
            if (!f.isFile) null else Slot(n, f.lastModified(), File(d, "$n.png").takeIf { it.isFile })
        }
    }

    fun miniatura(f: File?): Bitmap? = try { f?.let { BitmapFactory.decodeFile(it.path) } } catch (e: Exception) { null }

    // ---- batteria della cartuccia (SRAM), per gli emulatori senza salvataggio di stato (Master System)
    fun salvaBatteria(c: Context, console: String, impronta: String, base64: String): Boolean {
        if (base64.length > 200_000) return false
        val d = cartella(c, console, impronta) ?: return false
        return try { d.mkdirs(); File(d, "batteria.txt").writeText(base64); true } catch (e: Exception) { false }
    }

    fun caricaBatteria(c: Context, console: String, impronta: String): String? {
        val d = cartella(c, console, impronta) ?: return null
        return try { File(d, "batteria.txt").takeIf { it.isFile }?.readText() } catch (e: Exception) { null }
    }

    /** Totale dei salvataggi (per Impostazioni → Retro). */
    fun conta(c: Context): Pair<Int, Long> {
        var n = 0; var b = 0L
        radice(c).walkTopDown().filter { it.isFile }.forEach { if (it.name.endsWith(".json") || it.name == "batteria.txt") n++; b += it.length() }
        return Pair(n, b)
    }

    fun cancellaTutti(c: Context) {
        radice(c).deleteRecursively()
        Diag.event("salvataggi retro cancellati dall'utente")
    }

    private const val PREFS = "mg4games"
    fun automatico(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("salva_auto", true)
    fun setAutomatico(c: Context, on: Boolean) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("salva_auto", on).apply()
}
