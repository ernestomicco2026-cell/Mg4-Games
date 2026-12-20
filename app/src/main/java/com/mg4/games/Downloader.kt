// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper

/**
 * Tutti gli scaricamenti dal catalogo (giochi ed emulatori) passano da qui, con la regola della rete:
 * - in Wi-Fi partono da soli;
 * - con la connessione dati si chiede prima, con il peso ("Più tardi" di serie);
 * - se a metà il Wi-Fi passa ai dati: pausa e domanda; quando torna il Wi-Fi si riprende da dove era.
 */
object Downloader {

    class Job(val e: CatalogEntry, val what: String) {
        @Volatile var pct = 0
        @Volatile var running = false
        @Volatile var paused = false
    }

    private val ui = Handler(Looper.getMainLooper())
    private val jobs = HashMap<String, Job>()
    private val listeners = ArrayList<(String) -> Unit>()
    private var app: Context? = null

    fun start(c: Context) {
        if (app != null) return
        app = c.applicationContext
        Rete.addWifiListener { resumePaused() }
    }

    fun job(id: String): Job? = synchronized(jobs) { jobs[id] }
    fun busy(id: String) = job(id)?.running == true
    fun paused(id: String) = job(id)?.paused == true

    /** Avvisato (sul thread principale) a ogni cambiamento di uno scaricamento: avanzamento, pausa, fine. */
    fun addListener(l: (String) -> Unit) = synchronized(listeners) { listeners.add(l) }
    fun removeListener(l: (String) -> Unit) = synchronized(listeners) { listeners.remove(l) }
    private fun changed(id: String) = ui.post { synchronized(listeners) { ArrayList(listeners) }.forEach { it(id) } }

    /**
     * Chiede di scaricare [e] dalla schermata [act]. [what] va nel log ("gioco 2048", "emulatore sms").
     * [onDone] arriva solo se lo scaricamento parte adesso e finisce (null = installato, altrimenti l'errore).
     */
    fun request(act: Activity, e: CatalogEntry, what: String, onDone: ((Throwable?) -> Unit)? = null) {
        val c = act.applicationContext
        start(c)
        val job = synchronized(jobs) { jobs.getOrPut(e.id) { Job(e, what) } }
        if (job.running) return
        val left = (e.size - Installer.partBytes(c, e)).coerceAtLeast(0)
        when {
            Rete.wifi -> { Rete.log(what, left, false, "scarica da solo"); run(c, job, true, onDone) }
            !Rete.askOnData(c) -> { Rete.log(what, left, false, "scarica (domanda spenta)"); run(c, job, false, onDone) }
            else -> Ask.show(act, Txt.s(R.string.net_data_title), act.getString(R.string.net_data_q, Rete.mb(left)),
                Ask.Choice(act.getString(R.string.net_later)) { Rete.log(what, left, true, "rifiutato"); if (!job.paused) drop(e.id) else changed(e.id) },
                Ask.Choice(act.getString(R.string.net_download)) { Rete.log(what, left, true, "accettato"); run(c, job, false, onDone) })
                ?: Rete.log(what, left, false, "non chiesto: schermata chiusa")
        }
    }

    private fun drop(id: String) { synchronized(jobs) { jobs.remove(id) }; changed(id) }

    /** [onWifi]: partito in Wi-Fi, quindi si ferma se la rete passa ai dati (e la domanda è accesa). */
    private fun run(c: Context, job: Job, onWifi: Boolean, onDone: ((Throwable?) -> Unit)?) {
        val e = job.e
        job.running = true
        job.paused = false
        job.pct = 0
        changed(e.id)
        Diag.event("scarica ${e.id} ${e.version}")
        Thread({
            val err = try {
                Installer.install(c, e, resume = true, stop = { onWifi && !Rete.wifi && Rete.askOnData(c) }) { p ->
                    if (p != job.pct) { job.pct = p; changed(e.id) }
                }
                null
            } catch (x: Throwable) { x }
            job.running = false
            if (err is Net.Stopped) {
                job.paused = true
                val left = (e.size - Installer.partBytes(c, e)).coerceAtLeast(0)
                Diag.event("aggiornamento.rete: ${job.what} in pausa a ${job.pct}%, la rete è passata ai dati")
                changed(e.id)
                ui.post { askAfterSwitch(c, job, left) }
                return@Thread
            }
            drop(e.id)
            if (err == null) Diag.event("installato ${e.id} ${e.version}")
            else Diag.error("download", "${e.id}: ${Net.friendly(err)}")
            ui.post { onDone?.invoke(err) }
        }, "scarica-${e.id}").start()
    }

    /** Il Wi-Fi è passato ai dati a metà: domanda sulla schermata di MG4 Games aperta (mai dentro un gioco). */
    private fun askAfterSwitch(c: Context, job: Job, left: Long) {
        if (Rete.wifi) { resumePaused(); return }
        val act = WheelKeys.current
        if (act == null || act is GameActivity || act is RetroActivity) {
            Rete.log(job.what, left, false, "in pausa fino al Wi-Fi")
            return
        }
        Ask.show(act, Txt.s(R.string.net_data_title), act.getString(R.string.net_switch_q, Rete.mb(left)),
            Ask.Choice(act.getString(R.string.net_later)) { Rete.log(job.what, left, true, "rifiutato: in pausa fino al Wi-Fi") },
            Ask.Choice(act.getString(R.string.net_download)) { if (job.paused) { Rete.log(job.what, left, true, "accettato"); run(c, job, false, null) } })
    }

    /** Torna il Wi-Fi: riprende da dove era ogni scaricamento in pausa. */
    private fun resumePaused() {
        val c = app ?: return
        val list = synchronized(jobs) { jobs.values.filter { it.paused && !it.running } }
        for (j in list) {
            Rete.log(j.what, (j.e.size - Installer.partBytes(c, j.e)).coerceAtLeast(0), false, "ripreso col Wi-Fi")
            run(c, j, true, null)
        }
    }
}
