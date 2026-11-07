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

/**
 * Invio automatico dei log nel repository privato dei log, come il launcher:
 *   GAMES/<codice installazione>/<aaaa-mm-gg>/<hh-mm-ss>.txt
 * Un minuto dopo l'avvio, ogni 30 minuti mentre l'app è aperta, all'uscita da un gioco
 * e con "Invia log ora". Senza rete i log restano in coda (al massimo 20).
 * Solo sulle auto: su telefoni ed emulatori non parte niente.
 * Il token NON è nel codice: si legge da tools/log-token.txt (escluso da git) in fase di build.
 */
object LogUploader {

    private const val REPO = "ernestomicco2026-cell/mg4-launcher-logs"
    private const val FOLDER = "GAMES"
    private const val FIRST_DELAY_MS = 60_000L
    private const val PERIOD_MS = 30 * 60_000L
    private const val MIN_GAP_MS = 2 * 60_000L
    private const val MAX_QUEUE = 20
    private const val MAX_BYTES = 400_000

    @Volatile var status: String = ""
        private set

    private var bg: Handler? = null
    private lateinit var ctx: Context
    @Volatile private var lastSent = 0L

    fun configured() = BuildConfig.LOG_TOKEN.length > 10

    private fun prefs() = ctx.getSharedPreferences("mg4games", Context.MODE_PRIVATE)

    fun enabled(c: Context) = c.getSharedPreferences("mg4games", Context.MODE_PRIVATE).getBoolean("log_invio", true)

    fun setEnabled(c: Context, on: Boolean) {
        c.getSharedPreferences("mg4games", Context.MODE_PRIVATE).edit().putBoolean("log_invio", on).apply()
        Diag.event("invio log " + if (on) "attivato" else "disattivato")
        if (on) requestNow(force = true)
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
            return "emulatore"
        if (man != "autus") return "non è un'auto MG4 (${Build.MANUFACTURER} ${Build.MODEL})"
        return null
    }

    fun start(c: Context) {
        if (bg != null) return
        ctx = c.applicationContext
        val t = HandlerThread("mg4-log").apply { start() }
        bg = Handler(t.looper)
        when {
            !configured() -> { status = "non configurato"; Diag.put("log.invio", "non configurato in questa versione") }
            notACar() != null -> {
                status = "disattivato"
                Diag.put("log.invio", "disattivato: " + notACar())
                queueDir().listFiles()?.forEach { it.delete() }
            }
            else -> bg?.postDelayed(periodic, FIRST_DELAY_MS)
        }
    }

    /** Invia appena possibile. Senza force, non più di un invio ogni 2 minuti. */
    fun requestNow(force: Boolean = false) {
        val h = bg ?: return
        if (!force && System.currentTimeMillis() - lastSent < MIN_GAP_MS) return
        h.post { uploadOnce() }
    }

    private val periodic = object : Runnable {
        override fun run() {
            uploadOnce()
            bg?.postDelayed(this, PERIOD_MS)
        }
    }

    private fun queueDir() = File(ctx.filesDir, "log-coda").apply { mkdirs() }

    private fun uploadOnce() {
        if (!configured() || !enabled(ctx) || notACar() != null) return
        lastSent = System.currentTimeMillis()
        val now = Date()
        val path = FOLDER + "/" + installId(ctx) + "/" +
            SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(now) + "/" +
            SimpleDateFormat("HH-mm-ss", Locale.ROOT).format(now) + ".txt"
        var data = Diag.buildLog(ctx).toByteArray(Charsets.UTF_8)
        if (data.size > MAX_BYTES) data = data.copyOfRange(data.size - MAX_BYTES, data.size)
        try {
            put(path, data)
            val hhmm = SimpleDateFormat("HH:mm", Locale.ROOT).format(Date())
            status = "ok $hhmm"
            Diag.put("log.invio", "inviato alle $hhmm → $path")
            Diag.crashDelivered(ctx)
            flushQueue()
        } catch (e: Exception) {
            status = "in coda (${e.message})"
            Diag.put("log.invio", "non riuscito (${e.message}), in coda")
            enqueue(path, data)
        }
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

    private fun flushQueue() {
        for (f in queueDir().listFiles()?.sortedBy { it.name } ?: emptyList()) {
            try {
                put(f.name.replace('~', '/'), f.readBytes())
                f.delete()
            } catch (e: Exception) {
                return // riprova al prossimo invio
            }
        }
    }

    /** PUT /repos/{repo}/contents/{path}: crea il file con il contenuto in base64. */
    private fun put(path: String, data: ByteArray) {
        val body = JSONObject()
            .put("message", "log $path")
            .put("content", Base64.encodeToString(data, Base64.NO_WRAP))
        val c = URL("https://api.github.com/repos/$REPO/contents/$path").openConnection() as HttpURLConnection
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
            if (code == 422) return
            if (code != 200 && code != 201) throw Exception("HTTP $code")
        } finally {
            c.disconnect()
        }
    }
}
