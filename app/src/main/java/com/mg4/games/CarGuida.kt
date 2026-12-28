// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.content.pm.PackageManager
import android.os.Handler
import android.os.IBinder
import android.os.Looper

/**
 * 0.7.6: marcia e velocità dal CarService di Android (libreria di sistema android.car, letta via reflection perché non
 * è nell'SDK pubblico). È la fonte delle SWI69 e SWI132; sulle altre è la seconda scelta. Solo letture.
 * - PERF_VEHICLE_SPEED (m/s) protetta da CAR_SPEED, permesso «a richiesta» che l'app si concede da sola grazie alla
 *   chiave platform (GRANT_RUNTIME_PERMISSIONS), come MG4 Energia e il launcher SWI69;
 * - CURRENT_GEAR, se manca GEAR_SELECTION (VehicleGear: 4 = P), protette da CAR_POWERTRAIN (permesso di firma).
 */
object CarGuida {
    private const val PERF_VEHICLE_SPEED = 291504647
    private const val CURRENT_GEAR = 289408001
    private const val GEAR_SELECTION = 289408000
    private const val CAR_SPEED = "android.car.permission.CAR_SPEED"

    @Volatile private var car: Any? = null
    @Volatile private var props: Any? = null
    private var avviato = false

    /** Stato per i log («collegato», «android.car non disponibile», «velocità negata», …). */
    @Volatile var stato = "non avviato"
        private set

    /** Collegamento, una volta sola per la vita dell'app. Dal thread principale. */
    fun avvia(c: Context) {
        if (avviato) return
        avviato = true
        val ctx = c.applicationContext
        permessoVelocita(ctx)
        try {
            val cls = Class.forName("android.car.Car")
            val conn = object : ServiceConnection {
                override fun onServiceConnected(n: ComponentName?, b: IBinder?) {
                    props = try { cls.getMethod("getCarManager", String::class.java).invoke(car, "property") } catch (e: Throwable) { null }
                    segna(if (props != null) "collegato" else "collegato senza property manager")
                }
                override fun onServiceDisconnected(n: ComponentName?) { props = null; segna("scollegato") }
            }
            car = cls.getMethod("createCar", Context::class.java, ServiceConnection::class.java).invoke(null, ctx, conn)
            cls.getMethod("connect").invoke(car)
            stato = "collegamento…"
        } catch (e: Throwable) {
            car = null
            stato = "android.car non disponibile (${causa(e).javaClass.simpleName})"
        }
        Diag.put("guida.carservice", stato)
    }

    private fun permessoVelocita(ctx: Context) {
        if (ctx.checkSelfPermission(CAR_SPEED) == PackageManager.PERMISSION_GRANTED) { Diag.put("guida.permesso", "CAR_SPEED concesso"); return }
        try {
            val pm = ctx.packageManager
            pm.javaClass.getMethod("grantRuntimePermission", String::class.java, String::class.java, android.os.UserHandle::class.java)
                .invoke(pm, ctx.packageName, CAR_SPEED, android.os.Process.myUserHandle())
        } catch (e: Throwable) { Diag.event("guida: CAR_SPEED non concesso (${causa(e).javaClass.simpleName})") }
        val ok = ctx.checkSelfPermission(CAR_SPEED) == PackageManager.PERMISSION_GRANTED
        Diag.put("guida.permesso", if (ok) "CAR_SPEED concesso ora" else "CAR_SPEED non concesso dall'auto")
    }

    /** CURRENT_GEAR non c'è su questa auto: si legge solo GEAR_SELECTION (deciso alla prima lettura fallita). */
    @Volatile private var soloSelezione = false

    /**
     * (marcia VehicleGear, km/h) oppure null se il CarService non risponde. Marcia Int.MIN_VALUE = sconosciuta
     * (1.0.0: CURRENT_GEAR 0 da fermi su alcune SWI69, si prova GEAR_SELECTION). Da un thread di lavoro.
     */
    fun leggi(): Pair<Int, Float>? {
        val p = props ?: return null
        var corrente: Int? = null
        if (!soloSelezione) { corrente = intero(p, CURRENT_GEAR, null); if (corrente == null) soloSelezione = true }
        val selezione = if (corrente == null || corrente <= 0) intero(p, GEAR_SELECTION, "marcia") else null
        val marcia = GuidaRegole.marciaCarService(corrente, selezione)
        val ms = velocitaMs(p) ?: return null
        val da = when { corrente != null && corrente > 0 -> "CURRENT_GEAR"; selezione != null && selezione > 0 -> "GEAR_SELECTION"; else -> "nessuna (CURRENT_GEAR ${corrente ?: "-"}, GEAR_SELECTION ${selezione ?: "-"})" }
        segna("lettura riuscita (marcia da $da)")
        return Pair(marcia, Math.abs(ms) * 3.6f)
    }

    /** Velocità in km/h dal CarService (null se non si legge): serve anche alla fonte «stato auto SAIC». */
    fun velocitaKmh(): Float? { val p = props ?: return null; return velocitaMs(p)?.let { Math.abs(it) * 3.6f } }

    private fun velocitaMs(p: Any): Float? = decimale(p, PERF_VEHICLE_SPEED)

    private fun intero(p: Any, id: Int, nome: String?): Int? = try {
        p.javaClass.getMethod("getIntProperty", Int::class.javaPrimitiveType, Int::class.javaPrimitiveType).invoke(p, id, 0) as Int
    } catch (e: Throwable) { if (nome != null) segna("$nome non letta (${causa(e).javaClass.simpleName})"); null }

    private fun decimale(p: Any, id: Int): Float? = try {
        p.javaClass.getMethod("getFloatProperty", Int::class.javaPrimitiveType, Int::class.javaPrimitiveType).invoke(p, id, 0) as Float
    } catch (e: Throwable) { segna("velocità non letta (${causa(e).javaClass.simpleName})"); null }

    /** Nel log solo quando cambia (le letture sono una al secondo). */
    private fun segna(s: String) {
        if (s == stato) return
        stato = s
        Handler(Looper.getMainLooper()).post { Diag.put("guida.carservice", s) }
    }

    private fun causa(e: Throwable): Throwable = if (e is java.lang.reflect.InvocationTargetException && e.cause != null) e.cause!! else e
}

/**
 * 1.0.0: servizio stato auto SAIC (com.saicmotor.caradapter, CarAdapterService), lo stesso che usa il launcher SWI69:
 * hub ICarAdapterService, codice 1 con 11 = ICarStateService; lì 3 = isServiceReady, 5 = getGearState (1 P, 2 R, 3 N,
 * 4 e oltre D). Dà solo la marcia: la velocità viene dal CarService. Solo letture, nessun comando.
 */
object StatoAuto {
    private const val PKG = "com.saicmotor.caradapter"
    private const val ACTION = "com.saicmotor.caradapter.CarAdapterService"
    private const val HUB = "com.saicmotor.carapi.ICarAdapterService"
    private const val HUB_QUERY = 1
    private const val BIND_STATE = 11
    private const val STATE = "com.saicmotor.carapi.carstate.ICarStateService"
    private const val ST_READY = 3
    private const val ST_GEAR = 5

    @Volatile private var hub: IBinder? = null
    @Volatile private var st: IBinder? = null
    private var legato = false
    @Volatile var stato = "non avviato"; private set

    fun avvia(c: Context) {
        if (legato) return
        legato = try {
            c.applicationContext.bindService(Intent(ACTION).setPackage(PKG), object : ServiceConnection {
                override fun onServiceConnected(n: ComponentName?, b: IBinder?) { hub = b; st = null; stato = "collegato" }
                override fun onServiceDisconnected(n: ComponentName?) { hub = null; st = null; stato = "scollegato" }
            }, Context.BIND_AUTO_CREATE)
        } catch (e: Exception) { false }
        if (!legato) stato = "servizio non presente"
    }

    /** (marcia, km/h) oppure null. Da un thread di lavoro. */
    fun leggi(): Pair<Int, Float>? = try {
        var s = st
        if (s == null || !s.isBinderAlive) {
            val h = hub ?: throw IllegalStateException("non collegato")
            s = chiama(h, HUB, HUB_QUERY, BIND_STATE) { it.readStrongBinder() }
            st = s
        }
        val pronto = chiama(s!!, STATE, ST_READY, null) { it.readInt() } != 0
        val g = if (pronto) GuidaRegole.marciaAdattatore(chiama(s, STATE, ST_GEAR, null) { it.readInt() }) else Int.MIN_VALUE
        val kmh = CarGuida.velocitaKmh()
        stato = if (!pronto) "servizio non pronto" else if (kmh == null) "marcia letta, velocità no" else "lettura riuscita"
        if (kmh == null) null else Pair(g, kmh)
    } catch (e: Exception) { st = null; if (stato != "servizio non presente") stato = "non risponde (${e.javaClass.simpleName})"; null }

    private fun <T> chiama(b: IBinder, desc: String, code: Int, arg: Int?, read: (android.os.Parcel) -> T): T {
        val data = android.os.Parcel.obtain(); val reply = android.os.Parcel.obtain()
        try {
            data.writeInterfaceToken(desc)
            if (arg != null) data.writeInt(arg)
            b.transact(code, data, reply, 0)
            reply.readException()
            return read(reply)
        } finally { reply.recycle(); data.recycle() }
    }
}
