package com.mg4.games

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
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
class CatalogActivity : Activity() {

    private val ui = Handler(Looper.getMainLooper())
    private var entries: List<CatalogEntry> = emptyList()
    private var loading = true
    private var busyId: String? = null
    private var busyPct = 0
    private var message = "Carico il catalogo…"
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
        message = "Carico il catalogo…"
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
                    message = if (it.isEmpty()) "Il catalogo è vuoto per ora" else "${it.size} giochi disponibili"
                }
                result.onFailure {
                    Diag.error("catalogo", "${it.javaClass.simpleName}: ${it.message}")
                    entries = emptyList()
                    message = "Catalogo non disponibile: " + Net.friendly(it) +
                        if (reg != "ok") "  ·  registrazione: $reg" else ""
                }
                if (!isFinishing) build()
            }
        }, "mg4-catalogo").start()
    }

    private fun status(e: CatalogEntry): String {
        if (busyId == e.id) return "Scarico… $busyPct%"
        val inst = Installer.installedVersion(this, e.id)
        return when {
            inst == null -> "Installa  ·  ${sizeLabel(e.size)}"
            inst != e.version -> "Aggiorna a ${e.version}"
            else -> "Installato  ·  A gioca  ·  Y rimuovi"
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
            text = "Scarica giochi"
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
            val color = try { if (e.color.startsWith("#")) Color.parseColor(e.color) else theme.accent } catch (x: Exception) { theme.accent }
            val lines = listOf(status(e), e.description, "${e.author}  ·  ${e.license}")
            val tile = Tiles.make(this, theme, e.name, lines, accent = color) { onPick(e) }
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
            text = "X ricarica  ·  B indietro  ·  auto …" + Net.autoId(this@CatalogActivity).takeLast(6)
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
        busyId = e.id
        busyPct = 0
        focusId = e.id
        message = "Scarico ${e.name}…"
        build()
        Thread({
            val err = try {
                Installer.install(this, e) { pct ->
                    if (pct != busyPct) { busyPct = pct; ui.post { if (!isFinishing) refreshStatus() } }
                }
                null
            } catch (x: Exception) {
                x
            }
            ui.post {
                busyId = null
                if (err == null) Diag.event("installato ${e.id} ${e.version}")
                else Diag.error("installa ${e.id}", "${err.javaClass.simpleName}: ${err.message}")
                message = if (err == null) "${e.name} installato: premi A per giocare" else "Installazione non riuscita: " + Net.friendly(err)
                if (!isFinishing) build()
            }
        }, "mg4-installa").start()
    }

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
        AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle("Rimuovere ${e.name}?")
            .setMessage("Si potrà scaricare di nuovo quando vuoi.")
            .setPositiveButton("Rimuovi") { _, _ ->
                Installer.uninstall(this, e.id)
                message = "${e.name} rimosso"
                build()
            }
            .setNegativeButton("Annulla", null)
            .show()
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
