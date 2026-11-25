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
class BtPadActivity : Activity() {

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

    private val ui = Handler(Looper.getMainLooper())
    private val adapter: BluetoothAdapter? = BluetoothAdapter.getDefaultAdapter()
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
            status = "Questo sistema non ha il Bluetooth."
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
        try { unregisterReceiver(receiver) } catch (e: Exception) {}
        stopScan()
        hid?.let { adapter?.closeProfileProxy(HID_HOST, it) }
        if (current === this) current = null
        Diag.event("bt pad: schermata chiusa")
        LogUploader.requestNow(force = true)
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
                        proxy.connectedDevices.joinToString { d -> nameOf(d) }.ifEmpty { "nessuno" })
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

    private fun hidConnect(d: BluetoothDevice) {
        PadTestFlag.mark(this)
        val p = hid
        if (p == null) {
            Diag.event("bt pad: collegamento HID impossibile, profilo assente (${nameOf(d)})")
            return
        }
        try {
            p.javaClass.getMethod("setPriority", BluetoothDevice::class.java, Int::class.javaPrimitiveType).invoke(p, d, 100)
        } catch (e: Exception) { /* non indispensabile */ }
        try {
            val r = p.javaClass.getMethod("connect", BluetoothDevice::class.java).invoke(p, d)
            Diag.event("bt pad: richiesta collegamento HID a ${nameOf(d)} → $r")
        } catch (e: Exception) {
            Diag.error("bt pad", "connect HID ${nameOf(d)}: ${e.cause ?: e}")
            status = "Il sistema ha rifiutato il collegamento: ${(e.cause ?: e).javaClass.simpleName}"
        }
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
            status = "Il Bluetooth dell'auto è spento: accendilo e premi X."
            Diag.event("bt pad: Bluetooth spento")
            build(); return
        }
        stopScan()
        a.bondedDevices?.forEach { add(it, it.name, "associato") }
        scanning = true
        status = "Metti il pad in modalità associazione (di solito tieni premuti Home e Share, o il tasto di accoppiamento)…"
        val classic = try { a.startDiscovery() } catch (e: Exception) { Diag.error("bt pad", "startDiscovery: $e"); false }
        // niente ricerca BLE: i pad usano il Bluetooth classico, e se l'auto vede il pad anche in BLE
        // poi prova ad associarlo in BLE, cosa che il suo Bluetooth rifiuta (log 0.4.8)
        Diag.event("bt pad: ricerca avviata (classico: $classic)")
        ui.postDelayed({ stopScan(); status = if (found.isEmpty()) "Nessun dispositivo trovato. Premi X per riprovare." else "Ricerca finita. Scegli il pad e premi A."; build() }, SCAN_MS)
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
            Diag.event("bt pad: trovato ${nameOf(d)} [$via] classe=${classOf(d)} tipo=${d.type} associato=${d.bondState == BluetoothDevice.BOND_BONDED}")
            ui.post { build() }
        }
    }

    // ---------------- associazione ----------------

    private fun pick(d: BluetoothDevice) {
        focusAddr = d.address
        stopScan()
        when (d.bondState) {
            BluetoothDevice.BOND_BONDED -> {
                status = "Collego ${nameOf(d)}…"
                hidConnect(d)
            }
            else -> {
                status = "Associo ${nameOf(d)}…"
                hidFallbackDone = false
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
        Diag.event("bt pad: associazione richiesta per ${nameOf(d)} (classico) → $ok")
        if (!ok) status = "L'auto non ha accettato l'associazione di ${nameOf(d)}."
        build()
    }

    private fun forget(d: BluetoothDevice) {
        try {
            val r = d.javaClass.getMethod("removeBond").invoke(d)
            Diag.event("bt pad: dimenticato ${nameOf(d)} → $r")
            status = "${nameOf(d)} dimenticato."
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
                    Diag.event("bt pad: stato associazione ${nameOf(it)} = ${bondName(s)}" +
                        if (s == BluetoothDevice.BOND_NONE && reason >= 0) " (motivo $reason: ${reasonName(reason)})" else "")
                    if (s == BluetoothDevice.BOND_BONDED) {
                        // aspettare che l'auto finisca di leggere i servizi del pad: collegarsi subito
                        // fa fallire la lettura del profilo pad (log 0.4.10, errore SDP 7)
                        status = "${nameOf(it)} associato. Collego tra qualche secondo…"
                        hidTries = 0
                        val dev = it
                        ui.postDelayed({ hidConnect(dev); build() }, 4000)
                    } else if (s == BluetoothDevice.BOND_NONE && it.address == focusAddr) {
                        if (!hidFallbackDone) {
                            // secondo tentativo, sempre in Bluetooth classico, dopo una pausa
                            hidFallbackDone = true
                            status = "Associazione di ${nameOf(it)} rifiutata. Riprovo…"
                            val dev = it
                            ui.postDelayed({ bond(dev) }, 2500)
                        } else {
                            status = "L'auto rifiuta ${nameOf(it)} in questa modalità. Spegni il pad e riaccendilo in modalità Android o PC, poi riprova. In alternativa usa un pad USB."
                        }
                    }
                    build()
                }
                ACTION_HID_STATE -> d?.let {
                    val s = i.getIntExtra(BluetoothProfile.EXTRA_STATE, -1)
                    Diag.event("bt pad: stato HID ${nameOf(it)} = $s")
                    if (s == BluetoothProfile.STATE_CONNECTED) {
                        status = "${nameOf(it)} collegato! Premi un tasto del pad: in basso nella home deve comparire il suo nome."
                        Diag.put("bt.pad", "collegato: ${nameOf(it)}")
                    } else if (s == BluetoothProfile.STATE_DISCONNECTED && it.address == focusAddr &&
                        it.bondState == BluetoothDevice.BOND_BONDED && hidTries < 2) {
                        hidTries++
                        status = "Collegamento di ${nameOf(it)} non riuscito, riprovo ($hidTries)…"
                        val dev = it
                        ui.postDelayed({ hidConnect(dev); build() }, 3000)
                    }
                    build()
                }
            }
        }
    }

    private fun reasonName(r: Int) = when (r) {
        0 -> "ok"; 1 -> "autenticazione fallita"; 2 -> "autenticazione rifiutata"; 3 -> "annullata"
        4 -> "dispositivo non raggiungibile"; 5 -> "ricerca in corso"; 6 -> "tempo scaduto"
        7 -> "troppi tentativi"; 8 -> "annullata dal pad"; 9 -> "rimossa"; else -> "sconosciuto"
    }

    /** Con i permessi di sistema confermiamo noi l'associazione (pad senza schermo né PIN). */
    private fun onPairingRequest(d: BluetoothDevice, i: Intent) {
        val variant = i.getIntExtra(BluetoothDevice.EXTRA_PAIRING_VARIANT, -1)
        Diag.event("bt pad: richiesta di associazione da ${nameOf(d)}, variante $variant")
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
            text = "Collega pad Bluetooth"
            setTextColor(theme.text); textSize = 32f; typeface = Typeface.DEFAULT_BOLD
        })
        root.addView(TextView(this).apply {
            text = "Profilo pad (HID) nel sistema dell'auto: $hidState" +
                (if (hidState == "assente" || hidState == "non risponde") "  ·  senza questo profilo nessuna app può collegare pad Bluetooth: usa un pad USB o con ricevitore USB." else "") +
                "\n" + status + (if (scanning) "  (ricerca in corso)" else "")
            setTextColor(theme.text); textSize = 22f
            setPadding(0, dp(8), 0, dp(10))
        })
        // Profilo pad spento nel sistema dell'auto: si può accendere (sperimentale, reversibile)
        val sys = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
        sys.addView(TextView(this).apply {
            text = "Profilo pad del sistema: overlay ${SystemHid.overlayState(this@BtPadActivity)}" +
                " · servizio " + if (SystemHid.hidServiceEnabled(this@BtPadActivity)) "abilitato" else "di fabbrica" +
                (if (sysMsg.isEmpty()) "" else "\n" + sysMsg)
            setTextColor(theme.textDim); textSize = 19f
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        fun chip(label: String, action: () -> Unit) {
            sys.addView(TextView(this).apply {
                text = label
                setTextColor(theme.text); textSize = 17f; typeface = Typeface.DEFAULT_BOLD
                setPadding(dp(16), dp(10), dp(16), dp(10))
                isFocusable = true; isClickable = true
                background = GradientDrawable().apply { cornerRadius = dp(12).toFloat(); setColor(theme.panel) }
                setOnFocusChangeListener { v, f -> (v.background as GradientDrawable).setColor(if (f) theme.glow else theme.panel) }
                setOnClickListener { action() }
            }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { marginStart = dp(10) })
        }
        chip("Attiva profilo pad") { confirmEnable() }
        chip("Ripristina") { confirmRestore() }
        chip("Riavvia infotainment") { confirmReboot() }
        root.addView(sys, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(10) })

        val scroll = ScrollView(this).apply { isFocusable = false }
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        scroll.addView(list)
        root.addView(scroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        val sorted = found.values.sortedWith(compareBy({ !looksLikePad(it) }, { nameOf(it).lowercase() }))
        sorted.forEach { d -> list.addView(row(d)) }
        val foot = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = android.view.Gravity.CENTER_VERTICAL }
        foot.addView(TextView(this).apply {
            text = "Tocca un dispositivo per collegarlo · tienilo premuto per dimenticarlo  ·  pad: A collega, X cerca, Y dimentica, B indietro"
            setTextColor(theme.textDim); textSize = 16f
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        foot.addView(TextView(this).apply {
            text = "  Cerca di nuovo  "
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
                connectedNow(d) -> "collegato"
                d.bondState == BluetoothDevice.BOND_BONDED -> "associato"
                d.bondState == BluetoothDevice.BOND_BONDING -> "associazione…"
                else -> "nuovo"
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

    // ---------------- profilo pad di sistema (sperimentale) ----------------

    private fun dialog(title: String, msg: String, ok: String, action: () -> Unit) {
        Immersive.show(android.app.AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle(title).setMessage(msg)
            .setPositiveButton(ok) { _, _ -> action() }
            .setNegativeButton("Annulla", null))
    }

    private fun confirmEnable() = dialog(
        "Attivare il profilo pad?",
        "Il Bluetooth dell'auto ha già il supporto per pad e tastiere, ma è spento dal produttore. " +
            "MG4 Games installa un piccolo pacchetto che lo accende. Poi serve riavviare l'infotainment.\n\n" +
            "È sperimentale: se il Bluetooth del telefono, CarPlay o Android Auto si comportano in modo strano, " +
            "torna qui e premi Ripristina, poi riavvia. Usare solo ad auto ferma.",
        "Attiva"
    ) {
        status = "Attivo il profilo pad…"; build()
        SystemHid.enable(this) { ok, msg ->
            ui.post {
                sysMsg = msg + (if (ok) "" else " (non attivato)")
                status = msg + if (ok) " Premi \"Riavvia infotainment\" o spegni e riaccendi l'auto." else ""
                build()
            }
        }
    }

    private fun confirmRestore() = dialog(
        "Ripristinare il Bluetooth?",
        "Spegne il profilo pad e rimuove il pacchetto installato da MG4 Games. Dopo il riavvio il Bluetooth torna come di fabbrica.",
        "Ripristina"
    ) { status = SystemHid.restore(this); sysMsg = status; build() }

    private fun confirmReboot() = dialog(
        "Riavviare l'infotainment?",
        "Lo schermo si spegne e si riaccende in circa un minuto. Fallo solo ad auto ferma.",
        "Riavvia"
    ) {
        if (!SystemHid.reboot(this)) { status = "Riavvio non permesso: spegni l'auto, chiudila, aspetta qualche minuto e riaccendila."; build() }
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
