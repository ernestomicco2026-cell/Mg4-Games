// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
package com.mg4.games

import android.bluetooth.BluetoothAdapter

/**
 * Adattatore Bluetooth dell'auto. Su Android 9 getDefaultAdapter() è il modo standard:
 * è segnato come vecchio solo da Android 12, quindi qui si toglie l'avviso in un punto solo.
 */
object BtAdapter {
    @Suppress("DEPRECATION")
    fun get(): BluetoothAdapter? = BluetoothAdapter.getDefaultAdapter()
}
