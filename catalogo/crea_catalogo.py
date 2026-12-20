#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
"""
Crea il catalogo dei giochi scaricabili di MG4 Games.

Per ogni cartella in catalogo/giochi/<id>/ (con index.html e game.json):
  - crea lo zip  uscita/games/<id>/<versione>.zip   (contenuto ordinato, date fisse:
    stesso gioco = stesso zip = stessa impronta)
  - copia la copertina, se c'e' (cover.png)
  - calcola SHA-256 e dimensione
e scrive uscita/catalog.json.

Uso:  python3 catalogo/crea_catalogo.py [cartella_uscita]
"""
import hashlib
import json
import os
import re
import shutil
import sys
import zipfile
from datetime import datetime, timezone

QUI = os.path.dirname(os.path.abspath(__file__))
GIOCHI = os.path.join(QUI, "giochi")
USCITA = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(QUI, "uscita")

ID_OK = re.compile(r"^[a-z0-9_-]+$")
VERSIONE_OK = re.compile(r"^[0-9][0-9a-z.-]*$")
DATA_FISSA = (2020, 1, 1, 0, 0, 0)
CAMPI_OBBLIGATORI = ["nome", "versione", "licenza", "autore"]
LINGUE = ["it", "en", "es", "de", "fr", "pl", "tr", "pt"]


def testi(info, campo, gid):
    """Oggetto {lingua: testo}; se c'è deve avere tutte le 8 lingue."""
    v = info.get(campo)
    if v is None:
        return {}
    if not isinstance(v, dict) or sorted(v) != sorted(LINGUE) or not all(isinstance(x, str) and x for x in v.values()):
        errore(gid + ": il campo '" + campo + "' deve avere un testo per ognuna delle lingue " + ", ".join(LINGUE))
    return v
MAX_ZIP = 50 * 1024 * 1024  # un gioco HTML5 non dovrebbe mai superare 50 MB


def errore(msg):
    print("ERRORE: " + msg, file=sys.stderr)
    sys.exit(1)


def sha256(percorso):
    h = hashlib.sha256()
    with open(percorso, "rb") as f:
        for blocco in iter(lambda: f.read(65536), b""):
            h.update(blocco)
    return h.hexdigest()


def crea_zip(cartella, destinazione):
    file_list = []
    for radice, cartelle, files in os.walk(cartella):
        cartelle[:] = sorted(c for c in cartelle if not c.startswith("."))
        for nome in sorted(files):
            if nome.startswith(".") or nome == "cover.png":
                continue
            completo = os.path.join(radice, nome)
            file_list.append((completo, os.path.relpath(completo, cartella).replace(os.sep, "/")))
    os.makedirs(os.path.dirname(destinazione), exist_ok=True)
    with zipfile.ZipFile(destinazione, "w", zipfile.ZIP_DEFLATED) as z:
        for completo, nome in file_list:
            info = zipfile.ZipInfo(nome, DATA_FISSA)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(completo, "rb") as f:
                z.writestr(info, f.read())


def main():
    if not os.path.isdir(GIOCHI):
        errore("manca la cartella " + GIOCHI)
    if os.path.isdir(USCITA):
        shutil.rmtree(USCITA)
    os.makedirs(USCITA)

    giochi = []
    for gid in sorted(os.listdir(GIOCHI)):
        cartella = os.path.join(GIOCHI, gid)
        if not os.path.isdir(cartella) or gid.startswith("."):
            continue
        if not ID_OK.match(gid):
            errore("nome cartella non valido (solo a-z 0-9 _ -): " + gid)
        for necessario in ("index.html", "game.json"):
            if not os.path.isfile(os.path.join(cartella, necessario)):
                errore(gid + ": manca " + necessario)
        with open(os.path.join(cartella, "game.json"), encoding="utf-8") as f:
            info = json.load(f)
        for campo in CAMPI_OBBLIGATORI:
            if not str(info.get(campo, "")).strip():
                errore(gid + ": game.json senza '" + campo + "' (serve anche per i crediti)")
        versione = str(info["versione"])
        if not VERSIONE_OK.match(versione):
            errore(gid + ": versione non valida: " + versione)

        rel_zip = "games/%s/%s.zip" % (gid, versione)
        zip_path = os.path.join(USCITA, rel_zip)
        crea_zip(cartella, zip_path)
        dimensione = os.path.getsize(zip_path)
        if dimensione > MAX_ZIP:
            errore(gid + ": zip troppo grande (%d byte)" % dimensione)

        voce = {
            "id": gid,
            "nome": info["nome"],
            "versione": versione,
            "descrizione": info.get("descrizione", ""),
            "giocatori": str(info.get("giocatori", "1")),
            "autore": info["autore"],
            "licenza": info["licenza"],
            "sorgente": info.get("sorgente", ""),
            "colore": info.get("colore", ""),
            # testi in 8 lingue (le versioni vecchie dell'app leggono solo "nome" e "descrizione", in italiano)
            "nomi": testi(info, "nomi", gid),
            "descrizioni": testi(info, "descrizioni", gid),
            "rete": bool(info.get("rete", False)),
            "due_giocatori": bool(info.get("due_giocatori", False)),
            "gruppo": info.get("gruppo", "arcade"),
            "ordine": int(info.get("ordine", 99)),
            "zip": rel_zip,
            "sha256": sha256(zip_path),
            "dimensione": dimensione,
        }
        cover = os.path.join(cartella, "cover.png")
        if os.path.isfile(cover):
            rel_cover = "games/%s/cover.png" % gid
            shutil.copyfile(cover, os.path.join(USCITA, rel_cover))
            voce["copertina"] = rel_cover
        giochi.append(voce)
        print("  %-16s %-8s %7d byte  %s" % (gid, versione, dimensione, voce["sha256"][:12]))

    catalogo = {
        "versione_catalogo": 1,
        "aggiornato": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "giochi": giochi,
    }
    with open(os.path.join(USCITA, "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(catalogo, f, ensure_ascii=False, indent=1)
    print("Catalogo creato: %d giochi in %s" % (len(giochi), USCITA))


if __name__ == "__main__":
    main()
