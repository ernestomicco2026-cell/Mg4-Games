// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Retro: elenco delle ROM trovate in memoria o su chiavetta USB.
 * Croce/stick su e giù per scegliere · A gioca · X cerca di nuovo · B indietro.
 */
class RetroActivity : Activity(), Tema.Ridisegna {
    /** 1.0.0: cambio di tema dal launcher: si ridisegna sul posto. */
    override fun ridisegna() { build() }


    companion object { const val EXTRA_SYSTEM = "system" }
    private val sys by lazy { Emulators.SYSTEMS.firstOrNull { it.id == intent.getStringExtra(EXTRA_SYSTEM) } }

    private val ui = Handler(Looper.getMainLooper())
    private var roms: List<RomFile> = emptyList()
    private var scanning = false
    private var lastPicked: String? = null
    private val rows = mutableListOf<Pair<View, RomFile>>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (needsPermission()) {
            requestPermissions(arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE), 1)
            build()
        } else scan()
    }

    private fun needsPermission() = Build.VERSION.SDK_INT < 33 &&
        checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        Diag.event("permesso memoria: " + if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) "concesso" else "negato")
        scan()
    }

    private fun dp(v: Int) = Tiles.dp(this, v)

    private fun scan() {
        if (scanning) return
        scanning = true
        build()
        Thread({
            val found = try { RomScanner.scan().filter { r -> sys == null || r.file.extension.lowercase() in sys!!.exts } } catch (e: Exception) { Diag.error("retro.scan", e.toString()); emptyList() }
            val roots = RomScanner.roots().joinToString(", ") { it.second }
            Diag.put("retro.rom", "${found.size} trovate · cercate in: $roots")
            ui.post {
                roms = found
                scanning = false
                if (!isFinishing) build()
            }
        }, "mg4-rom").start()
    }

    private fun build() {
        val theme = Theme.of(this)
        rows.clear()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(32), dp(48), dp(24))
        }
        val head = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
        sys?.let { s -> Arcade.emuIcon(this, s.icon) }?.let { bmp ->
            val img = android.widget.ImageView(this).apply { setImageBitmap(bmp); scaleType = android.widget.ImageView.ScaleType.CENTER_CROP }
            Ui.clip(img, dp(16).toFloat())
            head.addView(img, LinearLayout.LayoutParams(dp(64), dp(64)).apply { marginEnd = dp(20) })
        }
        head.addView(TextView(this).apply {
            text = sys?.name ?: getString(R.string.retro_title)
            setTextColor(theme.text)
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
        })
        root.addView(head)

        val scroll = ScrollView(this).apply { isFocusable = false; isVerticalScrollBarEnabled = true }
        val list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, dp(16), 0, dp(16))
        }
        scroll.addView(list)
        root.addView(scroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        when {
            scanning -> list.addView(note(theme, getString(R.string.retro_scanning)))
            needsPermission() -> list.addView(note(theme, getString(R.string.retro_perm)))
            roms.isEmpty() -> list.addView(note(theme,
                getString(R.string.retro_none)))
            else -> roms.forEach { r -> list.addView(row(theme, r)) }
        }

        root.addView(TextView(this).apply {
            text = (if (roms.isNotEmpty()) getString(R.string.retro_count, roms.size) else "") + getString(R.string.retro_hint)
            setTextColor(theme.textDim)
            textSize = 16f
        })
        setContentView(root)
        val target = rows.firstOrNull { it.second.file.path == lastPicked } ?: rows.firstOrNull()
        target?.first?.requestFocus()
    }

    private fun note(theme: Theme, t: String) = TextView(this).apply {
        text = t
        setTextColor(theme.textDim)
        textSize = 20f
        setLineSpacing(0f, 1.2f)
        setPadding(0, dp(24), 0, 0)
    }

    private fun row(theme: Theme, r: RomFile): View {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(24), dp(16), dp(24), dp(16))
            isFocusable = true
            isClickable = true
        }
        box.addView(TextView(this).apply {
            text = r.title
            setTextColor(theme.text)
            textSize = 22f
            typeface = Typeface.DEFAULT_BOLD
            maxLines = 1
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        box.addView(TextView(this).apply {
            text = "${r.system} · ${r.where}"
            setTextColor(theme.textDim)
            textSize = 16f
        })
        fun paint(f: Boolean) {
            box.background = GradientDrawable().apply {
                cornerRadius = dp(14).toFloat()
                cornerRadius = dp(18).toFloat()
                setColor(if (f) theme.warmBg else theme.panel)
                if (f) setStroke(dp(3), theme.warm)
            }
        }
        paint(false)
        box.setOnFocusChangeListener { _, f -> paint(f) }
        box.setOnClickListener { play(r) }
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp.bottomMargin = dp(10)
        box.layoutParams = lp
        rows.add(box to r)
        return box
    }

    private fun play(r: RomFile) {
        lastPicked = r.file.path
        Diag.event("apre ROM ${r.system} (${r.file.length()} byte, ${r.where})")
        startActivity(Intent(this, GameActivity::class.java).putExtra(GameActivity.EXTRA_ROM, r.file.path))
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B -> { finish(); return true }
            KeyEvent.KEYCODE_BUTTON_X -> {
                if (needsPermission()) requestPermissions(arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE), 1) else scan()
                return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }
}
