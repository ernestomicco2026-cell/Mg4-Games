// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.Context
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 1.0.0: regole comuni a tutte le app MG4 (allegati 1 e 2 del prompt e regola Novità).
 * Le parti senza Android (lettura delle chiavi, scelta del tema) sono in [OfficinaRegole] e [TemaRegole] e si provano
 * in ComuniTest. Settings.Global si legge anche prima dello sblocco dell'utente: qui non si toccano preferenze né file.
 */
object OfficinaRegole {
    /** Fine dell'officina dal valore della chiave: null = spenta (vuota, «0», non numerica o già passata). */
    fun fine(valore: String?, ora: Long): Long? {
        val v = valore?.trim()?.toLongOrNull() ?: return null
        return if (v > ora) v else null
    }

    /** Fine per [giorni] giorni da [ora]. */
    fun fineTra(giorni: Int, ora: Long): Long = ora + giorni * 24L * 3600_000L

    /**
     * Passaggio dalla vecchia officina propria dell'app: si scrive la sua fine solo se è più lontana di quella comune.
     * Ritorna il valore da scrivere, oppure null se non c'è niente da scrivere.
     */
    fun passaggio(vecchiaFine: Long?, comune: String?, ora: Long): Long? {
        val v = vecchiaFine?.takeIf { it > ora } ?: return null
        val c = fine(comune, ora)
        return if (c == null || v > c) v else null
    }
}

object Officina {
    const val CHIAVE_FINO = "mg4_officina_fino"
    const val CHIAVE_DA = "mg4_officina_da"
    val GIORNI = intArrayOf(1, 3, 7)

    private val main = Handler(Looper.getMainLooper())
    private lateinit var app: Context
    private var osservatore: ContentObserver? = null
    private val ascolti = ArrayList<() -> Unit>()
    @Volatile private var ultimo: String? = null
    private var cosaFa = "giochi utilizzabili come sempre; aggiornamenti, finestra Novità e altri avvisi rimandati"

    fun valore(c: Context): String? = try { Settings.Global.getString(c.contentResolver, CHIAVE_FINO) } catch (e: Throwable) { null }
    fun fine(c: Context): Long? = OfficinaRegole.fine(valore(c), System.currentTimeMillis())
    fun attiva(c: Context): Boolean = fine(c) != null
    fun attiva(): Boolean = ::app.isInitialized && attiva(app)

    fun puoScrivere(c: Context) =
        c.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS) == android.content.pm.PackageManager.PERMISSION_GRANTED

    /** Accende l'officina per tutte le app MG4. false se l'app non può scrivere la chiave. */
    fun accendi(c: Context, giorni: Int): Boolean = scrivi(c, OfficinaRegole.fineTra(giorni, System.currentTimeMillis()).toString())

    /** «Termina»: scrive «0». */
    fun termina(c: Context): Boolean = scrivi(c, "0")

    private fun scrivi(c: Context, v: String): Boolean {
        if (!puoScrivere(c)) { Diag.event("officina: chiave non scrivibile (manca WRITE_SECURE_SETTINGS)"); return false }
        return try {
            Settings.Global.putString(c.contentResolver, CHIAVE_FINO, v)
            Settings.Global.putString(c.contentResolver, CHIAVE_DA, c.packageName)
            controlla("comando da ${c.packageName}")
            true
        } catch (e: Throwable) { Diag.error("officina", e.javaClass.simpleName); false }
    }

    fun ascolta(l: () -> Unit) = synchronized(ascolti) { ascolti.add(l) }
    fun smetti(l: () -> Unit) = synchronized(ascolti) { ascolti.remove(l) }

    /** All'avvio: legge la chiave, registra l'osservatore e prepara il controllo alla scadenza. */
    fun avvia(c: Context) {
        if (::app.isInitialized) return
        app = c.applicationContext
        // MG4 Games non ha mai avuto un'officina propria: niente da passare nella chiave comune
        Diag.event("officina: nessuna officina propria da passare nella chiave comune")
        try {
            val o = object : ContentObserver(main) { override fun onChange(selfChange: Boolean) { controlla("cambio della chiave") } }
            app.contentResolver.registerContentObserver(Settings.Global.getUriFor(CHIAVE_FINO), false, o)
            osservatore = o
        } catch (e: Throwable) { Diag.error("officina.osservatore", e.javaClass.simpleName) }
        controlla("avvio")
    }

    private val scadenza = Runnable { controlla("scadenza") }

    /** Rilegge lo stato: log solo quando cambia, al massimo una riga al giorno mentre resta accesa. */
    fun controlla(perche: String) {
        if (!::app.isInitialized) return
        val f = fine(app)
        val da = try { Settings.Global.getString(app.contentResolver, CHIAVE_DA) } catch (e: Throwable) { null } ?: "?"
        val giorno = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        val stato = if (f != null) "accesa da $da fino al ${SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).format(Date(f))}"
            else if (perche == "scadenza") "spenta (scaduta)" else if (valore(app) == "0") "spenta (Termina da $da)" else "spenta"
        val chiaveLog = stato + if (f != null) " · $giorno" else ""
        if (chiaveLog != ultimo) {
            val prima = ultimo
            ultimo = chiaveLog
            if (prima == null || prima.substringBefore(" · ") != stato || f != null) Diag.event("officina.stato = $stato")
            Diag.put("officina.stato", stato)
            synchronized(ascolti) { ascolti.toList() }.forEach { try { it() } catch (e: Throwable) {} }
        }
        main.removeCallbacks(scadenza)
        if (f != null) main.postDelayed(scadenza, (f - System.currentTimeMillis()).coerceIn(1000L, 6 * 3600_000L))
        Diag.put("verifica.officina", "✓ chiave $CHIAVE_FINO letta (${valore(app) ?: "vuota"}) · permesso di scrivere " +
            (if (puoScrivere(app)) "sì" else "no") + " · osservatore " + (if (osservatore != null) "registrato" else "non registrato") +
            " · stato $stato · " + if (f != null) cosaFa else "nessuna azione")
    }
}

/** 1.0.0: tema dal launcher (allegato 2). */
object TemaRegole {
    class Scelta(val notte: Boolean, val fonte: String)

    /** «giorno» o «notte» nella chiave = decide il launcher; altrimenti il tema del sistema (MG4 Games non ha una sua scelta). */
    fun scegli(valore: String?, sistemaNotte: Boolean): Scelta = when (valore?.trim()) {
        "notte" -> Scelta(true, "launcher")
        "giorno" -> Scelta(false, "launcher")
        else -> Scelta(sistemaNotte, "sistema")
    }

    fun launcherPresente(valore: String?) = valore?.trim() == "giorno" || valore?.trim() == "notte"
}

object Tema {
    const val CHIAVE = "mg4_tema"

    /** Schermate che si ridisegnano da sole al cambio di tema (senza riaprirsi). */
    interface Ridisegna { fun ridisegna() }

    private val main = Handler(Looper.getMainLooper())
    private var osservatore: ContentObserver? = null
    private var app: Context? = null
    private var ultimo: String? = null

    fun valore(c: Context): String? = try { Settings.Global.getString(c.contentResolver, CHIAVE) } catch (e: Throwable) { null }

    fun scelta(c: Context): TemaRegole.Scelta {
        val sys = (c.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        return TemaRegole.scegli(valore(c), sys)
    }

    fun launcherPresente(c: Context) = TemaRegole.launcherPresente(valore(c))

    fun avvia(c: Context) {
        if (app != null) return
        app = c.applicationContext
        try {
            val o = object : ContentObserver(main) {
                override fun onChange(selfChange: Boolean) {
                    val t0 = SystemClock.uptimeMillis()
                    val a = Volante.schermata
                    if (a is Ridisegna && !a.isFinishing) a.ridisegna()
                    registra(SystemClock.uptimeMillis() - t0)
                }
            }
            c.contentResolver.registerContentObserver(Settings.Global.getUriFor(CHIAVE), false, o)
            osservatore = o
        } catch (e: Throwable) { Diag.error("tema.osservatore", e.javaClass.simpleName) }
        registra(-1)
    }

    /** Log solo quando cambia; verifica.tema sempre aggiornata. */
    fun registra(ms: Long) {
        val c = app ?: return
        val s = scelta(c)
        val t = if (s.notte) "notte" else "giorno"
        val riga = "$t · fonte ${s.fonte}"
        if (riga != ultimo) {
            if (ultimo != null) Diag.event("tema.cambio = $riga" + if (ms >= 0) " · $ms ms dopo il cambio della chiave" else "")
            ultimo = riga
        }
        val sys = (c.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        Diag.put("verifica.tema", "✓ $CHIAVE = «${valore(c) ?: ""}» · uiMode del sistema ${if (sys) "notte" else "giorno"} · tema in uso $t · fonte ${s.fonte} · " +
            "osservatore " + if (osservatore != null) "registrato" else "non registrato")
    }
}

/**
 * 1.0.0: finestra Novità dopo un aggiornamento (modello Confirm.notice del launcher): riquadro 1000 dp al centro su
 * sfondo scurito, angoli 28, titolo «Novità della versione X», elenco a punti che scorre, solo OK.
 * Una volta per versione; mai in marcia, in officina o durante una chiamata. Al primo avvio dopo l'installazione no.
 */
object Novita {
    private const val PREFS = "novita"
    private const val TAG = "mg4-novita"

    private val PUNTI = intArrayOf(R.string.nv_1, R.string.nv_2, R.string.nv_3, R.string.nv_4, R.string.nv_5, R.string.nv_6, R.string.nv_7, R.string.nv_8)

    /** Regola pura: mostrare? [vista] = ultima versione già mostrata o vista, null al primo avvio dopo l'installazione. */
    fun daMostrare(versione: String, vista: String?, primaInstallazione: Boolean): Boolean =
        !primaInstallazione && vista != null && vista != versione

    fun mostraSeServe(act: Activity) {
        val v = AppInfo.versionName(act)
        val p = act.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val vista = p.getString("vista", null)
        val info = try { act.packageManager.getPackageInfo(act.packageName, 0) } catch (e: Exception) { null }
        val prima = info != null && info.firstInstallTime == info.lastUpdateTime && vista == null
        if (vista == null) {
            // prima volta con la regola: chi aggiorna dalla 0.7.x la vede, chi installa adesso no
            p.edit().putString("vista", if (prima) v else "0.7").apply()
            if (prima) { Diag.put("verifica.novita", "✓ prima installazione $v: finestra non mostrata"); return }
        }
        val ultima = p.getString("vista", null)
        if (!daMostrare(v, ultima, false)) return
        val perche = when {
            Officina.attiva(act) -> "officina accesa"
            !Guida.fermaOra() -> "auto non ferma in P"
            inChiamata(act) -> "chiamata in corso"
            act.isFinishing || Ask.isShown(act) -> "un'altra finestra aperta"
            else -> null
        }
        if (perche != null) { Diag.put("verifica.novita", "⏳ Novità $v rimandate ($perche)"); return }
        mostra(act, v) { p.edit().putString("vista", v).apply() }
        Diag.put("verifica.novita", "✓ Novità $v mostrate al centro (riquadro 1000 dp, una volta per versione)")
        Diag.event("novità della versione $v mostrate")
    }

    private fun inChiamata(c: Context): Boolean = try {
        val m = (c.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager).mode
        m == android.media.AudioManager.MODE_IN_CALL || m == android.media.AudioManager.MODE_IN_COMMUNICATION || m == android.media.AudioManager.MODE_RINGTONE
    } catch (e: Throwable) { false }

    fun mostra(act: Activity, versione: String, chiusa: () -> Unit) {
        val root = act.findViewById<ViewGroup>(android.R.id.content) ?: return
        if (root.findViewWithTag<View>(TAG) != null) return
        val th = Theme.of(act)
        fun dp(x: Int) = Ui.dp(act, x)
        val velo = FrameLayout(act).apply { tag = TAG; setBackgroundColor(0xB3000000.toInt()); isClickable = true }
        val card = LinearLayout(act).apply {
            orientation = LinearLayout.VERTICAL
            background = Ui.round(th.panel, dp(28).toFloat())
            setPadding(dp(40), dp(32), dp(40), dp(28))
        }
        card.addView(Ui.text(act, act.getString(R.string.nv_title, versione), 28f, th.text, true))
        val lista = LinearLayout(act).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(16), 0, dp(16)) }
        for (id in PUNTI) lista.addView(Ui.text(act, "•  " + act.getString(id), 19f, th.text).apply { setPadding(0, dp(5), 0, dp(5)) })
        val scorri = ScrollView(act).apply { isVerticalScrollBarEnabled = true; addView(lista) }
        card.addView(scorri, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        val ok = TextView(act).apply {
            text = act.getString(android.R.string.ok); textSize = 20f; gravity = Gravity.CENTER
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            setTextColor(0xFFFFFFFF.toInt())
            setPadding(dp(40), dp(12), dp(40), dp(12)); minWidth = dp(160)
            isFocusable = true; isClickable = true
        }
        fun paint(f: Boolean) { ok.background = Ui.round(th.warm, dp(26).toFloat(), th.text, if (f) dp(3) else 0) }
        paint(false)
        ok.setOnFocusChangeListener { _, f -> paint(f) }
        // finché la finestra è aperta la schermata sotto non prende la selezione (come Ask)
        val bloccati = (0 until root.childCount).map { root.getChildAt(it) }.filterIsInstance<ViewGroup>().map { it to it.descendantFocusability }
        bloccati.forEach { it.first.descendantFocusability = ViewGroup.FOCUS_BLOCK_DESCENDANTS }
        fun chiudi() { root.removeView(velo); bloccati.forEach { it.first.descendantFocusability = it.second }; chiusa() }
        ok.setOnClickListener { chiudi() }
        ok.setOnKeyListener { _, k, e ->
            if (e.action == KeyEvent.ACTION_UP && (k == KeyEvent.KEYCODE_BUTTON_A || k == KeyEvent.KEYCODE_BUTTON_B || k == KeyEvent.KEYCODE_BACK)) { chiudi(); true }
            else k == KeyEvent.KEYCODE_BUTTON_A || k == KeyEvent.KEYCODE_BUTTON_B || k == KeyEvent.KEYCODE_BACK
        }
        val riga = LinearLayout(act).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.END }
        riga.addView(ok)
        card.addView(riga, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        velo.addView(card, FrameLayout.LayoutParams(dp(1000), dp(560), Gravity.CENTER))
        root.addView(velo, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        ok.post { ok.requestFocus() }
    }

    fun aperta(act: Activity) = act.findViewById<ViewGroup>(android.R.id.content)?.findViewWithTag<View>(TAG) != null
}
