#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
"""0.7.6: icona chiara di MG4 Games (meta-data mg4.icona_giorno) dall'icona scura vettoriale.

Stesse corrispondenze di MG4 Energia e del launcher (metodo dello Store): fondo 15171B -> E3E8F0, simbolo F2F3F5 -> 111318,
la riga colorata (FF7A3D) resta uguale. Nessun colore nuovo.

Uso: python3 strumenti/icona_giorno.py   -> scrive app/src/main/res/drawable/ic_launcher_giorno.xml
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "app/src/main/res/drawable/ic_launcher.xml")
DST = os.path.join(ROOT, "app/src/main/res/drawable/ic_launcher_giorno.xml")
COLORI = {"#FF15171B": "#FFE3E8F0", "#FFF2F3F5": "#FF111318"}


def main():
    s = open(SRC, encoding="utf-8").read()
    for scuro, chiaro in COLORI.items():
        s = s.replace(f'android:fillColor="{scuro}"', f'android:fillColor="{chiaro}"')
    s = s.replace("<vector", "<!-- 0.7.6: versione chiara per il tema giorno, generata da strumenti/icona_giorno.py (non modificare a mano) -->\n<vector", 1)
    open(DST, "w", encoding="utf-8").write(s)
    print("scritto", os.path.relpath(DST, ROOT))


if __name__ == "__main__":
    main()
