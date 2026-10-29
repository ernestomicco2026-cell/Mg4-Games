package com.mg4.games

import android.app.Activity
import android.content.res.Configuration
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.hardware.input.InputManager
import android.os.Bundle
import android.view.Gravity
import android.view.InputDevice
import android.view.KeyEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

/**
 * Home a tessere. Si usa con il pad (croce/stick per spostarsi, A apre, B esce)
 * oppure con il tocco.
 */
class HomeActivity : Activity(), InputManager.InputDeviceListener {

    private data class Section(val title: String, val subtitle: String, val enabled: Boolean, val action: () -> Unit)

    private lateinit var theme: Theme
    private lateinit var padStatus: TextView
    private val tiles = mutableListOf<View>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        build()
        (getSystemService(INPUT_SERVICE) as InputManager).registerInputDeviceListener(this, null)
    }

    override fun onDestroy() {
        (getSystemService(INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(this)
        super.onDestroy()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val focused = tiles.indexOfFirst { it.isFocused }.coerceAtLeast(0)
        build()
        tiles.getOrNull(focused)?.requestFocus()
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun build() {
        theme = Theme.of(this)
        tiles.clear()

        val sections = listOf(
            Section("Giochi", "Giochi HTML5, anche in due", true) {
                Toast.makeText(this, "Elenco giochi in arrivo", Toast.LENGTH_SHORT).show()
            },
            Section("Retro", "Presto", false) {},
            Section("AI", "Presto", false) {},
        )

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

        sections.forEachIndexed { i, s ->
            val tile = makeTile(s)
            val lp = LinearLayout.LayoutParams(0, dp(260), 1f)
            if (i > 0) lp.marginStart = dp(24)
            row.addView(tile, lp)
            tiles.add(tile)
        }

        val footer = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        padStatus = TextView(this).apply { setTextColor(theme.textDim); textSize = 16f }
        footer.addView(padStatus, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        footer.addView(TextView(this).apply {
            text = "Usare solo con l'auto ferma  ·  v${BuildConfigCompat.versionName(this@HomeActivity)}"
            setTextColor(theme.textDim)
            textSize = 16f
        })
        root.addView(footer)

        setContentView(root)
        updatePadStatus()
        tiles.firstOrNull()?.requestFocus()
    }

    private fun makeTile(s: Section): View {
        val box = FrameLayout(this)
        val inner = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(24), dp(24), dp(24), dp(24))
        }
        inner.addView(TextView(this).apply {
            text = s.title
            textSize = 32f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(if (s.enabled) theme.text else theme.textDim)
            gravity = Gravity.CENTER
        })
        inner.addView(TextView(this).apply {
            text = s.subtitle
            textSize = 18f
            setTextColor(theme.textDim)
            gravity = Gravity.CENTER
            setPadding(0, dp(8), 0, 0)
        })
        box.addView(inner, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))

        box.isFocusable = true
        box.isClickable = true
        fun paint(focused: Boolean) {
            box.background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(if (!s.enabled) theme.panelDisabled else if (focused) theme.glow else theme.panel)
                if (focused) setStroke(dp(4), theme.accent)
            }
            box.animate().scaleX(if (focused) 1.04f else 1f).scaleY(if (focused) 1.04f else 1f).setDuration(120).start()
        }
        paint(false)
        box.setOnFocusChangeListener { _, f -> paint(f) }
        box.setOnClickListener {
            if (s.enabled) s.action()
            else Toast.makeText(this, "${s.title}: in preparazione", Toast.LENGTH_SHORT).show()
        }
        return box
    }

    /** Tasto A (e Invio/centro croce) = apri; B = indietro. Croce e stick li gestisce Android. */
    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> {
                currentFocus?.performClick(); return true
            }
            KeyEvent.KEYCODE_BUTTON_B -> {
                finish(); return true
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun updatePadStatus() {
        val names = InputDevice.getDeviceIds().toList()
            .mapNotNull { InputDevice.getDevice(it) }
            .filter { d ->
                val src = d.sources
                (src and InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD ||
                    (src and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
            }
            .map { it.name }
            .distinct()
        padStatus.text = if (names.isEmpty()) "Pad: nessuno collegato" else "Pad: " + names.joinToString(", ")
    }

    override fun onInputDeviceAdded(deviceId: Int) = updatePadStatus()
    override fun onInputDeviceRemoved(deviceId: Int) = updatePadStatus()
    override fun onInputDeviceChanged(deviceId: Int) = updatePadStatus()
}

/** Versione letta dal pacchetto (evita di dipendere da BuildConfig). */
object BuildConfigCompat {
    fun versionName(a: Activity): String =
        try { a.packageManager.getPackageInfo(a.packageName, 0).versionName ?: "" } catch (e: Exception) { "" }
}
