// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.content.pm.PackageManager
import java.util.Locale

/**
 * 0.7.6: software dell'infotainment su cui gira MG4 Games, con le stesse regole di MG4 Clima ed MG4 Energia.
 * - SWI68 (MG4 MY22) e SWI133 (MG4 Luxury MY24): servizio veicolo SAIC;
 * - SWI69 (MY23) e SWI132 (MY24): dati dell'auto dal CarService di Android (servizio caradapter).
 * Prima il nome del software (ro.build.mt2712.version), poi le app di sistema presenti e la loro cartella
 * (le MY24 hanno cartelle «_my24»). Non è una scelta dell'utente.
 */
object Modello {
    const val SWI68 = "SWI68"
    const val SWI69 = "SWI69"
    const val SWI132 = "SWI132"
    const val SWI133 = "SWI133"

    /** Software noti con un altro nome: {prefisso, modello}. */
    private val FAMIGLIE = arrayOf(arrayOf("SWI165", SWI68), arrayOf("DBI68", SWI68), arrayOf("SWI131", SWI69))
    private val APP_SAIC = arrayOf(
        "com.saicmotor.hmi.launcher", "com.saicmotor.hmi.systemsettings", "com.saicmotor.hmi.radio",
        "com.saicmotor.hmi.hvac", "com.saicmotor.hmi.vehiclesettings", "com.saicmotor.service.vehicle")

    @Volatile private var trovato: String? = null
    @Volatile var come: String = ""
        private set

    private fun prefisso(nome: String, p: String) = nome == p || nome.startsWith("$p-") || nome.startsWith("${p}_")

    /** Modello dal nome del software, null se il nome non dice niente. */
    fun daSoftware(sw: String): String? {
        val u = sw.trim().uppercase(Locale.ROOT)
        if (u.isEmpty()) return null
        for (m in arrayOf(SWI132, SWI133, SWI68, SWI69)) if (prefisso(u, m)) return m
        for (f in FAMIGLIE) if (prefisso(u, f[0])) return f[1]
        return null
    }

    fun software(): String = try {
        Class.forName("android.os.SystemProperties").getMethod("get", String::class.java)
            .invoke(null, "ro.build.mt2712.version")?.toString() ?: ""
    } catch (e: Throwable) { "" }

    @Synchronized fun get(c: Context): String {
        trovato?.let { return it }
        val sw = software()
        val m = daSoftware(sw)
        if (m != null) { come = "software $sw"; trovato = m; return m }
        val pm = c.packageManager
        val saic = APP_SAIC.asSequence().mapNotNull { cartella(pm, it) }.firstOrNull()
        val caradapter = cartella(pm, "com.saicmotor.caradapter") != null
        val homeMg = cartella(pm, "com.saicmotor.launcher")
        val r = when {
            caradapter || (homeMg != null && saic == null) -> {
                come = "app di sistema (caradapter)"
                if (my24(homeMg ?: cartella(pm, "com.saicmotor.hvac"))) SWI132 else SWI69
            }
            saic != null -> { come = "app di sistema (servizio veicolo SAIC)"; if (my24(saic)) SWI133 else SWI68 }
            else -> { come = "non riconosciuto (si usa SWI68)"; SWI68 }
        }
        trovato = r
        return r
    }

    /** Riga per i log: «SWI69 · software … (come)». */
    fun riga(c: Context): String {
        val m = get(c)
        val sw = software()
        return "$m · " + (if (sw.isEmpty()) "software non indicato" else "software $sw") +
            if (come.startsWith("software")) "" else " · $come"
    }

    private fun my24(dir: String?) = dir != null && dir.lowercase(Locale.ROOT).contains("_my24")

    private fun cartella(pm: PackageManager, pkg: String): String? = try {
        val p = pm.getApplicationInfo(pkg, PackageManager.MATCH_DISABLED_COMPONENTS).sourceDir ?: ""
        p.substringBeforeLast('/', p)
    } catch (e: Throwable) { null }
}
