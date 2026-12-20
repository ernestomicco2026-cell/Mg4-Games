// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.util.Base64
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Invio automatico dei log nel repository privato dei log, come il launcher:
 *   GAMES/<codice installazione>/<aaaa-mm-gg>/<hh-mm-ss>.txt
 * 0.7.5: un log automatico parte solo per un fatto nuovo (vedi LogPolicy: crash di Games, errore del pad o di un gioco,
 * prima apertura di una versione nuova), altrimenti al massimo uno «giornaliero» al giorno. Il controllo gira un minuto
 * dopo l'avvio e poi ogni 30 minuti; all'uscita da un gioco parte solo se c'è un fatto nuovo. "Invia log ora" sempre.
 * Senza rete i log restano in coda (al massimo 20).
 * Solo sulle auto: su telefoni ed emulatori non parte niente.
 * I log NON vanno più a api.github.com: passano dal ponte Cloudflare "mg4-log-ponte", che imita la stessa API
 * (PUT /repos/.../contents/<percorso>) e accetta solo file .txt nelle cartelle dei log.
 * Indirizzo e chiave del ponte (APP_KEY, serve solo per i log) si leggono in fase di build da tools/log-relay.txt
 * e tools/log-token.txt, esclusi da git.
 */
object LogUploader {

    private const val REPO = "ernestomicco2026-cell/mg4-launcher-logs"
    private const val FOLDER = "GAMES"
    private const val FIRST_DELAY_MS = 60_000L
    private const val PERIOD_MS = 30 * 60_000L
    private const val MIN_GAP_MS = 2 * 60_000L
    private const val MAX_QUEUE = 20
    private const val MAX_BYTES = 900_000

    @Volatile var status: String = ""
        private set

    private var bg: Handler? = null
    private lateinit var ctx: Context
    @Volatile private var lastSent = 0L
    @Volatile private var startedAt = 0L

    /** Fatti nuovi non ancora mandati: chiave → (testo, conta sempre). Possono arrivare prima di start(). */
    private val pending = LinkedHashMap<String, Pair<String, Boolean>>()
    private val pendingLock = Any()
    private val scheduled = AtomicBoolean(false)

    /** Esito HTTP del ponte: 401 = chiave rifiutata (stop fino al riavvio dell'app, niente tentativi a raffica). */
    private class RelayException(val code: Int) : Exception("HTTP $code")
    @Volatile private var keyRefused = false

    fun configured() = BuildConfig.LOG_TOKEN.length > 10 && BuildConfig.LOG_RELAY.startsWith("https://")

    private fun prefs() = ctx.getSharedPreferences("mg4games", Context.MODE_PRIVATE)

    fun enabled(c: Context) = c.getSharedPreferences("mg4games", Context.MODE_PRIVATE).getBoolean("log_invio", true)

    fun setEnabled(c: Context, on: Boolean) {
        c.getSharedPreferences("mg4games", Context.MODE_PRIVATE).edit().putBoolean("log_invio", on).apply()
        Diag.event("invio log " + if (on) "attivato" else "disattivato")
        if (on) sendNow("invio log riattivato")
    }

    /** Codice anonimo di questa installazione (non è il telaio né l'ID dello Store). */
    fun installId(c: Context): String {
        val p = c.getSharedPreferences("mg4games", Context.MODE_PRIVATE)
        p.getString("log_id", null)?.let { return it }
        val id = UUID.randomUUID().toString().substring(0, 8)
        p.edit().putString("log_id", id).apply()
        return id
    }

    /** Auto MG4: stesso controllo usato dal Worker dello Store (produttore AUTUS). */
    fun notACar(): String? {
        val man = (Build.MANUFACTURER ?: "").lowercase(Locale.ROOT)
        val fp = (Build.FINGERPRINT ?: "").lowercase(Locale.ROOT)
        val hw = (Build.HARDWARE ?: "").lowercase(Locale.ROOT)
        if (fp.startsWith("generic") || fp.contains("emulator") || hw.contains("goldfish") || hw.contains("ranchu"))
            return Txt.s(R.string.not_car_emulator)
        if (man != "autus") return Txt.s(R.string.not_car, "${Build.MANUFACTURER} ${Build.MODEL}")
        return null
    }

    fun start(c: Context) {
        if (bg != null) return
        ctx = c.applicationContext
        val t = HandlerThread("mg4-log").apply { start() }
        bg = Handler(t.looper)
        when {
            !configured() -> {
                status = ""
                Diag.put("log.invio", "non configurato in questa versione")
                Diag.put("verifica.log", "non disponibile (log non configurati in questa versione)")
            }
            notACar() != null -> {
                status = ""
                Diag.put("log.invio", "disattivato: " + notACar())
                Diag.put("verifica.log", "non disponibile (non è l'auto MG4)")
                queueDir().listFiles()?.forEach { it.delete() }
            }
            else -> {
                startedAt = System.currentTimeMillis()
                val vc = AppInfo.versionCode(ctx)
                // la versione si segna come vista solo dopo che il suo log è partito (vedi check)
                if (prefs().getInt("log_versione", -1) != vc) fact("versione", "prima apertura della versione ${AppInfo.versionName(ctx)}")
                if (Diag.hasCrash(ctx)) fact("crash", "crash di MG4 Games", always = true)
                Diag.put("verifica.log", if (enabled(ctx)) LogPolicy.verifica(loadDay()) else "non disponibile (invio dei log spento)")
                bg?.postDelayed(periodic, FIRST_DELAY_MS)
            }
        }
    }

    /**
     * Un fatto nuovo da mandare: lo stesso [key] conta una volta al giorno ([always]: sempre, per il crash di Games).
     * Parte con il prossimo controllo, non prima di un minuto dall'avvio né di 2 minuti dall'ultimo invio.
     */
    fun fact(key: String, text: String = key, always: Boolean = false) {
        synchronized(pendingLock) { if (!pending.containsKey(key)) pending[key] = Pair(text.take(80), always) }
        schedule()
    }

    /** Uscita da un gioco o da una schermata dei pad: si manda solo se c'è un fatto nuovo. */
    fun onScreenClosed() {
        if (synchronized(pendingLock) { pending.isNotEmpty() }) schedule()
    }

    /** "Invia log ora" (e disinstallazione, invio riattivato): parte sempre, senza tetto né attese. */
    fun sendNow(why: String) {
        bg?.post { check(manual = why) }
    }

    private fun schedule() {
        val h = bg ?: return
        if (startedAt == 0L || !scheduled.compareAndSet(false, true)) return
        val now = System.currentTimeMillis()
        val at = maxOf(startedAt + FIRST_DELAY_MS, lastSent + MIN_GAP_MS + 1_000, now)   // +1 s: check() non lo salta
        h.postDelayed({ scheduled.set(false); check(manual = null) }, at - now)
    }

    private val periodic = object : Runnable {
        override fun run() {
            check(manual = null)
            // la coda dei log senza rete riparte anche quando non c'è niente di nuovo da mandare
            if (!keyRefused && configured() && enabled(ctx) && !queueDir().list().isNullOrEmpty()) flushQueue()
            bg?.postDelayed(this, PERIOD_MS)
        }
    }

    private fun today() = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    private fun loadDay(): LogPolicy.Giorno {
        val p = prefs()
        val g = LogPolicy.Giorno(
            data = p.getString("log_giorno", "") ?: "",
            auto = p.getInt("log_auto", 0),
            manuali = p.getInt("log_manuali", 0),
            fatti = p.getStringSet("log_fatti", emptySet())?.toSet() ?: emptySet(),
            motivi = (p.getString("log_motivi", "") ?: "").split('\n').filter { it.isNotEmpty() }
        )
        return LogPolicy.oggi(g, today())
    }

    private fun saveDay(g: LogPolicy.Giorno) {
        prefs().edit().putString("log_giorno", g.data).putInt("log_auto", g.auto).putInt("log_manuali", g.manuali)
            .putStringSet("log_fatti", g.fatti).putString("log_motivi", g.motivi.joinToString("\n")).apply()
    }

    /** Sul thread dei log: decide se mandare (automatico) o manda comunque ([manual] = motivo dell'invio a mano). */
    private fun check(manual: String?) {
        if (!configured() || !enabled(ctx) || notACar() != null || keyRefused) return
        if (manual == null && System.currentTimeMillis() - lastSent < MIN_GAP_MS) return
        val day = loadDay()
        val facts = synchronized(pendingLock) {
            pending.entries.removeAll { (k, v) -> !LogPolicy.fattoNuovo(day, k, v.second) }
            pending.entries.map { it.key to it.value.first }
        }
        val why = if (manual != null) LogPolicy.MANUALE + " ($manual)"
            else LogPolicy.motivoAutomatico(day, facts.map { it.second }) ?: return
        if (uploadOnce()) {
            val keys = facts.map { it.first }
            synchronized(pendingLock) { keys.forEach { pending.remove(it) } }
            if ("versione" in keys) prefs().edit().putInt("log_versione", AppInfo.versionCode(ctx)).apply()
            val g = LogPolicy.registra(day, SimpleDateFormat("HH:mm", Locale.US).format(Date()), why, manual != null, keys)
            saveDay(g)
            if (!keyRefused) Diag.put("verifica.log", LogPolicy.verifica(g))
        }
    }

    private fun queueDir() = File(ctx.filesDir, "log-coda").apply { mkdirs() }

    /** true = log costruito e consegnato (o messo in coda, o scartato perché troppo grande): conta come inviato. */
    private fun uploadOnce(): Boolean {
        lastSent = System.currentTimeMillis()
        val now = Date()
        // date sempre con Locale.US: con il sistema in arabo, ROOT/ITALY/default possono scrivere cifre non latine
        val path = FOLDER + "/" + installId(ctx) + "/" +
            SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now) + "/" +
            SimpleDateFormat("HH-mm-ss", Locale.US).format(now) + ".txt"
        val crashFrom = prefs().getString("log_crash_segno", null)
        val built = try { Diag.buildLog(ctx, crashFrom) } catch (e: Exception) { Diag.error("log", e.javaClass.simpleName); return false }
        var data = built.first.toByteArray(Charsets.UTF_8)
        // il log è pronto: da qui il crash e le voci del sistema sono consegnati (inviati o in coda)
        built.second?.let { prefs().edit().putString("log_crash_segno", it).apply() }
        Diag.crashDelivered(ctx)
        if (data.size > MAX_BYTES) data = data.copyOfRange(data.size - MAX_BYTES, data.size)
        try {
            val code = put(path, data)
            val hhmm = SimpleDateFormat("HH:mm", Locale.US).format(Date())
            status = Txt.s(R.string.log_status_ok, hhmm)
            Diag.put("log.invio", "via ponte: inviato alle $hhmm ($code) → $path")
            flushQueue()
        } catch (e: RelayException) {
            when (e.code) {
                401 -> {
                    keyRefused = true
                    status = Txt.s(R.string.log_status_key)
                    Diag.put("log.invio", "via ponte: chiave rifiutata (401), nessun altro tentativo fino al prossimo avvio")
                    Diag.put("verifica.log", "✗ chiave del ponte rifiutata (401): i log restano in coda")
                    enqueue(path, data)
                }
                413 -> {
                    status = Txt.s(R.string.log_status_big)
                    Diag.put("log.invio", "via ponte: log troppo grande (413), scartato")
                }
                else -> {
                    status = Txt.s(R.string.log_status_queue, e.message ?: "")
                    Diag.put("log.invio", "via ponte: errore ${e.message}, in coda")
                    enqueue(path, data)
                }
            }
        } catch (e: Exception) {
            status = Txt.s(R.string.log_status_queue, e.javaClass.simpleName)
            Diag.put("log.invio", "via ponte: rete non disponibile (${e.javaClass.simpleName}), in coda")
            enqueue(path, data)
        }
        return true
    }

    private fun enqueue(path: String, data: ByteArray) {
        val dir = queueDir()
        val old = dir.listFiles()?.sortedBy { it.name } ?: emptyList()
        if (old.size >= MAX_QUEUE) old.take(old.size - MAX_QUEUE + 1).forEach { it.delete() }
        try {
            File(dir, path.replace('/', '~')).writeBytes(data)
        } catch (e: Exception) {
            Diag.error("log.coda", e.toString())
        }
    }

    /** Coda: anche i log scritti dalle versioni vecchie (stesso formato) partono attraverso il ponte. */
    private fun flushQueue() {
        for (f in queueDir().listFiles()?.sortedBy { it.name } ?: emptyList()) {
            // i log in coda delle versioni vecchie possono avere la data in cifre non latine (sistema in arabo)
            val path = asciiDigits(f.name.replace('~', '/'))
            if (!PATH_OK.matches(path)) { Diag.event("log.coda: percorso non valido, scartato"); f.delete(); continue }
            try {
                put(path, f.readBytes())
                f.delete()
            } catch (e: RelayException) {
                if (e.code == 413) { f.delete(); continue }
                if (e.code == 401) keyRefused = true
                return // riprova al prossimo invio
            } catch (e: Exception) {
                return
            }
        }
    }

    private fun asciiDigits(s: String): String {
        val sb = StringBuilder(s.length)
        for (ch in s) sb.append(if (Character.isDigit(ch) && ch !in '0'..'9') ('0' + Character.getNumericValue(ch)) else ch)
        return sb.toString()
    }

    /** Regole del ponte: GAMES/<id esadecimale 6-16>/<aaaa-mm-gg>/<nome>.txt (nome: lettere, cifre, . - _ fino a 80). */
    private val PATH_OK = Regex("GAMES/[0-9a-f]{6,16}/\\d{4}-\\d{2}-\\d{2}/[A-Za-z0-9._-]{1,80}\\.txt")

    /**
     * PUT <ponte>/repos/{repo}/contents/{path} con il contenuto in base64, come l'API di GitHub.
     * Restituisce 201 (inviato) o 422 (già presente = inviato). Altri esiti: RelayException.
     */
    private fun put(path: String, data: ByteArray): Int {
        val body = JSONObject()
            .put("message", "log $path")
            .put("content", Base64.encodeToString(data, Base64.NO_WRAP))
        val c = URL(BuildConfig.LOG_RELAY + "/repos/$REPO/contents/$path").openConnection() as HttpURLConnection
        try {
            c.requestMethod = "PUT"
            c.connectTimeout = 15000
            c.readTimeout = 30000
            c.doOutput = true
            c.setRequestProperty("Authorization", "Bearer " + BuildConfig.LOG_TOKEN)
            c.setRequestProperty("Accept", "application/vnd.github+json")
            c.setRequestProperty("User-Agent", "MG4Games")
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8")
            c.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val code = c.responseCode
            // 422: il file esiste già (reinvio dalla coda) → considerato inviato
            if (code == 200 || code == 201 || code == 422) return code
            throw RelayException(code)
        } finally {
            c.disconnect()
        }
    }
}
