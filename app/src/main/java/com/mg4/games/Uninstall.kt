// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.os.Build
import android.os.Handler
import android.os.Looper

/**
 * Disinstallazione dalle impostazioni (regola delle app MG4): prima si rimette tutto com'era, poi si toglie l'app.
 * - MG4 Games tolto dall'accessibilità (solo la sua voce; le altre restano);
 * - profilo pad di sistema (overlay e servizio HID) al valore di fabbrica, se è stato toccato;
 * - fix Bluetooth tolto (torna l'app Bluetooth di fabbrica), se è installato.
 * MG4 Games non spegne app originali e non scrive altre chiavi di sistema: non c'è altro da rimettere.
 */
object Uninstall {

    private const val ACTION = "com.mg4.games.UNINSTALL_RESULT"
    private val ui = Handler(Looper.getMainLooper())

    /** [done] arriva sul thread principale solo se la disinstallazione diretta non riesce (false). */
    fun run(act: Activity, done: (Boolean) -> Unit) {
        val c = act.applicationContext
        Diag.event("disinstalla: confermato, ripristino in corso")
        Thread({
            val notes = ArrayList<String>()
            // 1) accessibilità: via solo la voce di MG4 Games
            if (WheelKeyService.isEnabled(c)) notes.add("accessibilità: " + if (WheelKeyService.setEnabled(c, false)) "tolta" else "non riuscito")
            else notes.add("accessibilità: già spenta")
            // 2) profilo pad di sistema
            if (SystemHid.overlayInstalled(c) || SystemHid.hidServiceEnabled(c)) notes.add("profilo pad: " + SystemHid.restore(c))
            else notes.add("profilo pad: già di fabbrica")
            // 3) fix Bluetooth
            val fix = BtFix.stateNow(c)
            if (fix == BtFix.State.ON || fix == BtFix.State.OLD) {
                ui.post { BtFix.restore(c) }
                Thread.sleep(500)
                var waited = 0
                while (BtFix.busy && waited < 25_000) { Thread.sleep(250); waited += 250 }
                val after = BtFix.stateNow(c)
                notes.add("fix Bluetooth: " + if (after == BtFix.State.ON || after == BtFix.State.OLD) "ancora installato" else "tolto")
            } else notes.add("fix Bluetooth: non installato")
            val check = notes.none { it.contains("non riuscito") || it.contains("ancora") }
            Diag.put("verifica.disinstalla", (if (check) "✓ " else "✗ ") + notes.joinToString("; "))
            Diag.event("disinstalla: " + notes.joinToString("; "))
            // il log parte prima che l'app sparisca
            LogUploader.sendNow("disinstallazione")
            Thread.sleep(3000)
            ui.post { removeSelf(c, done) }
        }, "disinstalla").start()
    }

    private fun removeSelf(c: Context, done: (Boolean) -> Unit) {
        try {
            c.registerReceiver(object : BroadcastReceiver() {
                override fun onReceive(ctx: Context, i: Intent) {
                    val st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
                    if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                        @Suppress("DEPRECATION")
                        (i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT))?.let { try { ctx.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {} }
                        return
                    }
                    if (st != PackageInstaller.STATUS_SUCCESS) {
                        Diag.error("disinstalla", "stato $st: ${i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: ""}")
                        ui.post { done(false) }
                    }
                }
            }, IntentFilter(ACTION))
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
            val pi = PendingIntent.getBroadcast(c, 91, Intent(ACTION).setPackage(c.packageName), flags)
            c.packageManager.packageInstaller.uninstall(c.packageName, pi.intentSender)
        } catch (e: Throwable) {
            Diag.error("disinstalla", e.javaClass.simpleName)
            done(false)
        }
    }
}
