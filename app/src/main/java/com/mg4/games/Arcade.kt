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
    fun fetchCovers(ctx: Context, catalog: List<CatalogEntry>): List<String> {
        val got = ArrayList<String>()
        // le copertine pesano fino a ~400 KB l'una: con la connessione dati dell'auto si aspetta il Wi-Fi
        if (!Rete.wifi) {
            val missing = catalog.count { it.cover.isNotEmpty() && cover(ctx, it.id) == null }
            if (missing > 0) Diag.event("aggiornamento.rete: dati · $missing copertine rimandate al Wi-Fi")
            return got
        }
        for (e in catalog) {
            if (e.cover.isEmpty() || cover(ctx, e.id) != null) continue
            val f = File(coverDir(ctx), "${e.id}.png")
            try {
                val tmp = File(f.path + ".tmp")
                Net.download(ctx, e.cover, tmp, 2L * 1024 * 1024) {}
                if (BitmapFactory.decodeFile(tmp.path) != null) { tmp.renameTo(f); got.add(e.id) } else tmp.delete()
            } catch (ex: Exception) {
                Diag.error("icone", "${e.id}: ${ex.javaClass.simpleName}")
            }
        }
        return got
    }

    fun emuIcon(ctx: Context, sys: String): Bitmap? = try {
        ctx.assets.open("emu/icone/$sys.png").use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = 2 }) }
    } catch (e: Exception) { null }
}
