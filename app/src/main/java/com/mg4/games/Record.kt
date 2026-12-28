// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * 1.0.0: record e punteggi. Il miglior punteggio di ogni gioco (e di ogni modalità, se il gioco ne ha) si salva SOLO
 * nella memoria interna dell'app (files/record.json): niente invio, niente log del valore.
 * I giochi lo propongono con MG4Host.punteggio(idGioco, valore, modalità) (più alto = meglio) oppure
 * MG4Host.punteggioTempo(idGioco, valore, modalità) (più basso = meglio, es. tempo di una gara).
 */
object RecordRegole {
    /** Il nuovo valore batte il vecchio? (null = nessun record finora). Valori non validi mai. */
    fun batte(vecchio: Double?, nuovo: Double, minore: Boolean): Boolean {
        if (nuovo.isNaN() || nuovo.isInfinite() || nuovo < 0) return false
        if (!minore && nuovo == 0.0) return false   // zero punti non è un record
        if (vecchio == null) return true
        return if (minore) nuovo < vecchio else nuovo > vecchio
    }

    /** Chiave di salvataggio: id del gioco e modalità (vuota = unica). Solo caratteri semplici. */
    fun chiave(id: String, modalita: String?): String {
        val m = (modalita ?: "").lowercase().replace(Regex("[^a-z0-9 _-]"), " ").replace(Regex("\\s+"), " ").trim().take(24)
        return if (m.isEmpty()) id else "$id|$m"
    }

    /** Testo del valore: interi senza decimali, tempi in m:ss.d. */
    fun testo(v: Double, minore: Boolean): String {
        if (minore) {
            val decimi = Math.round(v * 10).toLong()
            val min = decimi / 600; val sec = (decimi % 600) / 10; val d = decimi % 10
            return if (min > 0) String.format(java.util.Locale.US, "%d:%02d.%d", min, sec, d) else String.format(java.util.Locale.US, "%d.%d s", sec, d)
        }
        return if (v == Math.floor(v) && v < 1e12) v.toLong().toString() else String.format(java.util.Locale.US, "%.1f", v)
    }
}

object Record {
    class Voce(val id: String, val modalita: String, val valore: Double, val minore: Boolean, val quando: Long) {
        val testo get() = RecordRegole.testo(valore, minore)
    }

    private lateinit var file: File
    private val voci = LinkedHashMap<String, Voce>()

    fun init(c: Context) {
        file = File(c.filesDir, "record.json")
        synchronized(voci) {
            voci.clear()
            try {
                if (file.isFile) {
                    val a = JSONArray(file.readText())
                    for (i in 0 until a.length()) {
                        val o = a.getJSONObject(i)
                        val v = Voce(o.getString("id"), o.optString("m"), o.getDouble("v"), o.optBoolean("min"), o.optLong("t"))
                        voci[RecordRegole.chiave(v.id, v.modalita)] = v
                    }
                }
            } catch (e: Exception) { Diag.error("record", "file non leggibile (${e.javaClass.simpleName})") }
        }
        verifica()
    }

    private fun salva() {
        if (!::file.isInitialized) return
        val a = JSONArray()
        synchronized(voci) { for (v in voci.values) a.put(JSONObject().put("id", v.id).put("m", v.modalita).put("v", v.valore).put("min", v.minore).put("t", v.quando)) }
        try { val tmp = File(file.path + ".tmp"); tmp.writeText(a.toString()); tmp.renameTo(file) } catch (e: Exception) { Diag.error("record", "salvataggio non riuscito") }
    }

    /** Propone un punteggio: true = nuovo record (salvato). */
    fun proponi(id: String, modalita: String?, valore: Double, minore: Boolean): Boolean {
        if (!::file.isInitialized || !id.matches(Regex("[a-z0-9_-]{1,40}"))) return false
        val k = RecordRegole.chiave(id, modalita)
        val nuovo = synchronized(voci) {
            val vecchio = voci[k]
            if (vecchio != null && vecchio.minore != minore) return false   // stessa modalità, verso diverso: si ignora
            if (!RecordRegole.batte(vecchio?.valore, valore, minore)) return false
            voci[k] = Voce(id, k.substringAfter('|', ""), valore, minore, System.currentTimeMillis())
            true
        }
        if (nuovo) { salva(); Diag.event("record nuovo in $id" + (if (modalita.isNullOrBlank()) "" else " ($modalita)")); verifica() }
        return nuovo
    }

    /** Record di un gioco, la modalità unica per prima. */
    fun di(id: String): List<Voce> = synchronized(voci) { voci.values.filter { it.id == id }.sortedBy { it.modalita } }

    /** Il record da mostrare sotto l'icona: quello senza modalità, altrimenti il primo. */
    fun principale(id: String): Voce? = di(id).firstOrNull()

    fun tutti(): List<Voce> = synchronized(voci) { voci.values.toList() }

    fun azzera() {
        synchronized(voci) { voci.clear() }
        salva()
        Diag.event("record azzerati dall'utente")
        verifica()
    }

    private fun verifica() {
        val n = synchronized(voci) { voci.size }
        val giochi = synchronized(voci) { voci.values.map { it.id }.distinct().size }
        Diag.put("verifica.record", "✓ record solo nella memoria dell'app (files/record.json), nessun invio · $n record in $giochi giochi")
    }
}

/**
 * 1.0.0: ultimi giocati («Continua a giocare»): gli ultimi 5 giochi o ROM aperti, nella memoria dell'app.
 * Per le ROM si tiene il percorso solo qui (mai nei log).
 */
object Recenti {
    const val MAX = 5
    class Voce(val tipo: String, val id: String, val nome: String, val sistema: String, val quando: Long) {
        val rom get() = tipo == "rom"
    }

    /** Regola pura: la voce nuova va in cima, senza doppioni, al massimo [MAX]. */
    fun aggiungi(lista: List<Voce>, nuova: Voce): List<Voce> =
        (listOf(nuova) + lista.filter { !(it.tipo == nuova.tipo && it.id == nuova.id) }).take(MAX)

    private fun file(c: Context) = File(c.filesDir, "recenti.json")

    fun leggi(c: Context): List<Voce> = try {
        val f = file(c)
        if (!f.isFile) emptyList() else {
            val a = JSONArray(f.readText())
            (0 until a.length()).map { a.getJSONObject(it) }.map { Voce(it.getString("tipo"), it.getString("id"), it.optString("nome"), it.optString("sis"), it.optLong("t")) }
        }
    } catch (e: Exception) { emptyList() }

    fun segna(c: Context, v: Voce) {
        val a = JSONArray()
        for (x in aggiungi(leggi(c), v)) a.put(JSONObject().put("tipo", x.tipo).put("id", x.id).put("nome", x.nome).put("sis", x.sistema).put("t", x.quando))
        try { file(c).writeText(a.toString()) } catch (e: Exception) { Diag.error("recenti", "salvataggio non riuscito") }
    }

    private const val PREFS = "mg4games"
    fun mostra(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("recenti_mostra", true)
    fun setMostra(c: Context, on: Boolean) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean("recenti_mostra", on).apply()
        Diag.event("fila Continua a giocare " + if (on) "mostrata" else "nascosta")
    }
}
