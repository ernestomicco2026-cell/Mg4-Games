package com.mg4.games

import android.content.Context
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom

/**
 * Identità dell'auto e chiamate ai servizi Cloudflare.
 * - L'ID lo crea l'app la prima volta e lo conserva.
 * - A ogni avvio si registra al Worker "mg4-games" (sicuro chiamarlo sempre, nessuna chiave).
 * - Catalogo e giochi arrivano dal Worker "mg4-games" con l'header X-Auto-Id.
 */
object Net {

    private const val PREFS = "mg4games"
    private const val TIMEOUT = 15000

    class HttpError(val code: Int, msg: String) : IOException(msg)

    fun autoId(ctx: Context): String {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        p.getString("auto_id", null)?.let { return it }
        val chars = "abcdefghijklmnopqrstuvwxyz0123456789"
        val rnd = SecureRandom()
        val id = "mg4g-" + (1..24).map { chars[rnd.nextInt(chars.length)] }.joinToString("")
        p.edit().putString("auto_id", id).apply()
        return id
    }

    fun catalogUrl(ctx: Context): String =
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString("catalog_url", null)?.trimEnd('/') ?: BuildConfig.CATALOG_URL

    fun setCatalogUrl(ctx: Context, url: String?) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().apply {
            if (url.isNullOrBlank()) remove("catalog_url") else putString("catalog_url", url.trim().trimEnd('/'))
        }.apply()
    }

    /** Registra l'auto. Da chiamare fuori dal thread principale. Restituisce un messaggio di esito. */
    fun register(ctx: Context): String {
        val body = JSONObject()
            .put("id", autoId(ctx))
            .put("manufacturer", Build.MANUFACTURER ?: "")
            .put("model", Build.MODEL ?: "")
            .put("sdk", Build.VERSION.SDK_INT)
            .put("software", (Build.DISPLAY ?: "").take(20))
            .toString()
        // Registrazione sul Worker dei giochi: nessuna chiave nell'app, solo il controllo leggero
        // sul tipo di dispositivo (auto MG4). Le auto dei giochi sono separate da quelle dello Store.
        val c = open(catalogUrl(ctx) + "/registra")
        return try {
            c.requestMethod = "POST"
            c.doOutput = true
            c.setRequestProperty("Content-Type", "application/json")
            c.outputStream.use { it.write(body.toByteArray()) }
            val code = c.responseCode
            val txt = (if (code < 400) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            if (code == 200) "ok" else "registrazione rifiutata ($code): " + errorText(txt)
        } finally {
            c.disconnect()
        }
    }

    /** Scarica un testo dal Worker dei giochi. */
    fun getText(ctx: Context, path: String): String {
        val c = open(catalogUrl(ctx) + "/" + path.trimStart('/'))
        c.setRequestProperty("X-Auto-Id", autoId(ctx))
        try {
            val code = c.responseCode
            if (code != 200) {
                val txt = c.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
                throw HttpError(code, errorText(txt))
            }
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    /** Scarica un file dal Worker dei giochi, con limite di dimensione e avanzamento. */
    fun download(ctx: Context, path: String, dest: File, maxBytes: Long, progress: (Long) -> Unit) {
        val c = open(catalogUrl(ctx) + "/" + path.trimStart('/'))
        c.setRequestProperty("X-Auto-Id", autoId(ctx))
        try {
            val code = c.responseCode
            if (code != 200) {
                val txt = c.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
                throw HttpError(code, errorText(txt))
            }
            var total = 0L
            c.inputStream.use { input ->
                dest.outputStream().use { out ->
                    val buf = ByteArray(32 * 1024)
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        total += n
                        if (total > maxBytes) throw IOException("file più grande del previsto")
                        out.write(buf, 0, n)
                        progress(total)
                    }
                }
            }
        } finally {
            c.disconnect()
        }
    }

    /**
     * Richiesta di un gioco AI al Worker (/ai/...): POST JSON con l'ID dell'auto.
     * Restituisce (stato HTTP, corpo). Le immagini possono essere grandi: tempo di lettura più lungo.
     */
    fun aiPost(ctx: Context, path: String, body: String): Pair<Int, String> {
        val c = open(catalogUrl(ctx) + path)
        c.readTimeout = 60_000
        c.requestMethod = "POST"
        c.doOutput = true
        c.setRequestProperty("Content-Type", "application/json")
        c.setRequestProperty("X-Auto-Id", autoId(ctx))
        try {
            c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            val code = c.responseCode
            val txt = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            return Pair(code, txt)
        } finally {
            c.disconnect()
        }
    }

    private fun open(url: String): HttpURLConnection {
        val u = URL(url)
        if (u.protocol != "https") throw IOException("serve un indirizzo https")
        return (u.openConnection() as HttpURLConnection).apply {
            connectTimeout = TIMEOUT
            readTimeout = TIMEOUT
            useCaches = false
            setRequestProperty("User-Agent", "MG4Games/" + BuildConfig.VERSION_NAME)
        }
    }

    private fun errorText(txt: String): String = try {
        JSONObject(txt).optString("errore", txt.take(80))
    } catch (e: Exception) {
        txt.take(80)
    }

    /** Messaggio comprensibile per l'utente. */
    fun friendly(e: Throwable): String = when {
        e is HttpError && e.code == 403 -> "Auto non riconosciuta dal servizio (${e.message})"
        e is HttpError && e.code == 404 -> "File non trovato sul servizio"
        e is HttpError -> "Errore del servizio (${e.code})"
        e is javax.net.ssl.SSLException -> "Connessione sicura non riuscita (certificato)"
        e is java.net.UnknownHostException -> "Nessuna connessione a internet"
        e is java.net.SocketTimeoutException -> "Il servizio non risponde"
        else -> e.message ?: e.javaClass.simpleName
    }
}
