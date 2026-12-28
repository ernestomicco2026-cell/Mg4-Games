// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothClass
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.KeyEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/**
 * Collega un pad Bluetooth direttamente dall'app, anche se le impostazioni dell'auto
 * mostrano solo i telefoni. Cerca (Bluetooth classico e BLE), associa e collega il pad
 * tramite il profilo HID di Android. Ogni passaggio finisce nei log.
 * Se il sistema dell'auto non ha il profilo HID, lo dice: in quel caso nessuna app può
 * collegare un pad Bluetooth, e resta il pad USB (anche senza fili con ricevitore USB).
 * Pad: su/giù scegli · A associa e collega · X cerca di nuovo · Y dimentica · B indietro.
 */
@SuppressLint("MissingPermission")
class BtPadActivity : Activity(), Tema.Ridisegna {
    /** 1.0.0: cambio di tema dal launcher: si ridisegna sul posto. */
    override fun ridisegna() { build() }


    companion object {
        private const val HID_HOST = 4 // BluetoothProfile.HID_HOST (nascosto in Android 9)
        private const val ACTION_HID_STATE = "android.bluetooth.input.profile.action.CONNECTION_STATE_CHANGED"
        private const val SCAN_MS = 25_000L
        private val PAD_WORDS = listOf("pad", "controller", "gamepad", "joy", "xbox", "8bitdo", "dualshock", "dualsense",
            "wireless controller", "gamesir", "ipega", "flydigi", "shanwan", "stadia", "nimbus", "moga")
        /** Solo la schermata aperta per ultima risponde agli eventi (prima ne restavano due aperte insieme). */
        @Volatile private var current: BtPadActivity? = null
    }

    private var hidTries = 0
    private val padListener: () -> Unit = {
        val n = DirectPad.names()
        if (DirectPad.failed) status = DirectPad.status
        else if (n.isNotEmpty()) status = getString(R.string.bt_connected_home, n.joinToString(", "))
        build()
    }

    /** Disegni dei pad diretti collegati, per provare i tasti; aggiornati 30 volte al secondo. */
    private val testViews = ArrayList<Pair<String, PadView>>()
    private val testLoop = object : Runnable {
        override fun run() {
            if (isFinishing) return
            val snaps = DirectPad.snapshots().associateBy { it.key }
            for ((k, v) in testViews) { val s = snaps[k]; v.present = s != null; v.set(s?.keys, s?.axes) }
            ui.postDelayed(this, 33)
        }
    }

    private val ui = Handler(Looper.getMainLooper())
    private val adapter: BluetoothAdapter? = BtAdapter.get()
    private var hid: BluetoothProfile? = null
    private var hidState = "verifico…"
    private val found = LinkedHashMap<String, BluetoothDevice>()
    private val names = HashMap<String, String>()
    private val rows = mutableListOf<Pair<View, BluetoothDevice>>()
    private var scanning = false
    private var status = ""
    private var sysMsg = ""
    private var focusAddr: String? = null
    private lateinit var theme: Theme

    // ---------------- ciclo di vita ----------------

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        theme = Theme.of(this)
        Diag.event("bt pad: schermata aperta")
        DirectPad.addListener(padListener)
        BtFix.setListener { build() }
        BtFix.refresh(this)
        current?.let { if (it !== this) it.finish() }
        current = this
        BtLogCapture.start()
        BtConfigProbe.collect()
        val f = IntentFilter().apply {
            addAction(BluetoothDevice.ACTION_FOUND)
            addAction(BluetoothDevice.ACTION_NAME_CHANGED)
            addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED)
            addAction(BluetoothDevice.ACTION_BOND_STATE_CHANGED)
            addAction(BluetoothDevice.ACTION_PAIRING_REQUEST)
            addAction(ACTION_HID_STATE)
            priority = IntentFilter.SYSTEM_HIGH_PRIORITY
        }
        registerReceiver(receiver, f)
        if (adapter == null) {
            status = getString(R.string.bt_no_bt)
            Diag.error("bt pad", "nessun adattatore Bluetooth")
            build(); return
        }
        connectHidProfile()
        if (needsPermission()) {
            requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), 1)
        } else startScan()
        build()
    }

    override fun onRequestPermissionsResult(rc: Int, p: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(rc, p, r)
        Diag.event("bt pad: permesso posizione " + if (r.firstOrNull() == PackageManager.PERMISSION_GRANTED) "concesso" else "negato")
        startScan()
    }

    override fun onDestroy() {
        BtFix.setListener(null)
        try { unregisterReceiver(receiver) } catch (e: Exception) {}
        stopScan()
        hid?.let { adapter?.closeProfileProxy(HID_HOST, it) }
        if (current === this) current = null
        DirectPad.removeListener(padListener)
        ui.removeCallbacks(testLoop)
        Diag.event("bt pad: schermata chiusa")
        LogUploader.onScreenClosed()
        super.onDestroy()
    }

    private fun needsPermission() =
        checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED

    // ---------------- profilo HID ----------------

    private fun connectHidProfile() {
        val ok = try {
            adapter!!.getProfileProxy(this, object : BluetoothProfile.ServiceListener {
                override fun onServiceConnected(profile: Int, proxy: BluetoothProfile) {
                    hid = proxy
                    hidState = "presente"
                    Diag.put("bt.hid", "profilo HID presente")
                    Diag.event("bt pad: profilo HID disponibile, collegati: " +
                        proxy.connectedDevices.joinToString { d -> logName(d) }.ifEmpty { "nessuno" })
                    ui.post { build() }
                }
                override fun onServiceDisconnected(profile: Int) {
                    hid = null
                    hidState = "scollegato"
                    ui.post { build() }
                }
            }, HID_HOST)
        } catch (e: Exception) {
            Diag.error("bt pad", "getProfileProxy HID: $e")
            false
        }
        if (!ok) {
            hidState = "assente"
            Diag.put("bt.hid", "profilo HID NON disponibile nel sistema dell'auto")
            Diag.event("bt pad: profilo HID non disponibile")
        } else {
            // se entro 4 secondi il profilo non risponde, quasi certamente è spento nel sistema
            ui.postDelayed({
                if (hid == null && hidState == "verifico…") {
                    hidState = "non risponde"
                    Diag.put("bt.hid", "profilo HID non risponde")
                    build()
                }
            }, 4000)
        }
    }

    /** Dalla 0.4.16 il pad non passa più dal profilo pad di Android (fa andare in panic il kernel): lo legge l'app. */
    private fun hidConnect(d: BluetoothDevice) {
        PadTestFlag.mark(this)
        status = getString(R.string.bt_connecting_direct, nameOf(d))
        DirectPad.connect(d)
    }

    // ---------------- ricerca ----------------

    private val leCallback = object : ScanCallback() {
        override fun onScanResult(type: Int, r: ScanResult) {
            val n = r.scanRecord?.deviceName ?: r.device.name
            add(r.device, n, "BLE")
        }
        override fun onScanFailed(errorCode: Int) {
            Diag.event("bt pad: ricerca BLE non riuscita, codice $errorCode")
        }
    }

    private fun startScan() {
        val a = adapter ?: return
        if (!a.isEnabled) {
            status = getString(R.string.bt_off)
            Diag.event("bt pad: Bluetooth spento")
            build(); return
        }
        stopScan()
        a.bondedDevices?.forEach { add(it, it.name, "associato") }
        scanning = true
        status = getString(R.string.bt_pairing_mode)
        val classic = try { a.startDiscovery() } catch (e: Exception) { Diag.error("bt pad", "startDiscovery: $e"); false }
        // niente ricerca BLE: i pad usano il Bluetooth classico, e se l'auto vede il pad anche in BLE
        // poi prova ad associarlo in BLE, cosa che il suo Bluetooth rifiuta (log 0.4.8)
        Diag.event("bt pad: ricerca avviata (classico: $classic)")
        ui.postDelayed({ stopScan(); status = getString(if (found.isEmpty()) R.string.bt_none_found else R.string.bt_scan_done); build() }, SCAN_MS)
        build()
    }

    private fun stopScan() {
        val a = adapter ?: return
        try { if (a.isDiscovering) a.cancelDiscovery() } catch (e: Exception) {}
        try { a.bluetoothLeScanner?.stopScan(leCallback) } catch (e: Exception) {}
        scanning = false
    }

    private fun add(d: BluetoothDevice, name: String?, via: String) {
        val key = d.address
        val isNew = !found.containsKey(key)
        found[key] = d
        if (!name.isNullOrBlank()) names[key] = name
        if (isNew) {
            Diag.event("bt pad: trovato ${logName(d)} [$via] classe=${classOf(d)} tipo=${d.type} associato=${d.bondState == BluetoothDevice.BOND_BONDED}")
            ui.post { build() }
        }
    }

    // ---------------- associazione ----------------

    private fun pick(d: BluetoothDevice) {
        focusAddr = d.address
        stopScan()
        when (d.bondState) {
            BluetoothDevice.BOND_BONDED -> {
                status = getString(R.string.bt_connecting, nameOf(d))
                hidConnect(d)
            }
            else -> {
                status = getString(R.string.bt_pairing, nameOf(d))
                hidFallbackDone = false
                DirectPad.pairingWindow(60_000)   // durante l'accoppiamento niente tentativi in uscita
                // la ricerca deve essere davvero ferma prima di associare, altrimenti alcuni stack rifiutano subito
                ui.postDelayed({ bond(d) }, 1500)
            }
        }
        build()
    }

    private var hidFallbackDone = false

    /** Associazione solo su Bluetooth classico (i pad HID non usano il BLE), poi la versione standard. */
    private fun bond(d: BluetoothDevice) {
        val ok = try {
            d.javaClass.getMethod("createBond", Int::class.javaPrimitiveType).invoke(d, 1) as Boolean // TRANSPORT_BREDR
        } catch (e: Throwable) {
            Diag.event("bt pad: createBond(classico) non disponibile (${(e.cause ?: e).javaClass.simpleName}), uso quello standard")
            try { d.createBond() } catch (x: Exception) { Diag.error("bt pad", "createBond: $x"); false }
        }
        Diag.event("bt pad: associazione richiesta per ${logName(d)} (classico) → $ok")
        if (!ok) status = getString(R.string.bt_pair_refused, nameOf(d))
        build()
    }

    private fun forget(d: BluetoothDevice) {
        try {
            val r = d.javaClass.getMethod("removeBond").invoke(d)
            Diag.event("bt pad: dimenticato ${logName(d)} → $r")
            DirectPad.forget(d.address)
            status = getString(R.string.bt_forgotten, nameOf(d))
        } catch (e: Exception) {
            Diag.error("bt pad", "removeBond: ${e.cause ?: e}")
        }
        build()
    }

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            if (current !== this@BtPadActivity) return
            @Suppress("DEPRECATION")
            val d: BluetoothDevice? = i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
            when (i.action) {
                BluetoothDevice.ACTION_FOUND, BluetoothDevice.ACTION_NAME_CHANGED ->
                    d?.let { add(it, i.getStringExtra(BluetoothDevice.EXTRA_NAME) ?: it.name, "classico") }
                BluetoothAdapter.ACTION_DISCOVERY_FINISHED -> Diag.event("bt pad: ricerca classica finita, ${found.size} dispositivi")
                BluetoothDevice.ACTION_PAIRING_REQUEST -> d?.let { onPairingRequest(it, i) }
                BluetoothDevice.ACTION_BOND_STATE_CHANGED -> d?.let {
                    val s = i.getIntExtra(BluetoothDevice.EXTRA_BOND_STATE, -1)
                    val reason = i.getIntExtra("android.bluetooth.device.extra.REASON", -1)
                    Diag.event("bt pad: stato associazione ${logName(it)} = ${bondName(s)}" +
                        if (s == BluetoothDevice.BOND_NONE && reason >= 0) " (motivo ${BtReason.inChiaro(reason)})" else "")
                    if (s == BluetoothDevice.BOND_BONDED) {
                        // 0.7.3 (log 07/12): appena accoppiato è il pad a chiamare l'auto; se lo chiamiamo noi nello
                        // stesso momento i due tentativi si rovinano a vicenda. Si aspetta lui, e niente tentativi in uscita.
                        hidTries = 0
                        val dev = it
                        DirectPad.pairingWindow(20_000)
                        status = getString(R.string.bt_paired_press_home, nameOf(dev))
                        Diag.event("pad.bt: accoppiato ${PadLog.tag(dev.name, dev.address)}, aspetto 20 s che il pad si colleghi da solo")
                        ui.postDelayed({
                            if (isFinishing) return@postDelayed
                            if (DirectPad.isConnected(dev.address)) return@postDelayed
                            Diag.event("pad.bt: ${PadLog.tag(dev.name, dev.address)} accoppiato ma non collegato dopo 20 s: chiedo di riaccenderlo")
                            status = getString(R.string.bt_paired_not_connected, nameOf(dev))
                            build()
                        }, 20_000)
                    } else if (s == BluetoothDevice.BOND_NONE && it.address == focusAddr) {
                        if (!hidFallbackDone) {
                            // secondo tentativo, sempre in Bluetooth classico, dopo una pausa
                            hidFallbackDone = true
                            status = getString(R.string.bt_pair_retry, nameOf(it))
                            val dev = it
                            ui.postDelayed({ bond(dev) }, 2500)
                        } else {
                            // accoppiamento fallito due volte: si dimentica UNA volta e si spiega cosa fare
                            Diag.event("pad.bt: accoppiamento con ${PadLog.tag(it.name, it.address)} non riuscito (motivo ${BtReason.inChiaro(reason)}), lo dimentico una volta")
                            Diag.put("verifica.pad", "✗ accoppiamento non riuscito con ${PadLog.tag(it.name, it.address)} (motivo ${BtReason.inChiaro(reason)})")
                            if (it.address in DirectPad.remembered()) DirectPad.forget(it.address)
                            status = getString(R.string.bt_pair_failed_hint, nameOf(it), reasonHint(reason), pairHint(it))
                        }
                    }
                    build()
                }
                ACTION_HID_STATE -> d?.let {
                    val s = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1)
                    Diag.event("bt pad: stato HID ${logName(it)} = $s")
                    if (s == BluetoothProfile.STATE_CONNECTED) {
                        status = getString(R.string.bt_connected_home, nameOf(it))
                        Diag.put("bt.pad", "collegato: ${logName(it)}")
                    } else if (s == BluetoothProfile.STATE_DISCONNECTED && it.address == focusAddr &&
                        it.bondState == BluetoothDevice.BOND_BONDED && hidTries < 2) {
                        hidTries++
                        status = getString(R.string.bt_conn_retry, nameOf(it), hidTries)
                        val dev = it
                        ui.postDelayed({ hidConnect(dev); build() }, 3000)
                    }
                    build()
                }
            }
        }
    }

    /** Come mettere il pad in modalità accoppiamento, secondo il tipo. */
    private fun pairHint(d: BluetoothDevice): String = when (PadLog.family(d.name)) {
        "Switch" -> getString(R.string.bt_hint_switch)
        "Xbox" -> getString(R.string.bt_hint_xbox)
        "PS4", "PS5", "PS4/PS5" -> getString(R.string.bt_hint_ps)
        else -> getString(R.string.bt_hint_generic)
    }

    /** 0.7.5: una frase sul perché, nelle 8 lingue, prima delle istruzioni per il pad. */
    private fun reasonHint(r: Int): String = getString(when (BtReason.consiglio(r)) {
        BtReason.Consiglio.RIFIUTATO -> R.string.bt_reason_refused
        BtReason.Consiglio.ANNULLATO -> R.string.bt_reason_cancelled
        BtReason.Consiglio.OCCUPATO -> R.string.bt_reason_busy
        BtReason.Consiglio.MODALITA -> R.string.bt_reason_mode
    })

    /** Con i permessi di sistema confermiamo noi l'associazione (pad senza schermo né PIN). */
    private fun onPairingRequest(d: BluetoothDevice, i: Intent) {
        val variant = i.getIntExtra(BluetoothDevice.EXTRA_PAIRING_VARIANT, -1)
        Diag.event("bt pad: richiesta di associazione da ${logName(d)}, variante $variant")
        try {
            when (variant) {
                BluetoothDevice.PAIRING_VARIANT_PIN -> d.setPin("0000".toByteArray())
                else -> d.setPairingConfirmation(true)
            }
            try { if (receiver.isOrderedBroadcast) receiver.abortBroadcast() } catch (x: Exception) {}
        } catch (e: Exception) {
            // senza permesso di sistema: il sistema mostra la sua finestra di conferma
            Diag.event("bt pad: conferma automatica non permessa (${e.javaClass.simpleName})")
        }
    }

    // ---------------- schermata ----------------

    private fun dp(v: Int) = Tiles.dp(this, v)
    private fun nameOf(d: BluetoothDevice) = names[d.address] ?: d.name ?: d.address
    /** Nome per i log: solo per i pad. Telefoni e altri dispositivi vicini non finiscono nei log (dati personali). */
    private fun logName(d: BluetoothDevice) = if (looksLikePad(d)) PadLog.tag(nameOf(d), d.address) else "dispositivo non pad"
    private fun classOf(d: BluetoothDevice): String = try {
        val c = d.bluetoothClass
        if (c == null) "?" else "0x" + Integer.toHexString(c.deviceClass)
    } catch (e: Exception) { "?" }

    private fun looksLikePad(d: BluetoothDevice): Boolean {
        val n = nameOf(d).lowercase()
        if (PAD_WORDS.any { n.contains(it) }) return true
        val c = try { d.bluetoothClass } catch (e: Exception) { null } ?: return false
        return c.majorDeviceClass == BluetoothClass.Device.Major.PERIPHERAL
    }

    private fun bondName(s: Int) = when (s) {
        BluetoothDevice.BOND_BONDED -> "associato"
        BluetoothDevice.BOND_BONDING -> "in corso"
        BluetoothDevice.BOND_NONE -> "non associato"
        else -> s.toString()
    }

    private fun connectedNow(d: BluetoothDevice): Boolean = try {
        hid?.getConnectionState(d) == BluetoothProfile.STATE_CONNECTED
    } catch (e: Exception) { false }

    private fun build() {
        if (isFinishing) return
        focusAddr = rows.firstOrNull { it.first.isFocused }?.second?.address ?: focusAddr
        rows.clear()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            setPadding(dp(48), dp(28), dp(48), dp(20))
        }
        root.addView(TextView(this).apply {
            text = getString(R.string.bt_title)
            setTextColor(theme.text); textSize = 32f; typeface = Typeface.DEFAULT_BOLD
        })
        root.addView(TextView(this).apply {
            text = status + (if (scanning) getString(R.string.bt_scanning_tail) else "")
            setTextColor(theme.text); textSize = 22f
            setPadding(0, dp(8), 0, dp(10))
        })
        // Pad diretto (letto dall'app) e profilo pad del sistema, che deve restare spento (fa riavviare l'auto)
        val sys = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
        sys.addView(TextView(this).apply {
            val sysOn = SystemHid.overlayInstalled(this@BtPadActivity) || SystemHid.hidServiceEnabled(this@BtPadActivity)
            text = getString(R.string.bt_direct, DirectPad.status) + "\n" +
                getString(if (sysOn) R.string.bt_sys_on else R.string.bt_sys_off) +
                (if (sysMsg.isEmpty()) "" else "\n" + sysMsg)
            setTextColor(theme.textDim); textSize = 19f
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        fun chip(label: Int, action: () -> Unit) {
            sys.addView(TextView(this).apply {
                text = getString(label)
                setTextColor(theme.text); textSize = 17f; typeface = Typeface.DEFAULT_BOLD
                setPadding(dp(16), dp(10), dp(16), dp(10))
                isFocusable = true; isClickable = true
                background = GradientDrawable().apply { cornerRadius = dp(12).toFloat(); setColor(theme.panel) }
                setOnFocusChangeListener { v, f -> (v.background as GradientDrawable).apply { setColor(if (f) theme.glow else theme.panel); setStroke(if (f) dp(3) else 0, theme.accent) } }
                setOnClickListener { action() }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(10) })
        }
        chip(R.string.bt_restore) { confirmRestore() }
        chip(R.string.bt_reboot) { confirmReboot() }
        root.addView(sys, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(10) })
        // prova dei tasti dei pad diretti collegati (fino a 2), col colore del giocatore
        testViews.clear()
        ui.removeCallbacks(testLoop)
        val snaps = DirectPad.snapshots()
        if (snaps.isNotEmpty()) {
            val tr = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
            for (sn in snaps) {
                val slot = Players.slotOf(sn.key)
                val col = if (slot == 1) theme.battery else theme.warm
                val pv = PadView(this, theme, col)
                tr.addView(pv, LinearLayout.LayoutParams(dp(170), LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginEnd = dp(10) })
                val fmt = DirectPad.formatOf(sn.key.removePrefix("bt:"))
                tr.addView(TextView(this).apply {
                    text = sn.label + "\n" + (if (fmt == null || fmt == DirectPad.Fmt.NONE) getString(R.string.bt_fmt_wait) else getString(R.string.bt_fmt, fmt.label)) +
                        (if (slot >= 0) "\n" + getString(R.string.pl_player, slot + 1) else "")
                    setTextColor(theme.text); textSize = 16f
                }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
                testViews.add(sn.key to pv)
            }
            root.addView(tr, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(10) })
            ui.post(testLoop)
        }
        // Fix Bluetooth per i pad (solo firmware R69): installa o toglie l'aggiornamento dell'app Bluetooth
        if (BtFix.state != BtFix.State.UNSUPPORTED) {
            val fx = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
            fx.addView(TextView(this).apply {
                text = getString(when (BtFix.state) {
                    BtFix.State.ON -> R.string.btfix_on
                    BtFix.State.OLD -> R.string.btfix_old
                    BtFix.State.OFF -> R.string.btfix_off
                    BtFix.State.OTHER_UPDATE -> R.string.btfix_other
                    else -> R.string.btfix_checking
                }) + (if (BtFix.message.isEmpty()) "" else "\n" + BtFix.message)
                setTextColor(theme.textDim); textSize = 19f
            }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            fun fchip(label: Int, action: () -> Unit) {
                fx.addView(TextView(this).apply {
                    text = getString(label)
                    setTextColor(theme.text); textSize = 17f; typeface = Typeface.DEFAULT_BOLD
                    setPadding(dp(16), dp(10), dp(16), dp(10))
                    isFocusable = true; isClickable = true
                    background = GradientDrawable().apply { cornerRadius = dp(12).toFloat(); setColor(theme.panel) }
                    setOnFocusChangeListener { v, f -> (v.background as GradientDrawable).apply { setColor(if (f) theme.glow else theme.panel); setStroke(if (f) dp(3) else 0, theme.accent) } }
                    setOnClickListener { action() }
                }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(10) })
            }
            if (!BtFix.busy) when (BtFix.state) {
                BtFix.State.OFF -> fchip(R.string.btfix_install) { confirmFixInstall() }
                BtFix.State.ON -> fchip(R.string.btfix_restore) { confirmFixRestore() }
                BtFix.State.OLD -> { fchip(R.string.btfix_update) { confirmFixInstall() }; fchip(R.string.btfix_restore) { confirmFixRestore() } }
                else -> {}
            }
            root.addView(fx, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(10) })
        }

        val scroll = ScrollView(this).apply { isFocusable = false }
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        scroll.addView(list)
        root.addView(scroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        val sorted = found.values.sortedWith(compareBy({ !looksLikePad(it) }, { nameOf(it).lowercase() }))
        sorted.forEach { d -> list.addView(row(d)) }
        val foot = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
        foot.addView(TextView(this).apply {
            text = getString(R.string.bt_help)
            setTextColor(theme.textDim); textSize = 16f
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        foot.addView(TextView(this).apply {
            text = getString(R.string.bt_rescan)
            setTextColor(theme.text); textSize = 18f; typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(18), dp(10), dp(18), dp(10))
            background = GradientDrawable().apply { cornerRadius = dp(12).toFloat(); setColor(theme.panel) }
            setOnClickListener { found.clear(); startScan() }
        })
        root.addView(foot)
        setContentView(root)
        (rows.firstOrNull { it.second.address == focusAddr } ?: rows.firstOrNull())?.first?.requestFocus()
    }

    private fun row(d: BluetoothDevice): View {
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(22), dp(14), dp(22), dp(14))
            isFocusable = true; isClickable = true
        }
        box.addView(TextView(this).apply {
            text = (if (looksLikePad(d)) "🎮  " else "") + nameOf(d)
            setTextColor(theme.text); textSize = 21f; typeface = Typeface.DEFAULT_BOLD; maxLines = 1
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        box.addView(TextView(this).apply {
            text = when {
                DirectPad.isConnected(d.address) || connectedNow(d) -> getString(R.string.dev_connected)
                d.address in DirectPad.remembered() && d.bondState == BluetoothDevice.BOND_BONDED -> getString(R.string.dev_remembered)
                d.bondState == BluetoothDevice.BOND_BONDED -> getString(R.string.dev_paired)
                d.bondState == BluetoothDevice.BOND_BONDING -> getString(R.string.dev_pairing)
                else -> getString(R.string.dev_new)
            }
            setTextColor(theme.textDim); textSize = 16f
        })
        fun paint(f: Boolean) {
            box.background = GradientDrawable().apply {
                cornerRadius = dp(14).toFloat()
                setColor(if (f) theme.glow else theme.panel)
                if (f) setStroke(dp(3), theme.accent)
            }
        }
        paint(false)
        box.setOnFocusChangeListener { _, f -> paint(f) }
        box.setOnClickListener { pick(d) }
        box.setOnLongClickListener { forget(d); true }
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp.bottomMargin = dp(8)
        box.layoutParams = lp
        rows.add(box to d)
        return box
    }

    // ---------------- profilo pad di sistema: solo ripristino ----------------

    private fun dialog(title: Int, msg: Int, ok: Int, action: () -> Unit) {
        Immersive.show(android.app.AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle(title).setMessage(msg)
            .setPositiveButton(ok) { _, _ -> action() }
            .setNegativeButton(R.string.cancel, null))
    }

    private fun confirmRestore() = dialog(
        R.string.bt_restore_q, R.string.bt_restore_msg, R.string.bt_restore
    ) { status = SystemHid.restore(this); sysMsg = status; build() }

    private fun confirmFixInstall() = dialog(
        R.string.btfix_install_q, R.string.btfix_install_msg, R.string.btfix_install
    ) { BtFix.install(this) }

    private fun confirmFixRestore() = dialog(
        R.string.btfix_restore_q, R.string.btfix_restore_msg, R.string.btfix_restore
    ) { BtFix.restore(this) }

    private fun confirmReboot() = dialog(
        R.string.bt_reboot_q, R.string.bt_reboot_msg, R.string.bt_reboot_ok
    ) {
        Thread({
            val r = SystemHid.reboot(applicationContext)
            if (r != SystemHid.Riavvio.FATTO) runOnUiThread {
                if (isFinishing) return@runOnUiThread
                status = getString(if (r == SystemHid.Riavvio.SOLO_DA_FERMI) R.string.drive_reboot_parked_only else R.string.bt_reboot_denied)
                build()
            }
        }, "riavvio").start()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> { currentFocus?.performClick(); return true }
            KeyEvent.KEYCODE_BUTTON_B -> { finish(); return true }
            KeyEvent.KEYCODE_BUTTON_X -> { found.clear(); startScan(); return true }
            KeyEvent.KEYCODE_BUTTON_Y -> { rows.firstOrNull { it.first.isFocused }?.second?.let { forget(it) }; return true }
        }
        return super.onKeyDown(keyCode, event)
    }
}
