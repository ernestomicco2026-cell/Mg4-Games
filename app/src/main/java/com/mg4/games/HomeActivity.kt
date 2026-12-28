// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.animation.ValueAnimator
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.Configuration
import android.hardware.input.InputManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.view.Gravity
import android.view.GestureDetector
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Home a carosello: in alto le schede (Tutti, i gruppi, Emulatori) e l'ingranaggio delle impostazioni,
 * al centro una fila di icone grandi dove quella selezionata cresce, sotto nome, dettagli e pulsante.
 * I giochi da scaricare stanno nella stessa fila con il segno ↓: A li scarica e li apre.
 * Colori solo dalla palette MG4 (giorno/notte dal launcher).
 */
class HomeActivity : Activity(), InputManager.InputDeviceListener, NavFallback, Tema.Ridisegna {

    private lateinit var theme: Theme
    private val ui = Handler(Looper.getMainLooper())
    private var tab = "all"                         // "all", un gruppo, oppure "emu"
    private var catalog: List<CatalogEntry> = emptyList()
    private var items: List<ArcadeItem> = emptyList()
    private var offline = false
    /** Percentuale di download in corso (null = nessuno), dagli scaricamenti del Downloader. */
    private fun pctOf(id: String): Int? = Downloader.job(id)?.takeIf { it.running }?.pct
    private val cards = HashMap<String, Card>()
    private val focusedByTab = HashMap<String, String>()
    private var focusedId: String? = null

    private class Card(val box: View, val img: ImageView, val badge: TextView, var anim: ValueAnimator? = null)

    private lateinit var tabsRow: LinearLayout
    private val tabViews = LinkedHashMap<String, View>()
    private lateinit var gear: View
    private lateinit var closeX: View
    private lateinit var content: FrameLayout
    private lateinit var padStatus: TextView
    private var strip: HorizontalScrollView? = null
    private var infoTitle: TextView? = null
    private var infoMeta: TextView? = null
    private var infoDesc: TextView? = null
    private var infoAction: TextView? = null
    private var engineLine: TextView? = null

    /** Motore web: aggiorna la riga in basso e la scheda del gioco selezionato. */
    private val engineListener: () -> Unit = { updateEngine(); visible().firstOrNull { it.id == focusedId }?.let { showInfo(it) } }

    private fun updateEngine() {
        val l = engineLine ?: return
        val mb = { b: Long -> (b / 1048576L).toInt() }
        val text = when (WebEngine.state) {
            WebEngine.State.RUNNING -> getString(R.string.wv_progress, mb(WebEngine.done), mb(WebEngine.total), if (WebEngine.total > 0) (WebEngine.done * 100 / WebEngine.total).toInt() else 0)
            WebEngine.State.PAUSED -> getString(R.string.wv_paused)
            WebEngine.State.WAIT_GAME -> getString(R.string.wv_wait_game)
            WebEngine.State.INSTALLING -> getString(R.string.wv_installing)
            WebEngine.State.FAILED -> WebEngine.failText
            WebEngine.State.OTHER_APP -> getString(R.string.wv_other)
            WebEngine.State.NEEDED -> getString(R.string.wv_need, WebEngine.SIZE_MB)
            else -> ""
        }
        l.text = text
        l.visibility = if (text.isEmpty()) View.GONE else View.VISIBLE
        l.setTextColor(if (WebEngine.state == WebEngine.State.FAILED) Ask.DANGER else theme.sub)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Registration.startInBackground(this)
        catalog = Arcade.cachedCatalog(this)
        build()
        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(this, null)
        DirectPad.addListener(padListener)
        Downloader.addListener(dlListener)
        Rete.addWifiListener(wifiListener)
        WebEngine.addListener(engineListener)
        refreshCatalog()
    }

    /** Avanzamento, pausa o fine di uno scaricamento (anche ripreso da solo col Wi-Fi). */
    private val dlListener: (String) -> Unit = { id ->
        val j = Downloader.job(id)
        if (j == null) reloadItems() else items.firstOrNull { it.id == id }?.let { progress(it) }
    }

    /** Torna il Wi-Fi: si scaricano le copertine rimaste indietro. */
    private val wifiListener: () -> Unit = { Thread({ if (Arcade.fetchCovers(this, catalog).isNotEmpty()) ui.post { render() }; scheduleCoverRetry() }, "copertine").start() }

    override fun onResume() {
        super.onResume()
        if (::content.isInitialized) reloadItems()
        // motore web: in Wi-Fi parte da solo, con i dati chiede (una volta per avvio); mai durante una partita
        WebEngine.onHome(this)
        updateEngine()
        // verifica.giochi: una volta per versione, con la Home ferma da 20 s e il motore web aggiornato
        ui.postDelayed({ if (Volante.schermata === this) GameCheck.maybeRun(this) }, 20_000)
        // 1.0.0: finestra Novità una volta per versione, con l'auto ferma (dopo le prime letture di marcia e velocità)
        ui.postDelayed({ if (Volante.schermata === this && !isFinishing) Novita.mostraSeServe(this) }, 2500)
    }

    private val padListener: () -> Unit = { ui.post { updatePadStatus() } }

    override fun onDestroy() {
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(this)
        DirectPad.removeListener(padListener)
        Downloader.removeListener(dlListener)
        Rete.removeWifiListener(wifiListener)
        WebEngine.removeListener(engineListener)
        ui.removeCallbacks(coverRetry)
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) { super.onConfigurationChanged(newConfig); build() }
    /** 1.0.0: cambio di tema dal launcher: si ridisegna sul posto (nessuna riapertura). */
    override fun ridisegna() { build() }

    private fun dp(v: Int) = Ui.dp(this, v)

    // ------------------------------------------------------------------ dati
    private fun refreshCatalog() {
        Thread({
            // prima la registrazione dell'auto: alla prima apertura il catalogo arrivava prima e il servizio
            // rispondeva "auto non riconosciuta" (log 0.7.0 di 5 auto nuove), lasciando solo i giochi inclusi
            Registration.ensure(this)
            val fresh = try { Arcade.refreshCatalog(this) } catch (e: Net.HttpError) {
                // 0.7.2 (auto 832749e3): "auto non riconosciuta" → si rifà la registrazione e si riprova una volta
                if (e.code == 401 || e.code == 403) {
                    Diag.event("catalogo: auto non riconosciuta (HTTP ${e.code}), rifaccio la registrazione e riprovo")
                    Registration.forget(); Registration.ensure(this)
                    try { Arcade.refreshCatalog(this).also { Diag.put("verifica.catalogo", "✓ letto dopo una nuova registrazione (${it.size} giochi)") } }
                    catch (x: Exception) { Diag.error("catalogo", Net.friendly(x)); null }
                } else { Diag.error("catalogo", Net.friendly(e)); null }
            } catch (e: Exception) { Diag.error("catalogo", Net.friendly(e)); null }
            if (fresh != null && Diag.get("verifica.catalogo")?.contains("nuova registrazione") != true) Diag.put("verifica.catalogo", "✓ letto (${fresh.size} giochi)")
            if (fresh == null) Diag.put("verifica.catalogo", if (Rete.kind(this) == Rete.Kind.NONE) "non disponibile (nessuna rete)" else "✗ non letto: " + (Diag.get("errore.ultimo") ?: "").take(120))
            ui.post { offline = fresh == null; if (fresh != null) { catalog = fresh; checkNewGames(fresh) }; reloadItems() }
            val got = Arcade.fetchCovers(this, fresh ?: catalog)
            if (got.isNotEmpty()) ui.post { render() }
            scheduleCoverRetry()
        }, "catalogo").start()
    }

    /** 0.7.3: le icone che non sono arrivate si riprovano da sole, con attese crescenti, finché la Home è aperta. */
    private val coverRetry = Runnable {
        Thread({
            val got = Arcade.fetchCovers(this, catalog)
            if (got.isNotEmpty()) ui.post { if (!isFinishing) render() }
            scheduleCoverRetry()
        }, "copertine").start()
    }

    private fun scheduleCoverRetry() {
        val wait = Arcade.nextCoverRetry(this, catalog) ?: return
        ui.post { ui.removeCallbacks(coverRetry); if (!isFinishing) ui.postDelayed(coverRetry, wait) }
    }

    private fun reloadItems() { items = Arcade.items(this, catalog); buildTabs(); render() }

    private fun visible(): List<ArcadeItem> =
        if (tab == "all") Arcade.GROUPS.flatMap { g -> items.filter { it.group == g } } else items.filter { it.group == tab }

    // ------------------------------------------------------------------ struttura
    private fun build() {
        theme = Theme.of(this)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(theme.bg) }

        // 0.7.6: X e ingranaggio del modello comune (tasti grandi da 72): X a 40 dal bordo in alto e da destra
        val top = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(40), dp(Ui.BIG_EDGE), dp(Ui.BIG_EDGE), 0) }
        top.addView(Ui.text(this, getString(R.string.app_name), 28f, theme.text, true).apply { setPadding(0, 0, dp(28), 0) })
        tabsRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        top.addView(tabsRow, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        padStatus = Ui.text(this, "", 16f, theme.sub).apply { setPadding(dp(12), 0, dp(18), 0); maxLines = 1; ellipsize = TextUtils.TruncateAt.END; gravity = Gravity.END }
        top.addView(padStatus, LinearLayout.LayoutParams(dp(320), ViewGroup.LayoutParams.WRAP_CONTENT))
        // 0.7.6: ingranaggio (ic_gear del launcher, 40×40) e X (disegno grande di MG4 Clima, 54×40), colore «sub»
        gear = Ui.bigButton(this, theme, R.drawable.ic_gear, 40, 40, getString(R.string.settings_desc)) { startActivity(Intent(this, SettingsActivity::class.java)) }
        top.addView(gear, LinearLayout.LayoutParams(dp(Ui.BIG), dp(Ui.BIG)).apply { marginStart = dp(12) })
        closeX = Ui.bigButton(this, theme, R.drawable.ic_close_big, 54, 40, getString(R.string.close)) { chiudi() }
        top.addView(closeX, LinearLayout.LayoutParams(dp(Ui.BIG), dp(Ui.BIG)).apply { marginStart = dp(Ui.BIG_GAP) })
        root.addView(top, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        content = FrameLayout(this)
        root.addView(content, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        // 0.7.2: stato del motore web aggiornato (avanzamento, pausa, installazione, errore)
        engineLine = Ui.text(this, "", 18f, theme.sub).apply { setPadding(dp(110), 0, dp(60), dp(18)); maxLines = 1; ellipsize = TextUtils.TruncateAt.END; visibility = View.GONE }
        root.addView(engineLine, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        setContentView(root)
        updateEngine()
        items = Arcade.items(this, catalog)
        buildTabs()
        render()
        updatePadStatus()
        closeX.post { verificaTasti() }
    }

    /** 0.7.6: la X chiude MG4 Games e torna all'app di prima, come la X delle altre app MG4. */
    private fun chiudi() {
        Diag.event("home: chiusa con la X")
        moveTaskToBack(true)
        finish()
    }

    /** 0.7.6: riga `verifica.tasti` con misura, posizione, disegno e colore di X e ingranaggio (dopo il disegno). */
    private fun verificaTasti() {
        fun controlla(v: View, nome: String, w: Int, h: Int, res: Int): String? {
            if (v.width != dp(Ui.BIG) || v.height != dp(Ui.BIG)) return "$nome ${v.width}×${v.height} invece di ${dp(Ui.BIG)}"
            val img = v.findViewWithTag<android.widget.ImageView>("icona") ?: return "$nome senza disegno"
            if (img.width != dp(w) || img.height != dp(h)) return "$nome: disegno ${img.width}×${img.height} invece di ${dp(w)}×${dp(h)}"
            val bg = (v.background as? android.graphics.drawable.GradientDrawable)?.color?.defaultColor
            if (!v.isFocused && bg != theme.chip) return "$nome: fondo diverso da «chip»"
            if (img.drawable == null || v.tag != res) return "$nome: disegno sbagliato"
            if (img.colorFilter != android.graphics.PorterDuffColorFilter(theme.sub, android.graphics.PorterDuff.Mode.SRC_ATOP)) return "$nome: colore diverso da «sub»"
            return null
        }
        val loc = IntArray(2); closeX.getLocationOnScreen(loc)
        val schermo = window.decorView.width
        val destra = schermo - (loc[0] + closeX.width)
        val gLoc = IntArray(2); gear.getLocationOnScreen(gLoc)
        val spazio = loc[0] - (gLoc[0] + gear.width)
        val errore = controlla(closeX, "X", 54, 40, R.drawable.ic_close_big) ?: controlla(gear, "ingranaggio", 40, 40, R.drawable.ic_gear)
            ?: if (loc[1] != dp(Ui.BIG_EDGE) || destra != dp(Ui.BIG_EDGE)) "X a ${loc[1]} dall'alto e $destra da destra invece di ${dp(Ui.BIG_EDGE)}"
            else if (spazio != dp(Ui.BIG_GAP)) "spazio tra ingranaggio e X $spazio invece di ${dp(Ui.BIG_GAP)}" else null
        Diag.put("verifica.tasti", if (errore == null) "✓ X e ingranaggio: riquadro ${dp(Ui.BIG)}, angoli ${dp(Ui.BIG_RADIUS)}, fondo chip, disegno sub, X a ${dp(Ui.BIG_EDGE)} dal bordo, spazio ${dp(Ui.BIG_GAP)}" else "✗ $errore")
    }

    private fun buildTabs() {
        if (!::tabsRow.isInitialized) return
        val had = tabViews.values.any { it.isFocused }
        tabsRow.removeAllViews(); tabViews.clear()
        val keys = listOf("all") + Arcade.GROUPS.filter { g -> items.any { it.group == g } } + "emu"
        if (tab !in keys) tab = "all"
        for (k in keys) {
            val label = if (k == "emu") "🕹  " + getString(R.string.nav_emu) else groupName(k)
            val t = Ui.text(this, label, 19f, theme.text, true).apply { setPadding(dp(22), dp(10), dp(22), dp(10)) }
            t.isFocusable = true; t.isClickable = true
            t.setOnFocusChangeListener { v, f -> paintTab(v, f, tab == k); if (f && tab != k) { tab = k; render() } }
            // al tocco la scheda non prende il focus: si cambia sezione col clic (col pad si entra nei giochi)
            t.setOnClickListener { if (t.isInTouchMode) { if (tab != k) { tab = k; render() } } else firstCard()?.requestFocus() }
            tabsRow.addView(t, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(6) })
            tabViews[k] = t
        }
        paintTabs()
        if (had) tabViews[tab]?.requestFocus()
    }

    private fun paintTab(v: View, focused: Boolean, current: Boolean) {
        v.background = Ui.round(if (focused) theme.warmBg else if (current) theme.chip else theme.bg, dp(24).toFloat(), theme.warm, if (focused) dp(3) else 0)
        (v as? TextView)?.setTextColor(if (focused || current) theme.text else theme.sub)
    }

    private fun paintTabs() { for ((k, v) in tabViews) paintTab(v, v.isFocused, tab == k) }

    private fun groupName(g: String) = getString(when (g) {
        "all" -> R.string.grp_all
        "3d" -> R.string.grp_3d; "tavolo" -> R.string.grp_tavolo; "party" -> R.string.grp_party
        "strategia" -> R.string.grp_strategia; "strumenti" -> R.string.grp_strumenti; else -> R.string.grp_arcade
    })

    private fun render() {
        if (!::content.isInitialized) return
        val keep = currentFocus
        content.removeAllViews(); cards.clear(); strip = null; recentiViste = ArrayList(); compatto = false
        paintTabs()
        if (tab == "emu") renderEmu() else renderGames()
        if (keep == null || !keep.isAttachedToWindow) (firstCard() ?: tabViews[tab])?.requestFocus()
    }

    private fun firstCard(): View? {
        if (tab == "emu") return emuFirst
        recentiViste.firstOrNull()?.let { if (it.isAttachedToWindow || it.parent != null) return it }
        val id = focusedByTab[tab]?.takeIf { cards.containsKey(it) } ?: visible().firstOrNull()?.id
        return id?.let { cards[it]?.box }
    }

    // ------------------------------------------------------------------ carosello
    /** 1.0.0: con la fila «Continua a giocare» le icone sono un po' più piccole, così tutto sta nei 720 px. */
    private var compatto = false
    private val small get() = dp(if (compatto) 190 else 230)
    private val big get() = dp(if (compatto) 270 else 330)
    private var recentiViste = ArrayList<View>()

    private fun renderGames() {
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        recentiViste = ArrayList()
        val recenti = if (tab == "all" && Recenti.mostra(this)) Recenti.leggi(this) else emptyList()
        compatto = recenti.isNotEmpty()
        if (compatto) col.addView(recentiRow(recenti))
        val hs = Strip().apply { isHorizontalScrollBarEnabled = false; clipChildren = false; clipToPadding = false; isFocusable = false }
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; clipChildren = false; setPadding(dp(110), 0, dp(900), 0) }
        val list = visible()
        if (focusedId == null || list.none { it.id == focusedId }) focusedId = focusedByTab[tab]?.takeIf { id -> list.any { it.id == id } } ?: list.firstOrNull()?.id
        for (it in list) row.addView(card(it))
        hs.addView(row)
        strip = hs
        col.addView(hs, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, big + dp(40)).apply { topMargin = dp(if (compatto) 8 else 26) })

        val info = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(110), dp(14), dp(60), 0) }
        val texts = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        infoTitle = Ui.text(this, "", 42f, theme.text, true).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END }
        infoMeta = Ui.text(this, "", 18f, theme.sub).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END; setPadding(0, dp(2), 0, 0) }
        infoDesc = Ui.text(this, "", 19f, theme.text).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END; setPadding(0, dp(6), 0, 0) }
        texts.addView(infoTitle); texts.addView(infoMeta); texts.addView(infoDesc)
        info.addView(texts, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        infoAction = Ui.text(this, "", 21f, 0xFFFFFFFF.toInt(), true).apply {
            background = Ui.round(theme.warm, dp(28).toFloat()); setPadding(dp(30), dp(14), dp(30), dp(14))
            // col dito: tocco sul pulsante = A sul gioco selezionato
            setOnClickListener { visible().firstOrNull { it.id == focusedId }?.let { open(it) } }
        }
        info.addView(infoAction, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(40) })
        col.addView(info, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        if (offline) col.addView(Ui.text(this, getString(R.string.arcade_offline), 15f, theme.sub).apply { setPadding(dp(110), dp(10), 0, 0) })
        content.addView(col)
        // trascinare il dito anche sotto la fila (nome e descrizione) passa al gioco vicino
        val swipe = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onDown(e: MotionEvent) = true
            override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
                if (Math.abs(vx) < Math.abs(vy)) return false
                step(if (vx < 0) 1 else -1); return true
            }
        })
        info.setOnTouchListener { _, e -> swipe.onTouchEvent(e) }
        list.firstOrNull { it.id == focusedId }?.let { showInfo(it) }
        // porta subito in vista l'icona ricordata
        ui.post { focusedId?.let { id -> strip?.scrollTo(slotX(id), 0) } }
    }

    private fun card(it: ArcadeItem): View {
        val sel = it.id == focusedId
        val box = FrameLayout(this).apply { clipChildren = false; clipToPadding = false }
        val img = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; background = Ui.round(theme.chip, dp(30).toFloat()) }
        val cover = Arcade.cover(this, it.id)
        if (cover != null) img.setImageBitmap(cover)
        Ui.clip(img, dp(30).toFloat())
        box.addView(img, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        if (cover == null) box.addView(Ui.text(this, it.name.take(1), 80f, theme.sub, true).apply { gravity = Gravity.CENTER },
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        val badge = Ui.text(this, "", 17f, 0xFFFFFFFF.toInt(), true).apply { gravity = Gravity.CENTER; minWidth = dp(38); setPadding(dp(8), dp(4), dp(8), dp(4)) }
        box.addView(badge, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.END).apply { setMargins(0, dp(12), dp(12), 0) })
        // 1.0.0: record del gioco sotto l'icona
        Record.principale(it.id)?.let { r ->
            box.addView(Ui.text(this, "🏆 " + r.testo, 15f, 0xFFFFFFFF.toInt(), true).apply {
                background = Ui.round(0xB3000000.toInt(), dp(14).toFloat()); setPadding(dp(10), dp(3), dp(10), dp(3)); maxLines = 1
            }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.START).apply { setMargins(dp(12), 0, 0, dp(12)) })
        }
        val c = Card(box, img, badge)
        cards[it.id] = c
        paintBadge(it)
        val s = if (sel) big else small
        box.layoutParams = LinearLayout.LayoutParams(s, s).apply { marginEnd = dp(30) }
        img.alpha = if (sel) 1f else 0.72f
        box.isFocusable = true; box.isClickable = true
        box.setOnFocusChangeListener { _, f ->
            if (f) { select(it, true); return@setOnFocusChangeListener }
            ui.post { // uscendo dalla fila (verso le schede) l'icona scelta resta grande, senza bordo
                val stays = focusedId == it.id && cards.values.none { o -> o.box.isFocused }
                grow(c, stays, false)
            }
        }
        // col dito: il primo tocco sceglie l'icona, il secondo la apre (col pad A apre subito)
        box.setOnClickListener { _ -> if (box.isInTouchMode && focusedId != it.id) select(it, false) else open(it) }
        box.setOnLongClickListener { _ -> askRemove(it); true }
        return box
    }

    /** Rende [it] il gioco scelto: icona grande, dettagli sotto, fila che lo porta a sinistra. */
    private fun select(it: ArcadeItem, fromFocus: Boolean, scroll: Boolean = true) {
        val old = focusedId
        focusedId = it.id; focusedByTab[tab] = it.id
        if (old != null && old != it.id) cards[old]?.let { o -> if (!o.box.isFocused) grow(o, false, false) }
        cards[it.id]?.let { c -> grow(c, true, fromFocus) }
        showInfo(it)
        if (scroll) strip?.smoothScrollTo(slotX(it.id), 0)
    }

    /** Gioco precedente/successivo (trascinando il dito sotto la fila). */
    private fun step(d: Int) {
        val list = visible()
        val i = list.indexOfFirst { it.id == focusedId }
        val n = (i + d).coerceIn(0, list.size - 1)
        if (n != i && n >= 0) list.getOrNull(n)?.let { select(it, false) }
    }

    /** Fila che, quando il dito si stacca e lo scorrimento si ferma, si aggancia al gioco più vicino e lo sceglie. */
    private inner class Strip : HorizontalScrollView(this@HomeActivity) {
        private var touching = false
        private var lastX = -1
        private val settle = object : Runnable {
            override fun run() {
                if (touching) return
                if (scrollX != lastX) { lastX = scrollX; postDelayed(this, 80); return }
                val list = visible()
                if (list.isEmpty()) return
                val slot = small + dp(30)
                val i = ((scrollX + slot / 2) / slot).coerceIn(0, list.size - 1)
                val it = list[i]
                if (it.id != focusedId) select(it, false) else if (scrollX != slotX(it.id)) smoothScrollTo(slotX(it.id), 0)
            }
        }
        override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
            when (ev.actionMasked) {
                MotionEvent.ACTION_DOWN -> { touching = true; removeCallbacks(settle) }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { touching = false; lastX = -1; postDelayed(settle, 80) }
            }
            return super.dispatchTouchEvent(ev)
        }
    }

    /** Posizione di scorrimento che mette l'icona a sinistra, calcolata sulle misure finali (non durante l'animazione). */
    private fun slotX(id: String): Int = maxOf(0, visible().indexOfFirst { it.id == id }) * (small + dp(30))

    /** L'icona selezionata cresce e prende il bordo caldo; le altre restano più piccole e un po' spente. */
    private fun grow(c: Card, on: Boolean, ring: Boolean) {
        c.anim?.cancel()
        val lp = c.box.layoutParams
        val from = lp.width; val to = if (on) big else small
        c.box.foreground = if (ring) Ui.round(0, dp(34).toFloat(), theme.warm, dp(5)) else null
        c.img.animate().alpha(if (on) 1f else 0.72f).setDuration(160).start()
        if (from == to) return
        c.anim = ValueAnimator.ofInt(from, to).setDuration(160).apply {
            addUpdateListener { a -> val v = a.animatedValue as Int; lp.width = v; lp.height = v; c.box.layoutParams = lp }
            start()
        }
    }

    /** Verifica nel log: i giochi nuovi della 0.7.0 sono nel catalogo scaricato? */
    private fun checkNewGames(list: List<CatalogEntry>) {
        val want = listOf("sokoban", "reversi", "2048", "mattoncini", "sudoku", "solitario")
        val have = list.map { it.id }.toSet()
        val missing = want.filter { it !in have }
        Diag.put("verifica.giochi.nuovi", if (missing.isEmpty()) "✓ ${want.size}/${want.size} nel catalogo" else "✗ mancano nel catalogo: ${missing.joinToString()}")
        Diag.put("verifica.giochi.due", "✓ con l'etichetta 2 giocatori: " + list.filter { it.twoPlayers }.joinToString { it.id }.ifEmpty { "nessuno (catalogo vecchio)" })
    }

    private fun showInfo(it: ArcadeItem) {
        infoTitle?.text = it.name
        val meta = mutableListOf(groupName(it.group), getString(R.string.arcade_players, it.players))
        if (it.twoPlayers) meta.add(getString(R.string.two_players))
        if (it.author.isNotEmpty()) meta.add(it.author)
        Record.principale(it.id)?.let { r -> meta.add(getString(R.string.rec_short, r.testo)) }
        infoMeta?.text = meta.joinToString("  ·  ")
        infoDesc?.text = it.description
        val pct = pctOf(it.id)
        infoAction?.text = when {
            WebEngine.blocks(this) -> "A  " + getString(R.string.wv_need, WebEngine.SIZE_MB) + "  —  " + getString(R.string.net_download)
            pct != null -> getString(R.string.arcade_downloading, pct)
            Downloader.paused(it.id) -> "A  " + getString(R.string.net_resume) + "  ·  " + getString(R.string.net_paused)
            !it.installed -> "A  " + getString(R.string.arcade_download) + (it.entry?.let { e -> "  ·  " + size(e.size) } ?: "")
            it.update -> "A  " + getString(R.string.arcade_update)
            else -> "A  " + getString(R.string.arcade_play)
        }
    }

    private fun paintBadge(it: ArcadeItem) {
        val c = cards[it.id] ?: return
        val pct = pctOf(it.id)
        c.badge.text = when { pct != null -> "$pct%"; Downloader.paused(it.id) -> "⏸"; !it.installed -> "↓"; it.update -> "↻"; else -> "" }
        c.badge.visibility = if (c.badge.text.isEmpty()) View.GONE else View.VISIBLE
        c.badge.background = Ui.round(if (pct != null || it.update) theme.warm else 0xCC000000.toInt(), dp(19).toFloat())
    }

    private fun size(b: Long) = if (b < 1024 * 1024) "${(b + 1023) / 1024} KB" else String.format("%.1f MB", b / 1048576.0)

    private fun open(it: ArcadeItem) {
        if (Downloader.busy(it.id)) return
        // motore web vecchio (66): i giochi web non partono, si scarica prima il motore aggiornato (gli emulatori vanno)
        if (WebEngine.blocks(this)) {
            Diag.event("gioco ${it.id}: serve il motore web aggiornato")
            WebEngine.request(this, it.id.takeIf { _ -> it.installed && !it.update })
            return
        }
        val e = it.entry
        // 1.0.0: in officina niente aggiornamenti: si apre la versione già installata
        val rimanda = it.installed && it.update && Officina.attiva(this)
        if (rimanda) Diag.event("gioco ${it.id}: aggiornamento rimandato (officina accesa), apro la versione installata")
        if ((!it.installed || it.update) && e != null && !rimanda) { download(it, e); return }
        if (!it.installed) return
        Diag.event("apre il gioco ${it.id}")
        startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_ID, it.id))
    }

    private fun download(it: ArcadeItem, e: CatalogEntry) {
        // in Wi-Fi parte subito; con la connessione dati prima chiede (Downloader)
        Downloader.request(this, e, "gioco ${e.id}") { r ->
            if (isFinishing) return@request
            if (r != null) AlertDialog.Builder(this).setMessage(Net.friendly(r)).setPositiveButton(android.R.string.ok, null).show()
            reloadItems()
            if (r == null && Volante.schermata === this) startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_ID, it.id))
        }
        progress(it)
    }

    private fun progress(it: ArcadeItem) { paintBadge(it); if (focusedId == it.id) showInfo(it) }

    private fun askRemove(it: ArcadeItem) {
        if (!it.installed || it.bundled) return
        AlertDialog.Builder(this).setMessage(getString(R.string.arcade_remove_q, it.name))
            .setPositiveButton(R.string.arcade_remove) { _, _ -> Installer.uninstall(this, it.id); Diag.event("rimosso ${it.id}"); reloadItems() }
            .setNegativeButton(android.R.string.cancel, null).show()
    }

    // ------------------------------------------------------------------ 1.0.0: continua a giocare
    private fun recentiRow(lista: List<Recenti.Voce>): View {
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(110), dp(14), dp(40), 0) }
        row.addView(Ui.text(this, getString(R.string.rc_title), 17f, theme.sub, true).apply { setPadding(0, 0, dp(18), 0) })
        for (v in lista) {
            val manca = if (v.rom) !java.io.File(v.id).let { f -> f.isFile && RomScanner.isAllowed(f) } else GameLibrary.find(this, v.id) == null
            val chip = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(8), dp(8), dp(16), dp(8)) }
            val img = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; background = Ui.round(theme.chip, dp(12).toFloat()) }
            val bmp = if (v.rom) Emulators.SYSTEMS.firstOrNull { it.id == v.sistema }?.let { Arcade.emuIcon(this, it.icon) } else Arcade.cover(this, v.id)
            if (bmp != null) img.setImageBitmap(bmp)
            Ui.clip(img, dp(12).toFloat())
            chip.addView(img, LinearLayout.LayoutParams(dp(56), dp(56)))
            val testi = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(12), 0, 0, 0) }
            testi.addView(Ui.text(this, v.nome, 17f, theme.text, true).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END; maxWidth = dp(190) })
            val sub = if (manca) getString(R.string.rc_missing) else if (v.rom) Emulators.SYSTEMS.firstOrNull { it.id == v.sistema }?.name ?: "" else (Record.principale(v.id)?.let { getString(R.string.rec_short, it.testo) } ?: "")
            if (sub.isNotEmpty()) testi.addView(Ui.text(this, sub, 14f, theme.sub).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END; maxWidth = dp(190) })
            chip.addView(testi)
            chip.alpha = if (manca) 0.45f else 1f
            Ui.focusable(chip, chip, theme, dp(18).toFloat(), theme.panel)
            chip.setOnClickListener { apriRecente(v, manca) }
            row.addView(chip, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(12) })
            recentiViste.add(chip)
        }
        Diag.put("verifica.recenti", "✓ fila Continua a giocare con ${lista.size} voci (al massimo ${Recenti.MAX}), prima col pad")
        return row
    }

    private fun apriRecente(v: Recenti.Voce, manca: Boolean) {
        if (manca) { android.widget.Toast.makeText(this, R.string.rc_missing_long, android.widget.Toast.LENGTH_SHORT).show(); return }
        if (v.rom) { startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_ROM, v.id)); return }
        items.firstOrNull { it.id == v.id }?.let { open(it) }
    }

    // ------------------------------------------------------------------ emulatori
    private var emuFirst: View? = null

    private fun renderEmu() {
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(110), dp(20), dp(110), dp(20)) }
        col.addView(Ui.text(this, getString(R.string.emu_sub), 18f, theme.sub).apply { setPadding(0, 0, 0, dp(24)) })
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; clipChildren = false }
        val roms = try { RomScanner.scan() } catch (e: Exception) { emptyList() }
        emuFirst = null
        for (sys in Emulators.SYSTEMS) {
            val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; setPadding(dp(18), dp(18), dp(18), dp(18)) }
            val img = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; setImageBitmap(Arcade.emuIcon(this@HomeActivity, sys.icon)) }
            Ui.clip(img, dp(30).toFloat())
            box.addView(img, LinearLayout.LayoutParams(dp(220), dp(220)))
            box.addView(Ui.text(this, sys.name, 22f, theme.text, true).apply { gravity = Gravity.CENTER; setPadding(0, dp(14), 0, dp(4)) })
            val n = roms.count { sys.exts.contains(it.file.extension.lowercase()) }
            val state = Emulators.state(this, sys, catalog)
            val sub = when (state) {
                Emulators.State.READY -> if (n > 0) getString(R.string.emu_roms, n) else getString(R.string.emu_none)
                Emulators.State.DOWNLOAD -> getString(R.string.emu_download)
                Emulators.State.SOON -> getString(R.string.emu_soon)
            }
            box.addView(Ui.text(this, if (sys.twoPlayers) sub + "  ·  " + getString(R.string.two_players) else sub, 16f, theme.sub).apply { gravity = Gravity.CENTER })
            Ui.focusable(box, box, theme, dp(30).toFloat(), theme.panel)
            box.setOnClickListener { openEmu(sys, state) }
            if (emuFirst == null) emuFirst = box
            row.addView(box, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(22) })
        }
        col.addView(row)
        col.addView(Ui.text(this, getString(R.string.emu_hint), 16f, theme.sub).apply { setPadding(0, dp(22), 0, 0) })
        content.addView(col)
    }

    private fun openEmu(sys: Emulators.Sys, state: Emulators.State) {
        when (state) {
            Emulators.State.READY -> startActivity(Intent(this, RetroActivity::class.java).putExtra(RetroActivity.EXTRA_SYSTEM, sys.id))
            Emulators.State.DOWNLOAD -> catalog.firstOrNull { it.id == sys.packageId }?.let { e ->
                Downloader.request(this, e, "emulatore ${sys.id}") { r ->
                    if (isFinishing) return@request
                    if (r != null) AlertDialog.Builder(this).setMessage(Net.friendly(r)).setPositiveButton(android.R.string.ok, null).show()
                    render()
                }
            }
            Emulators.State.SOON -> {}
        }
    }

    // ------------------------------------------------------------------ tasti
    /** Su dalla fila torna alla scheda in uso; giù dalle schede entra nella fila. */
    override fun navFallback(cur: View, next: View?, dir: Int): Boolean {
        val inContent = isInside(cur, content)
        // 1.0.0: fila «Continua a giocare» tra le schede e il carosello
        val inRecenti = cur in recentiViste
        if (recentiViste.isNotEmpty()) {
            if (dir == View.FOCUS_DOWN && inRecenti) { val id = focusedByTab[tab]?.takeIf { cards.containsKey(it) } ?: visible().firstOrNull()?.id; id?.let { cards[it]?.box?.requestFocus() }; return true }
            if (dir == View.FOCUS_UP && inRecenti) { tabViews[tab]?.requestFocus(); return true }
            if (dir == View.FOCUS_UP && inContent && cards.values.any { it.box === cur }) { recentiViste.first().requestFocus(); return true }
        }
        if (dir == View.FOCUS_UP && inContent && (next == null || !isInside(next, content))) { tabViews[tab]?.requestFocus(); return true }
        if (dir == View.FOCUS_DOWN && !inContent && (cur in tabViews.values || cur === gear || cur === closeX)) { firstCard()?.requestFocus(); return true }
        return false
    }

    private fun isInside(v: View, parent: View): Boolean { var p: android.view.ViewParent? = v.parent; while (p != null) { if (p === parent) return true; p = p.parent }; return false }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN && (event.keyCode == KeyEvent.KEYCODE_DPAD_UP || event.keyCode == KeyEvent.KEYCODE_DPAD_DOWN)) {
            val c = currentFocus
            val dir = if (event.keyCode == KeyEvent.KEYCODE_DPAD_UP) View.FOCUS_UP else View.FOCUS_DOWN
            if (c != null && navFallback(c, c.focusSearch(dir), dir)) return true
        }
        return super.dispatchKeyEvent(event)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_X -> { items.firstOrNull { it.id == focusedId && cards[it.id]?.box?.isFocused == true }?.let { askRemove(it) }; return true }
            KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BACK -> {
                val c = currentFocus
                if (c != null && isInside(c, content)) { tabViews[tab]?.requestFocus(); return true }
                finish(); return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun padEvent(what: String, id: Int) {
        val d = android.view.InputDevice.getDevice(id) ?: return
        if (PadManager.isPadDevice(d)) Diag.event("pad $what: ${PadLog.family(d.name)} (vendor ${d.vendorId}, product ${d.productId})")
    }

    private fun updatePadStatus() {
        val names = PadManager.connectedPadNames()
        Players.padsChanged()
        padStatus.text = if (names.isEmpty()) getString(R.string.pad_none) else "🎮  " + names.joinToString(", ")
    }

    override fun onInputDeviceAdded(deviceId: Int) { padEvent("collegato", deviceId); updatePadStatus() }
    override fun onInputDeviceRemoved(deviceId: Int) { Diag.event("pad scollegato (id $deviceId)"); updatePadStatus() }
    override fun onInputDeviceChanged(deviceId: Int) = updatePadStatus()
}

object AppInfo {
    fun versionName(c: android.content.Context): String =
        try { c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: "" } catch (e: Exception) { "" }

    @Suppress("DEPRECATION")
    fun versionCode(c: android.content.Context): Int =
        try { c.packageManager.getPackageInfo(c.packageName, 0).versionCode } catch (e: Exception) { 0 }
}
