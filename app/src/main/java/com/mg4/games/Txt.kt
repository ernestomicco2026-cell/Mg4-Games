// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.content.Context

/** Testi dell'app (strings.xml in res/values e res/values-xx, 8 lingue) anche fuori dalle schermate. Si prepara in App.onCreate. */
object Txt {
    @Volatile private var app: Context? = null

    fun init(c: Context) { app = c.applicationContext }

    fun s(id: Int, vararg args: Any): String = app?.getString(id, *args) ?: ""

    /**
     * Testo di un gioco nella lingua dell'auto: campo "nomi"/"descrizioni" {lingua: testo} se c'è,
     * altrimenti inglese (per le lingue senza traduzione), altrimenti il campo italiano di sempre.
     */
    fun pick(j: org.json.JSONObject, single: String, many: String, fallback: String = ""): String {
        val m = j.optJSONObject(many)
        if (m != null) {
            val lang = java.util.Locale.getDefault().language
            m.optString(lang).takeIf { it.isNotBlank() }?.let { return it }
            if (lang != "it") m.optString("en").takeIf { it.isNotBlank() }?.let { return it }
        }
        return j.optString(single, fallback)
    }
}
