package com.mg4.games

import android.content.Context
import android.graphics.Outline
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.View
import android.view.ViewOutlineProvider
import android.widget.TextView

/** Piccoli attrezzi grafici comuni alle schermate nuove (palette MG4, angoli arrotondati, effetto di selezione). */
object Ui {
    fun dp(c: Context, v: Int) = (v * c.resources.displayMetrics.density).toInt()

    fun round(color: Int, radius: Float, stroke: Int = 0, strokeW: Int = 0) = GradientDrawable().apply {
        cornerRadius = radius; setColor(color); if (strokeW > 0) setStroke(strokeW, stroke)
    }

    fun text(c: Context, s: String, size: Float, color: Int, bold: Boolean = false) = TextView(c).apply {
        text = s; textSize = size; setTextColor(color); if (bold) typeface = Typeface.DEFAULT_BOLD
    }

    /** Ritaglia una vista con gli angoli arrotondati (icone e copertine). */
    fun clip(v: View, radius: Float) {
        v.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, o: Outline) { o.setRoundRect(0, 0, view.width, view.height, radius) }
        }
        v.clipToOutline = true
    }

    /** Selezione col pad: la tessera cresce un po' e prende il bordo caldo della palette. */
    fun focusable(v: View, frame: View, theme: Theme, radius: Float, base: Int, onFocus: (() -> Unit)? = null) {
        v.isFocusable = true; v.isClickable = true
        fun paint(f: Boolean) {
            frame.background = round(if (f) theme.warmBg else base, radius, theme.warm, if (f) dp(v.context, 4) else 0)
            val s = if (f) 1.06f else 1f
            v.animate().scaleX(s).scaleY(s).setDuration(140).start()
        }
        paint(false)
        v.setOnFocusChangeListener { _, f -> paint(f); if (f) onFocus?.invoke() }
    }
}
