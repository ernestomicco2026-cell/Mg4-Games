package com.mg4.games

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.os.Build
import android.os.IBinder

/**
 * Accende il profilo per pad e tastiere (HID host) nel Bluetooth dell'auto.
 *
 * Nel firmware MG4 lo stack Bluetooth (nFore) contiene già il codice HID host, ma l'app di sistema
 * com.android.bluetooth lo tiene spento con profile_supported_hid_host = false (anche nell'overlay del produttore).
 * Qui installiamo un piccolo overlay (assets/sistema/bthid-overlay.apk, firmato con la chiave delle app MG4) che
 * mette quel valore a true, lo attiviamo e abilitiamo il servizio HidHostService. Serve un riavvio dell'infotainment.
 * Tutto è reversibile con restore(). Solo su richiesta esplicita dell'utente.
 */
object SystemHid {

    const val OVERLAY_PKG = "com.mg4.games.bthid"
    private const val BT_PKG = "com.android.bluetooth"
    private val HID_SERVICE = ComponentName(BT_PKG, "com.android.bluetooth.hid.HidHostService")
    private const val ACTION_DONE = "com.mg4.games.BTHID_INSTALL_DONE"

    private fun userId(): Int = android.os.Process.myUid() / 100000

    fun overlayInstalled(c: Context) = try {
        c.packageManager.getPackageInfo(OVERLAY_PKG, 0); true
    } catch (e: PackageManager.NameNotFoundException) { false }

    // ---------- OverlayManager (API di sistema, accessibile alle app firmate con la chiave di piattaforma) ----------

    private fun overlayManager(): Any? = try {
        val sm = Class.forName("android.os.ServiceManager")
        val binder = sm.getMethod("getService", String::class.java).invoke(null, "overlay") as IBinder?
        val stub = Class.forName("android.content.om.IOverlayManager\$Stub")
        stub.getMethod("asInterface", IBinder::class.java).invoke(null, binder)
    } catch (e: Throwable) {
        Diag.error("bthid", "OverlayManager non disponibile: $e"); null
    }

    /** Stato dell'overlay: "non installato", "spento", "acceso", oppure un errore. */
    fun overlayState(c: Context): String {
        if (!overlayInstalled(c)) return "non installato"
        val om = overlayManager() ?: return "sconosciuto"
        return try {
            val info = om.javaClass.getMethod("getOverlayInfo", String::class.java, Int::class.javaPrimitiveType)
                .invoke(om, OVERLAY_PKG, userId()) ?: return "non riconosciuto dal sistema"
            val enabled = info.javaClass.getMethod("isEnabled").invoke(info) as Boolean
            if (enabled) "acceso" else "spento"
        } catch (e: Throwable) {
            "errore (${(e.cause ?: e).javaClass.simpleName})"
        }
    }

    fun hidServiceEnabled(c: Context): Boolean = try {
        val s = c.packageManager.getComponentEnabledSetting(HID_SERVICE)
        s == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
    } catch (e: Throwable) { false }

    // ---------- attivazione ----------

    /** Installa (se serve) e accende. done(true, messaggio) a fine lavoro, sul thread principale. */
    fun enable(c: Context, done: (Boolean, String) -> Unit) {
        val app = c.applicationContext
        Diag.event("bthid: attivazione richiesta dall'utente")
        if (overlayInstalled(app)) {
            finishEnable(app, done)
            return
        }
        install(app) { ok, msg ->
            if (ok) finishEnable(app, done) else done(false, msg)
        }
    }

    private fun finishEnable(c: Context, done: (Boolean, String) -> Unit) {
        val notes = ArrayList<String>()
        val om = overlayManager()
        var overlayOk = false
        if (om != null) {
            try {
                val r = om.javaClass.getMethod("setEnabled", String::class.java, Boolean::class.javaPrimitiveType, Int::class.javaPrimitiveType)
                    .invoke(om, OVERLAY_PKG, true, userId())
                overlayOk = r == true
                Diag.event("bthid: overlay acceso → $r")
                try {
                    om.javaClass.getMethod("setHighestPriority", String::class.java, Int::class.javaPrimitiveType)
                        .invoke(om, OVERLAY_PKG, userId())
                } catch (e: Throwable) { Diag.event("bthid: priorità non impostata (${(e.cause ?: e).javaClass.simpleName})") }
            } catch (e: Throwable) {
                Diag.error("bthid", "setEnabled overlay: ${e.cause ?: e}")
                notes.add("overlay non acceso (${(e.cause ?: e).javaClass.simpleName})")
            }
        }
        try {
            c.packageManager.setComponentEnabledSetting(HID_SERVICE, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
            Diag.event("bthid: servizio HidHostService abilitato")
        } catch (e: Throwable) {
            Diag.error("bthid", "abilita HidHostService: $e")
            notes.add("servizio HID non abilitato (${e.javaClass.simpleName})")
        }
        Diag.put("bt.hid.overlay", overlayState(c) + " · servizio " + if (hidServiceEnabled(c)) "abilitato" else "non abilitato")
        LogUploader.requestNow(force = true)
        done(overlayOk, if (notes.isEmpty()) "Profilo pad attivato. Ora riavvia l'infotainment." else notes.joinToString("; "))
    }

    private fun install(c: Context, done: (Boolean, String) -> Unit) {
        try {
            val pi = c.packageManager.packageInstaller
            val apk = c.assets.open("sistema/bthid-overlay.apk").use { it.readBytes() }
            val size = apk.size.toLong()
            val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
            params.setAppPackageName(OVERLAY_PKG)
            params.setSize(size)
            // Il firmware MG rifiuta le app non di sistema sull'archivio "automatico" ("Not allowed to install
            // non-system apps on internal storage"): memoria interna esplicita, come fa lo Store.
            params.setInstallLocation(android.content.pm.PackageInfo.INSTALL_LOCATION_INTERNAL_ONLY)
            // come "adb install -r": INSTALL_REPLACE_EXISTING (0x2) + INSTALL_INTERNAL (0x10)
            try {
                val f = PackageInstaller.SessionParams::class.java.getField("installFlags")
                f.setInt(params, f.getInt(params) or 0x2 or 0x10)
            } catch (e: Throwable) { Diag.event("bthid: installFlags non impostabili (${e.javaClass.simpleName})") }
            val id = pi.createSession(params)
            pi.openSession(id).use { s ->
                s.openWrite("base.apk", 0, size).use { out -> out.write(apk); s.fsync(out) }
                val receiver = object : BroadcastReceiver() {
                    override fun onReceive(ctx: Context, i: Intent) {
                        val status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
                        val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""
                        Diag.event("bthid: installazione overlay, stato $status $msg")
                        when (status) {
                            PackageInstaller.STATUS_SUCCESS -> { ctx.unregisterReceiver(this); done(true, "installato") }
                            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                                // senza permesso di sistema: il sistema chiede conferma all'utente
                                @Suppress("DEPRECATION")
                                val confirm = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
                                confirm?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                try { ctx.startActivity(confirm) } catch (e: Exception) { done(false, "conferma non disponibile") }
                            }
                            else -> { ctx.unregisterReceiver(this); done(false, "installazione non riuscita: $msg") }
                        }
                    }
                }
                c.registerReceiver(receiver, IntentFilter(ACTION_DONE))
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                val pending = PendingIntent.getBroadcast(c, id, Intent(ACTION_DONE).setPackage(c.packageName), flags)
                s.commit(pending.intentSender)
            }
        } catch (e: Exception) {
            Diag.error("bthid", "installazione: $e")
            done(false, "installazione non riuscita: ${e.javaClass.simpleName}")
        }
    }

    // ---------- ripristino ----------

    /** Torna esattamente come prima: overlay spento e disinstallato, servizio HID al valore di fabbrica. */
    fun restore(c: Context): String {
        val notes = ArrayList<String>()
        overlayManager()?.let { om ->
            try {
                om.javaClass.getMethod("setEnabled", String::class.java, Boolean::class.javaPrimitiveType, Int::class.javaPrimitiveType)
                    .invoke(om, OVERLAY_PKG, false, userId())
            } catch (e: Throwable) { notes.add("overlay: ${(e.cause ?: e).javaClass.simpleName}") }
        }
        try {
            c.packageManager.setComponentEnabledSetting(HID_SERVICE, PackageManager.COMPONENT_ENABLED_STATE_DEFAULT, PackageManager.DONT_KILL_APP)
        } catch (e: Throwable) { notes.add("servizio: ${e.javaClass.simpleName}") }
        if (overlayInstalled(c)) {
            try {
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                val pending = PendingIntent.getBroadcast(c, 77, Intent("com.mg4.games.BTHID_REMOVED").setPackage(c.packageName), flags)
                c.packageManager.packageInstaller.uninstall(OVERLAY_PKG, pending.intentSender)
            } catch (e: Throwable) { notes.add("disinstallazione: ${e.javaClass.simpleName}") }
        }
        Diag.event("bthid: ripristino richiesto dall'utente" + if (notes.isEmpty()) "" else " (${notes.joinToString()})")
        LogUploader.requestNow(force = true)
        return if (notes.isEmpty()) "Ripristinato. Riavvia l'infotainment per tornare esattamente come prima." else "Ripristino parziale: ${notes.joinToString("; ")}"
    }

    /** Riavvio dell'infotainment (permesso di sistema). Solo ad auto ferma e su conferma dell'utente. */
    fun reboot(c: Context): Boolean = try {
        Diag.event("bthid: riavvio infotainment richiesto dall'utente")
        (c.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager).reboot(null)
        true
    } catch (e: Throwable) {
        Diag.error("bthid", "riavvio non permesso: $e"); false
    }
}
