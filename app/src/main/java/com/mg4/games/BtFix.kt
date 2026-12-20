// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInstaller
import android.os.Build
import android.os.Handler
import android.os.Looper
import java.io.File
import java.security.MessageDigest
import java.util.Locale

/**
 * Fix del Bluetooth per i pad (sperimentale, solo firmware SWI68 R69).
 *
 * Su Android 9 i canali L2CAP aperti dalle app accettano solo la modalità ERTM (tabella obex_l2c_etm_opt
 * dentro libbluetooth.so), mentre i pad parlano solo la modalità base: il collegamento diretto (DirectPad)
 * fallisce con "Peer does not support our desired channel types" (log del 28/11/2026).
 * Il fix è un aggiornamento dell'app di sistema com.android.bluetooth (stessa chiave di piattaforma).
 * Un aggiornamento su Android 9 non vede più le librerie private di /system (crash del 28/11: libbluetooth_jni
 * "not accessible for the namespace"), quindi l'aggiornamento porta un piccolo modulo (libmg4btfix.so) che:
 * carica lo stack originale come lo caricherebbe il sistema (__loader_dlopen), cambia in memoria UN byte
 * (modalità ammesse 0x08 solo ERTM → 0x09 ERTM o base, solo se trova esattamente la tabella attesa)
 * e poi carica libbluetooth_jni. I file di sistema restano originali.
 * I telefoni continuano a usare ERTM; la modalità base scatta solo con chi non supporta ERTM.
 *
 * Si installa solo se la libreria di sistema è esattamente quella di R69 (impronta SHA-256), e si toglie con
 * "Ripristina Bluetooth originale" (disinstalla l'aggiornamento: torna l'app di fabbrica).
 */
object BtFix {

    const val BT_PKG = "com.android.bluetooth"
    private const val ASSET = "sistema/BluetoothPad-R69.apk"
    private const val SYS_LIB = "/system/lib64/libbluetooth.so"
    /** libbluetooth.so originale del firmware SWI68 R69 (build 25566). */
    private const val LIB_R69 = "8f42edcc6c6b2d6423692e611a140fd3a6b48f2e76b453e0f3bca921de825549"
    /** Modulo dentro l'aggiornamento che carica lo stack originale e corregge il byte in memoria. */
    private const val FIX_LIB = "libmg4btfix.so"
    private const val FIX_SHA = "1950ee15827014f9b5d0f2b6c2878f73bc08ca15612dbb89111c411da12c70e6"
    private const val ACTION = "com.mg4.games.BTFIX_RESULT"

    /** OLD = installato un nostro fix di una versione precedente: si può aggiornare o togliere. */
    enum class State { CHECKING, UNSUPPORTED, OFF, ON, OLD, OTHER_UPDATE }

    @Volatile var state = State.CHECKING
        private set
    /** Ultimo messaggio da mostrare (esito di installazione o ripristino). */
    @Volatile var message = ""
        private set
    @Volatile var busy = false
        private set

    private val ui = Handler(Looper.getMainLooper())
    private var onChange: (() -> Unit)? = null
    private var receiverOn = false

    fun setListener(l: (() -> Unit)?) { onChange = l }
    private fun changed() = ui.post { onChange?.invoke() }

    /** Controlla lo stato in un thread a parte (l'impronta di 7 MB richiede un attimo). */
    fun refresh(c: Context) {
        val app = c.applicationContext
        Thread({
            state = try { compute(app) } catch (e: Throwable) {
                Diag.error("bt fix", "controllo: $e"); State.UNSUPPORTED
            }
            Diag.put("bt.fix", state.name.lowercase(Locale.US))
            changed()
        }, "bt-fix-stato").start()
    }

    /** Stato calcolato subito (bloccante: fuori dal thread principale). */
    fun stateNow(c: Context): State = try { compute(c.applicationContext).also { state = it } } catch (e: Throwable) { State.UNSUPPORTED }

    private fun compute(c: Context): State {
        val ai = c.packageManager.getApplicationInfo(BT_PKG, 0)
        val updated = ai.flags and ApplicationInfo.FLAG_UPDATED_SYSTEM_APP != 0
        if (updated) {
            val lib = File(ai.nativeLibraryDir ?: "", FIX_LIB)
            return if (!lib.isFile) State.OTHER_UPDATE else if (sha256(lib) == FIX_SHA) State.ON else State.OLD
        }
        val sys = File(SYS_LIB)
        return if (sys.isFile && sha256(sys) == LIB_R69) State.OFF else State.UNSUPPORTED
    }

    private fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { s ->
            val buf = ByteArray(1 shl 16)
            while (true) { val n = s.read(buf); if (n < 0) break; md.update(buf, 0, n) }
        }
        return md.digest().joinToString("") { String.format(Locale.US, "%02x", it) }
    }

    private fun listen(c: Context) {
        if (receiverOn) return
        receiverOn = true
        c.applicationContext.registerReceiver(object : BroadcastReceiver() {
            override fun onReceive(ctx: Context, i: Intent) {
                val st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
                val what = i.getStringExtra("what") ?: ""
                val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""
                if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                    // non dovrebbe servire (permessi di sistema), ma se il sistema chiede conferma la mostriamo
                    @Suppress("DEPRECATION")
                    (i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT))?.let {
                        try { ctx.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {}
                    }
                    return
                }
                busy = false
                val ok = st == PackageInstaller.STATUS_SUCCESS
                Diag.event("bt fix: $what " + if (ok) "riuscito" else "non riuscito (stato $st: $msg)")
                message = if (ok) Txt.s(if (what == "installazione") R.string.btfix_done_install else R.string.btfix_done_restore)
                          else Txt.s(R.string.btfix_failed, if (msg.isEmpty()) "$st" else msg)
                if (!ok) LogUploader.fact("bt fix $what", "fix Bluetooth: $what non riuscito")
                refresh(ctx)
            }
        }, IntentFilter(ACTION))
    }

    private fun sender(c: Context, what: String, code: Int) = PendingIntent.getBroadcast(
        c, code, Intent(ACTION).setPackage(c.packageName).putExtra("what", what),
        PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
    ).intentSender

    /** Installa l'aggiornamento di com.android.bluetooth con la libreria corretta. Solo se lo stato è OFF. */
    fun install(c: Context) {
        if ((state != State.OFF && state != State.OLD) || busy) return
        busy = true
        message = Txt.s(R.string.btfix_working)
        changed()
        val app = c.applicationContext
        listen(app)
        Thread({
            try {
                Diag.event("bt fix: installazione richiesta dall'utente")
                val pi = app.packageManager.packageInstaller
                val p = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                p.setAppPackageName(BT_PKG)
                val id = pi.createSession(p)
                pi.openSession(id).use { s ->
                    app.assets.open(ASSET).use { input ->
                        s.openWrite("base.apk", 0, -1).use { out -> input.copyTo(out); s.fsync(out) }
                    }
                    s.commit(sender(app, "installazione", 81))
                }
            } catch (e: Throwable) {
                busy = false
                Diag.error("bt fix", "installazione: $e")
                message = Txt.s(R.string.btfix_failed, e.javaClass.simpleName)
                changed()
            }
        }, "bt-fix-installa").start()
    }

    /** Toglie l'aggiornamento: torna l'app Bluetooth di fabbrica. */
    fun restore(c: Context) {
        if (busy) return
        busy = true
        message = Txt.s(R.string.btfix_working)
        changed()
        val app = c.applicationContext
        listen(app)
        try {
            Diag.event("bt fix: ripristino del Bluetooth originale richiesto dall'utente")
            app.packageManager.packageInstaller.uninstall(BT_PKG, sender(app, "ripristino", 82))
        } catch (e: Throwable) {
            busy = false
            Diag.error("bt fix", "ripristino: $e")
            message = Txt.s(R.string.btfix_failed, e.javaClass.simpleName)
            changed()
        }
    }
}
