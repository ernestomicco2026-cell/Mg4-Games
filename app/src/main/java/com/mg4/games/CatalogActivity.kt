// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Typeface
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.TextView

/**
 * "Scarica giochi": legge il catalogo online e installa/aggiorna i giochi.
 * A = installa, aggiorna o gioca · Y = rimuovi · X = ricarica · B = indietro.
 */
class CatalogActivity : Activity(), Tema.Ridisegna {
    /** 1.0.0: cambio di tema dal launcher: si ridisegna sul posto. */
    override fun ridisegna() { build() }


    private val ui = Handler(Looper.getMainLooper())
    private var entries: List<CatalogEntry> = emptyList()
    private var loading = true
    private var busyId: String? = null
    private var busyPct = 0
    private var message = ""
    private val tiles = mutableListOf<Pair<View, CatalogEntry>>()
    private var focusId: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        build()
        load()
    }

    override fun onResume() {
        super.onResume()
        if (!loading) build()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        build()
    }

    private fun dp(v: Int) = Tiles.dp(this, v)

    private fun load() {
        loading = true
        message = getString(R.string.cat_loading)
        build()
        Thread({
            val reg = Registration.ensure(this)
            val result = try {
                Result.success(Installer.parseCatalog(Net.getText(this, "catalog.json")))
            } catch (e: Exception) {
                Result.failure(e)
            }
            ui.post {
                loading = false
                result.onSuccess {
                    Diag.put("catalogo", "${it.size} giochi")
                    Diag.event("catalogo letto: ${it.size} giochi")
                    entries = it
                    message = if (it.isEmpty()) getString(R.string.cat_empty) else getString(R.string.cat_count, it.size)
                }
                result.onFailure {
                    Diag.error("catalogo", "${it.javaClass.simpleName}: ${it.message}")
                    entries = emptyList()
                    message = getString(R.string.cat_error, Net.friendly(it)) +
                        if (!Registration.ok) getString(R.string.cat_reg, reg) else ""
                }
                if (!isFinishing) build()
            }
        }, "mg4-catalogo").start()
    }

    private fun status(e: CatalogEntry): String {
        if (busyId == e.id) return getString(R.string.cat_pct, busyPct)
        val inst = Installer.installedVersion(this, e.id)
        return when {
            inst == null -> getString(R.string.cat_install, sizeLabel(e.size))
            inst != e.version -> getString(R.string.cat_update, e.version)
            else -> getString(R.string.cat_installed)
        }
    }

    private fun sizeLabel(b: Long) = if (b < 1024 * 1024) "${(b + 1023) / 1024} KB" else String.format("%.1f MB", b / 1048576.0)

    private fun build() {
        val theme = Theme.of(this)
        focusId = tiles.firstOrNull { it.first.isFocused }?.second?.id ?: focusId
        tiles.clear()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(32), dp(48), dp(24))
        }
        root.addView(TextView(this).apply {
            text = getString(R.string.cat_title)
            setTextColor(theme.text)
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
        })

        val scroll = HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(16), dp(8), dp(16))
        }
        scroll.addView(row)
        root.addView(scroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        entries.forEachIndexed { i, e ->
            val lines = listOf(status(e), e.description, "${e.author}  ·  ${e.license}")
            val tile = Tiles.make(this, theme, e.name, lines) { onPick(e) }
            tile.setOnLongClickListener { askRemove(e); true } // col tocco: tieni premuto per rimuovere
            val lp = LinearLayout.LayoutParams(dp(380), dp(280))
            if (i > 0) lp.marginStart = dp(24)
            row.addView(tile, lp)
            tiles.add(tile to e)
        }

        val footer = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        footer.addView(TextView(this).apply {
            text = message
            setTextColor(theme.textDim)
            textSize = 16f
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        footer.addView(TextView(this).apply {
            text = getString(R.string.cat_hint, Net.autoId(this@CatalogActivity).takeLast(6))
            setTextColor(theme.textDim)
            textSize = 16f
        })
        root.addView(footer)
        setContentView(root)

        val target = tiles.firstOrNull { it.second.id == focusId } ?: tiles.firstOrNull()
        target?.first?.requestFocus()
    }

    private fun onPick(e: CatalogEntry) {
        if (busyId != null) return
        val inst = Installer.installedVersion(this, e.id)
        if (inst == e.version) {
            startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_ID, e.id))
            return
        }
        if (Downloader.busy(e.id)) return
        focusId = e.id
        // in Wi-Fi parte subito; con la connessione dati prima chiede (Downloader)
        Downloader.request(this, e, "gioco ${e.id}") { err ->
            busyId = null
            message = if (err == null) getString(R.string.cat_done, e.name) else getString(R.string.cat_failed, Net.friendly(err))
            if (!isFinishing) build()
        }
        if (Downloader.busy(e.id)) { busyId = e.id; busyPct = 0; message = getString(R.string.cat_downloading, e.name); build() }
    }

    private val dlListener: (String) -> Unit = { id ->
        val j = Downloader.job(id)
        if (j != null && j.running) { busyId = id; if (j.pct != busyPct) { busyPct = j.pct; refreshStatus() } }
        else if (j != null && j.paused) { busyId = null; message = getString(R.string.net_paused); build() }
    }

    override fun onStart() { super.onStart(); Downloader.addListener(dlListener) }
    override fun onStop() { Downloader.removeListener(dlListener); super.onStop() }

    /** Aggiorna solo la percentuale, senza ricostruire tutto a ogni passo. */
    private var lastRefresh = 0L
    private fun refreshStatus() {
        val now = System.currentTimeMillis()
        if (now - lastRefresh < 250) return
        lastRefresh = now
        build()
    }

    private fun focused(): CatalogEntry? = tiles.firstOrNull { it.first.isFocused }?.second

    private fun askRemove(e: CatalogEntry) {
        if (busyId != null || Installer.installedVersion(this, e.id) == null) return
        Immersive.show(AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle(getString(R.string.cat_remove_q, e.name))
            .setMessage(getString(R.string.cat_remove_msg))
            .setPositiveButton(getString(R.string.cat_remove)) { _, _ ->
                Installer.uninstall(this, e.id)
                message = getString(R.string.cat_removed, e.name)
                build()
            }
            .setNegativeButton(getString(R.string.cancel), null))
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B -> { finish(); return true }
            KeyEvent.KEYCODE_BUTTON_X -> { if (busyId == null) load(); return true }
            KeyEvent.KEYCODE_BUTTON_Y -> { focused()?.let { askRemove(it) }; return true }
        }
        return super.onKeyDown(keyCode, event)
    }
}
