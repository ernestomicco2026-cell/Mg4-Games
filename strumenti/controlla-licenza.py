#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
"""0.7.6: prova della licenza (regola comune delle app MG4).

- ogni file di codice scritto per il progetto ha in cima la riga SPDX e la riga del copyright
  (dopo la riga #! se c'è);
- il testo della licenza dentro l'APK (app/src/main/assets/LICENSE) è uguale al file LICENSE.

Uso: python3 strumenti/controlla-licenza.py   (esce con 1 se trova problemi)
"""
import os
import subprocess
import sys

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESTENSIONI = {".kt": "//", ".java": "//", ".gradle": "//", ".js": "//", ".py": "#", ".sh": "#"}

# File che NON hanno la riga GPL: di terzi, con licenza propria o fuori dal codice GPL di MG4 Games.
ESCLUSI = (
    "app/src/main/assets/",   # giochi ed emulatori inclusi: ognuno con la sua licenza (MIT, Apache-2.0, …)
    "catalogo/giochi/",       # giochi del catalogo: licenza nella loro cartella (i nostri sono MIT)
    "catalogo/strumenti/",    # librerie comuni dei giochi del catalogo, stessa licenza MIT dei giochi
    "cloudflare/",            # Worker del catalogo: non fa parte dell'APK
    "strumenti/acorn/",       # acorn (MIT), di terzi
    "strumenti/btfix/",       # modulo dell'app Bluetooth di sistema R69: non fa parte del codice GPL di MG4 Games
)

SPDX = "SPDX-License-Identifier: GPL-3.0-or-later"
COPY = "Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi"


def file_del_progetto():
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=RADICE,
                         capture_output=True, text=True, check=True).stdout.split("\n")
    for p in out:
        ext = os.path.splitext(p)[1]
        if p and ext in ESTENSIONI and not p.startswith(ESCLUSI) and os.path.isfile(os.path.join(RADICE, p)):
            yield p, ESTENSIONI[ext]


def controlla(p, commento):
    with open(os.path.join(RADICE, p), encoding="utf-8") as f:
        righe = f.read().split("\n")[:4]
    if righe and righe[0].startswith("#!"):
        righe = righe[1:]
    if len(righe) < 2 or righe[0] != f"{commento} {SPDX}" or righe[1] != f"{commento} {COPY}":
        return f"{p}: manca la riga SPDX o del copyright in cima"
    return None


def main():
    problemi = [e for e in (controlla(p, c) for p, c in file_del_progetto()) if e]
    con_licenza = sum(1 for _ in file_del_progetto())
    lic = os.path.join(RADICE, "LICENSE")
    asset = os.path.join(RADICE, "app/src/main/assets/LICENSE")
    if not os.path.isfile(asset):
        problemi.append("app/src/main/assets/LICENSE manca")
    elif open(lic, "rb").read() != open(asset, "rb").read():
        problemi.append("app/src/main/assets/LICENSE è diverso da LICENSE")
    for e in problemi:
        print("✗", e)
    print(f"licenza: {con_licenza} file di codice controllati, {len(problemi)} problemi")
    return 1 if problemi else 0


if __name__ == "__main__":
    sys.exit(main())
