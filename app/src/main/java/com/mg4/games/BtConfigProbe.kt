// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import java.io.File

/**
 * Legge (solo lettura) come è configurato il Bluetooth dell'auto: proprietà di sistema, file di configurazione,
 * le opzioni nFore dentro libbluetooth.so e lo stato del gestore Bluetooth. Serve a capire perché l'auto
 * rifiuta l'associazione dei pad. Viene raccolto una volta quando si apre "Collega pad Bluetooth".
 */
object BtConfigProbe {
    @Volatile private var text = ""

    fun collect() {
        if (text.isNotEmpty()) return
        Thread({
            val sb = StringBuilder()
            sb.append("--- proprietà ---\n").append(run("getprop").lines()
                .filter { Regex("(?i)(blue|bt|nf|hid|le_)").containsMatchIn(it) }.joinToString("\n")).append('\n')
            for (dir in listOf("/system/etc/bluetooth", "/vendor/etc/bluetooth", "/odm/etc/bluetooth", "/data/misc/bluedroid")) {
                val d = File(dir)
                val files = d.listFiles() ?: continue
                sb.append("--- $dir ---\n")
                files.forEach { f ->
                    sb.append("· ${f.name} (${f.length()} byte)\n")
                    if (f.isFile && f.canRead() && f.length() < 20_000 && Regex("(?i)\\.(conf|txt|xml|ini|cfg|properties)$").containsMatchIn(f.name))
                        sb.append(f.readText().lines().filter { it.isNotBlank() && !it.trimStart().startsWith("#") }.joinToString("\n")).append('\n')
                }
            }
            for (lib in listOf("/system/lib64/libbluetooth.so", "/system/lib/libbluetooth.so", "/vendor/lib64/libbluetooth.so")) {
                val f = File(lib)
                if (!f.canRead()) continue
                sb.append("--- opzioni in $lib ---\n").append(strings(f)).append('\n')
                break
            }
            // riavvii e crash recenti (restano dopo un riavvio dell'infotainment)
            sb.append("--- crash e riavvii recenti (dropbox) ---\n").append(
                run("dumpsys", "dropbox", "--print").lines()
                    .filter { it.isNotBlank() }.joinToString("\n").takeLast(60_000)).append('\n')
                        sb.append("--- dumpsys bluetooth_manager ---\n").append(run("dumpsys", "bluetooth_manager").lines().take(400).joinToString("\n")).append('\n')
            text = sb.toString().take(150_000)
        }, "bt-config").apply { isDaemon = true; start() }
    }

    fun dump() = text

    private val want = Regex("(?i)(nf_|nfore|le_sec|justwork|just_work|sec_level|persist\\.|ro\\.|\\.conf|hid|ssp|pairing|bond)")

    /** Stringhe leggibili della libreria che parlano di sicurezza, nFore, proprietà o configurazione. */
    private fun strings(f: File): String {
        val out = LinkedHashSet<String>()
        val cur = StringBuilder()
        f.inputStream().buffered().use { input ->
            while (true) {
                val b = input.read()
                if (b < 0) break
                if (b in 0x20..0x7e) cur.append(b.toChar())
                else {
                    if (cur.length >= 6) { val s = cur.toString(); if (want.containsMatchIn(s) && s.length < 200) out.add(s) }
                    cur.setLength(0)
                }
            }
        }
        return out.take(1500).joinToString("\n")
    }

    private fun run(vararg cmd: String): String = try {
        val p = ProcessBuilder(*cmd).redirectErrorStream(true).start()
        val t = p.inputStream.bufferedReader().use { it.readText() }
        p.waitFor(); t
    } catch (e: Exception) { "non disponibile: ${e.message}" }
}
