package com.mg4.games

import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.os.Parcel
import android.os.SystemClock
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 0.7.4: si gioca solo ad auto ferma. Marcia e velocità si leggono dal servizio dell'auto come nel MG4 Launcher
 * (IHubService.getService("vehiclecondition"), IVehicleConditionService: 3 getCarSpeed, 5 getCarGear), una volta al
 * secondo su un thread di lavoro, solo mentre una schermata di MG4 Games è aperta. Il GPS serve solo come riserva.
 *
 * In marcia = velocità sopra 8 km/h oppure leva non in P. Senza dati validi (servizio assente, GPS muto) l'auto si
 * considera in marcia. Nessun comando all'auto: solo letture.
 */
object Guida {

    enum class Fonte(val log: String) { AUTO("auto"), GPS("GPS"), NESSUNA("nessuna"), PROVA("prova") }

    /** Marcia di getCarGear: 1 P, 2 R, 3 N, 4 D (come nel launcher). */
    const val GEAR_P = 1
    const val MAX_KMH = 8f
    private const val PARK_KMH_REBOOT = 1f
    private const val POLL_MS = 1000L
    private const val GPS_MAX_AGE_MS = 3000L

    private const val PKG = "com.saicmotor.service.vehicle"
    private const val ACTION = "com.saicmotor.service.vehicle.VehicleService"
    private const val HUB = "com.saicmotor.sdk.vehiclesettings.IHubService"
    private const val HUB_GET_SERVICE = 1
    private const val COND = "com.saicmotor.sdk.vehiclesettings.IVehicleConditionService"
    private const val COND_SPEED = 3
    private const val COND_GEAR = 5

    class Stato(val fonte: Fonte, val marcia: Int, val kmh: Float, val ora: Long) {
        /** Leva in P (solo con la fonte auto o prova: il GPS non conosce la marcia). */
        val inP get() = marcia == GEAR_P
        val inMarcia: Boolean get() = when (fonte) {
            Fonte.NESSUNA -> true
            Fonte.GPS -> kmh.isNaN() || kmh > MAX_KMH
            else -> kmh.isNaN() || kmh > MAX_KMH || marcia != GEAR_P
        }
        fun marciaNome() = when (marcia) { 1 -> "P"; 2 -> "R"; 3 -> "N"; 4 -> "D"; Int.MIN_VALUE -> "?"; else -> marcia.toString() }
        fun kmhNome() = if (kmh.isNaN()) "?" else String.format(Locale.US, "%.1f km/h", kmh)
    }

    @Volatile var stato = Stato(Fonte.NESSUNA, Int.MIN_VALUE, Float.NaN, 0L)
        private set

    /** True solo con una lettura recente (meno di 3 s) che dice auto ferma. */
    fun fermaOra(): Boolean { val s = stato; return SystemClock.uptimeMillis() - s.ora < 3000 && !s.inMarcia }
    /** True con una lettura recente che dice in marcia. */
    fun inMarciaOra(): Boolean { val s = stato; return SystemClock.uptimeMillis() - s.ora < 3000 && s.inMarcia }

    private val main = Handler(Looper.getMainLooper())
    private var thread: HandlerThread? = null
    private var bg: Handler? = null
    private lateinit var app: Context
    private var schermate = 0
    @Volatile private var hub: IBinder? = null
    @Volatile private var cond: IBinder? = null
    private var legato = false
    @Volatile private var avvio = 0L
    private var ultimoLog = ""
    private var ultimaPausa: String? = null
    private var gpsAcceso = false
    @Volatile private var gps: Location? = null
    @Volatile private var gpsOra = 0L

    fun init(ctx: Context) { app = ctx.applicationContext; aggiornaVerifica() }

    /** Una schermata di MG4 Games è in primo piano: le letture girano. Solo dal thread principale. */
    fun schermataAperta() {
        schermate++
        main.removeCallbacks(ferma)
        if (thread == null) {
            avvio = SystemClock.uptimeMillis()
            thread = HandlerThread("guida").also { it.start(); bg = Handler(it.looper) }
            lega()
            bg?.post(giro)
        }
    }

    /** Una schermata va in secondo piano: senza schermate per 10 s le letture si fermano. */
    fun schermataChiusa() {
        schermate = (schermate - 1).coerceAtLeast(0)
        if (schermate == 0) { main.removeCallbacks(ferma); main.postDelayed(ferma, 10_000) }
    }

    private val ferma = Runnable {
        val t = thread ?: return@Runnable
        val h = bg
        thread = null; bg = null
        // il collegamento al servizio dell'auto resta (costa niente): si fermano solo letture e GPS
        h?.removeCallbacksAndMessages(null)
        h?.post { spegniGps(); t.quitSafely() }
    }

    /** Il gioco è stato messo in pausa perché l'auto era in marcia (per la verifica). */
    fun pausaInMarcia() {
        ultimaPausa = SimpleDateFormat("HH:mm", Locale.US).format(Date())
        aggiornaVerifica()
    }

    private val conn = object : ServiceConnection {
        override fun onServiceConnected(n: ComponentName?, b: IBinder?) { hub = b; cond = null }
        override fun onServiceDisconnected(n: ComponentName?) { hub = null; cond = null }
    }

    /** Collegamento al servizio dell'auto, una volta sola per tutta la vita dell'app. Dal thread principale. */
    private fun lega() {
        if (legato) return
        legato = try {
            app.bindService(Intent(ACTION).setPackage(PKG), conn, Context.BIND_AUTO_CREATE)
        } catch (e: Exception) { false }
        if (!legato) Diag.put("guida.servizio", "servizio dell'auto non raggiungibile")
    }

    private val giro = object : Runnable {
        override fun run() {
            val s = leggi()
            if (s == null) { val h = bg; if (h != null && h.looper == Looper.myLooper()) h.postDelayed(this, 300); return }
            stato = s
            registra(s)
            // solo il thread attuale continua il giro (dopo uno stop e un nuovo avvio non si raddoppia)
            val h = bg
            if (h != null && h.looper == Looper.myLooper()) h.postDelayed(this, POLL_MS)
        }
    }

    /** Una lettura completa: prova (solo versione di prova), poi auto, poi GPS; altrimenti nessuna fonte. */
    private fun leggi(): Stato? {
        val ora = SystemClock.uptimeMillis()
        prova()?.let { return Stato(Fonte.PROVA, it.first, it.second, ora) }
        val auto = leggiAuto()
        if (auto != null) { spegniGps(); return Stato(Fonte.AUTO, auto.first, auto.second, ora) }
        // nei primi 3 s dopo l'avvio delle letture il servizio può non essere ancora collegato: si aspetta
        if (ora - avvio < 3000) return null
        accendiGps()
        val g = gps
        if (g != null && ora - gpsOra < GPS_MAX_AGE_MS && g.hasSpeed()) return Stato(Fonte.GPS, Int.MIN_VALUE, g.speed * 3.6f, ora)
        return Stato(Fonte.NESSUNA, Int.MIN_VALUE, Float.NaN, ora)
    }

    /** Marcia e velocità dal servizio dell'auto (null se non leggibili). Da un thread di lavoro. */
    private fun leggiAuto(): Pair<Int, Float>? = try {
        var c = cond
        if (c == null || !c.isBinderAlive) {
            val h = hub ?: throw IllegalStateException("servizio non collegato")
            c = chiama(h, HUB, HUB_GET_SERVICE, "vehiclecondition") { it.readStrongBinder() }
            cond = c
        }
        val kmh = Math.abs(chiama(c!!, COND, COND_SPEED, null) { it.readFloat() })
        val marcia = chiama(c, COND, COND_GEAR, null) { it.readInt() }
        if (kmh.isNaN() || marcia == Int.MIN_VALUE) null else Pair(marcia, kmh)
    } catch (e: Exception) { cond = null; null }

    private fun <T> chiama(b: IBinder, desc: String, code: Int, arg: String?, read: (Parcel) -> T): T {
        val data = Parcel.obtain(); val reply = Parcel.obtain()
        try {
            data.writeInterfaceToken(desc)
            if (arg != null) data.writeString(arg)
            b.transact(code, data, reply, 0)
            reply.readException()
            return read(reply)
        } finally { reply.recycle(); data.recycle() }
    }

    /**
     * Versione di PROVA (emulatore): valori finti dal file files/prova_guida.txt, «marcia velocità» (es. «1 0» = P ferma,
     * «4 30» = D a 30 km/h). Si rilegge a ogni giro, così si cambia con adb mentre l'app gira. Mai nell'APK per l'auto.
     */
    private fun prova(): Pair<Int, Float>? {
        if (!BuildConfig.DEBUG) return null
        return try {
            val f = java.io.File(app.filesDir, "prova_guida.txt")
            if (!f.exists()) return null
            val p = f.readText().trim().split(Regex("\\s+"))
            Pair(p[0].toInt(), p.getOrNull(1)?.toFloat() ?: 0f)
        } catch (e: Exception) { null }
    }

    private val gpsAscolto = object : LocationListener {
        override fun onLocationChanged(l: Location) { gps = l; gpsOra = SystemClock.uptimeMillis() }
        override fun onStatusChanged(p: String?, s: Int, e: Bundle?) {}
        override fun onProviderEnabled(p: String) {}
        override fun onProviderDisabled(p: String) {}
    }

    @SuppressLint("MissingPermission")
    private fun accendiGps() {
        if (gpsAcceso) return
        if (app.checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return
        gpsAcceso = try {
            val lm = app.getSystemService(Context.LOCATION_SERVICE) as LocationManager
            lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, gpsAscolto, Looper.myLooper()!!)
            true
        } catch (e: Exception) { false }
    }

    private fun spegniGps() {
        if (!gpsAcceso) return
        try { (app.getSystemService(Context.LOCATION_SERVICE) as LocationManager).removeUpdates(gpsAscolto) } catch (e: Exception) {}
        gpsAcceso = false; gps = null
    }

    /** Log solo quando cambia fonte o stato. */
    private fun registra(s: Stato) {
        val riga = "fonte ${s.fonte.log} · in marcia ${if (s.inMarcia) "sì" else "no"}"
        if (riga == ultimoLog) return
        ultimoLog = riga
        Diag.put("guida.stato", riga)
        Diag.event("guida.stato: $riga (marcia ${s.marciaNome()}, velocità ${s.kmhNome()})")
        aggiornaVerifica()
    }

    private fun aggiornaVerifica() {
        val s = stato
        val pausa = " · ultima pausa in marcia " + (ultimaPausa ?: "nessuna")
        Diag.put("verifica.guida", when {
            s.ora == 0L -> "non disponibile (nessuna lettura ancora)"
            s.fonte == Fonte.NESSUNA && LogUploader.notACar() != null -> "non disponibile (non è l'auto MG4)"
            s.fonte == Fonte.NESSUNA -> "✗ fonte velocità/marcia: nessuna (si considera in marcia)$pausa"
            s.fonte == Fonte.GPS -> "✓ fonte velocità/marcia: GPS (servizio dell'auto non raggiungibile)$pausa"
            else -> "✓ fonte velocità/marcia: ${s.fonte.log}$pausa"
        })
    }

    /**
     * Lettura sul momento per il riavvio dell'infotainment: solo dal servizio dell'auto (serve la marcia).
     * Da un thread di lavoro; aspetta fino a 3 s il collegamento. Ritorna (marcia, velocità) o null.
     */
    fun leggiPerRiavvio(): Pair<Int, Float>? {
        if (Looper.myLooper() == Looper.getMainLooper()) throw IllegalStateException("non dal thread principale")
        prova()?.let { return it }
        main.post { schermataAperta() }
        try {
            val fine = SystemClock.uptimeMillis() + 3000
            while (SystemClock.uptimeMillis() < fine) {
                leggiAuto()?.let { return it }
                SystemClock.sleep(200)
            }
            return null
        } finally { main.post { schermataChiusa() } }
    }

    /** Riavvio permesso solo in P e sotto 1 km/h. */
    fun riavvioPermesso(l: Pair<Int, Float>?) = l != null && l.first == GEAR_P && l.second < PARK_KMH_REBOOT
}
