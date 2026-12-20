// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context

/**
 * Chi è il giocatore 1 e chi il 2. Si sceglie nella schermata Giocatori premendo un tasto sul pad.
 * Ogni pad ha una chiave stabile: "usb:<descrittore Android>" per i pad USB, "bt:<indirizzo>" per i
 * pad Bluetooth diretti. L'elenco dei pad che arriva ai giochi (PadManager.json) mette prima il
 * giocatore 1, poi il 2, poi gli altri pad e per ultimo il volante: i giochi usano l'indice del pad
 * come numero del giocatore, quindi non devono cambiare.
 */
object Players {

    private const val PREFS = "giocatori"
    @Volatile private var app: Context? = null
    @Volatile private var keys = arrayOf<String?>(null, null)

    fun init(c: Context) {
        app = c.applicationContext
        val p = c.getSharedPreferences(PREFS, 0)
        keys = arrayOf(p.getString("g1", null), p.getString("g2", null))
    }

    fun key(slot: Int): String? = keys.getOrNull(slot)

    /** Posto del pad (0 = giocatore 1, 1 = giocatore 2), -1 se non assegnato. */
    fun slotOf(key: String): Int = keys.indexOf(key)

    fun assign(slot: Int, key: String, logName: String) {
        if (slot !in 0..1) return
        val k = keys.copyOf()
        val other = 1 - slot
        if (k[other] == key) k[other] = k[slot]      // stesso pad nell'altro posto: si scambiano
        k[slot] = key
        keys = k
        save()
        Diag.event("pad.giocatori: giocatore ${slot + 1} = $logName")
    }

    fun swap() {
        keys = arrayOf(keys[1], keys[0])
        save()
        Diag.event("pad.giocatori: giocatori scambiati")
    }

    fun clear() {
        keys = arrayOf(null, null)
        save()
        Diag.event("pad.giocatori: assegnazione azzerata")
    }

    private fun save() {
        app?.getSharedPreferences(PREFS, 0)?.edit()?.putString("g1", keys[0])?.putString("g2", keys[1])?.apply()
        padsChanged()
    }

    /** Ordine per i giochi: giocatore 1, giocatore 2, poi gli altri nell'ordine di arrivo. */
    fun <T> order(list: List<T>, keyOf: (T) -> String): List<T> {
        val a = list.firstOrNull { keyOf(it) == keys[0] }
        val b = list.firstOrNull { keyOf(it) == keys[1] }
        return listOfNotNull(a, b) + list.filter { it !== a && it !== b }
    }

    /** Aggiorna nel log quanti pad ci sono e chi è assegnato a chi. */
    fun padsChanged() {
        val pads = PadManager.allPads()
        val desc = pads.joinToString(", ") { p ->
            val s = slotOf(p.key)
            (if (s >= 0) "G${s + 1} " else "") + p.logName
        }
        Diag.put("pad.giocatori", "${pads.size} pad" + if (desc.isEmpty()) "" else ": $desc")
        Diag.put("pad.collegati", pads.joinToString(", ") { it.logName }.ifEmpty { "nessuno" })
        val both = keys[0] != null && keys[1] != null && pads.any { it.key == keys[0] } && pads.any { it.key == keys[1] }
        Diag.put("verifica.pad", when {
            pads.isEmpty() -> "non disponibile (nessun pad collegato)"
            else -> "✓ " + pads.size + " pad (" + pads.joinToString(", ") { it.logName + " " + it.kind } + ")"
        })
        Diag.put("verifica.giocatori", when {
            pads.size < 2 -> "non disponibile (serve un secondo pad)"
            both -> "✓ giocatore 1 e 2 assegnati"
            else -> "✗ due pad collegati ma giocatori non assegnati (si usa l'ordine di collegamento)"
        })
    }
}
