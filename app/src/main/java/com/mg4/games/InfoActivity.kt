// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.graphics.Typeface
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Informazioni e diagnostica: versione, WebView, pad, invio dei log, crediti dei giochi.
 * A sul pulsante selezionato · B indietro.
 */
class InfoActivity : Activity() {

    private val ui = Handler(Looper.getMainLooper())
    private lateinit var infoText: TextView
    private val buttons = mutableListOf<View>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        build()
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    private fun dp(v: Int) = Tiles.dp(this, v)

    private fun build() {
        val theme = Theme.of(this)
        buttons.clear()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(32), dp(48), dp(24))
        }
        root.addView(TextView(this).apply {
            text = getString(R.string.info_title)
            setTextColor(theme.text)
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
        })

        val body = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        root.addView(body, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        val scroll = ScrollView(this).apply { isFocusable = false }
        infoText = TextView(this).apply {
            setTextColor(theme.text)
            textSize = 17f
            setLineSpacing(0f, 1.25f)
            setPadding(0, dp(12), dp(24), dp(12))
        }
        scroll.addView(infoText)
        body.addView(scroll, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f))

        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
        }
        fun button(title: Int, sub: Int, action: () -> Unit) {
            val t = Tiles.make(this, theme, getString(title), listOf(getString(sub))) { action() }
            val lp = LinearLayout.LayoutParams(dp(360), dp(100))
            if (buttons.isNotEmpty()) lp.topMargin = dp(14)
            col.addView(t, lp)
            buttons.add(t)
        }
        button(R.string.info_btn_log, R.string.info_btn_log_sub) {
            LogUploader.setEnabled(this, !LogUploader.enabled(this))
            refresh()
        }
        button(R.string.info_btn_send, R.string.info_btn_send_sub) {
            LogUploader.sendNow("richiesto dall'utente")
            Diag.event("invio log richiesto dall'utente")
            ui.postDelayed({ refresh() }, 4000)
            refresh()
        }
        button(R.string.info_btn_bt, R.string.info_btn_bt_sub) {
            startActivity(android.content.Intent(this, BtPadActivity::class.java))
        }
        button(R.string.info_btn_wheel, R.string.info_btn_wheel_sub) {
            toggleWheel()
        }
        button(R.string.info_btn_keytest, R.string.info_btn_keytest_sub) {
            startActivity(android.content.Intent(this, KeyTestActivity::class.java))
        }
        val colScroll = ScrollView(this).apply { isVerticalScrollBarEnabled = false; isFocusable = false }
        colScroll.addView(col)
        body.addView(colScroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.MATCH_PARENT))

        setContentView(root)
        buttons.firstOrNull()?.requestFocus()
        refresh()
    }

    private fun toggleWheel() {
        val on = WheelKeyService.isEnabled(this)
        if (WheelKeyService.canSelfEnable(this)) {
            WheelKeyService.setEnabled(this, !on)
            ui.postDelayed({ refresh() }, 1500)
        } else {
            // senza il permesso di sistema: si attiva a mano da Impostazioni > Accessibilità
            try { startActivity(android.content.Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)) } catch (e: Exception) {
                Diag.error("volante", "impostazioni accessibilità non disponibili")
            }
        }
        refresh()
    }

    private fun refresh() {
        val logState = when {
            !LogUploader.configured() -> getString(R.string.log_state_unavailable)
            LogUploader.notACar() != null -> getString(R.string.log_state_disabled, LogUploader.notACar() ?: "")
            !LogUploader.enabled(this) -> getString(R.string.log_state_off)
            LogUploader.status.isNotEmpty() -> getString(R.string.log_state_on, LogUploader.status)
            else -> getString(R.string.log_state_first)
        }
        val credits = GameLibrary.list(this).joinToString("\n") { g ->
            "  ${g.name} ${g.version} · ${g.author} · ${g.license}" + if (g.source.isNotBlank()) "\n    ${g.source}" else ""
        }
        infoText.text = buildString {
            val a = this@InfoActivity
            append(getString(R.string.info_version, AppInfo.versionName(a))).append('\n')
            append(getString(R.string.info_webview, Diag.webViewVersion(a))).append('\n')
            append(getString(R.string.info_pad, PadManager.connectedPadNames().joinToString(", ").ifEmpty { getString(R.string.none_connected) })).append('\n')
            append(getString(R.string.info_log, logState)).append('\n')
            append(getString(R.string.info_code, LogUploader.installId(a))).append('\n')
            append(getString(R.string.info_wheel, getString(when {
                WheelKeys.serviceConnected -> R.string.wheel_active
                WheelKeyService.isEnabled(a) -> R.string.wheel_enabled
                else -> R.string.wheel_off
            }))).append('\n')
            append(getString(R.string.info_reg, Registration.lastResult)).append("\n\n")
            append(getString(R.string.info_privacy)).append("\n\n")
            append(getString(R.string.info_credits)).append('\n').append(credits).append('\n')
            append('\n').append(getString(R.string.info_parked))
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B -> { finish(); return true }
        }
        return super.onKeyDown(keyCode, event)
    }
}
