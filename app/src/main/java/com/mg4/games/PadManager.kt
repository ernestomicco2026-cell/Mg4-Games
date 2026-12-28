// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import kotlin.math.abs

/**
 * Legge i pad a livello Android e tiene lo stato di ognuno, con la disposizione
 * "standard" della Gamepad API (stessi numeri dei tasti che usano i giochi web).
 * Lo stato viene letto dal gioco tramite mg4pad.js, così non dipendiamo dal WebView.
 *
 * Tasti: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Select, 9 Start,
 *        10 L3, 11 R3, 12 su, 13 giù, 14 sinistra, 15 destra, 16 Home.
 * Assi:  0 stick sx X, 1 stick sx Y, 2 stick dx X, 3 stick dx Y.
 */
class PadManager {

    private class Pad(val deviceId: Int, val name: String, val rightOnZ: Boolean, val key: String, val triggerOnR: Boolean = false, val rNeg: Boolean = false) {
        val keys = FloatArray(17)      // tasti premuti come eventi tasto
        var hatX = 0f                  // croce come asse (molti pad generici)
        var hatY = 0f
        var lt = 0f
        var rt = 0f
        val axes = FloatArray(4)
    }

    private val pads = LinkedHashMap<Int, Pad>()
    private val lock = Any()

    /** Restituisce true se l'evento arriva da un pad ed è stato usato. */
    fun onKey(ev: KeyEvent): Boolean {
        if (!isPadDevice(ev.device)) return false
        val base = buttonIndex(ev.keyCode)
        val faccia = ev.keyCode == KeyEvent.KEYCODE_BUTTON_A || ev.keyCode == KeyEvent.KEYCODE_BUTTON_B || ev.keyCode == KeyEvent.KEYCODE_BUTTON_X || ev.keyCode == KeyEvent.KEYCODE_BUTTON_Y
        val idx = if (faccia) PadModo.indice(base, ev.device) else base
        if (idx < 0) return false
        val down = ev.action == KeyEvent.ACTION_DOWN
        synchronized(lock) {
            val p = padFor(ev.device) ?: return false
            if (ev.action == KeyEvent.ACTION_DOWN || ev.action == KeyEvent.ACTION_UP) {
                p.keys[idx] = if (down) 1f else 0f
            }
        }
        return true
    }

    fun onMotion(ev: MotionEvent): Boolean {
        val src = ev.source
        val isJoy = (src and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK ||
            (src and InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
        if (!isJoy || ev.action != MotionEvent.ACTION_MOVE) return false
        synchronized(lock) {
            val p = padFor(ev.device) ?: return false
            p.axes[0] = ev.getAxisValue(MotionEvent.AXIS_X)
            p.axes[1] = ev.getAxisValue(MotionEvent.AXIS_Y)
            if (p.rightOnZ) {
                p.axes[2] = ev.getAxisValue(MotionEvent.AXIS_Z)
                p.axes[3] = ev.getAxisValue(MotionEvent.AXIS_RZ)
            } else {
                p.axes[2] = ev.getAxisValue(MotionEvent.AXIS_RX)
                p.axes[3] = ev.getAxisValue(MotionEvent.AXIS_RY)
            }
            p.hatX = ev.getAxisValue(MotionEvent.AXIS_HAT_X)
            p.hatY = ev.getAxisValue(MotionEvent.AXIS_HAT_Y)
            p.lt = maxOf(ev.getAxisValue(MotionEvent.AXIS_LTRIGGER), ev.getAxisValue(MotionEvent.AXIS_BRAKE))
            p.rt = maxOf(ev.getAxisValue(MotionEvent.AXIS_RTRIGGER), ev.getAxisValue(MotionEvent.AXIS_GAS))
            // 1.0.0: pad generici con levetta destra su Z/RZ e grilletti su RX/RY (senza LTRIGGER): grilletti da 0 a 1
            if (p.triggerOnR) {
                fun norm(v: Float) = if (p.rNeg) ((v + 1f) / 2f).coerceIn(0f, 1f) else v.coerceIn(0f, 1f)
                p.lt = maxOf(p.lt, norm(ev.getAxisValue(MotionEvent.AXIS_RX)))
                p.rt = maxOf(p.rt, norm(ev.getAxisValue(MotionEvent.AXIS_RY)))
            }
        }
        return true
    }

    /** Toglie i pad scollegati (il volante resta). */
    fun refresh() {
        val alive = InputDevice.getDeviceIds().toSet() + WHEEL_ID
        synchronized(lock) { pads.keys.retainAll(alive) }
    }

    /** Comandi al volante come pad: compare dopo il primo tasto premuto, sempre come ultimo giocatore. */
    fun wheel(button: Int, down: Boolean) {
        if (button !in 0..16) return
        synchronized(lock) {
            val p = pads[WHEEL_ID] ?: Pad(WHEEL_ID, Txt.s(R.string.pad_wheel), false, "volante").also { pads[WHEEL_ID] = it }
            p.keys[button] = if (down) 1f else 0f
            // il volante va sempre in fondo all'elenco
            pads.remove(WHEEL_ID); pads[WHEEL_ID] = p
        }
    }

    /** Un pad pronto per i giochi: id, chiave stabile (per i giocatori), nome, tasti e assi. */
    class Entry(val id: Int, val key: String, val name: String, val b: FloatArray, val a: FloatArray)

    /**
     * Tutti i pad nell'ordine dei giocatori: giocatore 1, giocatore 2 (schermata Giocatori), poi gli altri
     * pad USB e Bluetooth nell'ordine di arrivo, per ultimo il volante.
     */
    fun entries(): List<Entry> {
        val list = ArrayList<Entry>()
        var wheel: Entry? = null
        synchronized(lock) {
            for (p in pads.values) {
                val e = Entry(p.deviceId, p.key, p.name, buttons(p), p.axes.copyOf())
                if (p.deviceId == WHEEL_ID) wheel = e else list.add(e)
            }
        }
        for (s in DirectPad.snapshots()) list.add(Entry(s.id, s.key, s.label, s.keys, s.axes))
        return Players.order(list) { it.key } + listOfNotNull(wheel)
    }

    /** Stato di tutti i pad in JSON compatto, letto dal gioco a ogni fotogramma (ordine di entries()). */
    fun json(): String {
        val sb = StringBuilder(256)
        sb.append('[')
        var first = true
        for (e in entries()) {
            if (!first) sb.append(',')
            first = false
            sb.append("{\"id\":").append(e.id)
                .append(",\"name\":\"").append(e.name.replace("\\", "").replace("\"", "'")).append('"')
                .append(",\"b\":[")
            for (i in e.b.indices) { if (i > 0) sb.append(','); sb.append(fmt(e.b[i])) }
            sb.append("],\"a\":[")
            for (i in e.a.indices) { if (i > 0) sb.append(','); sb.append(fmt(e.a[i])) }
            sb.append("]}")
        }
        sb.append(']')
        return sb.toString()
    }

    private fun buttons(p: Pad): FloatArray {
        val b = FloatArray(17)
        for (i in 0 until 17) b[i] = p.keys[i]
        b[6] = maxOf(b[6], p.lt)
        b[7] = maxOf(b[7], p.rt)
        if (p.hatY < -0.5f) b[12] = 1f
        if (p.hatY > 0.5f) b[13] = 1f
        if (p.hatX < -0.5f) b[14] = 1f
        if (p.hatX > 0.5f) b[15] = 1f
        return b
    }

    private fun fmt(v: Float): String = if (abs(v) < 0.001f) "0" else String.format(java.util.Locale.US, "%.3f", v)

    private fun padFor(dev: InputDevice?): Pad? {
        if (dev == null) return null
        pads[dev.id]?.let { return it }
        val rightOnZ = dev.getMotionRange(MotionEvent.AXIS_Z) != null && dev.getMotionRange(MotionEvent.AXIS_RZ) != null
        val rx = dev.getMotionRange(MotionEvent.AXIS_RX)
        val triggerOnR = rightOnZ && rx != null && dev.getMotionRange(MotionEvent.AXIS_RY) != null && dev.getMotionRange(MotionEvent.AXIS_LTRIGGER) == null
        val p = Pad(dev.id, dev.name ?: Txt.s(R.string.pad_generic), rightOnZ, usbKey(dev), triggerOnR, (rx?.min ?: 0f) < -0.5f)
        Diag.put("pad.usb.mappa", "${PadLog.family(dev.name)}: levetta destra su " + (if (rightOnZ) "Z/RZ" else "RX/RY") +
            (if (triggerOnR) ", grilletti su RX/RY" else "") + " · disposizione " + (if (PadModo.switch(dev)) "S (Switch: A/B e X/Y scambiati come stampati)" else "X (Xbox)"))
        pads[dev.id] = p
        return p
    }

    companion object {
        const val WHEEL_ID = -2

        fun isPadDevice(dev: InputDevice?): Boolean {
            if (dev == null || dev.isVirtual) return false
            val s = dev.sources
            return (s and InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD ||
                (s and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
        }

        /** Chiave stabile di un pad Android (USB): il descrittore resta uguale anche se si ricollega. */
        fun usbKey(dev: InputDevice): String = "usb:" + (dev.descriptor ?: dev.name ?: dev.id.toString())

        /** Pad collegati adesso, per le schermate e i log (nei log niente nomi dei pad, né USB né Bluetooth). */
        class PadInfo(val key: String, val label: String, val logName: String, val kind: String)

        fun allPads(): List<PadInfo> {
            val usb = InputDevice.getDeviceIds().toList()
                .mapNotNull { InputDevice.getDevice(it) }
                .filter { isPadDevice(it) }
                .distinctBy { usbKey(it) }
                .map { PadInfo(usbKey(it), it.name ?: Txt.s(R.string.pad_generic), PadLog.family(it.name), "USB") } // nei log solo il tipo
            val bt = DirectPad.snapshots().map { PadInfo(it.key, it.label, it.tag, "Bluetooth") }
            return Players.order(usb + bt) { it.key }
        }

        fun connectedPadNames(): List<String> = allPads().map { it.label }.distinct()

        fun buttonIndex(code: Int): Int = when (code) {
            KeyEvent.KEYCODE_BUTTON_A -> 0
            KeyEvent.KEYCODE_BUTTON_B, KeyEvent.KEYCODE_BACK -> 1 // alcuni pad generici mandano "indietro" come B
            KeyEvent.KEYCODE_BUTTON_X -> 2
            KeyEvent.KEYCODE_BUTTON_Y -> 3
            KeyEvent.KEYCODE_BUTTON_L1 -> 4
            KeyEvent.KEYCODE_BUTTON_R1 -> 5
            KeyEvent.KEYCODE_BUTTON_L2 -> 6
            KeyEvent.KEYCODE_BUTTON_R2 -> 7
            KeyEvent.KEYCODE_BUTTON_SELECT -> 8
            KeyEvent.KEYCODE_BUTTON_START, KeyEvent.KEYCODE_MENU -> 9
            KeyEvent.KEYCODE_BUTTON_THUMBL -> 10
            KeyEvent.KEYCODE_BUTTON_THUMBR -> 11
            KeyEvent.KEYCODE_DPAD_UP -> 12
            KeyEvent.KEYCODE_DPAD_DOWN -> 13
            KeyEvent.KEYCODE_DPAD_LEFT -> 14
            KeyEvent.KEYCODE_DPAD_RIGHT -> 15
            KeyEvent.KEYCODE_BUTTON_MODE -> 16
            KeyEvent.KEYCODE_DPAD_CENTER -> 0
            else -> -1
        }
    }
}

/**
 * 1.0.0: modalità X/S dei pad USB (selettore sul pad). In X (Xbox) i tasti arrivano già come sono stampati; in S
 * (Switch) A e B, X e Y arrivano scambiati rispetto alle scritte, perché il pad si presenta come pad Nintendo.
 * «Automatica»: S per i pad che si presentano come Nintendo (vendor 057E o nome «Pro Controller» / «Switch»).
 */
object PadModo {
    const val AUTO = "auto"; const val X = "x"; const val S = "s"
    @Volatile var modo = AUTO; private set

    fun init(c: android.content.Context) {
        modo = c.getSharedPreferences("mg4games", android.content.Context.MODE_PRIVATE).getString("pad_modo", AUTO) ?: AUTO
        verifica()
    }

    fun imposta(c: android.content.Context, m: String) {
        modo = m
        c.getSharedPreferences("mg4games", android.content.Context.MODE_PRIVATE).edit().putString("pad_modo", m).apply()
        Diag.event("pad USB: modalità $m scelta dall'utente")
        verifica()
    }

    /** Regola pura (PadModoTest): disposizione Switch per questo pad? */
    fun switch(modo: String, vendor: Int, nome: String?): Boolean = when (modo) {
        S -> true
        X -> false
        else -> vendor == 0x057E || (nome ?: "").lowercase(java.util.Locale.ROOT).let { it.contains("pro controller") || it.contains("switch") }
    }

    fun switch(dev: InputDevice?): Boolean = dev != null && switch(modo, dev.vendorId, dev.name)

    /** Tasto standard (0 A, 1 B, 2 X, 3 Y) come stampato sul pad: in S si scambiano A/B e X/Y. */
    fun indice(idx: Int, dev: InputDevice?): Int = if (!switch(dev)) idx else scambia(idx)

    fun scambia(idx: Int): Int = when (idx) { 0 -> 1; 1 -> 0; 2 -> 3; 3 -> 2; else -> idx }

    private fun verifica() = Diag.put("verifica.pad.usb", "✓ 17 tasti e 2 levette sulla disposizione standard · modalità $modo (" +
        when (modo) { S -> "sempre S"; X -> "sempre X"; else -> "S per i pad Nintendo, X per gli altri" } + ")")
}
