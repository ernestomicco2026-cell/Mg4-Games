// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent

/**
 * 1.0.0: comandi al volante della MG4 usati come pad, riscritti da zero con un metodo nostro.
 *
 * Da dove vengono i codici: SOLO dai log della «Prova volante» di MG4 Games (cartella GAMES del repository dei log),
 * dove ogni tasto arriva al servizio di accessibilità con il nome Android e lo scan code dell'auto:
 *   SWC_UP 297 (scan 64) · SWC_DOWN 298 (65) · SWC_LEFT 299 (66) · SWC_RIGHT 300 (67) · SWC_CENTER 301 (68)
 *   tasto stella sinistro 17 (scan 89) · tasto stella destro 286 (scan 86).
 * Lo stesso codice Android arriva anche nell'avviso di sistema SAIC «com.saic.keyevent.hardkey.report» (extra
 * android.intent.extra.hardkey.keycode), che i launcher MG4 e MG4 Clima ascoltano già: mentre MG4 Games è aperta lo
 * ascoltiamo anche noi, solo per la Prova volante e per la verifica nei log (non trattiene niente).
 *
 * Regole (uguali a prima per l'utente):
 *  - i tasti si trattengono SOLO mentre una schermata di MG4 Games è in primo piano ([inPrimoPiano]);
 *  - tutti gli altri tasti, e tutti i tasti fuori dall'app, passano al sistema (volume e brani come sempre);
 *  - nessuna lettura dello schermo: il servizio chiede solo il filtro dei tasti.
 */
object Volante {

    /** Un tasto del volante: codice Android, nome visto nei log, tasto del pad e tasto dei menu dell'app. */
    class Tasto(val codice: Int, val nome: String, val pad: Int, val menu: Int)

    /** Elenco chiuso dei tasti visti nei nostri log. Pad: numerazione standard di PadManager / mg4pad.js. */
    val TASTI: List<Tasto> = listOf(
        Tasto(297, "SWC_UP", 12, KeyEvent.KEYCODE_DPAD_UP),
        Tasto(298, "SWC_DOWN", 13, KeyEvent.KEYCODE_DPAD_DOWN),
        Tasto(299, "SWC_LEFT", 14, KeyEvent.KEYCODE_DPAD_LEFT),
        Tasto(300, "SWC_RIGHT", 15, KeyEvent.KEYCODE_DPAD_RIGHT),
        Tasto(301, "SWC_CENTER", 0, KeyEvent.KEYCODE_BUTTON_A),      // pressione della levetta = A
        Tasto(17, "STELLA_SX", 1, KeyEvent.KEYCODE_BUTTON_B),        // stella sinistra = B (indietro)
        Tasto(286, "STELLA_DX", 9, KeyEvent.KEYCODE_BUTTON_X),       // stella destra = Start
    )
    private val perCodice: Map<Int, Tasto> = TASTI.associateBy { it.codice }

    fun tasto(codice: Int): Tasto? = perCodice[codice]

    /** Cosa fare di un tasto arrivato al servizio di accessibilità (regola pura, provata in VolanteTest). */
    enum class Esito { PASSA, TRATTIENI }

    fun decidi(codice: Int, azione: Int, inPrimoPiano: Boolean): Esito =
        if (inPrimoPiano && tasto(codice) != null && (azione == KeyEvent.ACTION_DOWN || azione == KeyEvent.ACTION_UP)) Esito.TRATTIENI
        else Esito.PASSA

    /** Chi riceve i tasti dentro l'app quando non sono tasti dei menu (il gioco aperto). */
    interface Ricevitore {
        fun tastoVolante(t: Tasto, giu: Boolean)
    }

    /** Schermata di MG4 Games in primo piano (aggiornata da App); null = l'app non è davanti. */
    @Volatile var schermata: Activity? = null

    /** Prova volante aperta: riceve tutti gli eventi (anche quelli che passano al sistema). */
    @Volatile var ascoltoProva: ((String, KeyEvent) -> Unit)? = null
    @Volatile var ascoltoAvviso: ((Int, Boolean, Boolean) -> Unit)? = null

    @Volatile var servizioCollegato = false

    private val main by lazy { Handler(Looper.getMainLooper()) }

    /** Dal servizio di accessibilità, prima del sistema. true = tasto usato da MG4 Games. */
    fun daServizio(e: KeyEvent): Boolean {
        ascoltoProva?.invoke(Txt.s(R.string.kt_access), e)
        val act = schermata
        if (decidi(e.keyCode, e.action, act != null) == Esito.PASSA) return false
        val t = tasto(e.keyCode) ?: return false
        val giu = e.action == KeyEvent.ACTION_DOWN
        val ripetuto = e.repeatCount
        main.post { consegna(act!!, t, giu, ripetuto) }
        return true
    }

    /** Tasto del volante arrivato direttamente alla schermata (servizio spento). */
    fun daSchermata(act: Activity, e: KeyEvent): Boolean {
        val t = tasto(e.keyCode) ?: return false
        if (e.action != KeyEvent.ACTION_DOWN && e.action != KeyEvent.ACTION_UP) return false
        consegna(act, t, e.action == KeyEvent.ACTION_DOWN, e.repeatCount)
        return true
    }

    private fun consegna(act: Activity, t: Tasto, giu: Boolean, ripetuto: Int) {
        if (act.isFinishing) return
        when (act) {
            is Ricevitore -> act.tastoVolante(t, giu)
            is KeyTestActivity -> {}                 // la prova mostra soltanto
            else -> Nav.key(act, t.menu, giu, ripetuto)
        }
        if (giu && ripetuto == 0) conta(t)
    }

    // ------------------------------------------------------------------ verifica nei log
    private val visti = java.util.TreeMap<Int, Int>()
    private val vistiAvviso = java.util.TreeMap<Int, Int>()

    @Synchronized private fun conta(t: Tasto) {
        visti[t.codice] = (visti[t.codice] ?: 0) + 1
        aggiornaVerifica()
    }

    @Synchronized private fun aggiornaVerifica() {
        fun elenco(m: Map<Int, Int>) = m.entries.joinToString(", ") { "${it.key} ${tasto(it.key)?.nome ?: "?"} ×${it.value}" }.ifEmpty { "nessuno" }
        Diag.put("verifica.volante", "✓ codici del volante dai log della Prova volante (${TASTI.size} tasti, nessun codice di altri progetti) · " +
            "servizio ${if (servizioCollegato) "collegato" else "non collegato"} · usati in MG4 Games: ${elenco(visti)} · " +
            "avviso SAIC visto: ${elenco(vistiAvviso)} · trattenuti solo con MG4 Games davanti")
    }

    // ------------------------------------------------------------------ avviso SAIC (solo ascolto)
    private const val AVVISO = "com.saic.keyevent.hardkey.report"
    private const val X_CODICE = "android.intent.extra.hardkey.keycode"
    private const val X_GIU = "android.intent.extra.hardkey.down"
    private const val X_LUNGO = "android.intent.extra.hardkey.longpress"
    private var ricevitore: BroadcastReceiver? = null

    /** Mentre MG4 Games è davanti: ascolto dell'avviso SAIC dei tasti (non lo consuma). */
    fun ascoltaAvviso(c: Context, acceso: Boolean) {
        val app = c.applicationContext
        if (acceso && ricevitore == null) {
            val r = object : BroadcastReceiver() {
                @Suppress("DEPRECATION")   // Bundle.get: il tipo degli extra SAIC non è sempre lo stesso
                override fun onReceive(ctx: Context, i: Intent) {
                    val b = i.extras ?: return
                    val codice = (b.get(X_CODICE) as? Number)?.toInt() ?: (b.get(X_CODICE) as? String)?.toIntOrNull() ?: return
                    val giu = (b.get(X_GIU) as? Boolean) ?: ((b.get(X_GIU) as? Number)?.toInt() == 1)
                    val lungo = (b.get(X_LUNGO) as? Boolean) ?: ((b.get(X_LUNGO) as? Number)?.toInt() == 1)
                    ascoltoAvviso?.invoke(codice, giu, lungo)
                    if (giu && tasto(codice) != null) synchronized(this@Volante) { vistiAvviso[codice] = (vistiAvviso[codice] ?: 0) + 1; aggiornaVerifica() }
                }
            }
            try { app.registerReceiver(r, IntentFilter(AVVISO)); ricevitore = r } catch (e: Exception) { Diag.error("volante.avviso", e.javaClass.simpleName) }
        } else if (!acceso && ricevitore != null) {
            try { app.unregisterReceiver(ricevitore) } catch (e: Exception) {}
            ricevitore = null
        }
    }

    fun init() = aggiornaVerifica()
}
