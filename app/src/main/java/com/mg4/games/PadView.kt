// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.view.View

/**
 * Disegno di un pad che si illumina con i tasti premuti: serve a provare i tasti e a vedere
 * quale pad è di quale giocatore. Colori solo dalla palette MG4 ([color] è quello del giocatore).
 * Lo stato si passa con [set] (tasti 0-16 e assi 0-3 nel formato di PadManager).
 */
class PadView(ctx: Context, private val theme: Theme, var color: Int) : View(ctx) {

    private val keys = FloatArray(17)
    private val axes = FloatArray(4)
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val body = Path()
    private val r = RectF()
    /** Pad assente: disegno spento. */
    var present = false
        set(v) { if (field != v) { field = v; invalidate() } }

    fun set(b: FloatArray?, a: FloatArray?) {
        var changed = false
        for (i in 0 until 17) { val v = b?.getOrNull(i) ?: 0f; if (v != keys[i]) { keys[i] = v; changed = true } }
        for (i in 0 until 4) { val v = a?.getOrNull(i) ?: 0f; if (v != axes[i]) { axes[i] = v; changed = true } }
        if (changed) invalidate()
    }

    private fun on(i: Int) = present && keys[i] > 0.5f

    override fun onMeasure(w: Int, h: Int) {
        val width = MeasureSpec.getSize(w)
        setMeasuredDimension(width, (width * 0.66f).toInt())
    }

    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        val u = w / 100f
        val idle = if (present) theme.chip else theme.track
        val line = if (present) theme.sub else theme.track
        // corpo con le due impugnature
        body.reset()
        body.moveTo(18 * u, 14 * u)
        body.lineTo(82 * u, 14 * u)
        body.cubicTo(96 * u, 14 * u, 100 * u, 40 * u, 97 * u, 54 * u)
        body.cubicTo(94 * u, 64 * u, 84 * u, 64 * u, 78 * u, 54 * u)
        body.lineTo(72 * u, 44 * u)
        body.lineTo(28 * u, 44 * u)
        body.lineTo(22 * u, 54 * u)
        body.cubicTo(16 * u, 64 * u, 6 * u, 64 * u, 3 * u, 54 * u)
        body.cubicTo(0f, 40 * u, 4 * u, 14 * u, 18 * u, 14 * u)
        body.close()
        p.style = Paint.Style.FILL; p.color = theme.panel
        c.drawPath(body, p)
        p.style = Paint.Style.STROKE; p.strokeWidth = 0.8f * u; p.color = if (present) color else line
        c.drawPath(body, p)
        p.style = Paint.Style.FILL

        // dorsali e grilletti
        pill(c, 12 * u, 6 * u, 30 * u, 10 * u, if (on(4)) color else idle)
        pill(c, 70 * u, 6 * u, 88 * u, 10 * u, if (on(5)) color else idle)
        trigger(c, 14 * u, 0f, 28 * u, 5 * u, if (present) keys[6] else 0f, idle)
        trigger(c, 72 * u, 0f, 86 * u, 5 * u, if (present) keys[7] else 0f, idle)

        // croce
        val cx = 22 * u; val cy = 26 * u; val a = 3.4f * u
        rect(c, cx - a, cy - 3 * a, cx + a, cy - a, if (on(12)) color else idle)
        rect(c, cx - a, cy + a, cx + a, cy + 3 * a, if (on(13)) color else idle)
        rect(c, cx - 3 * a, cy - a, cx - a, cy + a, if (on(14)) color else idle)
        rect(c, cx + a, cy - a, cx + 3 * a, cy + a, if (on(15)) color else idle)
        rect(c, cx - a, cy - a, cx + a, cy + a, idle)

        // A B X Y in croce (in basso, a destra, a sinistra, in alto)
        val bx = 78 * u; val by = 26 * u; val d = 6.5f * u; val br = 3.6f * u
        dot(c, bx, by + d, br, if (on(0)) color else idle)
        dot(c, bx + d, by, br, if (on(1)) color else idle)
        dot(c, bx - d, by, br, if (on(2)) color else idle)
        dot(c, bx, by - d, br, if (on(3)) color else idle)

        // Select, Home, Start
        pill(c, 40 * u, 22 * u, 46 * u, 25 * u, if (on(8)) color else idle)
        pill(c, 54 * u, 22 * u, 60 * u, 25 * u, if (on(9)) color else idle)
        dot(c, 50 * u, 31 * u, 2.6f * u, if (on(16)) color else idle)

        // levette, spostate come quelle vere
        stick(c, 36 * u, 40 * u, axes[0], axes[1], on(10), u, idle)
        stick(c, 64 * u, 40 * u, axes[2], axes[3], on(11), u, idle)
    }

    private fun stick(c: Canvas, x: Float, y: Float, ax: Float, ay: Float, pressed: Boolean, u: Float, idle: Int) {
        p.color = theme.track
        c.drawCircle(x, y, 7 * u, p)
        val moved = present && (ax * ax + ay * ay) > 0.04f
        p.color = if (pressed || moved) color else idle
        val k = if (present) 3.2f * u else 0f
        c.drawCircle(x + ax.coerceIn(-1f, 1f) * k, y + ay.coerceIn(-1f, 1f) * k, 4.6f * u, p)
    }

    private fun trigger(c: Canvas, l: Float, t: Float, rr: Float, b: Float, v: Float, idle: Int) {
        r.set(l, t, rr, b); p.color = idle; c.drawRoundRect(r, (b - t) / 2, (b - t) / 2, p)
        if (v > 0.05f) {
            r.set(l, t, l + (rr - l) * v.coerceIn(0f, 1f), b); p.color = color
            c.drawRoundRect(r, (b - t) / 2, (b - t) / 2, p)
        }
    }

    private fun pill(c: Canvas, l: Float, t: Float, rr: Float, b: Float, col: Int) {
        r.set(l, t, rr, b); p.color = col; c.drawRoundRect(r, (b - t) / 2, (b - t) / 2, p)
    }

    private fun rect(c: Canvas, l: Float, t: Float, rr: Float, b: Float, col: Int) {
        r.set(l, t, rr, b); p.color = col; c.drawRoundRect(r, (rr - l) * 0.2f, (rr - l) * 0.2f, p)
    }

    private fun dot(c: Canvas, x: Float, y: Float, rad: Float, col: Int) { p.color = col; c.drawCircle(x, y, rad, p) }
}
