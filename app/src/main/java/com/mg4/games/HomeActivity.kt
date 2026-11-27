package com.mg4.games

import android.app.Activity
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Typeface
import android.hardware.input.InputManager
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Home a tessere. Si usa con il pad (croce/stick per spostarsi, A apre, B esce)
 * oppure con il tocco.
 */
class HomeActivity : Activity(), InputManager.InputDeviceListener {

    private lateinit var theme: Theme
    private lateinit var padStatus: TextView
    private val tiles = mutableListOf<View>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Registration.startInBackground(this) // l'auto si registra al servizio (sicuro farlo a ogni avvio)
        build()
        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(this, null)
        DirectPad.addListener(padListener)
    }

    private val padListener: () -> Unit = { updatePadStatus() }

    override fun onDestroy() {
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(this)
        DirectPad.removeListener(padListener)
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val focused = tiles.indexOfFirst { it.isFocused }.coerceAtLeast(0)
        build()
        tiles.getOrNull(focused)?.requestFocus()
    }

    private fun dp(v: Int) = Tiles.dp(this, v)

    private fun build() {
        theme = Theme.of(this)
        tiles.clear()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(32), dp(48), dp(24))
        }

        root.addView(TextView(this).apply {
            text = getString(R.string.app_name)
            setTextColor(theme.text)
            textSize = 34f
            typeface = Typeface.DEFAULT_BOLD
        })

        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        root.addView(row, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        val sections = listOf(
            Tiles.make(this, theme, getString(R.string.home_games), listOf(getString(R.string.home_games_sub))) {
                startActivity(Intent(this, GamesActivity::class.java))
            },
            Tiles.make(this, theme, getString(R.string.home_retro), listOf(getString(R.string.home_retro_sub1), getString(R.string.home_retro_sub2))) {
                startActivity(Intent(this, RetroActivity::class.java))
            },
            Tiles.make(this, theme, getString(R.string.home_ai), listOf(getString(R.string.home_ai_sub))) {
                startActivity(Intent(this, CatalogActivity::class.java))
            },
            Tiles.make(this, theme, getString(R.string.home_info), listOf(getString(R.string.home_info_sub))) {
                startActivity(Intent(this, InfoActivity::class.java))
            },
        )
        sections.forEachIndexed { i, tile ->
            val lp = LinearLayout.LayoutParams(0, dp(260), 1f)
            if (i > 0) lp.marginStart = dp(24)
            row.addView(tile, lp)
            tiles.add(tile)
        }

        val footer = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        padStatus = TextView(this).apply { setTextColor(theme.textDim); textSize = 16f }
        footer.addView(padStatus, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        footer.addView(TextView(this).apply {
            text = getString(R.string.home_footer, AppInfo.versionName(this@HomeActivity))
            setTextColor(theme.textDim)
            textSize = 16f
        })
        root.addView(footer)

        setContentView(root)
        updatePadStatus()
        tiles.firstOrNull()?.requestFocus()
    }

    /** Tasto A (e Invio/centro croce) = apri; B = indietro. Croce e stick li gestisce Android. */
    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B -> { finish(); return true }
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun padEvent(what: String, id: Int) {
        val d = android.view.InputDevice.getDevice(id) ?: return
        if (PadManager.isPadDevice(d)) Diag.event("pad $what: ${d.name} (vendor ${d.vendorId}, product ${d.productId})")
    }

    private fun updatePadStatus() {
        val names = PadManager.connectedPadNames()
        Diag.put("pad.collegati", names.joinToString(", ").ifEmpty { "nessuno" })
        padStatus.text = if (names.isEmpty()) getString(R.string.pad_none) else getString(R.string.pad_list, names.joinToString(", "))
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
