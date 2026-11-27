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
