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

    /** Esito HTTP del ponte: 401 = chiave rifiutata (stop fino al riavvio dell'app, niente tentativi a raffica). */
    private class RelayException(val code: Int) : Exception("HTTP $code")
    @Volatile private var keyRefused = false

    fun configured() = BuildConfig.LOG_TOKEN.length > 10 && BuildConfig.LOG_RELAY.startsWith("https://")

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
            !configured() -> { status = ""; Diag.put("log.invio", "non configurato in questa versione") }
            notACar() != null -> {
                status = ""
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
        if (!configured() || !enabled(ctx) || notACar() != null || keyRefused) return
        lastSent = System.currentTimeMillis()
        val now = Date()
        // date sempre con Locale.US: con il sistema in arabo, ROOT/ITALY/default possono scrivere cifre non latine
        val path = FOLDER + "/" + installId(ctx) + "/" +
            SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now) + "/" +
            SimpleDateFormat("HH-mm-ss", Locale.US).format(now) + ".txt"
        var data = Diag.buildLog(ctx).toByteArray(Charsets.UTF_8)
        if (data.size > MAX_BYTES) data = data.copyOfRange(data.size - MAX_BYTES, data.size)
        try {
            val code = put(path, data)
            val hhmm = SimpleDateFormat("HH:mm", Locale.US).format(Date())
            status = Txt.s(R.string.log_status_ok, hhmm)
            Diag.put("log.invio", "via ponte: inviato alle $hhmm ($code) → $path")
            Diag.crashDelivered(ctx)
            flushQueue()
        } catch (e: RelayException) {
            when (e.code) {
                401 -> {
                    keyRefused = true
                    status = Txt.s(R.string.log_status_key)
                    Diag.put("log.invio", "via ponte: chiave rifiutata (401), nessun altro tentativo fino al prossimo avvio")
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
