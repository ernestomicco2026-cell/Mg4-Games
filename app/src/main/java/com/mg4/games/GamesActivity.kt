// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.TextView

/** Elenco dei giochi HTML5 inclusi nell'app. */
class GamesActivity : Activity(), Tema.Ridisegna {
    /** 1.0.0: cambio di tema dal launcher: si ridisegna sul posto. */
    override fun ridisegna() { build() }


    private val tiles = mutableListOf<View>()

    private var firstResume = true

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        build()
    }

    override fun onResume() {
        super.onResume()
        // al ritorno da "Scarica giochi" l'elenco potrebbe essere cambiato
        if (!firstResume) {
            val focused = tiles.indexOfFirst { it.isFocused }.coerceAtLeast(0)
            build()
            tiles.getOrNull(focused)?.requestFocus()
        }
        firstResume = false
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val focused = tiles.indexOfFirst { it.isFocused }.coerceAtLeast(0)
        build()
        tiles.getOrNull(focused)?.requestFocus()
    }

    private fun dp(v: Int) = Tiles.dp(this, v)

    private fun build() {
        val theme = Theme.of(this)
        tiles.clear()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(32), dp(48), dp(24))
        }
        root.addView(TextView(this).apply {
            text = getString(R.string.games_title)
            setTextColor(theme.text)
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
        })

        val scroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false
            clipToPadding = false
        }
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(8), dp(16), dp(8), dp(16))
        }
        scroll.addView(row)
        val scrollLp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
        root.addView(scroll, scrollLp)

        val games = GameLibrary.list(this)
        games.forEachIndexed { i, g ->
            val lines = mutableListOf(playersLabel(g.players), g.description)
            if (g.author.isNotBlank()) lines.add("${g.author}  ·  ${g.license}" + if (g.downloaded) "  ·  " + getString(R.string.games_downloaded) else "")
            val tile = Tiles.make(this, theme, g.name, lines) {
                startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_ID, g.id))
            }
            val lp = LinearLayout.LayoutParams(dp(380), dp(280))
            if (i > 0) lp.marginStart = dp(24)
            row.addView(tile, lp)
            tiles.add(tile)
        }

        val dl = Tiles.make(this, theme, getString(R.string.games_dl), listOf(getString(R.string.games_dl_sub1), getString(R.string.games_dl_sub2))) {
            startActivity(Intent(this, CatalogActivity::class.java))
        }
        val dlLp = LinearLayout.LayoutParams(dp(300), dp(280))
        if (games.isNotEmpty()) dlLp.marginStart = dp(24)
        row.addView(dl, dlLp)
        tiles.add(dl)

        root.addView(TextView(this).apply {
            text = getString(if (games.isEmpty()) R.string.games_empty else R.string.games_hint)
            setTextColor(theme.textDim)
            textSize = 16f
        })

        setContentView(root)
        tiles.firstOrNull()?.requestFocus()
    }

    private fun playersLabel(p: String) = when (p) {
        "1" -> getString(R.string.players_one)
        else -> getString(R.string.players_many, p)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B -> { finish(); return true }
        }
        return super.onKeyDown(keyCode, event)
    }
}
