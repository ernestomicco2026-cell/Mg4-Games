// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.text.TextUtils
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.util.Locale

/**
 * Impostazioni sul modello del MG4 Launcher: a sinistra le sezioni (nome e una riga di spiegazione) con la versione
 * in fondo, a destra i riquadri con gli interruttori a destra e le scelte come pulsanti affiancati.
 * Si mostra solo quello che sull'auto funziona davvero; ogni voce compare una volta sola.
 * A sul pulsante selezionato · B torna alle sezioni, poi esce.
 */
class SettingsActivity : Activity() {

    private lateinit var theme: Theme
    private val ui = Handler(Looper.getMainLooper())
    private var section = 0
    private lateinit var content: FrameLayout
    private val navItems = ArrayList<View>()

    private val sections = listOf(
        R.string.nav_games to R.string.set_games_sub,
        R.string.set_pad to R.string.set_pad_sub,
        R.string.set_retro to R.string.set_retro_sub,
        R.string.set_look to R.string.set_look_sub,
        R.string.set_system to R.string.set_system_sub,
    )

    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); build() }
    override fun onResume() { super.onResume(); if (::content.isInitialized) render() }
    override fun onConfigurationChanged(newConfig: Configuration) { super.onConfigurationChanged(newConfig); build() }

    private fun dp(v: Int) = Ui.dp(this, v)

    // ------------------------------------------------------------------ struttura
    private fun build() {
        theme = Theme.of(this)
        navItems.clear()
        val root = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setBackgroundColor(theme.bg) }
        val side = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(22), dp(26), dp(22), dp(20))
            setBackgroundColor(theme.panel)
        }
        side.addView(Ui.text(this, getString(R.string.nav_settings), 28f, theme.text, true).apply { setPadding(dp(4), 0, 0, dp(22)) })
        sections.forEachIndexed { i, (t, s) -> navItems.add(navItem(side, i, getString(t), getString(s))) }
        side.addView(View(this), LinearLayout.LayoutParams(1, 0, 1f))
        side.addView(Ui.text(this, "MG4 Games v" + AppInfo.versionName(this), 13f, theme.sub).apply { setPadding(dp(4), 0, 0, 0) })
        root.addView(side, LinearLayout.LayoutParams(dp(330), ViewGroup.LayoutParams.MATCH_PARENT))
        content = FrameLayout(this)
        root.addView(content, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1f))
        setContentView(root)
        render()
        navItems[section].requestFocus()
    }

    private fun navItem(parent: LinearLayout, index: Int, title: String, sub: String): View {
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(12), dp(18), dp(12)) }
        box.addView(Ui.text(this, title, 20f, theme.text, true))
        box.addView(Ui.text(this, sub, 14f, theme.sub).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END })
        parent.addView(box, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(8) })
        box.isFocusable = true; box.isClickable = true
        box.setOnFocusChangeListener { _, f -> if (f && section != index) { section = index; render() } else paintNav() }
        // col dito apre la sezione; col pad (A) entra nella sezione già aperta
        box.setOnClickListener { if (box.isInTouchMode) { if (section != index) { section = index; render() } } else content.findViewWithTag<View>("primo")?.requestFocus() }
        return box
    }

    private fun paintNav() {
        navItems.forEachIndexed { i, v ->
            val f = v.isFocused
            v.background = Ui.round(if (f) theme.warmBg else if (i == section) theme.chip else theme.panel, dp(14).toFloat(), theme.warm, if (f) dp(3) else 0)
        }
    }

    private fun render() {
        content.removeAllViews()
        paintNav()
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(30), dp(26), dp(30), dp(30)) }
        // 0.7.4: titolo a sinistra e X del modello MG4 a destra, centrati in verticale (come il launcher)
        val head = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL; setPadding(0, 0, 0, dp(16)) }
        head.addView(Ui.text(this, getString(sections[section].first), 30f, theme.text, true).apply { setPadding(dp(4), 0, 0, 0) },
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        head.addView(Ui.iconButton(this, theme, R.drawable.ic_close, getString(R.string.close)) { finish() },
            LinearLayout.LayoutParams(dp(64), dp(64)).apply { marginStart = dp(12) })
        col.addView(head)
        when (section) {
            0 -> games(col)
            1 -> pads(col)
            2 -> retro(col)
            3 -> look(col)
            else -> system(col)
        }
        content.addView(ScrollView(this).apply { isVerticalScrollBarEnabled = false; addView(col) })
    }

    // ------------------------------------------------------------------ mattoncini
    private var firstTagged = false

    private fun box(col: LinearLayout, title: String? = null): LinearLayout {
        if (title != null) col.addView(Ui.text(this, title, 16f, theme.sub, true).apply { setPadding(dp(6), dp(10), 0, dp(8)) })
        val b = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; background = Ui.round(theme.panel, dp(20).toFloat()); setPadding(dp(8), dp(6), dp(8), dp(6)) }
        col.addView(b, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(16) })
        return b
    }

    private fun tagFirst(v: View) { if (!firstTagged) { v.tag = "primo"; firstTagged = true } }

    private fun rowBase(parent: LinearLayout, title: String, sub: String?, titleColor: Int = theme.text): LinearLayout {
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(dp(18), dp(14), dp(14), dp(14)) }
        val txt = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        txt.addView(Ui.text(this, title, 19f, titleColor, true))
        if (!sub.isNullOrEmpty()) txt.addView(Ui.text(this, sub, 15f, theme.sub).apply { setPadding(0, dp(2), 0, 0) })
        row.addView(txt, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        parent.addView(row, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        return row
    }

    private fun focusRow(v: View, onClick: (() -> Unit)?) {
        v.isFocusable = true; v.isClickable = true
        fun paint(f: Boolean) { v.background = if (f) Ui.round(theme.warmBg, dp(14).toFloat(), theme.warm, dp(3)) else null }
        paint(false)
        v.setOnFocusChangeListener { _, f -> paint(f) }
        v.setOnClickListener { onClick?.invoke() }
        tagFirst(v)
    }

    /** Riga con interruttore a destra: A su tutta la riga lo cambia. */
    private fun switchRow(parent: LinearLayout, title: String, sub: String?, on: Boolean, toggle: () -> Unit) {
        val row = rowBase(parent, title, sub)
        val track = FrameLayout(this).apply { background = Ui.round(if (on) theme.warm else theme.track, dp(17).toFloat()) }
        val knob = View(this).apply { background = Ui.round(0xFFFFFFFF.toInt(), dp(13).toFloat()) }
        track.addView(knob, FrameLayout.LayoutParams(dp(26), dp(26), Gravity.CENTER_VERTICAL or (if (on) Gravity.END else Gravity.START)).apply { setMargins(dp(4), 0, dp(4), 0) })
        row.addView(track, LinearLayout.LayoutParams(dp(62), dp(34)).apply { marginStart = dp(16) })
        focusRow(row) { toggle(); render(); restoreFocus(title) }
        row.contentDescription = title
    }

    /** Riga con pulsanti affiancati a destra (ognuno si seleziona da solo). */
    private fun buttonsRow(parent: LinearLayout, title: String, sub: String?, buttons: List<Pair<String, () -> Unit>>, danger: Boolean = false) {
        val row = rowBase(parent, title, sub, if (danger) Ask.DANGER else theme.text)
        for ((label, act) in buttons) {
            val b = TextView(this).apply {
                text = label; textSize = 17f; gravity = Gravity.CENTER
                typeface = android.graphics.Typeface.DEFAULT_BOLD
                setPadding(dp(22), dp(10), dp(22), dp(10)); minWidth = dp(120)
                isFocusable = true; isClickable = true
            }
            fun paint(f: Boolean) {
                b.setTextColor(if (f || danger) 0xFFFFFFFF.toInt() else theme.text)
                b.background = if (danger) Ui.round(Ask.DANGER, dp(22).toFloat(), theme.text, if (f) dp(3) else 0)
                    else Ui.round(if (f) theme.warm else theme.chip, dp(22).toFloat())
            }
            paint(false)
            b.setOnFocusChangeListener { _, f -> paint(f) }
            b.setOnClickListener { act() }
            tagFirst(b)
            row.addView(b, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(12) })
        }
    }

    /** Riga di sola lettura; selezionabile così il pad fa scorrere anche gli elenchi lunghi. */
    private fun infoRow(parent: LinearLayout, title: String, sub: String?) { focusRow(rowBase(parent, title, sub), null) }

    private fun restoreFocus(desc: String) {
        ui.post {
            val list = ArrayList<View>(); content.findViewsWithText(list, desc, View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION)
            list.firstOrNull()?.requestFocus()
        }
    }

    // ------------------------------------------------------------------ sezioni
    private fun games(col: LinearLayout) {
        firstTagged = false
        val all = GameLibrary.list(this).filter { !it.id.startsWith("emu-") }
        val dl = all.filter { it.downloaded }
        val b = box(col, getString(R.string.set_downloaded))
        if (dl.isEmpty()) infoRow(b, getString(R.string.set_downloaded_none), null)
        for (g in dl) buttonsRow(b, g.name, getString(R.string.set_version, g.version), listOf(getString(R.string.arcade_remove) to { askRemove(g.id, g.name) }))
        val c = box(col, getString(R.string.info_credits))
        for (g in all) infoRow(c, g.name, listOf(g.author, g.license).filter { it.isNotBlank() }.joinToString(" · ") + if (g.source.isNotBlank()) "\n" + g.source else "")
    }

    private fun askRemove(id: String, name: String) {
        AlertDialog.Builder(this).setMessage(getString(R.string.arcade_remove_q, name))
            .setPositiveButton(R.string.arcade_remove) { _, _ -> Installer.uninstall(this, id); Diag.event("rimosso $id"); render(); content.findViewWithTag<View>("primo")?.requestFocus() ?: navItems[section].requestFocus() }
            .setNegativeButton(android.R.string.cancel, null).show()
    }

    private fun pads(col: LinearLayout) {
        firstTagged = false
        val names = PadManager.connectedPadNames()
        val b = box(col)
        infoRow(b, getString(R.string.set_pads_now), names.joinToString(", ").ifEmpty { getString(R.string.none_connected) })
        buttonsRow(b, getString(R.string.info_btn_bt), getString(R.string.info_btn_bt_sub), listOf(getString(R.string.set_open) to { startActivity(Intent(this, BtPadActivity::class.java)) }))
        buttonsRow(b, getString(R.string.pl_title), getString(R.string.pl_set_sub), listOf(getString(R.string.set_open) to { startActivity(Intent(this, PlayersActivity::class.java)) }))
        val w = box(col)
        val self = WheelKeyService.canSelfEnable(this)
        val wheelState = getString(when {
            WheelKeys.serviceConnected -> R.string.wheel_active
            WheelKeyService.isEnabled(this) -> R.string.wheel_enabled
            else -> R.string.wheel_off
        })
        if (self) {
            switchRow(w, getString(R.string.info_btn_wheel), getString(R.string.info_btn_wheel_sub) + " · " + wheelState, WheelKeyService.isEnabled(this)) {
                WheelKeyService.setEnabled(this, !WheelKeyService.isEnabled(this))
                ui.postDelayed({ if (section == 1) render() }, 1500)
            }
        } else {
            buttonsRow(w, getString(R.string.info_btn_wheel), getString(R.string.set_wheel_manual) + " · " + wheelState, listOf(getString(R.string.set_open) to {
                try { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) } catch (e: Exception) { Diag.error("volante", "impostazioni accessibilità non disponibili") }
            }))
        }
        buttonsRow(w, getString(R.string.info_btn_keytest), getString(R.string.info_btn_keytest_sub), listOf(getString(R.string.set_open) to { startActivity(Intent(this, KeyTestActivity::class.java)) }))
    }

    private fun retro(col: LinearLayout) {
        firstTagged = false
        val catalog = Arcade.cachedCatalog(this)
        val lib = GameLibrary.list(this).associateBy { it.id }
        val b = box(col)
        infoRow(b, getString(R.string.set_rom_where), getString(R.string.set_rom_where_sub))
        val c = box(col, getString(R.string.nav_emu))
        for (s in Emulators.SYSTEMS) {
            val pkg = s.packageId
            when {
                pkg == null -> infoRow(c, s.name, getString(R.string.set_emu_inside) + " · " + builtInCredit(s.id))
                lib[pkg]?.downloaded == true -> {
                    val g = lib.getValue(pkg)
                    val credit = listOf(g.author, g.license).filter { it.isNotBlank() }.joinToString(" · ") + if (g.source.isNotBlank()) "\n" + g.source else ""
                    buttonsRow(c, s.name, getString(R.string.set_emu_pkg, g.version) + "\n" + credit, listOf(getString(R.string.arcade_remove) to { askRemove(pkg, s.name) }))
                }
                else -> infoRow(c, s.name, getString(if (catalog.any { it.id == pkg }) R.string.emu_download else R.string.emu_soon))
            }
        }
        infoRow(box(col), getString(R.string.emu_hint), null)
    }

    private fun builtInCredit(id: String) = when (id) {
        "nes" -> "JSNES · Ben Firshman · Apache-2.0\ngithub.com/bfirsh/jsnes"
        "gb" -> "GameBoy-Online · Grant Galitz · MIT\ngithub.com/taisel/GameBoy-Online"
        else -> ""
    }

    private fun look(col: LinearLayout) {
        firstTagged = false
        val b = box(col)
        infoRow(b, getString(R.string.set_theme), getString(if (theme.night) R.string.set_theme_night else R.string.set_theme_day))
        val loc = Locale.getDefault()
        val langName = loc.getDisplayName(loc).replaceFirstChar { it.titlecase(loc) }
        val langIntent = Intent(Settings.ACTION_LOCALE_SETTINGS)
        if (langIntent.resolveActivity(packageManager) != null) {
            buttonsRow(b, getString(R.string.set_lang), getString(R.string.set_lang_sub, langName), listOf(getString(R.string.set_change) to {
                try { startActivity(langIntent) } catch (e: Exception) { Diag.error("lingua", "impostazioni lingua non disponibili") }
            }))
        } else infoRow(b, getString(R.string.set_lang), getString(R.string.set_lang_sub, langName))
    }

    private fun system(col: LinearLayout) {
        firstTagged = false
        // 0.7.1: in Wi-Fi si scarica da solo, con la connessione dati dell'auto si chiede prima
        val n = box(col, getString(R.string.set_updates))
        switchRow(n, getString(R.string.set_net), getString(R.string.set_net_sub, Rete.label()), Rete.askOnData(this)) { Rete.setAskOnData(this, !Rete.askOnData(this)) }
        val logOk = LogUploader.configured() && LogUploader.notACar() == null
        if (logOk) {
            val l = box(col)
            val state = if (!LogUploader.enabled(this)) getString(R.string.log_state_off)
                else if (LogUploader.status.isNotEmpty()) getString(R.string.log_state_on, LogUploader.status) else getString(R.string.log_state_first)
            switchRow(l, getString(R.string.info_btn_log), state, LogUploader.enabled(this)) { LogUploader.setEnabled(this, !LogUploader.enabled(this)) }
            if (LogUploader.enabled(this)) buttonsRow(l, getString(R.string.info_btn_send), getString(R.string.info_btn_send_sub), listOf(getString(R.string.info_btn_send) to {
                LogUploader.sendNow("richiesto dall'utente")
                Diag.event("invio log richiesto dall'utente")
                ui.postDelayed({ if (section == 4) render() }, 4000)
            }))
        }
        val a = box(col, getString(R.string.set_about))
        infoRow(a, getString(R.string.info_version, AppInfo.versionName(this)), getString(R.string.info_webview, Diag.webViewVersion(this)))
        if (logOk) infoRow(a, getString(R.string.info_code, LogUploader.installId(this)), getString(R.string.info_privacy))
        infoRow(a, getString(R.string.info_reg, Registration.lastResult), getString(R.string.info_parked))
        // 0.7.6: licenza GPL-3.0 o successive (regola comune delle app MG4), sopra Disinstalla
        val lic = box(col)
        buttonsRow(lic, getString(R.string.lic_title), getString(R.string.lic_sub), listOf(getString(R.string.lic_open) to { LicenzaActivity.apri(this) }))
        val u = box(col)
        buttonsRow(u, getString(R.string.set_uninstall), getString(R.string.set_uninstall_sub), listOf(getString(R.string.set_uninstall_btn) to { askUninstall() }), danger = true)
        Diag.put("verifica.disinstalla.pulsante", if (col.getChildAt(col.childCount - 1) === u) "✓ in fondo a Sistema, rosso E5484D, con domanda" else "✗ non è in fondo a Sistema")
    }

    /** Disinstalla: prima chiede, poi rimette tutto com'era (Uninstall), poi toglie l'app. */
    private fun askUninstall() {
        Diag.event("disinstalla: domanda aperta")
        Ask.show(this, getString(R.string.un_title), getString(R.string.un_msg),
            Ask.Choice(getString(R.string.cancel)) { Diag.event("disinstalla: annullato"); render(); restoreFocus(getString(R.string.set_uninstall)) },
            Ask.Choice(getString(R.string.set_uninstall_btn), danger = true) {
                content.removeAllViews()
                content.addView(Ui.text(this, getString(R.string.un_working), 24f, theme.text, true).apply { gravity = Gravity.CENTER },
                    FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
                Uninstall.run(this) { ok ->
                    if (ok) return@run
                    // la disinstallazione diretta non è riuscita: si apre quella di Android (chiede di nuovo)
                    try { startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName"))) } catch (e: Exception) { Diag.error("disinstalla", e.javaClass.simpleName) }
                    render()
                }
            })
    }

    // ------------------------------------------------------------------ tasti
    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BACK -> {
                if (content.findFocus() != null) { navItems[section].requestFocus(); return true }
                finish(); return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }
}
