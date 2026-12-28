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
 * 1.0.0: servizio di accessibilità «MG4 Games – comandi al volante», riscritto. Il nome della classe resta quello di
 * sempre perché Android ricorda il servizio attivo per nome: chi l'aveva acceso lo ritrova acceso.
 * Chiede soltanto il filtro dei tasti (nessuna lettura dello schermo, canRetrieveWindowContent = false) e lascia
 * decidere a [Volante.decidi]: trattiene i tasti del volante solo con MG4 Games davanti.
 */
class WheelKeyService : AccessibilityService() {

    override fun onServiceConnected() {
        super.onServiceConnected()
        serviceInfo = serviceInfo?.apply { flags = flags or AccessibilityServiceInfo.FLAG_REQUEST_FILTER_KEY_EVENTS }
        Volante.servizioCollegato = true
        Volante.init()
        Diag.put("volante.servizio", "attivo")
    }

    override fun onKeyEvent(event: KeyEvent?): Boolean {
        val e = event ?: return false
        return try { Volante.daServizio(e) } catch (x: Exception) {
            Diag.error("volante", x.javaClass.simpleName)
            false   // nel dubbio il tasto torna sempre al sistema
        }
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onDestroy() {
        Volante.servizioCollegato = false
        Diag.put("volante.servizio", "spento")
        super.onDestroy()
    }

    companion object {
        private fun nome(c: Context) = ComponentName(c, WheelKeyService::class.java)

        /** Il servizio è nell'elenco dei servizi di accessibilità accesi (nome lungo o corto). */
        fun isEnabled(c: Context): Boolean {
            val elenco = Settings.Secure.getString(c.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
            return elenco.split(':').mapNotNull { ComponentName.unflattenFromString(it) }.any { it == nome(c) }
        }

        /** Con la chiave delle app MG4 (permesso di sistema) l'app accende e spegne il servizio da sola. */
        fun canSelfEnable(c: Context) =
            c.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS) == PackageManager.PERMISSION_GRANTED

        /** Accende o spegne SOLO la voce di MG4 Games, lasciando com'erano gli altri servizi. Su richiesta dell'utente. */
        fun setEnabled(c: Context, acceso: Boolean): Boolean {
            if (!canSelfEnable(c)) return false
            return try {
                val cr = c.contentResolver
                val mio = nome(c)
                val altri = (Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: "")
                    .split(':').filter { it.isNotBlank() && ComponentName.unflattenFromString(it)?.packageName != c.packageName }
                val nuovo = if (acceso) altri + mio.flattenToString() else altri
                Settings.Secure.putString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, nuovo.joinToString(":"))
                if (acceso) Settings.Secure.putInt(cr, Settings.Secure.ACCESSIBILITY_ENABLED, 1)
                Diag.event("comandi al volante " + if (acceso) "accesi dall'utente" else "spenti dall'utente")
                true
            } catch (e: Exception) {
                Diag.error("volante.attiva", e.javaClass.simpleName)
                false
            }
        }
    }
}
