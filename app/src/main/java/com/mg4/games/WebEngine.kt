// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.os.SystemClock
import android.webkit.WebView
import org.json.JSONObject
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Motore web aggiornato (Android System WebView 138) installato da MG4 Games, con la stessa logica di MG4 Browser
 * (WebViewUpdate.java): stessi 31 pezzi da 8 MB del repository Store (extra/webview/webview.json), controllo SHA-256
 * di ogni pezzo, pezzi scritti direttamente nella sessione di installazione di Android, ripresa dal pezzo dove si era
 * fermato, installazione come aggiornamento di sistema (firma platform).
 * Differenza voluta: i pezzi si scaricano dal repository Store pubblico su GitHub, senza chiave dello Store nell'APK.
 * Una sola WebView per l'auto: se è già la 138 (anche installata da MG4 Browser) non si scarica niente; se un'altra app
 * sta già scaricando la WebView (sessione di installazione aperta), MG4 Games aspetta.
 * Con la WebView vecchia restano giocabili solo gli emulatori (decisione di Ernesto del 07/12).
 */
object WebEngine {

    const val PKG = "com.android.webview"
    /** versionCode della WebView 138.0.7204.63: sotto questo numero il motore è da aggiornare. */
    const val TARGET_CODE = 720406301L
    const val TARGET_NAME = "138.0.7204.63"
    /** Peso per i testi prima di leggere l'elenco (243.566.892 byte). */
    const val SIZE_MB = 243
    private const val BASE = "https://raw.githubusercontent.com/ernestomicco2026-cell/Store/main/"
    private const val MANIFEST = "extra/webview/webview.json"
    private val WAITS = intArrayOf(5, 15, 30, 60, 120)

    enum class State { NOT_NEEDED, NEEDED, RUNNING, PAUSED, WAIT_GAME, INSTALLING, FAILED, OTHER_APP, DONE }

    @Volatile var state = State.NOT_NEEDED
        private set
    @Volatile private var lastFail = "errore"
    @Volatile var done = 0L
        private set
    @Volatile var total = SIZE_MB * 1048576L
        private set
    @Volatile var failText = ""
        private set
    /** Gioco da aprire quando l'installazione finisce (quello che l'utente voleva aprire). */
    @Volatile var pendingGame: String? = null

    private val ui = Handler(Looper.getMainLooper())
    private val listeners = ArrayList<() -> Unit>()
    private var app: Context? = null
    /** Una domanda e un tentativo automatico per avvio: niente cicli. */
    private var askedThisRun = false
    private var failedThisRun = false
    @Volatile private var running = false

    private class NeedData(val bytes: Long) : Exception()
    private class Retry(val why: String) : Exception(why)
    private class Fail(val code: Int, msg: String) : Exception(msg)

    // ------------------------------------------------------------------ stato

    fun start(c: Context) {
        if (app != null) return
        app = c.applicationContext
        val cur = current(c)
        Diag.put("webview.versione", if (cur == null) "sconosciuta" else "${cur.packageName} ${cur.versionName} (${code(cur)})")
        val sp = sp(c)
        if (sp.getBoolean("just_installed", false)) {
            sp.edit().remove("just_installed").apply()
            Diag.put("webview.installazione", if (cur != null && code(cur) >= TARGET_CODE) "riuscita (motore ${cur.versionName} attivo)" else "NON riuscita: dopo il riavvio il motore è ancora ${cur?.versionName}")
        }
        state = if (needed(c)) State.NEEDED else State.NOT_NEEDED
        verify(c)
        // torna il Wi-Fi: si riprende la pausa, o si parte se prima con i dati si era detto "Più tardi"
        // (non dopo un errore: in quel caso si riprova solo al prossimo avvio)
        Rete.addWifiListener {
            val a = app ?: return@addWifiListener
            if (state == State.PAUSED || (state == State.NEEDED && askedThisRun && !failedThisRun && Volante.schermata !is GameActivity)) {
                Diag.event("webview.scaricamento: torna il Wi-Fi, si scarica da solo")
                run(a, false)
            }
        }
    }

    fun addListener(l: () -> Unit) = synchronized(listeners) { listeners.add(l) }
    fun removeListener(l: () -> Unit) = synchronized(listeners) { listeners.remove(l) }
    private fun changed() = ui.post { synchronized(listeners) { ArrayList(listeners) }.forEach { it() } }

    /** Motore web in uso, senza caricarlo. */
    fun current(c: Context): PackageInfo? {
        try { WebView.getCurrentWebViewPackage()?.let { return it } } catch (e: Throwable) {}
        return try { c.packageManager.getPackageInfo(PKG, 0) } catch (e: PackageManager.NameNotFoundException) { null }
    }

    @Suppress("DEPRECATION")
    fun code(p: PackageInfo): Long = if (Build.VERSION.SDK_INT >= 28) p.longVersionCode else p.versionCode.toLong()

    private fun isMg4() = "AUTUS".equals(Build.MANUFACTURER, true) && "SAIC".equals(Build.MODEL, true) && Build.VERSION.SDK_INT == 28

    /** Solo sull'auto MG4 e solo con la WebView AOSP vecchia (nella versione di prova si può forzare per l'emulatore). */
    fun needed(c: Context): Boolean {
        if (BuildConfig.DEBUG && testPrefs(c).getBoolean("forza", false)) return state != State.DONE
        if (!isMg4()) return false
        val p = current(c) ?: return false
        return PKG == p.packageName && code(p) < TARGET_CODE
    }

    /** Con il motore vecchio i giochi web non si aprono (restano gli emulatori). */
    fun blocks(c: Context) = state != State.NOT_NEEDED && state != State.DONE && needed(c)

    private fun sp(c: Context) = c.getSharedPreferences("webview_update", Context.MODE_PRIVATE)
    private fun testPrefs(c: Context) = c.getSharedPreferences("prova_webview", Context.MODE_PRIVATE)

    private fun verify(c: Context) {
        val cur = current(c)
        Diag.put("verifica.webview", when {
            cur != null && cur.packageName != PKG && !BuildConfig.DEBUG -> "non disponibile (motore ${cur.packageName})"
            cur != null && code(cur) >= TARGET_CODE -> "✓ motore ${cur.versionName} attivo"
            !isMg4() && !BuildConfig.DEBUG -> "non disponibile (non è l'auto MG4)"
            state == State.NOT_NEEDED -> "non disponibile (aggiornamento non previsto su questo dispositivo, motore ${major(cur)})"
            // 0.7.4: prima dell'aggiornamento non è un errore; ✗ solo quando l'aggiornamento non riesce
            state == State.FAILED -> "✗ motore ${major(cur)}: aggiornamento al ${TARGET_NAME.substringBefore('.')} non riuscito ($lastFail)"
            else -> "⏳ motore ${major(cur)}: aggiornamento al ${TARGET_NAME.substringBefore('.')} da fare (lo fa anche MG4 Browser) · stato ${state.name.lowercase(Locale.US)}"
        })
    }

    /** Numero principale del motore (es. 66), "sconosciuto" se non si legge. */
    private fun major(p: PackageInfo?) = p?.versionName?.substringBefore('.')?.takeIf { it.isNotEmpty() } ?: "sconosciuto"

    /**
     * 0.7.4: motore web più vecchio dell'80 (es. il 66 di fabbrica). Alcuni giochi non partono (il controllo della
     * sintassi lo segnala per 3 file): la schermata del gioco lo dice in una riga.
     */
    fun oldEngineWarning(c: Context): Boolean {
        val m = current(c)?.versionName?.substringBefore('.')?.toIntOrNull() ?: return false
        return m < 80
    }

    // ------------------------------------------------------------------ dalla Home

    /**
     * Prima apertura della Home: in Wi-Fi parte da solo, con i dati chiede (una volta per avvio).
     * Dopo un errore si riprova solo al prossimo avvio, e solo in Wi-Fi.
     */
    fun onHome(act: Activity) {
        start(act)
        // 1.0.0: modalità officina comune: niente aggiornamento automatico del motore web né domande (si rimanda)
        if (Officina.attiva(act)) { Diag.put("webview.officina", "aggiornamento automatico rimandato (officina accesa)"); return }
        if (state == State.WAIT_GAME) { installNow(act.applicationContext); return }
        if (state != State.NEEDED || running) return
        if (otherAppSession(act)) { setState(State.OTHER_APP); return }
        val retryAfterFail = sp(act).getBoolean("failed", false)
        when {
            Rete.kind(act) == Rete.Kind.WIFI -> run(act.applicationContext, false)
            retryAfterFail -> Diag.event("webview.scaricamento: dopo l'errore si riprova in Wi-Fi")
            !askedThisRun -> ask(act, "alla prima apertura")
        }
    }

    /** Dalla scheda di un gioco web: "Serve il motore web aggiornato — Scarica". */
    fun request(act: Activity, game: String?) {
        start(act)
        pendingGame = game
        if (running || state == State.INSTALLING) return
        if (state == State.WAIT_GAME) { installNow(act.applicationContext); return }
        if (otherAppSession(act)) { setState(State.OTHER_APP); return }
        if (Rete.kind(act) == Rete.Kind.WIFI || !Rete.askOnData(act)) run(act.applicationContext, true) else ask(act, "dalla scheda del gioco")
    }

    private fun ask(act: Activity, why: String) {
        askedThisRun = true
        val left = (total - done).coerceAtLeast(0)
        val mb = (left / 1048576L).toInt().coerceAtLeast(1)
        Ask.show(act, Txt.s(R.string.wv_title), act.getString(R.string.wv_data_q, mb),
            Ask.Choice(act.getString(R.string.net_later)) {
                logDownload("dati · ${mb} MB · chiesto · rifiutato")
                Rete.log("motore web", left, true, "rifiutato")
                changed()
            },
            Ask.Choice(act.getString(R.string.net_download)) {
                logDownload("dati · ${mb} MB · chiesto · accettato")
                Rete.log("motore web", left, true, "accettato")
                run(act.applicationContext, true)
            }) ?: logDownload("dati · domanda non mostrata (schermata chiusa)")
        Diag.event("webview.scaricamento: domanda con i dati $why")
    }

    /** Un'altra app (MG4 Browser) sta già installando la WebView: niente doppio scaricamento. */
    private fun otherAppSession(c: Context): Boolean = try {
        val mine = sp(c).getInt("session", -1)
        c.packageManager.packageInstaller.allSessions.any { it.appPackageName == PKG && it.sessionId != mine && it.installerPackageName != c.packageName }
            .also { if (it) Diag.event("webview.scaricamento: un'altra app (MG4 Browser) sta già scaricando il motore web, MG4 Games aspetta") }
    } catch (e: Throwable) { false }

    private fun setState(s: State) { state = s; changed(); app?.let { verify(it) } }
    private fun logDownload(v: String) { Diag.put("webview.scaricamento", v); Diag.event("webview.scaricamento: $v") }

    // ------------------------------------------------------------------ scaricamento

    private fun run(c: Context, dataOk: Boolean) {
        if (running) return
        running = true
        setState(State.RUNNING)
        Thread({
            try {
                download(c, dataOk)
                sp(c).edit().remove("failed").apply()
                installNow(c)
            } catch (n: NeedData) {
                logDownload("${Rete.name(c)} · in pausa: mancano ${n.bytes / 1048576} MB, serve l'ok per i dati")
                setState(State.PAUSED)
                ui.post {
                    val act = Volante.schermata
                    if (act != null && act !is GameActivity && !Ask.isShown(act)) ask(act, "dopo il passaggio dal Wi-Fi ai dati")
                }
            } catch (e: Throwable) {
                fail(c, e)
            } finally {
                running = false
            }
        }, "motore-web").start()
    }

    private fun fail(c: Context, e: Throwable) {
        failedThisRun = true
        sp(c).edit().putBoolean("failed", true).apply()
        failText = when ((e as? Fail)?.code) {
            507 -> c.getString(R.string.wv_space, (total * 2 / 1048576 + 200).toInt())
            else -> Txt.s(R.string.wv_failed)
        }
        logDownload("${Rete.name(c)} · errore: ${e.javaClass.simpleName} ${(e as? Fail)?.code ?: ""} ${e.message?.take(80) ?: ""}".trim())
        lastFail = e.javaClass.simpleName + ((e as? Fail)?.let { " ${it.code}" } ?: "")
        Diag.error("motore web", lastFail)
        setState(State.FAILED)
    }

    private fun open(path: String, from: Long): HttpURLConnection {
        val base = if (BuildConfig.DEBUG) testPrefs(app!!).getString("base", BASE)!! else BASE
        val u = URL(base + path)
        val localTest = BuildConfig.DEBUG && u.protocol == "http" && u.host == "10.0.2.2"
        if (u.protocol != "https" && !localTest) throw IOException("solo https")
        val c = u.openConnection() as HttpURLConnection
        c.connectTimeout = 20000
        c.readTimeout = 120000
        c.setRequestProperty("User-Agent", "MG4Games/" + BuildConfig.VERSION_NAME)
        c.setRequestProperty("Accept-Encoding", "identity")
        if (from > 0) c.setRequestProperty("Range", "bytes=$from-")
        return c
    }

    private fun needsOk(c: Context, dataOk: Boolean) = !dataOk && Rete.kind(c) == Rete.Kind.DATA && Rete.askOnData(c)

    private fun download(c: Context, dataOk: Boolean) {
        val cur = current(c)
        Diag.event("webview.scaricamento: inizio · attiva ${cur?.versionName ?: "nessuna"} · obiettivo $TARGET_NAME · rete ${Rete.name(c)}")
        val m = try {
            val conn = open(MANIFEST, 0)
            try {
                if (conn.responseCode != 200) throw Fail(conn.responseCode, "elenco HTTP ${conn.responseCode}")
                JSONObject(conn.inputStream.bufferedReader().use { it.readText() })
            } finally { conn.disconnect() }
        } catch (f: Fail) { throw f } catch (e: IOException) { throw Fail(0, "elenco: rete") }
        total = m.getLong("dimensione")
        val version = m.getString("versione")
        val parts = m.getJSONArray("parti")
        Diag.event("webview.scaricamento: elenco ok · versione $version · ${parts.length()} pezzi · ${total / 1048576} MB")

        val free = StatFs(Environment.getDataDirectory().path).availableBytes
        if (free < total * 2 + 200L * 1024 * 1024) {
            Diag.event("webview.scaricamento: spazio insufficiente · libero ${free / 1048576} MB")
            throw Fail(507, "spazio")
        }

        val pi = c.packageManager.packageInstaller
        val sp = sp(c)
        var sid = sp.getInt("session", -1)
        var partsDone = sp.getInt("parts_done", 0)
        val info = if (sid < 0) null else pi.getSessionInfo(sid)
        // la sessione vale solo per lo stesso elenco (stessa versione, stessi pezzi)
        val layout = version + "|" + parts.length() + "|" + m.optString("sha256", "")
        if (info == null || layout != sp.getString("layout", "") || partsDone > parts.length()) {
            if (info != null) try { pi.abandonSession(sid) } catch (e: Exception) {}
            val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
            p.setAppPackageName(PKG)
            p.setSize(total)
            p.setInstallLocation(PackageInfo.INSTALL_LOCATION_INTERNAL_ONLY)
            try { // come "adb install -r": INSTALL_REPLACE_EXISTING (0x2) + INSTALL_INTERNAL (0x10)
                val f = PackageInstaller.SessionParams::class.java.getField("installFlags")
                f.setInt(p, f.getInt(p) or 0x2 or 0x10)
            } catch (e: Throwable) {}
            sid = pi.createSession(p)
            partsDone = 0
            sp.edit().putInt("session", sid).putInt("parts_done", 0).putString("layout", layout).apply()
            Diag.event("webview.scaricamento: sessione nuova")
        } else Diag.event("webview.scaricamento: ripresa dal pezzo ${partsDone + 1}/${parts.length()}")

        var offset = 0L
        for (i in 0 until partsDone) offset += parts.getJSONObject(i).getLong("dimensione")
        done = offset; changed()
        if (needsOk(c, dataOk)) throw NeedData(total - offset)
        logDownload("${Rete.name(c)} · ${(total - offset) / 1048576} MB da scaricare · in corso")

        val buf = ByteArray(64 * 1024)
        for (i in partsDone until parts.length()) {
            val jp = parts.getJSONObject(i)
            val size = jp.getLong("dimensione")
            val sha = jp.getString("sha256")
            val which = "${i + 1}/${parts.length()}"
            val md = MessageDigest.getInstance("SHA-256")
            var got = 0L
            var attempt = 1
            val t0 = SystemClock.elapsedRealtime()
            while (true) {
                if (needsOk(c, dataOk)) throw NeedData(total - offset)
                val why = try {
                    got = fetch(c, dataOk, pi, sid, jp.getString("file"), offset, size, got, md, buf)
                    if (hex(md.digest()).equals(sha, true)) null else { got = 0; md.reset(); "sha256 NON corrisponde" }
                } catch (r: Retry) { r.why }
                if (why == null) break
                if (why.startsWith("sha256") || why.startsWith("scrittura")) { got = 0; md.reset() }
                if (attempt > WAITS.size) {
                    Diag.event("webview.scaricamento: pezzo $which · $why · tentativi finiti")
                    throw Fail(if (why.startsWith("sha256")) -2 else 0, why)
                }
                val wait = WAITS[attempt - 1]
                Diag.event("webview.scaricamento: pezzo $which · tentativo $attempt · $why · riprovo tra $wait s")
                Thread.sleep(wait * 1000L)
                attempt++
            }
            Diag.event("webview.scaricamento: pezzo $which · ${(SystemClock.elapsedRealtime() - t0) / 1000} s · sha256 ok")
            offset += size
            sp.edit().putInt("parts_done", i + 1).apply()
            done = offset; changed()
        }
        logDownload("${Rete.name(c)} · ${total / 1048576} MB · scaricato · sha256 ok")
    }

    /** Un tentativo del pezzo dal byte [from]; ritorna i byte del pezzo arrivati. Retry se la rete cade. */
    private fun fetch(c: Context, dataOk: Boolean, pi: PackageInstaller, sid: Int, file: String, offset: Long, size: Long,
                      fromIn: Long, md: MessageDigest, buf: ByteArray): Long {
        var from = fromIn
        val conn = try { open(file, from) } catch (e: IOException) { throw Retry("rete") }
        var s: PackageInstaller.Session? = null
        var os: OutputStream? = null
        var input: InputStream? = null
        var got = from
        var readErr: String? = null
        try {
            val code = try { conn.responseCode } catch (e: IOException) { throw Retry(e.javaClass.simpleName) }
            if (code == 408 || code == 429 || code / 100 == 5) throw Retry("HTTP $code")
            if (code != 200 && code != 206) throw Fail(code, "pezzo HTTP $code")
            if (from > 0 && !(code == 206 && (conn.getHeaderField("Content-Range") ?: "").trim().startsWith("bytes $from-"))) {
                md.reset(); from = 0; got = 0   // il server manda il pezzo intero: si riscrive da capo
            }
            input = try { conn.inputStream } catch (e: IOException) { throw Retry(e.javaClass.simpleName) }
            try {
                s = pi.openSession(sid)
                os = s!!.openWrite("base.apk", offset + from, size - from)
            } catch (e: Exception) {
                Diag.event("webview.scaricamento: sessione non apribile · ${e.javaClass.simpleName}")
                throw Fail(-4, "sessione")
            }
            var lastCheck = got
            while (got < size) {
                val n = try { input!!.read(buf, 0, minOf(buf.size.toLong(), size - got).toInt()) } catch (e: IOException) { readErr = e.javaClass.simpleName; break }
                if (n < 0) break
                os!!.write(buf, 0, n)
                md.update(buf, 0, n)
                got += n
                done = offset + got
                if (got - lastCheck > 1024 * 1024) {
                    lastCheck = got
                    changed()
                    // ogni MB: se la rete è passata dal Wi-Fi ai dati ci si ferma (il pezzo si rifà, è piccolo)
                    if (needsOk(c, dataOk)) throw NeedData(total - offset)
                }
            }
            if (got == size) s!!.fsync(os!!)
            os!!.close(); os = null
        } catch (e: IOException) {
            throw Retry("scrittura " + e.javaClass.simpleName)
        } finally {
            try { os?.close() } catch (e: Exception) {}
            try { input?.close() } catch (e: Exception) {}
            s?.close()
            conn.disconnect()
        }
        if (got < size) throw Retry(readErr ?: "pezzo incompleto")
        return got
    }

    // ------------------------------------------------------------------ installazione

    /** Installa adesso, ma mai durante una partita: se c'è un gioco aperto si aspetta il ritorno alla Home. */
    private fun installNow(c: Context) {
        val act = Volante.schermata
        if (act is GameActivity) {
            Diag.event("webview.installazione: scaricato, aspetta la fine della partita")
            setState(State.WAIT_GAME)
            return
        }
        setState(State.INSTALLING)
        Thread({
            val sp = sp(c)
            val sid = sp.getInt("session", -1)
            Diag.put("webview.installazione", "in corso")
            // Android può chiudere MG4 Games quando cambia il motore: al riavvio si scrive l'esito
            sp.edit().putBoolean("just_installed", true).commit()
            val result = try { commit(c, c.packageManager.packageInstaller, sid) } catch (e: Throwable) { e.javaClass.simpleName }
            if (result != null) {
                sp.edit().remove("just_installed").remove("session").remove("parts_done").remove("layout").apply()
                Diag.put("webview.installazione", "NON riuscita · $result")
                fail(c, Fail(-3, result))
                return@Thread
            }
            sp.edit().remove("session").remove("parts_done").remove("layout").remove("failed").apply()
            Diag.put("webview.installazione", "riuscita")
            Diag.event("webview.installazione: riuscita")
            setState(State.DONE)
            val game = pendingGame
            pendingGame = null
            if (game != null) ui.post {
                val a = Volante.schermata
                if (a is HomeActivity) {
                    Diag.event("apre il gioco $game (dopo il motore web)")
                    a.startActivity(Intent(a, GameActivity::class.java).putExtra(GameActivity.EXTRA_ID, game))
                }
            }
        }, "motore-web-installa").start()
    }

    /** Conferma l'installazione e aspetta l'esito: null se riuscita, altrimenti il messaggio di Android. */
    private fun commit(c: Context, pi: PackageInstaller, sid: Int): String? {
        if (sid < 0) return "sessione mancante"
        val action = "com.mg4.games.WEBVIEW_INSTALLED.$sid"
        val latch = CountDownLatch(1)
        val out = arrayOf<String?>("nessuna risposta")
        val r = object : BroadcastReceiver() {
            override fun onReceive(x: Context, i: Intent) {
                val st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
                if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {   // senza firma di piattaforma
                    @Suppress("DEPRECATION")
                    i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)?.let { try { c.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {} }
                    return
                }
                out[0] = if (st == PackageInstaller.STATUS_SUCCESS) null else "$st ${i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""}"
                latch.countDown()
            }
        }
        c.registerReceiver(r, IntentFilter(action))
        try {
            pi.openSession(sid).use { s ->
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                val pend = PendingIntent.getBroadcast(c, sid, Intent(action).setPackage(c.packageName), flags)
                s.commit(pend.intentSender)
            }
            return if (!latch.await(10, TimeUnit.MINUTES)) "tempo scaduto" else out[0]
        } finally {
            try { c.unregisterReceiver(r) } catch (e: Exception) {}
        }
    }

    private fun hex(b: ByteArray) = b.joinToString("") { String.format(Locale.US, "%02x", it) }
}
