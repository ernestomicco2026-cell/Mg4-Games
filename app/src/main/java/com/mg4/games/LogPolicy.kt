// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

/**
 * 0.7.5: regole dei log automatici, senza Android (provate in LogPolicyTest).
 * - Un log automatico parte solo per un fatto nuovo (crash di Games, errore del pad o di un gioco, prima apertura di
 *   una versione nuova); se in tutto il giorno non succede niente, parte un solo log «giornaliero».
 * - Lo stesso fatto conta una volta al giorno (il crash di Games sempre); al massimo MAX_AUTO_AL_GIORNO automatici.
 * - «Invia log ora» parte sempre e non consuma il tetto.
 * - Della parte «crash e riavvii» del sistema restano solo le voci nuove di MG4 Games e del Bluetooth (pad).
 */
object LogPolicy {

    const val MAX_AUTO_AL_GIORNO = 8
    const val GIORNALIERO = "giornaliero"
    const val MANUALE = "a mano"
    private const val MAX_MOTIVI = 6

    /** Conteggi di un giorno (data aaaa-mm-gg). [fatti]: chiavi già mandate oggi; [motivi]: «hh:mm motivo». */
    data class Giorno(
        val data: String,
        val auto: Int = 0,
        val manuali: Int = 0,
        val fatti: Set<String> = emptySet(),
        val motivi: List<String> = emptyList()
    )

    fun oggi(g: Giorno?, data: String): Giorno = if (g != null && g.data == data) g else Giorno(data)

    fun fattoNuovo(g: Giorno, chiave: String, sempre: Boolean) = sempre || chiave !in g.fatti

    /** Motivo del prossimo log automatico; null = non serve. */
    fun motivoAutomatico(g: Giorno, pendenti: Collection<String>): String? = when {
        g.auto >= MAX_AUTO_AL_GIORNO -> null
        pendenti.isNotEmpty() -> pendenti.joinToString(", ")
        g.auto == 0 -> GIORNALIERO
        else -> null
    }

    fun registra(g: Giorno, ora: String, motivo: String, manuale: Boolean, chiavi: Collection<String>) = g.copy(
        auto = if (manuale) g.auto else g.auto + 1,
        manuali = if (manuale) g.manuali + 1 else g.manuali,
        fatti = g.fatti + chiavi,
        motivi = (g.motivi + "$ora ${motivo.take(40)}").takeLast(MAX_MOTIVI)
    )

    fun verifica(g: Giorno): String =
        "✓ oggi ${g.auto + g.manuali} log (${g.auto} automatici su $MAX_AUTO_AL_GIORNO al massimo, ${g.manuali} a mano)" +
            if (g.motivi.isEmpty()) "" else ": " + g.motivi.joinToString("; ")

    // ------------------------------------------------------------ crash e riavvii del sistema (dumpsys dropbox)

    /**
     * [testo]: voci nuove che interessano; [ultima]: data dell'ultima voce vista (il segno per il prossimo invio).
     * [adesso] (stesso formato): un segno nel futuro si ignora e il segno nuovo non va mai oltre (orologio sbagliato).
     */
    class Voci(val testo: String, val ultima: String?)

    private val testa = Regex("""^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d) \S+ \(""", RegexOption.MULTILINE)
    private val pertinente = Regex("""com\.mg4\.games|com\.android\.bluetooth""")

    fun crashNuovi(dumpsys: String, segnoSalvato: String?, adesso: String): Voci {
        val ultima = segnoSalvato?.takeIf { it <= adesso }
        val voci = testa.findAll(dumpsys).toList()
        val blocchi = voci.mapIndexed { i, m ->
            val fine = if (i + 1 < voci.size) voci[i + 1].range.first else dumpsys.length
            m.groupValues[1] to dumpsys.substring(m.range.first, fine).substringBefore("\n=====").trimEnd()
        }
        val tutti = blocchi.filter { (data, testo) -> (ultima == null || data > ultima) && pertinente.containsMatchIn(testo) }
        val nuovi = tutti.takeLast(5)
        val segno = listOfNotNull(ultima, blocchi.maxOfOrNull { it.first }).maxOrNull()?.let { minOf(it, adesso) }
        val testo = if (nuovi.isEmpty()) "nessuna voce nuova di MG4 Games o del Bluetooth\n"
            else (if (tutti.size > nuovi.size) "(+${tutti.size - nuovi.size} voci più vecchie non incluse)\n" else "") +
                nuovi.joinToString("\n") { it.second.take(8_000) } + "\n"
        return Voci(testo, segno)
    }

    /**
     * 1.0.0: righe «Rejecting re-init on previously-failed class WV.* (NoClassDefFoundError)». Le scrive la WebView di
     * sistema (classi interne WV.* della WebView 138 che cercano parti di Android 11+, es. android.webkit.PacProcessor,
     * assenti su Android 9) mentre si avvia dentro il processo dell'app: non le provoca il codice di MG4 Games.
     * Nel log ne resta al massimo una al giorno, con il conto delle righe tolte. Ritorna (testo filtrato, righe tolte).
     */
    fun filtraWebView(testo: String, giaScrittaOggi: Boolean): Pair<String, Int> {
        var tolte = 0
        var tenuta = giaScrittaOggi
        val out = StringBuilder(testo.length)
        for (riga in testo.split('\n')) {
            if (riga.contains("Rejecting re-init on previously-failed class") && riga.contains("WV.")) {
                if (!tenuta) { out.append(riga).append('\n'); tenuta = true } else tolte++
                continue
            }
            out.append(riga).append('\n')
        }
        if (tolte > 0) out.append("(altre $tolte righe uguali della WebView di sistema tolte: classi WV.* non presenti su Android 9, non è un errore di MG4 Games)\n")
        return Pair(out.toString().trimEnd('\n') + "\n", tolte)
    }
}
