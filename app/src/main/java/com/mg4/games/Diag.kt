package com.mg4.games

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.webkit.WebView
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Diagnostica di MG4 Games, sul modello di quella del launcher:
 * valori attuali, eventi recenti, errori dei giochi, crash e logcat dell'app.
 * Il testo finisce nei log inviati al repository dei log (vedi LogUploader).
 */
object Diag {

    private const val MAX_EVENTS = 300
    private val values = LinkedHashMap<String, String>()
    private val events = ArrayDeque<String>()
    private val lock = Any()
    private val clock = SimpleDateFormat("HH:mm:ss", Locale.US)

    @Volatile private var appCtx: Context? = null

    fun init(ctx: Context) {
        if (appCtx != null) return
        appCtx = ctx.applicationContext
        installCrashHandler(ctx.applicationContext)
        put("app.versione", AppInfo.versionName(ctx) + " (" + AppInfo.versionCode(ctx) + ")")
        put("webview", webViewVersion(ctx))
        put("dispositivo", "${Build.MANUFACTURER} ${Build.MODEL} · ${Build.DISPLAY}")
        put("pad.collegati", PadManager.allPads().joinToString(", ") { it.logName }.ifEmpty { "nessuno" })
        event("avvio app")
    }

    fun get(key: String): String? = synchronized(lock) { values[key] }

    fun put(key: String, value: String) {
        val v = value.take(400)
        val changed = synchronized(lock) { (values.put(key, v) != v) }
        // le verifiche e lo stato dei pad vanno anche nel logcat: le legge MG4 Collaudo (etichetta MG4Games)
        if (changed && (key.startsWith("verifica.") || key.startsWith("pad.") || key.startsWith("aggiornamento.") || key.startsWith("webview.") || key.startsWith("gioco.") || key.startsWith("guida.") || key.startsWith("bthid.riavvio"))) logcat("$key = $v")
    }

    private fun logcat(t: String) = try { android.util.Log.i("MG4Games", t) } catch (e: Throwable) { 0 }

    fun event(text: String) {
        if (text.startsWith("pad.bt:") || text.startsWith("pad.giocatori:") || text.startsWith("pad:") || text.startsWith("aggiornamento.rete:") || text.startsWith("webview.") || text.startsWith("verifica.giochi:") || text.startsWith("gioco.crash:") || text.startsWith("guida") || text.startsWith("bthid: riavvio")) logcat(text)
        synchronized(lock) {
            events.addLast(clock.format(Date()) + "  " + text.take(500))
            while (events.size > MAX_EVENTS) events.removeFirst()
        }
    }

    fun error(where: String, text: String) {
        event("ERRORE $where: $text")
        put("errore.ultimo", "$where: ${text.take(200)}")
    }

    /** Versione del WebView: decide quali giochi HTML5 girano (es. Chrome 80+ per LittleJS). */
    fun webViewVersion(ctx: Context): String = try {
        val pkg = WebView.getCurrentWebViewPackage()
        if (pkg != null) "${pkg.packageName} ${pkg.versionName}" else "sconosciuto"
    } catch (e: Throwable) {
        try {
            val pi = ctx.packageManager.getPackageInfo("com.android.webview", 0)
            "com.android.webview ${pi.versionName}"
        } catch (x: PackageManager.NameNotFoundException) {
            "sconosciuto"
        }
    }

    fun buildLog(ctx: Context): String {
        val sb = StringBuilder()
        sb.append("MG4 Games ").append(AppInfo.versionName(ctx)).append(" (").append(AppInfo.versionCode(ctx)).append(")\n")
        sb.append(SimpleDateFormat("dd/MM/yyyy HH:mm:ss", Locale.US).format(Date())).append('\n')
        sb.append("Android ").append(Build.VERSION.RELEASE).append(" (API ").append(Build.VERSION.SDK_INT).append(") · ")
            .append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append(" · ").append(Build.DISPLAY).append("\n\n")
        sb.append("===== VALORI ATTUALI =====\n")
        synchronized(lock) { values.forEach { (k, v) -> sb.append(k).append(" = ").append(v).append('\n') } }
        sb.append("\n===== GIOCHI INSTALLATI =====\n")
        try {
            GameLibrary.list(ctx).forEach { g ->
                sb.append(g.id).append(' ').append(g.version).append(if (g.downloaded) " (scaricato)" else " (incluso)").append('\n')
            }
        } catch (e: Exception) {
            sb.append("errore: ").append(e.message).append('\n')
        }
        sb.append("\n===== EVENTI RECENTI =====\n")
        synchronized(lock) { events.forEach { sb.append(it).append('\n') } }
        crashFile(ctx).takeIf { it.isFile }?.let {
            sb.append("\n===== ULTIMO CRASH =====\n").append(it.readText().take(20000)).append('\n')
        }
        sb.append("\n===== CRASH E RIAVVII RECENTI =====\n").append(crashes())
        sb.append("\n===== MOTIVO DELL'ULTIMO RIAVVIO =====\n").append(bootReason())
        BtConfigProbe.dump().takeIf { it.isNotEmpty() }?.let { sb.append("\n===== CONFIGURAZIONE BLUETOOTH DELL'AUTO =====\n").append(it) }
        sb.append("\n===== FIX BLUETOOTH (modulo nell'app Bluetooth) =====\n").append(fixLogcat())
        sb.append("\n===== BLUETOOTH DEL SISTEMA =====\n").append(hideNames(if (BtLogCapture.isEmpty()) btLogcat() else BtLogCapture.dump()))
        sb.append("\n===== LOGCAT DELL'APP =====\n").append(logcat())
        return hideAddresses(sb.toString())
    }

    private val macRegex = Regex("(?i)\\b([0-9a-f]{2}:){4}([0-9a-f]{2}):([0-9a-f]{2})\\b")
    private val nameRegex = Regex("(?i)\\b(remote ?name|device ?name|bd_?name|friendly ?name|name)(\\s*[:=]\\s*)(\"[^\"\\n]{0,60}\"|'[^'\\n]{0,60}'|[^,;\\]\\)\\n]{1,60})")

    /** Indirizzi Bluetooth: nei log restano solo gli ultimi 4 caratteri (regola dei log, niente dati personali). */
    fun hideAddresses(t: String): String = t.replace(macRegex) { "…" + it.groupValues[2].uppercase(Locale.US) + it.groupValues[3].uppercase(Locale.US) }

    /** Nomi dei dispositivi nei messaggi del Bluetooth (telefoni vicini, pad): tolti. */
    fun hideNames(t: String): String = t.replace(nameRegex) { it.groupValues[1] + it.groupValues[2] + "…" }

    /** Dopo un invio riuscito il crash è stato consegnato: non va ripetuto. */
    fun crashDelivered(ctx: Context) {
        crashFile(ctx).delete()
    }

    private fun crashFile(ctx: Context) = File(ctx.filesDir, "ultimo-crash.txt")

    private fun installCrashHandler(ctx: Context) {
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            try {
                val sw = java.io.StringWriter()
                e.printStackTrace(java.io.PrintWriter(sw))
                crashFile(ctx).writeText(
                    SimpleDateFormat("dd/MM/yyyy HH:mm:ss", Locale.US).format(Date()) +
                        " · thread ${t.name} · versione ${AppInfo.versionName(ctx)}\n" + sw
                )
            } catch (ignored: Throwable) {
            }
            previous?.uncaughtException(t, e)
        }
    }

    private val btRegex = Regex("(?i)(mg4btfix|bt_|btif|bta_|btm|smp|l2c|sdp|hid|bond|pair|bluetooth|nfore|gap)")

    /** Messaggi del Bluetooth dell'auto (serve READ_LOGS, concesso dalla chiave delle app MG4). */
    /** Righe del modulo libmg4btfix.so (gira dentro com.android.bluetooth) e crash Java del Bluetooth. */
    private fun fixLogcat(): String = try {
        val p = ProcessBuilder("logcat", "-d", "-v", "time", "-b", "main,system,crash", "-s", "MG4BtFix:V")
            .redirectErrorStream(true).start()
        val lines = p.inputStream.bufferedReader().use { it.readLines() }.filter { it.contains("MG4BtFix") }
        p.waitFor()
        if (lines.isEmpty()) "nessuna riga (Bluetooth non riavviato di recente o fix non installato)\n" else lines.takeLast(60).joinToString("\n") + "\n"
    } catch (e: Exception) {
        "non disponibile: ${e.message}\n"
    }

    private fun btLogcat(): String = try {
        val p = ProcessBuilder("logcat", "-d", "-t", "6000", "-v", "time", "-b", "main,system")
            .redirectErrorStream(true).start()
        val lines = p.inputStream.bufferedReader().use { it.readLines() }
        p.waitFor()
        val bt = lines.filter { btRegex.containsMatchIn(it) && !it.contains("com.mg4.games") }.takeLast(500)
        if (bt.isEmpty()) "nessuna riga (permesso READ_LOGS mancante?)\n" else bt.joinToString("\n").takeLast(80_000) + "\n"
    } catch (e: Exception) {
        "non disponibile: ${e.message}\n"
    }

    /** Perché l'infotainment si è riavviato l'ultima volta (proprietà di sistema, file del kernel se leggibili). */
    private fun bootReason(): String {
        val sb = StringBuilder()
        try {
            val p = ProcessBuilder("getprop").redirectErrorStream(true).start()
            p.inputStream.bufferedReader().readLines()
                .filter { Regex("(?i)(boot.*reason|bootreason|reboot|shutdown|sys\\.boot_completed|uptime|panic|watchdog)").containsMatchIn(it) }
                .forEach { sb.append(it).append('\n') }
            p.waitFor()
        } catch (e: Exception) { sb.append("getprop: ${e.message}\n") }
        for (path in listOf("/proc/last_kmsg", "/sys/fs/pstore/console-ramoops", "/sys/fs/pstore/console-ramoops-0",
                "/sys/fs/pstore/dmesg-ramoops-0", "/data/misc/reboot/last_reboot_reason", "/cache/recovery/last_kmsg")) {
            val f = java.io.File(path)
            if (f.exists()) sb.append("--- $path ").append(if (f.canRead()) "---\n" + f.readText().takeLast(15_000) + "\n" else "(non leggibile)\n")
        }
        sb.append("acceso da ${android.os.SystemClock.elapsedRealtime() / 1000} s\n")
        return sb.toString()
    }

    /** Crash e riavvii registrati da Android (restano anche dopo un riavvio dell'infotainment). Serve DUMP. */
    private fun crashes(): String = try {
        val p = ProcessBuilder("dumpsys", "dropbox", "--print").redirectErrorStream(true).start()
        val out = p.inputStream.bufferedReader().use { it.readText() }
        p.waitFor()
        val head = Regex("""^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d (\S+)""")
        val blocks = out.split(Regex("""\n(?=\d{4}-\d\d-\d\d \d\d:\d\d:\d\d \S+ \()"""))
            .filter { head.containsMatchIn(it) }
        // 1) elenco di tutte le voci (solo data e tipo), per vedere quando e come si è riavviato
        val idx = blocks.joinToString("\n") { it.lineSequence().first().take(120) }.takeLast(15_000)
        // 2) testo completo solo di riavvii, crash del sistema e del kernel (senza gli avvisi "wtf" che riempiono tutto)
        val important = Regex("^(SYSTEM_BOOT|SYSTEM_RESTART|SYSTEM_LAST_KMSG|SYSTEM_TOMBSTONE|SYSTEM_RECOVERY_LOG|" +
            "system_server_crash|system_server_native_crash|system_server_watchdog|system_server_anr|" +
            "system_app_native_crash|data_app_native_crash|SYSTEM_FSCK|kernel\\S*|.*panic.*)$")
        val full = blocks.filter { b -> head.find(b)?.groupValues?.get(1)?.let { important.matches(it) } == true }
            .joinToString("\n") { it.take(40_000) }.takeLast(200_000)
        // 3) gli ultimi crash dell'app Bluetooth di sistema (servono per il fix Bluetooth dei pad)
        val bt = blocks.filter { b ->
            head.find(b)?.groupValues?.get(1)?.let { it == "system_app_crash" || it == "system_app_native_crash" || it == "system_app_anr" } == true &&
                b.contains("com.android.bluetooth")
        }.takeLast(3).joinToString("\n") { it.take(8_000) }
        "--- elenco voci ---\n$idx\n--- dettagli di riavvii e crash del sistema ---\n" + (if (full.isEmpty()) "nessuno\n" else full + "\n") +
            "--- ultimi crash dell'app Bluetooth di sistema ---\n" + (if (bt.isEmpty()) "nessuno\n" else bt + "\n")
    } catch (e: Exception) {
        "non disponibile: ${e.message}\n"
    }

    /** Ultime righe di logcat di questo processo (le app vedono solo le proprie). */
    private fun logcat(): String = try {
        val p = ProcessBuilder("logcat", "-d", "-t", "400", "--pid", android.os.Process.myPid().toString())
            .redirectErrorStream(true).start()
        val out = p.inputStream.bufferedReader().use { it.readText() }
        p.waitFor()
        out.takeLast(120_000)
    } catch (e: Exception) {
        "non disponibile: ${e.message}\n"
    }
}
