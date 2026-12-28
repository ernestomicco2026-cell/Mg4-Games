// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.bluetooth.BluetoothClass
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
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CopyOnWriteArraySet
import java.util.Locale
import kotlin.math.abs

/**
 * Pad Bluetooth letti direttamente dall'app, senza passare dal profilo pad di Android.
 *
 * Sulla MG4 il kernel va in panic quando Android crea il dispositivo di input di un pad Bluetooth
 * (uhid → hid_add_device, log del 25/11/2026). Qui il pad non diventa mai un dispositivo di input:
 * l'app apre da sola i due canali L2CAP del profilo HID (0x11 controllo, 0x13 dati), legge i pacchetti
 * e li passa ai giochi come un pad in più. Funziona solo dentro MG4 Games, ed è quello che serve.
 *
 * Dalla 0.7.0 i pad diretti possono essere due insieme (id -3 e -4), l'app ricorda tutti i pad già
 * collegati e li ricollega da sola mentre è aperta. Si collegano solo dispositivi che si presentano
 * come periferiche (pad): mai telefoni o altro (log del 29/11, un telefono collegato come pad).
 *
 * Formati: Switch Pro e compatibili (report 0x3F e 0x30), Xbox con Bluetooth classico e compatibili
 * (report 0x01 da 16 byte), PS4 e compatibili "Wireless Controller" (report 0x01 corto e 0x11).
 * Gli altri finiscono nel log così come arrivano, e l'app dice che il pad non è supportato.
 *
 * Nei log niente nomi dei pad né indirizzi completi: solo famiglia e ultimi 4 caratteri (PadLog).
 */
object DirectPad {

    const val ID = -3
    const val MAX = 2
    private const val PSM_CTRL = 0x11
    private const val PSM_INTR = 0x13
    private const val PREFS = "pad_diretto"
    private const val MAX_REMEMBERED = 6

    enum class Fmt(val label: String) { NONE("?"), SWITCH("Switch"), XBOX("Xbox"), PS4("PS4") }

    /** Un pad collegato. [slot] 0 o 1: id per i giochi -3 o -4. */
    class Session(val dev: BluetoothDevice, val label: String, val ctrl: BluetoothSocket, val intr: BluetoothSocket, val slot: Int) {
        val address: String = dev.address
        val key = "bt:" + dev.address
        val id get() = ID - slot
        val tag = PadLog.tag(label, dev.address)
        val keys = FloatArray(17)
        val axes = FloatArray(4)
        @Volatile var fmt = Fmt.NONE
        val since = SystemClock.uptimeMillis()
        var reportsLogged = 0
        val idsSeen = HashSet<Int>()
        var lastButtons = -1
        var buttonsLogged = 0
        /** PS4 compatibili: bit fermi a 1 dal collegamento (alcuni cloni li tengono sempre accesi). */
        var ps4Rest = -1
    }

    data class Snap(val id: Int, val key: String, val label: String, val tag: String, val keys: FloatArray, val axes: FloatArray)

    private val sessions = CopyOnWriteArrayList<Session>()
    /**
     * 0.7.3 (log 36dff2b7 del 07/12): un collegamento in uscita sullo stesso canale (0x11) lascia nello stack Bluetooth
     * dell'auto una registrazione "in uscita" che poi intercetta il pad quando è lui a chiamare (Service ID 55,
     * is_orig 1, poi l2c_link_timeout). Quindi: con i canali in ascolto attivi non si chiama il pad in automatico,
     * un solo tentativo alla volta, e dopo ogni tentativo in uscita i canali in ascolto si riaprono.
     */
    @Volatile var listening = false
        private set
    @Volatile private var servers: Pair<BluetoothServerSocket, BluetoothServerSocket>? = null
    @Volatile private var relistenWhy: String? = null
    @Volatile private var pairingUntil = 0L
    private var waitLogged = false
    private val reopenTimes = java.util.ArrayDeque<Long>()

    /** Chiude i canali in ascolto: il ciclo di ascolto li riapre subito, registrati di nuovo da zero. */
    fun relisten(why: String) {
        relistenWhy = why
        servers?.let { closeQuiet(it.first); closeQuiet(it.second) }
    }

    /** Accoppiamento in corso o appena finito: per [ms] niente collegamenti in uscita, si aspetta che il pad chiami. */
    fun pairingWindow(ms: Long) { pairingUntil = SystemClock.elapsedRealtime() + ms }
    private val connecting = ConcurrentHashMap.newKeySet<String>()
    private val quietFails = ConcurrentHashMap<String, Int>()
    private val refusedLogged = ConcurrentHashMap.newKeySet<String>()

    /** Nome del primo pad collegato, null se nessuno (per le schermate fatte per un pad solo). */
    val name: String? get() = sessions.firstOrNull()?.label
    fun names(): List<String> = sessions.map { it.label }
    fun tags(): List<String> = sessions.map { it.tag + " (" + it.fmt.label + ")" }
    fun count() = sessions.size
    fun isConnected(addr: String) = sessions.any { it.address == addr }
    fun formatOf(addr: String): Fmt? = sessions.firstOrNull { it.address == addr }?.fmt

    /** Stato leggibile, per la schermata Collega pad e il log. */
    @Volatile var status: String = Txt.s(R.string.dp_idle)
        private set
    /** true se l'ultimo collegamento chiesto dall'utente non è riuscito, o se il pad non è supportato. */
    @Volatile var failed = false
        private set

    private val lock = Any()
    private val ui = Handler(Looper.getMainLooper())
    private val listeners = CopyOnWriteArraySet<() -> Unit>()
    private lateinit var app: Context
    private val menuDown = BooleanArray(17)

    fun addListener(l: () -> Unit) { listeners.add(l) }
    fun removeListener(l: () -> Unit) { listeners.remove(l) }

    private fun changed(s: String? = null, fail: Boolean = false) {
        if (s != null) { status = s; failed = fail }
        Diag.put("bt.diretto", status)
        Diag.put("pad.bt", if (sessions.isEmpty()) "nessun pad diretto" else tags().joinToString(", "))
        ui.post { listeners.forEach { it() } }
    }

    // ---------------------------------------------------------------- pad ricordati

    /** Indirizzi dei pad già collegati almeno una volta (dal più recente). */
    fun remembered(): List<String> {
        val p = app.getSharedPreferences(PREFS, 0)
        val list = (p.getString("addrs", null) ?: "").split(',').filter { it.length == 17 }.toMutableList()
        p.getString("addr", null)?.let { if (it.length == 17 && it !in list) list.add(it) }  // fino alla 0.6.1 un pad solo
        return list
    }

    private fun remember(d: BluetoothDevice) {
        val list = remembered().toMutableList()
        list.remove(d.address); list.add(0, d.address)
        app.getSharedPreferences(PREFS, 0).edit()
            .putString("addrs", list.take(MAX_REMEMBERED).joinToString(","))
            .remove("addr").apply()
    }

    /** Dimentica un pad (o tutti, con null) e lo stacca se è collegato. */
    fun forget(addr: String? = null) {
        val list = if (addr == null) emptyList() else remembered().filter { it != addr }
        app.getSharedPreferences(PREFS, 0).edit().putString("addrs", list.joinToString(",")).remove("addr").apply()
        sessions.filter { addr == null || it.address == addr }.forEach { closeSession(it) }
        Diag.event("pad.bt: dimenticato " + (addr?.let { PadLog.tag(null, it) } ?: "tutti i pad"))
        changed(Txt.s(R.string.dp_forgotten))
    }

    // ---------------------------------------------------------------- avvio e ricollegamento

    fun start(c: Context) {
        app = c.applicationContext
        Thread({
            // il ripristino del profilo pad di sistema (App) deve finire prima di prendere i canali
            SystemClock.sleep(20_000)
            listen()
            while (true) {
                try { reconnectRound() } catch (e: Throwable) { }
                SystemClock.sleep(8_000)
            }
        }, "pad-diretto").apply { isDaemon = true; start() }
    }

    /** Solo con MG4 Games in primo piano: un pad ricordato, associato e non collegato, uno alla volta. */
    private fun reconnectRound() {
        if (Volante.schermata == null || sessions.size >= MAX || connecting.isNotEmpty()) return
        if (SystemClock.elapsedRealtime() < pairingUntil) return
        // con i canali in ascolto è il pad a chiamare l'auto quando si accende: chiamarlo noi rovina l'ascolto
        if (listening) {
            if (!waitLogged && remembered().isNotEmpty()) { waitLogged = true; Diag.event("pad.bt: ricollegamento: aspetto che il pad chiami l'auto (canali in ascolto), nessun tentativo in uscita") }
            return
        }
        val a = BtAdapter.get() ?: return
        if (!a.isEnabled || a.isDiscovering) return
        for (addr in remembered()) {
            if (isConnected(addr)) continue
            val d = try { a.getRemoteDevice(addr) } catch (e: Exception) { null } ?: continue
            if (d.bondState != BluetoothDevice.BOND_BONDED) continue
            connect(d, quiet = true)
            return
        }
    }

    // ---------------------------------------------------------------- collegamento in uscita

    /** Solo periferiche (pad, joystick): i telefoni e il resto non si collegano mai. */
    fun isPad(d: BluetoothDevice): Boolean {
        val c = try { d.bluetoothClass } catch (e: Exception) { null } ?: return true  // classe ignota: si prova
        return c.majorDeviceClass == BluetoothClass.Device.Major.PERIPHERAL
    }

    /**
     * Collega un pad già associato, in un thread a parte; l'esito arriva con lo stato.
     * Chiesto dall'utente: fino a 3 tentativi (il primo spesso fallisce subito dopo l'associazione,
     * log del 28/11). Ricollegamento automatico ([quiet]): un tentativo, e nel log solo il primo errore di fila.
     */
    fun connect(d: BluetoothDevice, quiet: Boolean = false) {
        val tag = PadLog.tag(d.name, d.address)
        if (isConnected(d.address)) return
        if (sessions.size >= MAX) { if (!quiet) changed(Txt.s(R.string.dp_full, MAX), fail = true); return }
        if (!isPad(d)) {
            if (!quiet) { Diag.event("pad.bt: $tag non è un pad, non lo collego"); changed(Txt.s(R.string.dp_not_pad), fail = true) }
            return
        }
        // un solo tentativo alla volta, mai durante un accoppiamento
        if (connecting.isNotEmpty()) { if (!quiet) Diag.event("pad.bt: tentativo verso $tag non avviato: ce n'è già uno in corso"); return }
        if (quiet && SystemClock.elapsedRealtime() < pairingUntil) return
        if (!connecting.add(d.address)) return
        remember(d)
        Thread({
            val label = d.name ?: Txt.s(R.string.pad_bt)
            if (!quiet) changed(Txt.s(R.string.dp_connecting, label))
            val tries = if (quiet) 1 else 3
            var last: Throwable? = null
            for (t in 1..tries) {
                try {
                    Diag.event("pad.bt: tentativo in uscita $t/$tries verso $tag")
                    BtAdapter.get()?.cancelDiscovery()
                    val c = open(d, PSM_CTRL)
                    val i = try { open(d, PSM_INTR) } catch (e: IOException) { closeQuiet(c); throw e }
                    connecting.remove(d.address)
                    quietFails.remove(d.address)
                    relisten("dopo un collegamento in uscita riuscito")
                    session(c, i, d, label, if (quiet) "ricollegato dall'app" else "in uscita, tentativo $t")
                    return@Thread
                } catch (e: Throwable) {
                    last = e
                    if (t < tries) {
                        Diag.event("pad.bt: tentativo $t verso $tag non riuscito (${why(e)}), riprovo")
                        SystemClock.sleep(1_500L * t)
                    }
                }
            }
            connecting.remove(d.address)
            relisten("dopo un tentativo in uscita non riuscito")
            val e = last ?: IOException("?")
            if (quiet) {
                val n = (quietFails[d.address] ?: 0) + 1
                quietFails[d.address] = n
                if (n == 1 || n % 20 == 0) Diag.event("pad.bt: ricollegamento automatico a $tag non riuscito (${why(e)}), tentativi $n: si riprova finché l'app è aperta")
            } else {
                Diag.event("pad.bt: collegamento a $tag non riuscito dopo $tries tentativi (${why(e)})")
                changed(Txt.s(R.string.dp_failed, why(e)), fail = true)
            }
        }, "pad-diretto-collega").start()
    }

    private fun why(e: Throwable) = (e.cause ?: e).let { it.javaClass.simpleName + (it.message?.let { m -> ": " + m.take(80) } ?: "") }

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
                this.servers = servers
                listening = true
                Diag.event("pad diretto: in ascolto sui canali 0x11 e 0x13")
                while (true) {
                    var c: BluetoothSocket? = null
                    try {
                        c = servers.first.accept()
                        val d = c.remoteDevice
                        if (!isPad(d)) {
                            closeQuiet(c)
                            try { closeQuiet(servers.second.accept(2_000)) } catch (e: Throwable) { }   // il suo secondo canale, se arriva
                            if (refusedLogged.add(d.address)) Diag.event("pad.bt: rifiutato un collegamento in entrata da un dispositivo che non è un pad (${PadLog.tag(null, d.address)})")
                            continue
                        }
                        Diag.event("pad.bt: il pad ${PadLog.tag(d.name, d.address)} chiama l'auto (canale 0x11), aspetto il canale 0x13")
                        val i = servers.second.accept(15_000)
                        if (i.remoteDevice.address != d.address || isConnected(d.address) || sessions.size >= MAX) {
                            closeQuiet(c); closeQuiet(i); continue
                        }
                        remember(d)
                        quietFails.remove(d.address)
                        val label = d.name ?: Txt.s(R.string.pad_bt)
                        val cc = c
                        c = null
                        Thread({ session(cc, i, d, label, "in entrata") }, "pad-diretto-entrata").start()
                    } catch (e: Throwable) {
                        // chiusi da noi (relisten) o dal Bluetooth: si riaprono SUBITO (prima: dopo 3 errori e 9 s,
                        // e intanto il pad che chiamava trovava i canali chiusi)
                        // (anche il canale 0x13 che non arriva entro 15 s: si chiude il primo e si riapre tutto)
                        c?.let { closeQuiet(it) }
                        break
                    }
                }
                listening = false
                this.servers = null
                closeQuiet(servers.first); closeQuiet(servers.second)
                val why = relistenWhy ?: "il Bluetooth li ha chiusi"
                relistenWhy = null
                // niente raffiche: al massimo 6 riaperture al minuto, poi una pausa di 30 s
                val now = SystemClock.elapsedRealtime()
                synchronized(reopenTimes) {
                    reopenTimes.addLast(now)
                    while (reopenTimes.isNotEmpty() && now - reopenTimes.first > 60_000) reopenTimes.removeFirst()
                }
                Diag.event("pad diretto: canali in ascolto chiusi ($why), li riapro")
                SystemClock.sleep(if (reopenTimes.size > 6) 30_000 else 1_000)
            }
        }, "pad-diretto-ascolto").apply { isDaemon = true; start() }
    }

    // ---------------------------------------------------------------- sessione e lettura

    private fun session(c: BluetoothSocket, i: BluetoothSocket, d: BluetoothDevice, label: String, how: String) {
        val slot = synchronized(lock) {
            val used = sessions.map { it.slot }.toSet()
            val free = (0 until MAX).firstOrNull { it !in used }
            if (free == null) { closeQuiet(c); closeQuiet(i); return }
            free
        }
        val s = Session(d, label, c, i, slot)
        sessions.add(s)
        Diag.event("pad.bt: ${s.tag} collegato ($how), pad diretti: ${sessions.size}")
        changed(Txt.s(R.string.dp_connected, label))
        Players.padsChanged()
        // se dopo 5 secondi nessun pacchetto è stato riconosciuto, il formato non è supportato
        ui.postDelayed({
            if (sessions.contains(s) && s.fmt == Fmt.NONE) {
                Diag.event("pad.bt: formato di ${s.tag} non riconosciuto (${s.idsSeen.joinToString { "0x" + Integer.toHexString(it) }}): pad non supportato")
                changed(Txt.s(R.string.dp_unsupported, label), fail = true)
            }
        }, 5_000)
        val buf = ByteArray(512)
        var why = "fine dei dati"
        try {
            val input = i.inputStream
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                if (n > 0) handle(s, buf, n)
            }
        } catch (e: IOException) {
            why = e.message?.take(80) ?: "errore"
        } finally {
            if (sessions.remove(s)) {
                Diag.event("pad.bt: ${s.tag} staccato ($why), pad diretti: ${sessions.size}")
                closeQuiet(s.intr); closeQuiet(s.ctrl)
                releaseMenuKeys()
                changed(Txt.s(R.string.dp_disconnected, label))
                Players.padsChanged()
            }
        }
    }

    private fun closeSession(s: Session) {
        closeQuiet(s.intr); closeQuiet(s.ctrl)   // il thread di lettura esce e fa il resto
    }

    private fun closeQuiet(s: java.io.Closeable?) = try { s?.close() } catch (e: Exception) { }

    private fun handle(s: Session, b: ByteArray, n: Int) {
        val hdr = b[0].toInt() and 0xFF
        val id = if (n > 1) b[1].toInt() and 0xFF else -1
        // i primi pacchetti, e il primo di ogni tipo, finiscono nel log: servono a rifinire la lettura
        if (s.reportsLogged < 30 || s.idsSeen.add(id)) {
            s.reportsLogged++
            s.idsSeen.add(id)
            Diag.event("pad diretto: report " + hex(b, minOf(n, 64)))
        }
        if (hdr != 0xA1) return              // non è un pacchetto di dati in ingresso
        val f = when (id) {
            0x3F -> if (n >= 13) { switchSimple(s, b); Fmt.SWITCH } else null
            0x30, 0x21, 0x31 -> if (n >= 13) { switchFull(s, b); Fmt.SWITCH } else null
            0x01 -> when {
                n >= 18 -> { xbox(s, b); Fmt.XBOX }
                n >= 9 -> { ps4(s, b, n, 2); Fmt.PS4 }
                else -> null
            }
            0x11 -> if (n >= 13) { ps4(s, b, n, 4); Fmt.PS4 } else null
            else -> null
        }
        if (f != null && s.fmt != f) {
            s.fmt = f
            Diag.event("pad.bt: ${s.tag} formato ${f.label} riconosciuto")
            if (failed) changed(Txt.s(R.string.dp_connected, s.label)) else changed()
        }
        menuKeys()
    }

    /** Switch Pro Controller, report semplice: si riceve senza chiedere nulla al pad. */
    private fun switchSimple(s: Session, b: ByteArray) {
        val b1 = b[2].toInt(); val b2 = b[3].toInt(); val hat = b[4].toInt() and 0x0F
        synchronized(lock) {
            val k = s.keys
            // posizione, non lettera: in basso, a destra, a sinistra, in alto (come la Gamepad API)
            k[0] = bit(b1, 0); k[1] = bit(b1, 1); k[2] = bit(b1, 2); k[3] = bit(b1, 3)
            k[4] = bit(b1, 4); k[5] = bit(b1, 5); k[6] = bit(b1, 6); k[7] = bit(b1, 7)
            k[8] = bit(b2, 0); k[9] = bit(b2, 1); k[10] = bit(b2, 2); k[11] = bit(b2, 3)
            k[16] = bit(b2, 4)
            setHat(k, hat)
            s.axes[0] = stick16(b, 5); s.axes[1] = stick16(b, 7)
            s.axes[2] = stick16(b, 9); s.axes[3] = stick16(b, 11)
        }
        logButtons(s, (b1 and 0xFF) or ((b2 and 0xFF) shl 8), hat)
    }

    /** Switch Pro Controller, report completo (60 al secondo, levette a 12 bit). */
    private fun switchFull(s: Session, b: ByteArray) {
        val r = b[4].toInt(); val sh = b[5].toInt(); val l = b[6].toInt()
        synchronized(lock) {
            val k = s.keys
            k[0] = bit(r, 2); k[1] = bit(r, 3); k[2] = bit(r, 0); k[3] = bit(r, 1)   // B A Y X
            k[4] = bit(l, 6); k[5] = bit(r, 6); k[6] = bit(l, 7); k[7] = bit(r, 7)
            k[8] = bit(sh, 0); k[9] = bit(sh, 1); k[10] = bit(sh, 3); k[11] = bit(sh, 2)
            k[16] = bit(sh, 4)
            k[12] = bit(l, 1); k[13] = bit(l, 0); k[14] = bit(l, 3); k[15] = bit(l, 2)
            s.axes[0] = stick12x(b, 7); s.axes[1] = -stick12y(b, 7)
            s.axes[2] = stick12x(b, 10); s.axes[3] = -stick12y(b, 10)
        }
        logButtons(s, (r and 0xFF) or ((sh and 0xFF) shl 8) or ((l and 0xFF) shl 16), -1)
    }

    /**
     * Controller Xbox con Bluetooth classico (e compatibili), report 0x01 da 16 byte:
     * levette 4 x 16 bit (centro 32768, Y verso il basso), grilletti 2 x 10 bit, croce 1-8 (0 = niente),
     * tasti con lo schema del firmware classico: A=0 B=1 X=3 Y=4 LB=6 RB=7 / View=2 Menu=3 Xbox=4 L3=5 R3=6.
     * Il 28/11 il compatibile di Ernesto ha mandato proprio questo formato (A=01, B=02).
     */
    private fun xbox(s: Session, b: ByteArray) {
        val b1 = b[15].toInt() and 0xFF; val b2 = b[16].toInt() and 0xFF; val b3 = b[17].toInt() and 0xFF
        val h = b[14].toInt() and 0x0F
        synchronized(lock) {
            val k = s.keys
            k[0] = bit(b1, 0); k[1] = bit(b1, 1); k[2] = bit(b1, 3); k[3] = bit(b1, 4)
            k[4] = bit(b1, 6); k[5] = bit(b1, 7)
            k[6] = trigger10(b, 10); k[7] = trigger10(b, 12)
            k[8] = bit(b2, 2); k[9] = bit(b2, 3); k[10] = bit(b2, 5); k[11] = bit(b2, 6)
            k[16] = bit(b2, 4)
            setHat(k, if (h in 1..8) h - 1 else 8)
            s.axes[0] = stick16(b, 2); s.axes[1] = stick16(b, 4)
            s.axes[2] = stick16(b, 6); s.axes[3] = stick16(b, 8)
        }
        logButtons(s, b1 or (b2 shl 8) or (b3 shl 16), h)
    }

    /**
     * PS4 e compatibili ("Wireless Controller"). [o] è la posizione della levetta sinistra X:
     * 2 nel report corto 0x01, 4 nel report completo 0x11. Poi RX RY, un byte con croce (0-7, 8 = niente)
     * e quadrato/croce/cerchio/triangolo, un byte L1 R1 L2 R2 Share Options L3 R3, un byte PS, i grilletti.
     * I bit già accesi al collegamento non contano finché non si spengono una volta (log del 29/11:
     * un compatibile teneva fissi 0x10 e 0x01).
     */
    private fun ps4(s: Session, b: ByteArray, n: Int, o: Int) {
        if (n < o + 7) return
        val b1 = b[o + 4].toInt() and 0xFF; val b2 = b[o + 5].toInt() and 0xFF; val b3 = b[o + 6].toInt() and 0xFF
        val raw = (b1 and 0xF0) or (b2 shl 8) or ((b3 and 0x01) shl 16)
        s.ps4Rest = if (s.ps4Rest < 0) raw else s.ps4Rest and raw
        val v = raw and s.ps4Rest.inv()
        val lt = if (n > o + 7) (b[o + 7].toInt() and 0xFF) / 255f else 0f
        val rt = if (n > o + 8) (b[o + 8].toInt() and 0xFF) / 255f else 0f
        synchronized(lock) {
            val k = s.keys
            k[0] = bit(v, 5); k[1] = bit(v, 6); k[2] = bit(v, 4); k[3] = bit(v, 7)        // croce cerchio quadrato triangolo
            k[4] = bit(v, 8); k[5] = bit(v, 9)
            k[6] = maxOf(bit(v, 10), if (lt > 0.15f) lt else 0f); k[7] = maxOf(bit(v, 11), if (rt > 0.15f) rt else 0f)
            k[8] = bit(v, 12); k[9] = bit(v, 13); k[10] = bit(v, 14); k[11] = bit(v, 15)
            k[16] = bit(v, 16)
            setHat(k, b1 and 0x0F)
            s.axes[0] = stick8(b, o); s.axes[1] = stick8(b, o + 1)
            s.axes[2] = stick8(b, o + 2); s.axes[3] = stick8(b, o + 3)
        }
        logButtons(s, v, b1 and 0x0F)
    }

    /** I primi 60 cambi di tasti di ogni pad finiscono nel log (per rifinire la lettura con i dati veri). */
    private fun logButtons(s: Session, all: Int, hat: Int) {
        val v = all or ((hat and 0xFF) shl 24)
        if (v != s.lastButtons && s.buttonsLogged < 60) {
            s.buttonsLogged++
            Diag.event(String.format(Locale.US, "pad.bt: %s tasti %06x croce %d", s.tag, all and 0xFFFFFF, hat))
        }
        s.lastButtons = v
    }

    private fun trigger10(b: ByteArray, o: Int): Float {
        val v = (b[o].toInt() and 0xFF) or ((b[o + 1].toInt() and 0x03) shl 8)
        return if (v < 40) 0f else v / 1023f
    }

    private fun bit(v: Int, n: Int) = if ((v shr n) and 1 == 1) 1f else 0f

    private fun setHat(k: FloatArray, h: Int) {
        // 0 su, 1 su-destra, 2 destra, 3 giù-destra, 4 giù, 5 giù-sinistra, 6 sinistra, 7 su-sinistra, 8 nessuno
        k[12] = if (h == 0 || h == 1 || h == 7) 1f else 0f
        k[13] = if (h in 3..5) 1f else 0f
        k[14] = if (h in 5..7) 1f else 0f
        k[15] = if (h in 1..3) 1f else 0f
    }

    /** Zona morta delle levette: i pad economici a riposo stanno anche al 10% dal centro. */
    private fun dead(v: Float): Float = if (abs(v) < 0.12f) 0f else v.coerceIn(-1f, 1f)
    private fun stick8(b: ByteArray, o: Int): Float = dead(((b[o].toInt() and 0xFF) - 128) / 127f)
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

    /** Stato dei pad diretti, nell'ordine dei posti (-3 poi -4), nello stesso formato di PadManager. */
    fun snapshots(): List<Snap> = synchronized(lock) {
        sessions.sortedBy { it.slot }.map { Snap(it.id, it.key, it.label, it.tag, it.keys.copyOf(), it.axes.copyOf()) }
    }

    // ---------------------------------------------------------------- menu e uscita dal gioco

    /**
     * Il pad diretto non è un dispositivo Android, quindi non manda tasti alle schermate.
     * Qui li simuliamo (tutti i pad diretti insieme): nei menu croce/levetta, A e B; nel gioco solo
     * Select, Start e Home (per uscire), perché tasti e levette il gioco li legge già dallo stato.
     */
    private fun menuKeys() {
        val act = Volante.schermata ?: return
        val inGame = act is GameActivity && !act.menuAperto()   // 1.0.0: menu di pausa retro come un menu
        val now = BooleanArray(17)
        synchronized(lock) {
            for (s in sessions) {
                for (k in 0 until 17) now[k] = now[k] || s.keys[k] > 0.5f
                now[12] = now[12] || s.axes[1] < -0.6f
                now[13] = now[13] || s.axes[1] > 0.6f
                now[14] = now[14] || s.axes[0] < -0.6f
                now[15] = now[15] || s.axes[0] > 0.6f
            }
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
        val act = Volante.schermata
        for (k in 0 until 17) if (menuDown[k]) {
            menuDown[k] = false
            if (act != null) { val c = menuCode(k, act is GameActivity && !act.menuAperto()); if (c != KeyEvent.KEYCODE_UNKNOWN) send(act, c, false) }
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
            2 -> KeyEvent.KEYCODE_BUTTON_X
            3 -> KeyEvent.KEYCODE_BUTTON_Y
            12 -> KeyEvent.KEYCODE_DPAD_UP
            13 -> KeyEvent.KEYCODE_DPAD_DOWN
            14 -> KeyEvent.KEYCODE_DPAD_LEFT
            15 -> KeyEvent.KEYCODE_DPAD_RIGHT
            else -> KeyEvent.KEYCODE_UNKNOWN
        }
    }

    private fun send(act: Activity, code: Int, down: Boolean) {
        ui.post {
            if (act.isFinishing || Volante.schermata !== act) return@post   // solo dentro MG4 Games in primo piano
            Nav.key(act, code, down)
        }
    }
}

/** Nomi dei pad per i log: solo la famiglia e gli ultimi 4 caratteri dell'indirizzo, mai il nome completo. */
object PadLog {
    fun family(name: String?): String {
        val n = (name ?: "").lowercase(Locale.ROOT)
        return when {
            n.contains("xbox") -> "Xbox"
            n.contains("pro controller") || n.contains("nintendo") || n.contains("joy-con") -> "Switch"
            n.contains("wireless controller") || n.contains("dualshock") || n.contains("dualsense") || n.contains("ps4") || n.contains("ps5") -> "PS4/PS5"
            n.contains("8bitdo") -> "8BitDo"
            n.contains("gamesir") -> "GameSir"
            n.isEmpty() -> "dispositivo"
            else -> "pad generico"
        }
    }

    fun tag(name: String?, addr: String?): String {
        val tail = (addr ?: "").replace(":", "").takeLast(4)
        return family(name) + (if (tail.isEmpty()) "" else " …$tail")
    }
}
