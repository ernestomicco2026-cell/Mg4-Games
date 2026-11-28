package com.mg4.games

import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothServerSocket
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import android.os.SystemClock
import android.view.KeyEvent
import java.io.IOException
import java.util.concurrent.CopyOnWriteArraySet
import java.util.Locale
import kotlin.math.abs

/**
 * Pad Bluetooth letto direttamente dall'app, senza passare dal profilo pad di Android.
 *
 * Sulla MG4 il kernel va in panic quando Android crea il dispositivo di input di un pad Bluetooth
 * (uhid → hid_add_device, log del 25/11/2026). Qui il pad non diventa mai un dispositivo di input:
 * l'app apre da sola i due canali L2CAP del profilo HID (0x11 controllo, 0x13 dati), legge i pacchetti
 * e li passa ai giochi come un pad in più (id -3). Funziona solo dentro MG4 Games, ed è quello che serve.
 *
 * Formati decodificati: Switch Pro Controller (report 0x3F semplice e 0x30 completo) e
 * controller Xbox con Bluetooth classico, anche compatibili (report 0x01 da 16 byte).
 * Gli altri vengono registrati nel log così come arrivano, per aggiungerli dopo.
 */
object DirectPad {

    const val ID = -3
    private const val PSM_CTRL = 0x11
    private const val PSM_INTR = 0x13
    private const val PREFS = "pad_diretto"

    /** Nome del pad collegato, null se nessuno. */
    @Volatile var name: String? = null
        private set
    /** Stato leggibile, per la schermata Collega pad e il log. */
    @Volatile var status: String = Txt.s(R.string.dp_idle)
        private set

    private val keys = FloatArray(17)
    private val axes = FloatArray(4)
    private val lock = Any()
    private val ui = Handler(Looper.getMainLooper())
    private val listeners = CopyOnWriteArraySet<() -> Unit>()
    private lateinit var app: Context

    @Volatile private var ctrl: BluetoothSocket? = null
    @Volatile private var intr: BluetoothSocket? = null
    @Volatile private var connecting = false
    private var reportsLogged = 0
    private val idsSeen = HashSet<Int>()
    private val menuDown = BooleanArray(17)

    fun addListener(l: () -> Unit) { listeners.add(l) }
    fun removeListener(l: () -> Unit) { listeners.remove(l) }
    /** true se l'ultimo collegamento chiesto dall'utente non è riuscito (la schermata lo mostra). */
    @Volatile var failed = false
        private set

    private fun changed(s: String, fail: Boolean = false) {
        status = s
        failed = fail
        Diag.put("bt.diretto", s)
        ui.post { listeners.forEach { it() } }
    }

    // ---------------------------------------------------------------- avvio e ricollegamento

    fun start(c: Context) {
        app = c.applicationContext
        Thread({
            // il ripristino del profilo pad di sistema (App) deve finire prima di prendere i canali
            SystemClock.sleep(20_000)
            listen()
            while (true) {
                try {
                    if (name == null && !connecting && WheelKeys.current != null) {
                        remembered()?.let { if (it.bondState == BluetoothDevice.BOND_BONDED) connect(it, quiet = true) }
                    }
                } catch (e: Throwable) { }
                SystemClock.sleep(8_000)
            }
        }, "pad-diretto").apply { isDaemon = true; start() }
    }

    private fun remembered(): BluetoothDevice? {
        val addr = app.getSharedPreferences(PREFS, 0).getString("addr", null) ?: return null
        return try { BtAdapter.get()?.getRemoteDevice(addr) } catch (e: Exception) { null }
    }

    fun remember(d: BluetoothDevice) {
        app.getSharedPreferences(PREFS, 0).edit().putString("addr", d.address).apply()
    }

    fun forget() {
        app.getSharedPreferences(PREFS, 0).edit().remove("addr").apply()
        disconnect(Txt.s(R.string.dp_forgotten), always = true)
    }

    // ---------------------------------------------------------------- collegamento in uscita

    /** Collega il pad (già associato). In un thread a parte; l'esito arriva con lo stato. */
    fun connect(d: BluetoothDevice, quiet: Boolean = false) {
        if (connecting || name != null) return
        connecting = true
        remember(d)
        Thread({
            val label = d.name ?: d.address
            if (!quiet) changed(Txt.s(R.string.dp_connecting, label))
            try {
                BtAdapter.get()?.cancelDiscovery()
                val c = open(d, PSM_CTRL)
                val i = try { open(d, PSM_INTR) } catch (e: IOException) { closeQuiet(c); throw e }
                session(c, i, label, "in uscita")
            } catch (e: Throwable) {
                val why = (e.cause ?: e).let { it.javaClass.simpleName + (it.message?.let { m -> ": $m" } ?: "") }
                if (!quiet) Diag.event("pad diretto: collegamento a $label non riuscito ($why)")
                if (!quiet) changed(Txt.s(R.string.dp_failed, why), fail = true)
            } finally {
                connecting = false
            }
        }, "pad-diretto-collega").start()
    }

    /** Canale L2CAP classico verso il pad. Le funzioni sono nascoste in Android 9: si usano via reflection. */
    private fun open(d: BluetoothDevice, psm: Int): BluetoothSocket {
        val s: BluetoothSocket = try {
            d.javaClass.getMethod("createL2capSocket", Int::class.javaPrimitiveType).invoke(d, psm) as BluetoothSocket
        } catch (e: NoSuchMethodException) {
            val k = BluetoothSocket::class.java.getDeclaredConstructor(
                Int::class.javaPrimitiveType, Int::class.javaPrimitiveType, Boolean::class.javaPrimitiveType,
                Boolean::class.javaPrimitiveType, BluetoothDevice::class.java, Int::class.javaPrimitiveType, ParcelUuid::class.java)
            k.isAccessible = true
            k.newInstance(3 /* TYPE_L2CAP */, -1, true, true, d, psm, null)
        } catch (e: java.lang.reflect.InvocationTargetException) {
            throw (e.cause ?: e)
        }
        s.connect()
        Diag.event("pad diretto: canale 0x${Integer.toHexString(psm)} aperto")
        return s
    }

    // ---------------------------------------------------------------- collegamento in entrata

    /**
     * Quando il pad si riaccende (tasto Home) è lui a chiamare l'auto: restiamo in ascolto sui due canali.
     * Se il Bluetooth si spegne o si riavvia (anche dopo il fix) i canali in ascolto muoiono: li riapriamo.
     */
    private fun listen() {
        Thread({
            var warned = false
            while (true) {
                val a = BtAdapter.get()
                if (a == null || !a.isEnabled) { SystemClock.sleep(5_000); continue }
                val servers = try {
                    val m = a.javaClass.getMethod("listenUsingL2capOn", Int::class.javaPrimitiveType)
                    Pair(m.invoke(a, PSM_CTRL) as BluetoothServerSocket, m.invoke(a, PSM_INTR) as BluetoothServerSocket)
                } catch (e: Throwable) {
                    val c = (e as? java.lang.reflect.InvocationTargetException)?.cause ?: e
                    if (!warned) Diag.event("pad diretto: ascolto non disponibile (${c.javaClass.simpleName}: ${c.message}); il pad si collega solo dall'app")
                    warned = true
                    SystemClock.sleep(30_000); continue
                }
                warned = false
                Diag.event("pad diretto: in ascolto sui canali 0x11 e 0x13")
                var errors = 0
                while (errors < 3) {
                    try {
                        val c = servers.first.accept()
                        val i = servers.second.accept(15_000)
                        errors = 0
                        if (name != null || connecting) { closeQuiet(c); closeQuiet(i); continue }
                        val d = c.remoteDevice
                        remember(d)
                        session(c, i, d.name ?: d.address, "in entrata")
                    } catch (e: Throwable) {
                        errors++
                        SystemClock.sleep(2_000)
                    }
                }
                // tre errori di fila: il Bluetooth si è riavviato, si riaprono i canali
                closeQuiet(servers.first); closeQuiet(servers.second)
                Diag.event("pad diretto: canali in ascolto chiusi, li riapro")
                SystemClock.sleep(3_000)
            }
        }, "pad-diretto-ascolto").apply { isDaemon = true; start() }
    }

    // ---------------------------------------------------------------- sessione e lettura

    private fun session(c: BluetoothSocket, i: BluetoothSocket, label: String, how: String) {
        ctrl = c; intr = i
        name = label
        reportsLogged = 0
        idsSeen.clear()
        Diag.event("pad diretto: $label collegato ($how)")
        changed(Txt.s(R.string.dp_connected, label))
        LogUploader.requestNow()
        val buf = ByteArray(512)
        try {
            val input = i.inputStream
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                if (n > 0) handle(buf, n)
            }
        } catch (e: IOException) {
            Diag.event("pad diretto: $label scollegato (${e.message})")
        } finally {
            disconnect(Txt.s(R.string.dp_disconnected, label))
        }
    }

    private fun disconnect(why: String, always: Boolean = false) {
        closeQuiet(intr); closeQuiet(ctrl)
        intr = null; ctrl = null
        val was = name != null
        name = null
        synchronized(lock) { keys.fill(0f); axes.fill(0f) }
        releaseMenuKeys()
        if (was || always) changed(why)
    }

    private fun closeQuiet(s: java.io.Closeable?) = try { s?.close() } catch (e: Exception) { }

    private fun handle(b: ByteArray, n: Int) {
        val hdr = b[0].toInt() and 0xFF
        val id = if (n > 1) b[1].toInt() and 0xFF else -1
        // i primi pacchetti, e il primo di ogni tipo, finiscono nel log: servono a rifinire la lettura
        if (reportsLogged < 40 || idsSeen.add(id)) {
            reportsLogged++
            idsSeen.add(id)
            Diag.event("pad diretto: report " + hex(b, minOf(n, 64)))
        }
        if (hdr != 0xA1) return              // non è un pacchetto di dati in ingresso
        when (id) {
            0x3F -> if (n >= 13) switchSimple(b)
            0x30, 0x21, 0x31 -> if (n >= 13) switchFull(b)
            0x01 -> if (n >= 18) xbox(b)
        }
        menuKeys()
    }

    /** Switch Pro Controller, report semplice: si riceve senza chiedere nulla al pad. */
    private fun switchSimple(b: ByteArray) {
        val b1 = b[2].toInt(); val b2 = b[3].toInt(); val hat = b[4].toInt() and 0x0F
        synchronized(lock) {
            // posizione, non lettera: in basso, a destra, a sinistra, in alto (come la Gamepad API)
            keys[0] = bit(b1, 0); keys[1] = bit(b1, 1); keys[2] = bit(b1, 2); keys[3] = bit(b1, 3)
            keys[4] = bit(b1, 4); keys[5] = bit(b1, 5); keys[6] = bit(b1, 6); keys[7] = bit(b1, 7)
            keys[8] = bit(b2, 0); keys[9] = bit(b2, 1); keys[10] = bit(b2, 2); keys[11] = bit(b2, 3)
            keys[16] = bit(b2, 4)
            setHat(hat)
            axes[0] = stick16(b, 5); axes[1] = stick16(b, 7)
            axes[2] = stick16(b, 9); axes[3] = stick16(b, 11)
        }
    }

    /** Switch Pro Controller, report completo (60 al secondo, levette a 12 bit). */
    private fun switchFull(b: ByteArray) {
        val r = b[4].toInt(); val s = b[5].toInt(); val l = b[6].toInt()
        synchronized(lock) {
            keys[0] = bit(r, 2); keys[1] = bit(r, 3); keys[2] = bit(r, 0); keys[3] = bit(r, 1)   // B A Y X
            keys[4] = bit(l, 6); keys[5] = bit(r, 6); keys[6] = bit(l, 7); keys[7] = bit(r, 7)
            keys[8] = bit(s, 0); keys[9] = bit(s, 1); keys[10] = bit(s, 3); keys[11] = bit(s, 2)
            keys[16] = bit(s, 4)
            keys[12] = bit(l, 1); keys[13] = bit(l, 0); keys[14] = bit(l, 3); keys[15] = bit(l, 2)
            axes[0] = stick12x(b, 7); axes[1] = -stick12y(b, 7)
            axes[2] = stick12x(b, 10); axes[3] = -stick12y(b, 10)
        }
    }

    private var xboxButtons = -1
    private var xboxLogged = 0

    /**
     * Controller Xbox con Bluetooth classico (e compatibili), report 0x01 da 16 byte:
     * levette 4 x 16 bit (centro 32768, Y verso il basso), grilletti 2 x 10 bit, croce 1-8 (0 = niente),
     * tasti con lo schema del firmware classico: A=0 B=1 X=3 Y=4 LB=6 RB=7 / View=2 Menu=3 Xbox=4 L3=5 R3=6.
     */
    private fun xbox(b: ByteArray) {
        val b1 = b[15].toInt() and 0xFF; val b2 = b[16].toInt() and 0xFF; val b3 = b[17].toInt() and 0xFF
        val all = b1 or (b2 shl 8) or (b3 shl 16)
        if (all != xboxButtons && xboxLogged < 60) {
            xboxLogged++
            Diag.event(String.format(Locale.US, "pad diretto: tasti xbox %02x %02x %02x croce %d", b1, b2, b3, b[14].toInt() and 0xFF))
        }
        xboxButtons = all
        val h = b[14].toInt() and 0x0F
        synchronized(lock) {
            keys[0] = bit(b1, 0); keys[1] = bit(b1, 1); keys[2] = bit(b1, 3); keys[3] = bit(b1, 4)
            keys[4] = bit(b1, 6); keys[5] = bit(b1, 7)
            keys[6] = trigger10(b, 10); keys[7] = trigger10(b, 12)
            keys[8] = bit(b2, 2); keys[9] = bit(b2, 3); keys[10] = bit(b2, 5); keys[11] = bit(b2, 6)
            keys[16] = bit(b2, 4)
            setHat(if (h in 1..8) h - 1 else 8)
            axes[0] = stick16(b, 2); axes[1] = stick16(b, 4)
            axes[2] = stick16(b, 6); axes[3] = stick16(b, 8)
        }
    }

    private fun trigger10(b: ByteArray, o: Int): Float {
        val v = (b[o].toInt() and 0xFF) or ((b[o + 1].toInt() and 0x03) shl 8)
        return if (v < 40) 0f else v / 1023f
    }

    private fun bit(v: Int, n: Int) = if ((v shr n) and 1 == 1) 1f else 0f

    private fun setHat(h: Int) {
        // 0 su, 1 su-destra, 2 destra, 3 giù-destra, 4 giù, 5 giù-sinistra, 6 sinistra, 7 su-sinistra, 8 nessuno
        keys[12] = if (h == 0 || h == 1 || h == 7) 1f else 0f
        keys[13] = if (h in 3..5) 1f else 0f
        keys[14] = if (h in 5..7) 1f else 0f
        keys[15] = if (h in 1..3) 1f else 0f
    }

    private fun dead(v: Float): Float = if (abs(v) < 0.10f) 0f else v.coerceIn(-1f, 1f)
    private fun stick16(b: ByteArray, o: Int): Float {
        val v = (b[o].toInt() and 0xFF) or ((b[o + 1].toInt() and 0xFF) shl 8)
        return dead((v - 32768) / 32768f)
    }
    private fun stick12x(b: ByteArray, o: Int): Float {
        val v = (b[o].toInt() and 0xFF) or ((b[o + 1].toInt() and 0x0F) shl 8)
        return dead((v - 2048) / 1600f)
    }
    private fun stick12y(b: ByteArray, o: Int): Float {
        val v = ((b[o + 1].toInt() and 0xFF) shr 4) or ((b[o + 2].toInt() and 0xFF) shl 4)
        return dead((v - 2048) / 1600f)
    }

    private fun hex(b: ByteArray, n: Int): String {
        val sb = StringBuilder(n * 3)
        for (k in 0 until n) sb.append(String.format(Locale.US, "%02x ", b[k].toInt() and 0xFF))
        return sb.toString().trim()
    }

    // ---------------------------------------------------------------- stato per i giochi

    /** Tasti (17) e assi (4) nello stesso formato di PadManager, o null se nessun pad. */
    fun snapshot(): Pair<FloatArray, FloatArray>? {
        if (name == null) return null
        synchronized(lock) { return Pair(keys.copyOf(), axes.copyOf()) }
    }

    // ---------------------------------------------------------------- menu e uscita dal gioco

    /**
     * Il pad diretto non è un dispositivo Android, quindi non manda tasti alle schermate.
     * Qui li simuliamo: nei menu croce/levetta, A e B; nel gioco solo Select, Start e Home (per uscire),
     * perché tasti e levette il gioco li legge già dallo stato.
     */
    private fun menuKeys() {
        val act = WheelKeys.current ?: return
        val inGame = act is GameActivity
        val now = BooleanArray(17)
        synchronized(lock) {
            for (k in 0 until 17) now[k] = keys[k] > 0.5f
            now[12] = now[12] || axes[1] < -0.6f
            now[13] = now[13] || axes[1] > 0.6f
            now[14] = now[14] || axes[0] < -0.6f
            now[15] = now[15] || axes[0] > 0.6f
        }
        // frecce tenute premute nei menu: dopo 450 ms si ripetono ogni 160 ms
        val t = SystemClock.uptimeMillis()
        if (!inGame) for (k in 12..15) {
            if (now[k] && menuDown[k]) {
                if (t >= repeatAt[k]) { repeatAt[k] = t + 160; send(act, menuCode(k, false), true); send(act, menuCode(k, false), false) }
            } else if (now[k]) repeatAt[k] = t + 450
        }
        for (k in 0 until 17) {
            if (now[k] == menuDown[k]) continue
            menuDown[k] = now[k]
            val code = menuCode(k, inGame)
            if (code != KeyEvent.KEYCODE_UNKNOWN) send(act, code, now[k])
        }
    }

    private fun releaseMenuKeys() {
        val act = WheelKeys.current
        for (k in 0 until 17) if (menuDown[k]) {
            menuDown[k] = false
            if (act != null) { val c = menuCode(k, act is GameActivity); if (c != KeyEvent.KEYCODE_UNKNOWN) send(act, c, false) }
        }
    }

    private val repeatAt = LongArray(17)

    private fun menuCode(k: Int, inGame: Boolean): Int = when (k) {
        8 -> KeyEvent.KEYCODE_BUTTON_SELECT
        9 -> KeyEvent.KEYCODE_BUTTON_START
        16 -> KeyEvent.KEYCODE_BUTTON_MODE
        else -> if (inGame) KeyEvent.KEYCODE_UNKNOWN else when (k) {
            0 -> KeyEvent.KEYCODE_BUTTON_A
            1 -> KeyEvent.KEYCODE_BUTTON_B
            12 -> KeyEvent.KEYCODE_DPAD_UP
            13 -> KeyEvent.KEYCODE_DPAD_DOWN
            14 -> KeyEvent.KEYCODE_DPAD_LEFT
            15 -> KeyEvent.KEYCODE_DPAD_RIGHT
            else -> KeyEvent.KEYCODE_UNKNOWN
        }
    }

    private fun send(act: Activity, code: Int, down: Boolean) {
        ui.post {
            if (act.isFinishing || WheelKeys.current !== act) return@post   // solo dentro MG4 Games in primo piano
            Nav.key(act, code, down)
        }
    }
}
