package com.mg4.games

import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.IBinder

/**
 * Profilo per pad e tastiere (HID host) nel Bluetooth dell'auto: dalla 0.4.16 resta SPENTO, qui c'è solo il ripristino.
 * Le versioni 0.4.5-0.4.15 lo accendevano con un overlay, ma sulla MG4 il kernel va in panic quando Android crea
 * il dispositivo di input del pad (uhid → hid_add_device): ora il pad lo legge l'app (DirectPad).
 *
 * Nel firmware MG4 lo stack Bluetooth (nFore) contiene già il codice HID host, ma l'app di sistema
 * com.android.bluetooth lo tiene spento con profile_supported_hid_host = false (anche nell'overlay del produttore).
 */
object SystemHid {

    const val OVERLAY_PKG = "com.mg4.games.bthid"
    private const val BT_PKG = "com.android.bluetooth"
    private val HID_SERVICE = ComponentName(BT_PKG, "com.android.bluetooth.hid.HidHostService")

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
        if (notes.isNotEmpty()) LogUploader.fact("bthid ripristino", "ripristino del Bluetooth non completo")
        return if (notes.isEmpty()) Txt.s(R.string.bt_restore_done) else Txt.s(R.string.bt_restore_partial, notes.joinToString("; "))
    }

    enum class Riavvio { FATTO, SOLO_DA_FERMI, NON_PERMESSO }

    /**
     * Riavvio dell'infotainment (permesso di sistema), su conferma dell'utente e solo ad auto ferma: 0.7.4, prima
     * rilegge marcia e velocità dal servizio dell'auto (solo in P e sotto 1 km/h). Da un thread di lavoro.
     */
    fun reboot(c: Context): Riavvio {
        val l = Guida.leggiPerRiavvio()
        if (!Guida.riavvioPermesso(l)) {
            val marcia = when (l?.first) { null -> "?"; 1 -> "P"; 2 -> "R"; 3 -> "N"; 4 -> "D"; else -> l.first.toString() }
            val vel = l?.second?.let { String.format(java.util.Locale.US, "%.1f km/h", it) } ?: "?"
            Diag.event("bthid: riavvio rifiutato (marcia $marcia, velocità $vel)")
            Diag.put("bthid.riavvio", "rifiutato (marcia $marcia, velocità $vel)")
            return Riavvio.SOLO_DA_FERMI
        }
        return try {
            Diag.event("bthid: riavvio infotainment richiesto dall'utente (auto ferma in P)")
            (c.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager).reboot(null)
            Riavvio.FATTO
        } catch (e: Throwable) {
            Diag.error("bthid", "riavvio non permesso: $e"); Riavvio.NON_PERMESSO
        }
    }
}
