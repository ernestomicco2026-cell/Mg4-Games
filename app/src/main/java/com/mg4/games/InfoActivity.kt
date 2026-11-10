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
            text = "Info"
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
        fun button(title: String, sub: String, action: () -> Unit) {
            val t = Tiles.make(this, theme, title, listOf(sub)) { action() }
            val lp = LinearLayout.LayoutParams(dp(360), dp(100))
            if (buttons.isNotEmpty()) lp.topMargin = dp(14)
            col.addView(t, lp)
            buttons.add(t)
        }
        button("Invio log", "Attiva o disattiva") {
            LogUploader.setEnabled(this, !LogUploader.enabled(this))
            refresh()
        }
        button("Invia log ora", "Per una segnalazione") {
            LogUploader.requestNow(force = true)
            Diag.event("invio log richiesto dall'utente")
            ui.postDelayed({ refresh() }, 4000)
            refresh()
        }
        button("Collega pad Bluetooth", "Anche se l'auto non lo permette") {
            startActivity(android.content.Intent(this, BtPadActivity::class.java))
        }
        button("Comandi al volante", "Usa il joystick del volante") {
            toggleWheel()
        }
        button("Prova volante", "Quali tasti arrivano all'app") {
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
            !LogUploader.configured() -> "non disponibile in questa versione"
            LogUploader.notACar() != null -> "disattivato (${LogUploader.notACar()})"
            !LogUploader.enabled(this) -> "spento"
            LogUploader.status.isNotEmpty() -> "acceso · ${LogUploader.status}"
            else -> "acceso · primo invio entro un minuto dall'avvio"
        }
        val credits = GameLibrary.list(this).joinToString("\n") { g ->
            "  ${g.name} ${g.version} · ${g.author} · ${g.license}" + if (g.source.isNotBlank()) "\n    ${g.source}" else ""
        }
        infoText.text = buildString {
            append("MG4 Games ").append(AppInfo.versionName(this@InfoActivity)).append('\n')
            append("WebView: ").append(Diag.webViewVersion(this@InfoActivity)).append('\n')
            append("Pad: ").append(PadManager.connectedPadNames().joinToString(", ").ifEmpty { "nessuno collegato" }).append('\n')
            append("Invio log: ").append(logState).append('\n')
            append("Codice per le segnalazioni: ").append(LogUploader.installId(this@InfoActivity)).append('\n')
            append("Comandi al volante: ").append(
                when {
                    WheelKeys.serviceConnected -> "attivi (joystick destro = direzioni, OK = A, stella sinistra = B, stella destra = Start)"
                    WheelKeyService.isEnabled(this@InfoActivity) -> "abilitati, in attesa del sistema"
                    else -> "spenti"
                }).append('\n')
            append("Registrazione auto: ").append(Registration.lastResult).append("\n\n")
            append("I log contengono versioni, eventi dell'app ed errori dei giochi, senza dati personali.\n\n")
            append("Crediti dei giochi\n").append(credits).append('\n')
            append("\nUsare solo con l'auto ferma.")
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
