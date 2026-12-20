// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import java.io.File

/**
 * Tutti i giochi in un elenco solo: quelli già sull'auto (inclusi o scaricati) e quelli del catalogo da scaricare.
 * Il catalogo si tiene in copia sul dispositivo, così la schermata si riempie subito anche senza rete.
 * Le icone (cover.png) dei giochi inclusi stanno negli asset, le altre si scaricano una volta e restano in cache.
 */
data class ArcadeItem(
    val id: String,
    val name: String,
    val description: String,
    val players: String,
    val group: String,
    val order: Int,
    val installed: Boolean,
    val bundled: Boolean,
    val update: Boolean,
    val entry: CatalogEntry?,
    val author: String,
    val license: String,
    val twoPlayers: Boolean = false,
)

object Arcade {

    val GROUPS = listOf("3d", "arcade", "tavolo", "party", "strategia", "strumenti")

    private fun catalogCache(ctx: Context) = File(ctx.filesDir, "catalog.json")
    private fun coverDir(ctx: Context) = File(ctx.filesDir, "covers").apply { mkdirs() }

    /** Catalogo in copia locale (anche vecchia) o vuoto. */
    fun cachedCatalog(ctx: Context): List<CatalogEntry> = try {
        Installer.parseCatalog(catalogCache(ctx).readText())
    } catch (e: Exception) { emptyList() }

    /** Bloccante: scarica il catalogo e aggiorna la copia locale. */
    fun refreshCatalog(ctx: Context): List<CatalogEntry> {
        val txt = Net.getText(ctx, "catalog.json")
        val list = Installer.parseCatalog(txt)
        if (list.isNotEmpty()) catalogCache(ctx).writeText(txt)
        return list
    }

    fun items(ctx: Context, catalog: List<CatalogEntry>): List<ArcadeItem> {
        val out = LinkedHashMap<String, ArcadeItem>()
        val byId = catalog.associateBy { it.id }
        for (g in GameLibrary.list(ctx)) {
            if (g.id.startsWith("emu-")) continue // i pacchetti degli emulatori non sono giochi
            val e = byId[g.id]
            val inst = Installer.installedVersion(ctx, g.id)
            out[g.id] = ArcadeItem(g.id, g.name, g.description, g.players, e?.group ?: g.group, e?.order ?: g.order, true, !g.downloaded,
                g.downloaded && e != null && inst != null && inst != e.version, e, g.author, g.license, g.twoPlayers || e?.twoPlayers == true)
        }
        for (e in catalog) if (e.id !in out && !e.id.startsWith("emu-")) out[e.id] = ArcadeItem(e.id, e.name, e.description, e.players, e.group, e.order, false, false, false, e, e.author, e.license, e.twoPlayers)
        return out.values.sortedWith(compareBy({ it.order }, { it.name.lowercase() }))
    }

    private val mem = HashMap<String, Bitmap>()

    /** Icona già disponibile (asset o cache), senza rete. */
    fun cover(ctx: Context, id: String): Bitmap? {
        mem[id]?.let { return it }
        // le icone sono 512x512: a metà bastano per la vetrina e occupano un quarto della memoria
        val opt = BitmapFactory.Options().apply { inSampleSize = 2 }
        val bmp = try {
            ctx.assets.open("games/$id/cover.png").use { BitmapFactory.decodeStream(it, null, opt) }
        } catch (e: Exception) {
            File(coverDir(ctx), "$id.png").takeIf { it.isFile }?.let { BitmapFactory.decodeFile(it.path, opt) }
        }
        if (bmp != null) mem[id] = bmp
        return bmp
    }

    /** Bloccante: scarica le icone che mancano. Restituisce gli id scaricati. */
    /** Attese tra un tentativo e l'altro per un'icona che non arriva: 2 min, 10 min, 30 min, poi ogni 2 ore. */
    private val COVER_WAITS = longArrayOf(2, 10, 30, 120).map { it * 60_000L }
    /** La rete dell'auto è lenta: per le icone 30 s invece di 15 (log 07/12: SocketTimeoutException). */
    private const val COVER_TIMEOUT = 30_000

    /**
     * Scarica le icone che mancano; restano salvate sull'auto (cartella delle copertine). Le icone che non arrivano
     * si riprovano da sole con attese crescenti e solo con la rete; nel log una riga al giorno per icona.
     * I pacchetti degli emulatori (emu-*) non hanno bisogno della copertina: hanno le icone dentro l'app.
     */
    fun fetchCovers(ctx: Context, catalog: List<CatalogEntry>): List<String> {
        val got = ArrayList<String>()
        val wanted = catalog.filter { it.cover.isNotEmpty() && !it.id.startsWith("emu-") }
        // le copertine pesano fino a ~400 KB l'una: con la connessione dati dell'auto si aspetta il Wi-Fi
        if (!Rete.wifi) {
            val missing = wanted.count { cover(ctx, it.id) == null }
            if (missing > 0) Diag.event("aggiornamento.rete: dati · $missing copertine rimandate al Wi-Fi")
            verifyCovers(ctx, wanted)
            return got
        }
        val sp = ctx.getSharedPreferences("icone", Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        val today = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
        for (e in wanted) {
            if (cover(ctx, e.id) != null) continue
            if (now < sp.getLong("prossimo_${e.id}", 0L)) continue
            if (Rete.kind(ctx) == Rete.Kind.NONE) break
            val f = File(coverDir(ctx), "${e.id}.png")
            try {
                val tmp = File(f.path + ".tmp")
                Net.download(ctx, e.cover, tmp, 2L * 1024 * 1024, timeoutMs = COVER_TIMEOUT) {}
                if (BitmapFactory.decodeFile(tmp.path) != null) {
                    tmp.renameTo(f); got.add(e.id)
                    sp.edit().remove("tentativi_${e.id}").remove("prossimo_${e.id}").apply()
                } else tmp.delete()
            } catch (ex: Exception) {
                val n = sp.getInt("tentativi_${e.id}", 0)
                val wait = COVER_WAITS[minOf(n, COVER_WAITS.size - 1)]
                sp.edit().putInt("tentativi_${e.id}", n + 1).putLong("prossimo_${e.id}", now + wait).apply()
                if (sp.getString("log_${e.id}", "") != today) {   // una riga al giorno per icona
                    sp.edit().putString("log_${e.id}", today).apply()
                    Diag.error("icone", "${e.id}: ${ex.javaClass.simpleName} (riprovo da solo tra ${wait / 60_000} min)")
                }
            }
        }
        verifyCovers(ctx, wanted)
        return got
    }

    /** Tra quanti ms conviene riprovare le icone che mancano (null = nessuna in attesa). */
    fun nextCoverRetry(ctx: Context, catalog: List<CatalogEntry>): Long? {
        // senza Wi-Fi (o senza rete) niente giri a vuoto: ci pensa il ritorno del Wi-Fi a riprovarle
        if (!Rete.wifi || Rete.kind(ctx) == Rete.Kind.NONE) return null
        val sp = ctx.getSharedPreferences("icone", Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        return catalog.filter { it.cover.isNotEmpty() && !it.id.startsWith("emu-") && cover(ctx, it.id) == null }
            .map { (sp.getLong("prossimo_${it.id}", 0L) - now).coerceAtLeast(COVER_WAITS[0]) }.minOrNull()
    }

    /** verifica.icone.giochi (0.7.6, prima verifica.icone): quante icone ci sono e quante sono ancora quella di riserva (non è un errore: arrivano da sole). */
    private fun verifyCovers(ctx: Context, wanted: List<CatalogEntry>) {
        if (wanted.isEmpty()) return
        val missing = wanted.filter { cover(ctx, it.id) == null }.map { it.id }
        Diag.put("verifica.icone.giochi", if (missing.isEmpty()) "✓ ${wanted.size} icone presenti"
            else "✓ ${wanted.size - missing.size} icone presenti, ${missing.size} di riserva in attesa di rete (${missing.take(5).joinToString(", ")})")
    }

    fun emuIcon(ctx: Context, sys: String): Bitmap? = try {
        ctx.assets.open("emu/icone/$sys.png").use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = 2 }) }
    } catch (e: Exception) { null }
}
