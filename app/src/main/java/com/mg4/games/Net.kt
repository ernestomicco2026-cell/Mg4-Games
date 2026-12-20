// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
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

    /** Registra l'auto. Da chiamare fuori dal thread principale. null = registrata, altrimenti il motivo. */
    fun register(ctx: Context): String? {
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
            if (code == 200) null else Txt.s(R.string.reg_refused, code) + ": " + errorText(txt)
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

    /** Scaricamento fermato a metà (es. il Wi-Fi è passato ai dati): il file parziale resta per riprendere. */
    class Stopped : IOException("fermato")

    /**
     * Scarica un file dal Worker dei giochi, con limite di dimensione e avanzamento.
     * Se [resume] e [dest] contiene già una parte, chiede solo il resto (Range); se il servizio manda tutto il file
     * da capo (200 invece di 206), si riparte da zero. [stop] si controlla durante la lettura.
     */
    fun download(ctx: Context, path: String, dest: File, maxBytes: Long, resume: Boolean = false, stop: () -> Boolean = { false },
                 timeoutMs: Int = TIMEOUT, progress: (Long) -> Unit) {
        val have = if (resume && dest.isFile) dest.length() else 0L
        if (!resume) dest.delete()
        val c = open(catalogUrl(ctx) + "/" + path.trimStart('/'), timeoutMs)
        c.setRequestProperty("X-Auto-Id", autoId(ctx))
        if (have > 0) c.setRequestProperty("Range", "bytes=$have-")
        // se la rete cambia durante la lettura (es. Wi-Fi → dati) la connessione si chiude subito invece di aspettare
        val watch = Thread({
            try { while (!Thread.currentThread().isInterrupted) { if (stop()) { c.disconnect(); break }; Thread.sleep(400) } } catch (e: InterruptedException) {}
        }, "scarica-controllo").apply { isDaemon = true; start() }
        try {
            val code = c.responseCode
            if (code != 200 && code != 206) {
                val txt = c.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
                throw HttpError(code, errorText(txt))
            }
            val append = code == 206 && have > 0
            var total = if (append) have else 0L
            if (have > 0) Diag.event("scaricamento ripreso da ${total / 1024} KB" + if (append) "" else " (il servizio riparte da capo)")
            c.inputStream.use { input ->
                java.io.FileOutputStream(dest, append).use { out ->
                    val buf = ByteArray(32 * 1024)
                    while (true) {
                        if (stop()) throw Stopped()
                        val n = input.read(buf)
                        if (n < 0) break
                        total += n
                        if (total > maxBytes) throw IOException(Txt.s(R.string.net_too_big))
                        out.write(buf, 0, n)
                        progress(total)
                    }
                }
            }
        } catch (e: IOException) {
            // la rete è cambiata a metà: pausa (resta il file parziale), non errore
            // il socket può rompersi un attimo prima che Android avvisi del cambio di rete: si aspetta fino a 3 s
            if (e !is Stopped) for (i in 0 until 10) { if (stop()) throw Stopped(); Thread.sleep(300) }
            throw e
        } finally {
            watch.interrupt()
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

    private fun open(url: String, timeoutMs: Int = TIMEOUT): HttpURLConnection {
        val u = URL(url)
        // solo nella versione di prova (debug, mai consegnata): server locale dell'emulatore in http
        val localTest = BuildConfig.DEBUG && u.protocol == "http" && u.host == "10.0.2.2"
        if (u.protocol != "https" && !localTest) throw IOException(Txt.s(R.string.net_https))
        return (u.openConnection() as HttpURLConnection).apply {
            connectTimeout = timeoutMs
            readTimeout = timeoutMs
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
        e is HttpError && e.code == 403 -> Txt.s(R.string.net_403, e.message ?: "")
        e is HttpError && e.code == 404 -> Txt.s(R.string.net_404)
        e is HttpError -> Txt.s(R.string.net_http, e.code)
        e is javax.net.ssl.SSLException -> Txt.s(R.string.net_ssl)
        e is java.net.UnknownHostException -> Txt.s(R.string.net_offline)
        e is java.net.SocketTimeoutException -> Txt.s(R.string.net_timeout)
        else -> e.message ?: e.javaClass.simpleName
    }
}
