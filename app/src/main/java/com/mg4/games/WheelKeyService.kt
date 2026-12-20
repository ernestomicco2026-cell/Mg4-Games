// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.provider.Settings
import android.view.KeyEvent
import android.view.accessibility.AccessibilityEvent

/**
 * Servizio di accessibilità "MG4 Games – comandi al volante".
 * Vede i tasti prima del sistema. Trattiene SOLO i tasti del volante e SOLO mentre
 * una schermata di MG4 Games è in primo piano (vedi WheelKeys). Tutto il resto passa.
 * Non legge lo schermo né il contenuto delle altre app.
 */
class WheelKeyService : AccessibilityService() {

    override fun onServiceConnected() {
        super.onServiceConnected()
        serviceInfo = serviceInfo?.apply { flags = flags or AccessibilityServiceInfo.FLAG_REQUEST_FILTER_KEY_EVENTS }
        WheelKeys.serviceConnected = true
        Diag.put("volante.servizio", "attivo")
        Diag.event("servizio comandi al volante collegato")
    }

    override fun onKeyEvent(event: KeyEvent?): Boolean {
        val e = event ?: return false
        return try {
            WheelKeys.fromService(e)
        } catch (x: Exception) {
            Diag.error("volante", x.toString())
            false // in caso di imprevisti il tasto torna al sistema
        }
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onDestroy() {
        WheelKeys.serviceConnected = false
        Diag.put("volante.servizio", "spento")
        super.onDestroy()
    }

    companion object {
        fun component(c: Context) = ComponentName(c, WheelKeyService::class.java).flattenToString()

        fun isEnabled(c: Context): Boolean {
            val list = Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
            val me = component(c)
            val short = me.replace(c.packageName + "/" + c.packageName, c.packageName + "/")
            return list.split(':').any { it.equals(me, true) || it.equals(short, true) }
        }

        /** Con la chiave delle app MG4 l'app può attivare da sola il servizio (permesso di sistema). */
        fun canSelfEnable(c: Context) =
            c.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS) == PackageManager.PERMISSION_GRANTED

        /** Attiva o spegne il servizio. Da chiamare solo su richiesta esplicita dell'utente. */
        fun setEnabled(c: Context, on: Boolean): Boolean {
            if (!canSelfEnable(c)) return false
            return try {
                val cr = c.contentResolver
                val me = component(c)
                val items = (Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: "")
                    .split(':').filter { it.isNotBlank() && !it.contains(c.packageName + "/") }.toMutableList()
                if (on) items.add(me)
                Settings.Secure.putString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, items.joinToString(":"))
                if (on) Settings.Secure.putInt(cr, Settings.Secure.ACCESSIBILITY_ENABLED, 1)
                Diag.event("comandi al volante " + if (on) "attivati dall'utente" else "disattivati dall'utente")
                true
            } catch (e: Exception) {
                Diag.error("volante.attiva", e.toString())
                false
            }
        }
    }
}
