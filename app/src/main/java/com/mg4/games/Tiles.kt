// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/** Tessera comune a home ed elenco giochi: si illumina quando è selezionata col pad. */
object Tiles {

    fun dp(ctx: Context, v: Int) = (v * ctx.resources.displayMetrics.density).toInt()

    fun make(
        ctx: Context,
        theme: Theme,
        title: String,
        lines: List<String>,
        enabled: Boolean = true,
        accent: Int = theme.accent,
        onClick: () -> Unit,
    ): View {
        val box = FrameLayout(ctx)
        val inner = LinearLayout(ctx).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(ctx, 24), dp(ctx, 24), dp(ctx, 24), dp(ctx, 24))
        }
        inner.addView(TextView(ctx).apply {
            text = title
            textSize = 30f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(if (enabled) theme.text else theme.textDim)
            gravity = Gravity.CENTER
        })
        lines.forEachIndexed { i, l ->
            inner.addView(TextView(ctx).apply {
                text = l
                textSize = if (i == 0) 18f else 15f
                setTextColor(theme.textDim)
                gravity = Gravity.CENTER
                setPadding(0, dp(ctx, if (i == 0) 10 else 4), 0, 0)
            })
        }
        box.addView(inner, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))

        box.isFocusable = true
        box.isClickable = true
        fun paint(focused: Boolean) {
            box.background = GradientDrawable().apply {
                cornerRadius = dp(ctx, 20).toFloat()
                setColor(if (!enabled) theme.panelDisabled else if (focused) theme.glow else theme.panel)
                if (focused) setStroke(dp(ctx, 4), accent)
            }
            val s = if (focused) 1.04f else 1f
            box.animate().scaleX(s).scaleY(s).setDuration(120).start()
        }
        paint(false)
        box.setOnFocusChangeListener { _, f -> paint(f) }
        box.setOnClickListener { onClick() }
        return box
    }
}
