// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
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

    /**
     * 0.7.4: pulsante tondo del modello MG4 (X di chiusura e ingranaggio), uguale al MG4 Launcher
     * (docs/modello-x-ingranaggio.md del launcher): cerchio pieno 64 dp col colore «chip», icona 30 dp col colore del
     * testo, lieve scurimento al tocco. Col pad, quando è selezionato, prende il bordo caldo come le altre voci.
     */
    fun iconButton(c: Context, t: Theme, res: Int, description: String, click: (View) -> Unit): android.widget.FrameLayout {
        val f = android.widget.FrameLayout(c)
        fun paint(focused: Boolean, pressed: Boolean) {
            val bg = if (focused) t.warmBg else if (pressed) t.track else t.chip
            f.background = round(bg, dp(c, 32).toFloat(), t.warm, if (focused) dp(c, 3) else 0)
        }
        paint(false, false)
        f.contentDescription = description
        f.addView(android.widget.ImageView(c).apply {
            setImageResource(res)
            setColorFilter(t.text)
        }, android.widget.FrameLayout.LayoutParams(dp(c, 30), dp(c, 30), android.view.Gravity.CENTER))
        f.layoutParams = android.widget.LinearLayout.LayoutParams(dp(c, 64), dp(c, 64))
        f.isClickable = true; f.isFocusable = true
        f.setOnFocusChangeListener { _, fo -> paint(fo, false) }
        f.setOnTouchListener { v, e ->
            when (e.actionMasked) {
                android.view.MotionEvent.ACTION_DOWN -> paint(v.isFocused, true)
                android.view.MotionEvent.ACTION_UP, android.view.MotionEvent.ACTION_CANCEL -> paint(v.isFocused, false)
            }
            false
        }
        f.setOnClickListener(click)
        return f
    }

    /**
     * 0.7.6: TASTO GRANDE del modello comune MG4 (X per chiudere e ingranaggio nella schermata principale): riquadro 72,
     * angoli 22, fondo «chip», disegno [w]×[h] al centro colore «sub». Col pad prende lo stesso bordo arancione di sempre.
     */
    fun bigButton(c: Context, t: Theme, res: Int, w: Int, h: Int, description: String, click: (View) -> Unit): android.widget.FrameLayout {
        val f = android.widget.FrameLayout(c)
        fun paint(focused: Boolean, pressed: Boolean) {
            val bg = if (focused) t.warmBg else if (pressed) t.track else t.chip
            f.background = round(bg, dp(c, BIG_RADIUS).toFloat(), t.warm, if (focused) dp(c, 3) else 0)
        }
        paint(false, false)
        f.contentDescription = description
        f.tag = res   // per verifica.tasti: quale disegno porta il tasto
        f.addView(android.widget.ImageView(c).apply {
            setImageResource(res)
            scaleType = android.widget.ImageView.ScaleType.FIT_XY
            setColorFilter(t.sub)
            tag = "icona"
        }, android.widget.FrameLayout.LayoutParams(dp(c, w), dp(c, h), android.view.Gravity.CENTER))
        f.isClickable = true; f.isFocusable = true
        f.setOnFocusChangeListener { _, fo -> paint(fo, false) }
        f.setOnTouchListener { v, e ->
            when (e.actionMasked) {
                android.view.MotionEvent.ACTION_DOWN -> paint(v.isFocused, true)
                android.view.MotionEvent.ACTION_UP, android.view.MotionEvent.ACTION_CANCEL -> paint(v.isFocused, false)
            }
            false
        }
        f.setOnClickListener(click)
        return f
    }

    const val BIG = 72
    const val BIG_RADIUS = 22
    const val BIG_EDGE = 40
    const val BIG_GAP = 16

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
