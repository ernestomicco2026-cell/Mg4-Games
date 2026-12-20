// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

/**
 * 0.7.5: motivo di un accoppiamento non riuscito (extra android.bluetooth.device.extra.REASON, costanti nascoste
 * UNBOND_REASON_* di BluetoothDevice), in chiaro per il log e come consiglio per l'utente. Senza Android: BtReasonTest.
 */
object BtReason {

    enum class Consiglio { MODALITA, RIFIUTATO, ANNULLATO, OCCUPATO }

    fun inChiaro(r: Int): String = "$r = " + when (r) {
        1 -> "autenticazione fallita (AUTH_FAILED)"
        2 -> "il pad ha rifiutato l'accoppiamento (AUTH_REJECTED)"
        3 -> "accoppiamento annullato (AUTH_CANCELED)"
        4 -> "pad non raggiungibile (REMOTE_DEVICE_DOWN)"
        5 -> "ricerca dispositivi ancora in corso (DISCOVERY_IN_PROGRESS)"
        6 -> "tempo scaduto (AUTH_TIMEOUT)"
        7 -> "troppi tentativi di fila (REPEATED_ATTEMPTS)"
        8 -> "annullato dal pad (REMOTE_AUTH_CANCELED)"
        9 -> "accoppiamento interrotto e tolto dal Bluetooth dell'auto (REMOVED)"
        else -> "codice sconosciuto"
    }

    fun consiglio(r: Int): Consiglio = when (r) {
        1, 2 -> Consiglio.RIFIUTATO
        3, 8 -> Consiglio.ANNULLATO
        5, 7 -> Consiglio.OCCUPATO
        else -> Consiglio.MODALITA
    }
}
