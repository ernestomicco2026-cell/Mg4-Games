// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import java.util.Locale

/**
 * Regola delle app MG4 (06/12): in Wi-Fi giochi ed emulatori si scaricano da soli; con la connessione dati
 * dell'auto (pochi MB) si chiede prima. Il catalogo (pochi kB) si legge sempre.
 * Wi-Fi = rete NOT_METERED o TRANSPORT_WIFI; tutto il resto, anche quando non si capisce, vale come dati.
 */
object Rete {

    private const val PREFS = "rete"
    private const val KEY_ASK = "chiedi_con_dati"
    private val ui = Handler(Looper.getMainLooper())

    /** Stato tenuto aggiornato dal sistema: lo legge anche il ciclo di scaricamento, senza costo. */
    @Volatile var wifi = false
        private set
    private var started = false
    private val onWifi = ArrayList<() -> Unit>()

    fun start(c: Context) {
        if (started) return
        started = true
        val app = c.applicationContext
        wifi = check(app)
        try {
            val cm = app.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
            cm.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
                override fun onCapabilitiesChanged(n: Network, caps: NetworkCapabilities) = update(isWifi(caps))
                override fun onLost(n: Network) = update(check(app))
            })
        } catch (e: Throwable) {
            Diag.error("rete", "controllo della rete non disponibile: ${e.javaClass.simpleName}")
        }
        Diag.put("rete", name())
        verify(app)
    }

    private fun update(now: Boolean) {
        val was = wifi
        wifi = now
        Diag.put("rete", name())
        if (now && !was) {
            Diag.event("aggiornamento.rete: torna il Wi-Fi")
            val list = synchronized(onWifi) { ArrayList(onWifi) }
            ui.post { list.forEach { it() } }
        } else if (!now && was) Diag.event("aggiornamento.rete: passa alla connessione dati")
    }

    private fun isWifi(caps: NetworkCapabilities?) = caps != null &&
        (caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) || caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI))

    /** Controllo diretto: rete attiva Wi-Fi o non a consumo. Se non si capisce: dati. */
    fun check(c: Context): Boolean = try {
        val cm = c.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        isWifi(cm.activeNetwork?.let { cm.getNetworkCapabilities(it) })
    } catch (e: Throwable) { false }

    fun name() = if (wifi) "wifi" else "dati"

    /** Per gli scaricamenti grossi (motore web, come MG4 Browser): senza rete non si chiede niente, si riprova. */
    enum class Kind { WIFI, DATA, NONE }
    fun kind(c: Context): Kind = try {
        val cm = c.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val n = cm.activeNetwork
        val caps = n?.let { cm.getNetworkCapabilities(it) }
        when {
            n == null -> Kind.NONE
            caps == null -> Kind.DATA
            !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) -> Kind.NONE
            isWifi(caps) -> Kind.WIFI
            else -> Kind.DATA
        }
    } catch (e: Throwable) { Kind.DATA }
    fun name(c: Context) = when (kind(c)) { Kind.WIFI -> "wifi"; Kind.DATA -> "dati"; Kind.NONE -> "nessuna rete" }
    fun label() = Txt.s(if (wifi) R.string.net_now_wifi else R.string.net_now_data)

    fun askOnData(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_ASK, true)
    fun setAskOnData(c: Context, on: Boolean) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_ASK, on).apply()
        Diag.event("aggiornamento.rete: domanda con i dati " + if (on) "accesa" else "spenta dall'utente")
        verify(c)
    }

    /** Chiamato quando torna il Wi-Fi (sul thread principale). */
    fun addWifiListener(l: () -> Unit) = synchronized(onWifi) { onWifi.add(l) }
    fun removeWifiListener(l: () -> Unit) = synchronized(onWifi) { onWifi.remove(l) }

    fun mb(bytes: Long): String = if (bytes < 1024 * 1024) "${(bytes + 1023) / 1024} KB"
        else String.format(Locale.US, "%.1f MB", bytes / 1048576.0)

    /** Riga di log: rete, cosa, peso, se si è chiesto e la risposta. */
    fun log(what: String, bytes: Long, asked: Boolean, answer: String) {
        val line = "${name()} · $what · ${mb(bytes)} · " + (if (asked) "chiesto" else "non chiesto") + " · $answer"
        Diag.put("aggiornamento.rete", line)
        Diag.event("aggiornamento.rete: $line")
        verify(null, asked, answer)
    }

    /**
     * Verifica nel log: la rete si riconosce e con i dati si chiede prima di scaricare.
     * ✗ solo se qualcosa è stato scaricato con i dati senza chiedere mentre la domanda era accesa.
     */
    private fun verify(c: Context?, asked: Boolean? = null, answer: String? = null) {
        val ask = c?.let { askOnData(it) } ?: lastAsk
        lastAsk = ask
        val v = when {
            asked == null -> "✓ rete riconosciuta: ${name()} (domanda con i dati " + (if (ask) "accesa" else "spenta") + ")"
            !wifi && ask && !asked && answer != "ripreso col Wi-Fi" -> "✗ scaricato con i dati senza chiedere"
            !wifi && asked -> "✓ con i dati ha chiesto prima ($answer)"
            wifi -> "✓ in Wi-Fi scaricato da solo"
            else -> "✓ con i dati senza domanda (spenta dall'utente)"
        }
        Diag.put("verifica.rete", v)
    }
    @Volatile private var lastAsk = true
}
