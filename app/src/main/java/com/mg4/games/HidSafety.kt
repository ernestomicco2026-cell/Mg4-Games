// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.SystemClock

/**
 * Spegne una volta per tutte il profilo pad di sistema acceso dalle versioni 0.4.5–0.4.15.
 *
 * Con quel profilo acceso, un pad associato che si accende fa creare ad Android un dispositivo uhid e
 * il kernel della MG4 va in panic (log del 25/11/2026): l'auto si riavvia, anche di continuo.
 * Dalla 0.4.16 il pad lo legge l'app (DirectPad), quindi il profilo deve restare spento.
 * Ripristino: overlay spento e tolto, HidHostService di fabbrica, Bluetooth spento e riacceso
 * perché il cambio valga subito (il telefono si ricollega da solo).
 */
object HidSafety {
    private const val KEY = "profilo_pad_spento_v1"

    private const val HID_HOST = 4
    private const val ACTION_HID_STATE = "android.bluetooth.input.profile.action.CONNECTION_STATE_CHANGED"
    @Volatile private var hid: BluetoothProfile? = null
    @Volatile private var restarted = false

    /**
     * Sorveglianza continua (dalla 0.7.0), finché l'app è viva:
     *  - se un pad si collega "da Android" (profilo pad di sistema), lo stacchiamo subito e lo togliamo
     *    dai collegamenti automatici del sistema, scrivendolo nel log;
     *  - ogni minuto controlliamo che il profilo pad di sistema sia ancora spento; se qualcosa lo ha
     *    riacceso, lo rispegniamo come al primo avvio.
     */
    fun watch(c: Context) {
        val app = c.applicationContext
        try {
            app.registerReceiver(object : BroadcastReceiver() {
                override fun onReceive(ctx: Context, i: Intent) {
                    @Suppress("DEPRECATION")
                    val d: BluetoothDevice = i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE) ?: return
                    val st = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1)
                    if (st == BluetoothProfile.STATE_CONNECTING || st == BluetoothProfile.STATE_CONNECTED) detach(app, d, st)
                }
            }, IntentFilter(ACTION_HID_STATE))
        } catch (e: Throwable) { Diag.error("pad", "sorveglianza profilo pad: $e") }
        try {
            BtAdapter.get()?.getProfileProxy(app, object : BluetoothProfile.ServiceListener {
                override fun onServiceConnected(profile: Int, proxy: BluetoothProfile) {
                    hid = proxy
                    proxy.connectedDevices.forEach { detach(app, it, BluetoothProfile.STATE_CONNECTED) }
                }
                override fun onServiceDisconnected(profile: Int) { hid = null }
            }, HID_HOST)
        } catch (e: Throwable) { }
        Thread({
            SystemClock.sleep(90_000)
            while (true) {
                try {
                    val overlay = SystemHid.overlayInstalled(app)
                    val service = SystemHid.hidServiceEnabled(app)
                    if (overlay || service) {
                        val r = SystemHid.restore(app)
                        Diag.event("pad: il profilo pad di sistema si è riacceso (overlay $overlay, servizio $service): rispento. $r")
                        Diag.put("verifica.hid", "✗ profilo pad di sistema trovato acceso e rispento")
                        // il Bluetooth si riavvia una volta sola per avvio dell'app: se il ripristino non tiene,
                        // non si stacca il telefono ogni minuto (resta scritto nel log)
                        if (!restarted) { restarted = true; restartBluetooth() }
                    } else Diag.put("verifica.hid", "✓ profilo pad di sistema spento")
                } catch (e: Throwable) { }
                SystemClock.sleep(60_000)
            }
        }, "hid-sorveglianza").apply { isDaemon = true; start() }
    }

    /** Un pad collegato dal profilo di sistema: staccato e tolto dai collegamenti automatici. */
    private fun detach(app: Context, d: BluetoothDevice, state: Int) {
        val tag = PadLog.tag(try { d.name } catch (e: Exception) { null }, d.address)
        val p = hid
        var done = false
        if (p != null) {
            try { p.javaClass.getMethod("setPriority", BluetoothDevice::class.java, Int::class.javaPrimitiveType).invoke(p, d, 0) } catch (e: Throwable) { }
            done = try { p.javaClass.getMethod("disconnect", BluetoothDevice::class.java).invoke(p, d) as? Boolean ?: false } catch (e: Throwable) { false }
        }
        Diag.event("pad: $tag si stava collegando dal profilo pad di sistema (stato $state): staccato ${if (done) "subito" else "non riuscito"}. Il pad va collegato da MG4 Games")
        LogUploader.fact("pad profilo di sistema", "pad dal profilo di sistema")
    }

    fun run(c: Context) {
        val app = c.applicationContext
        val prefs = app.getSharedPreferences("hid_safety", 0)
        if (prefs.getBoolean(KEY, false)) return
        Thread({
            try {
                val overlay = SystemHid.overlayInstalled(app)
                val service = SystemHid.hidServiceEnabled(app)
                if (overlay || service) {
                    val r = SystemHid.restore(app)
                    Diag.event("pad: ripristino automatico del profilo pad di sistema (overlay $overlay, servizio $service): $r")
                    restartBluetooth()
                } else {
                    Diag.event("pad: profilo pad di sistema già spento, nessun ripristino")
                }
                prefs.edit().putBoolean(KEY, true).apply()
            } catch (e: Throwable) {
                Diag.error("pad", "ripristino automatico: $e")
            }
        }, "hid-safety").start()
    }

    private fun restartBluetooth() {
        val a = BtAdapter.get() ?: return
        if (!a.isEnabled) return
        @Suppress("DEPRECATION") a.disable()
        var t = 0
        while (a.state != BluetoothAdapter.STATE_OFF && t < 30) { SystemClock.sleep(500); t++ }
        SystemClock.sleep(1_000)
        @Suppress("DEPRECATION") val ok = a.enable()
        Diag.event("pad: Bluetooth riavviato per spegnere il profilo pad (riacceso: $ok)")
    }
}
