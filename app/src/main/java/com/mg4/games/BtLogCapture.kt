// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import java.util.ArrayDeque

/**
 * Registra di continuo i messaggi del Bluetooth dell'auto da quando si apre "Collega pad Bluetooth"
 * (per una decina di minuti), così il log contiene tutta la prova di associazione e non solo gli ultimi secondi.
 * Serve READ_LOGS, concesso dalla chiave delle app MG4.
 */
object BtLogCapture {
    private const val MAX_LINES = 4000
    private const val MAX_MS = 10 * 60 * 1000L
    private val tagRegex = Regex(
        "^\\S+ \\S+ ./(bt_\\S*|Bluetooth\\S*|BondStateMachine|HidHost\\S*|AdapterService|AdapterProperties|AdapterState|" +
            "BtCall\\S*|[Nn][Ff]ore\\S*|NFORE\\S*|LocalBluetooth\\S*|CachedBluetooth\\S*|BTSettings\\S*|MG4BtFix|AndroidRuntime|ActivityManager|InputReader|EventHub)\\s*\\("
    )
    private val keep = Regex("(?i)(bluetooth|bt_|hid|bond|pair|gamepad|input|start proc|03:2a|createBond|mg4btfix|ertm)")
    private val lines = ArrayDeque<String>()
    @Volatile private var proc: Process? = null
    @Volatile private var startedAt = 0L

    @Synchronized
    fun start() {
        if (proc != null) return
        startedAt = System.currentTimeMillis()
        try {
            val p = ProcessBuilder("logcat", "-v", "time", "-T", "1", "-b", "main,system,events")
                .redirectErrorStream(true).start()
            proc = p
            Thread({
                try {
                    p.inputStream.bufferedReader().forEachLine { l ->
                        if (tagRegex.containsMatchIn(l) && keep.containsMatchIn(l)) add(l)
                        if (System.currentTimeMillis() - startedAt > MAX_MS) { stop(); return@forEachLine }
                    }
                } catch (e: Exception) { }
            }, "bt-log").apply { isDaemon = true; start() }
            Diag.event("bt pad: registrazione messaggi Bluetooth avviata")
        } catch (e: Exception) {
            Diag.error("bt pad", "registrazione messaggi Bluetooth: $e")
        }
    }

    @Synchronized
    fun stop() {
        try { proc?.destroy() } catch (e: Exception) {}
        proc = null
    }

    @Synchronized
    private fun add(l: String) {
        lines.addLast(l.take(400))
        while (lines.size > MAX_LINES) lines.removeFirst()
    }

    @Synchronized
    fun isEmpty() = lines.isEmpty()

    /** Righe registrate più i processi che hanno chiesto associazioni (per sapere chi li ha chiesti). */
    @Synchronized
    fun dump(): String {
        val sb = StringBuilder()
        lines.forEach { sb.append(it).append('\n') }
        val pids = Regex("called by pid: (\\d+)").findAll(sb).map { it.groupValues[1] }.toSet()
        if (pids.isNotEmpty()) {
            sb.append("\n--- processi che hanno chiesto associazioni ---\n")
            try {
                val p = ProcessBuilder("ps", "-A", "-o", "PID,UID,NAME").redirectErrorStream(true).start()
                p.inputStream.bufferedReader().readLines().filter { r -> pids.any { r.trim().startsWith("$it ") } }
                    .forEach { sb.append(it).append('\n') }
                p.waitFor()
            } catch (e: Exception) { sb.append("ps non disponibile: ${e.message}\n") }
            sb.append("pid MG4 Games: ${android.os.Process.myPid()}\n")
        }
        return sb.toString().takeLast(200_000)
    }
}
