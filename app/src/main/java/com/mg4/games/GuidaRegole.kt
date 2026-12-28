// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import java.util.Locale

/**
 * 0.7.6: fonti di marcia e velocità. Ogni fonte ha il suo codice della P:
 * - servizio SAIC (SWI68, SWI133): getCarGear 1 P, 2 R, 3 N, 4 D;
 * - CarService di Android (SWI69, SWI132): VehicleGear 1 N, 2 R, 4 P, 8 D (16, 32… marce avanti).
 * Il GPS conosce solo la velocità. Solo letture, nessun comando all'auto.
 */
enum class Fonte(val log: String, val marciaP: Int?) {
    SAIC("servizio SAIC", 1),
    CARSERVICE("CarService", 4),
    /** 1.0.0: servizio stato auto SAIC (CarAdapterService, getGearState: 1 P, 2 R, 3 N) + velocità del CarService. */
    ADATTATORE("stato auto SAIC", 1),
    GPS("GPS", null),
    NESSUNA("nessuna", null),
    PROVA("prova", 1)
}

class Stato(val fonte: Fonte, val marcia: Int, val kmh: Float, val ora: Long) {
    /** Leva in P secondo il codice della sua fonte (il GPS non conosce la marcia). */
    val inP: Boolean get() = fonte.marciaP != null && marcia == fonte.marciaP

    /** In marcia = sopra 8 km/h oppure leva non in P; senza nessuna fonte valida sempre in marcia. */
    val inMarcia: Boolean get() = when (fonte) {
        Fonte.NESSUNA -> true
        Fonte.GPS -> kmh.isNaN() || kmh > GuidaRegole.MAX_KMH
        else -> kmh.isNaN() || kmh > GuidaRegole.MAX_KMH || !inP
    }

    fun marciaNome(): String = GuidaRegole.nomeMarcia(fonte, marcia)
    fun kmhNome(): String = if (kmh.isNaN()) "?" else String.format(Locale.US, "%.1f km/h", kmh)
}

/** Regole senza Android (provate in GuidaRegoleTest). */
object GuidaRegole {
    const val MAX_KMH = 8f
    private const val RIAVVIO_KMH = 1f

    /** Ordine delle fonti dell'auto: prima quella del modello, poi l'altra. */
    fun ordine(modello: String): List<Fonte> =
        if (modello == Modello.SWI69 || modello == Modello.SWI132) listOf(Fonte.CARSERVICE, Fonte.ADATTATORE, Fonte.SAIC)
        else listOf(Fonte.SAIC, Fonte.ADATTATORE, Fonte.CARSERVICE)

    /**
     * 1.0.0: marcia del CarService. CURRENT_GEAR vale 0 (VehicleGear sconosciuta) su alcune SWI69 da ferme in P (log del
     * 20/12): allora si guarda GEAR_SELECTION; se anche quella è 0 la marcia è sconosciuta (si passa alla fonte dopo).
     */
    fun marciaCarService(corrente: Int?, selezione: Int?): Int {
        if (corrente != null && corrente > 0) return corrente
        if (selezione != null && selezione > 0) return selezione
        return Int.MIN_VALUE
    }

    /** 1.0.0: marcia del servizio stato auto SAIC valida solo da 1 a 11 (0 = tra due marce = sconosciuta). */
    fun marciaAdattatore(g: Int?): Int = if (g != null && g in 1..11) g else Int.MIN_VALUE

    /**
     * Prima fonte dell'[ordine] che dà marcia e velocità valide; poi il GPS (solo velocità, [gpsKmh] null se non c'è un
     * fix recente); altrimenti nessuna fonte (= in marcia).
     */
    fun scegli(ordine: List<Fonte>, leggi: (Fonte) -> Pair<Int, Float>?, gpsKmh: Float?, ora: Long): Stato {
        for (f in ordine) {
            val l = leggi(f) ?: continue
            if (l.first == Int.MIN_VALUE || l.second.isNaN()) continue
            return Stato(f, l.first, Math.abs(l.second), ora)
        }
        if (gpsKmh != null && !gpsKmh.isNaN()) return Stato(Fonte.GPS, Int.MIN_VALUE, gpsKmh, ora)
        return Stato(Fonte.NESSUNA, Int.MIN_VALUE, Float.NaN, ora)
    }

    fun nomeMarcia(f: Fonte, g: Int): String {
        if (g == Int.MIN_VALUE) return "?"
        return when (f) {
            Fonte.CARSERVICE -> when (g) { 1 -> "N"; 2 -> "R"; 4 -> "P"; 0 -> "?"; else -> if (g >= 8) "D" else g.toString() }
            Fonte.ADATTATORE -> when (g) { 1 -> "P"; 2 -> "R"; 3 -> "N"; else -> "D" }
            else -> when (g) { 1 -> "P"; 2 -> "R"; 3 -> "N"; 4 -> "D"; else -> g.toString() }
        }
    }

    /** Riavvio dell'infotainment solo con una fonte che conosce la marcia, in P e sotto 1 km/h. */
    fun riavvioPermesso(s: Stato?): Boolean = s != null && s.fonte.marciaP != null && s.inP && s.kmh < RIAVVIO_KMH
}
