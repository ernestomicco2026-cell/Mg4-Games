# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
# Controllo automatico dei testi DENTRO i giochi (8 lingue: it, en, es, de, fr, pl, tr, pt).
#   python3 strumenti/controlla-testi.py          -> resoconto, esce con 1 se manca qualcosa
#   python3 strumenti/controlla-testi.py --breve  -> solo l'esito per gioco
#
# Ogni gioco tiene i suoi testi in tabelle {it: {...}, en: {...}, ...} lette con MG4Lang.pick
# (una tabella per file: il gioco e, per i giochi arcade, la libreria comune mg4-arcade.js).
# I giochi LittleJS di Frank Force (testo originale in inglese) usano strumenti/littlejs-testi.py.
# Lo script segnala:
#   - lingue mancanti in una tabella, chiavi presenti in italiano ma non in un'altra lingua, testi vuoti;
#   - righe di LittleJS senza tutte e 7 le traduzioni;
#   - testi "sospetti" scritti nel codice fuori dalle tabelle (frasi tra virgolette mostrate a schermo).
import glob, os, re, sys, importlib.util

LINGUE = ["it", "en", "es", "de", "fr", "pl", "tr", "pt"]
RADICE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
CARTELLE = sorted(glob.glob(os.path.join(RADICE, "catalogo/giochi/*"))) + \
    sorted(glob.glob(os.path.join(RADICE, "app/src/main/assets/games/*"))) + \
    [d for d in sorted(glob.glob(os.path.join(RADICE, "app/src/main/assets/emu/*"))) if os.path.basename(d) != "icone"]
# librerie di altri autori o comuni: non contengono testi nostri
LIBRERIE = re.compile(r"(three\.module|jsnes\.js|jssms|GameBoyCore|GameBoyIO|XAudioServer|resampler|resize\.js|base64\.js|"
                      r"littlejs|mg4lang\.js|mg4pad\.js|mg4-testi\.js|mg4-i18n\.js|\.min\.js)")
TRADUCIBILE = None
# nomi propri e sigle che restano uguali in tutte le lingue
NOMI = {"Air hockey", "Scopa", "Sudoku", "MG4", "rev 10"}
LITTLEJS = {"dama", "emoji-survivors", "forza-quattro", "gem-fighter", "scacchi", "snake", "tank-combat", "sokoban", "reversi"}


def salta_stringa(s, i):
    """Da una virgoletta in s[i], restituisce l'indice dopo la stringa (anche template `...${}...`)."""
    q = s[i]; i += 1
    while i < len(s):
        c = s[i]
        if c == "\\": i += 2; continue
        if q == "`" and c == "$" and i + 1 < len(s) and s[i + 1] == "{":
            i = fine_blocco(s, i + 1); continue
        if c == q: return i + 1
        i += 1
    return i


def fine_blocco(s, i):
    """Da una graffa aperta in s[i], restituisce l'indice dopo la graffa che la chiude."""
    livello = 0
    while i < len(s):
        c = s[i]
        if c in "'\"`": i = salta_stringa(s, i); continue
        if s.startswith("//", i): i = s.find("\n", i) if s.find("\n", i) >= 0 else len(s); continue
        if s.startswith("/*", i): i = s.find("*/", i) + 2 if s.find("*/", i) >= 0 else len(s); continue
        if c == "{": livello += 1
        elif c == "}":
            livello -= 1
            if livello == 0: return i + 1
        i += 1
    return i


def chiavi(blocco):
    """Chiavi al primo livello di un oggetto JS {a: ..., 'b': ..., c(n) {...}}."""
    out, i, livello = [], 1, 1
    atteso = True
    while i < len(blocco) - 1:
        c = blocco[i]
        if c in "'\"`":
            j = salta_stringa(blocco, i)
            if livello == 1 and atteso:
                k = blocco[i + 1:j - 1]
                rest = blocco[j:].lstrip()
                if rest.startswith(":"): out.append(k); atteso = False
            i = j; continue
        if c in "{[(": livello += 1
        elif c in "}])": livello -= 1
        elif c == "," and livello == 1: atteso = True
        elif livello == 1 and atteso and (c.isalpha() or c == "_"):
            m = re.match(r"[A-Za-z_$][\w$]*", blocco[i:])
            k = m.group(0); j = i + len(k)
            rest = blocco[j:].lstrip()
            if rest.startswith(":") or rest.startswith("("): out.append(k); atteso = False
            i = j; continue
        i += 1
    return out


def valore_vuoto(blocco, k):
    return re.search(r"(^|[{,\s])['\"]?" + re.escape(k) + r"['\"]?\s*:\s*(''|\"\")\s*[,}]", blocco) is not None


def tabelle(testo):
    """Tutte le tabelle {it: {...}, en: {...}} del file: lista di (inizio, fine, {lingua: blocco})."""
    out = []
    for m in re.finditer(r"\{\s*(?:it|'it'|\"it\")\s*:\s*\{", testo):
        a = m.start()
        if any(a >= x[0] and a < x[1] for x in out): continue
        b = fine_blocco(testo, a)
        obj = testo[a:b]
        langs = {}
        for lm in re.finditer(r"(?<![\w$])['\"]?(it|en|es|de|fr|pl|tr|pt)['\"]?\s*:\s*\{", obj):
            # solo le lingue al primo livello dell'oggetto
            prima = obj[:lm.start()]
            if fine_livello(prima) != 1: continue
            s = lm.end() - 1
            langs[lm.group(1)] = obj[s:fine_blocco(obj, s)]
        out.append((a, b, langs))
    return out


def fine_livello(s):
    livello, i = 0, 0
    while i < len(s):
        c = s[i]
        if c in "'\"`": i = salta_stringa(s, i); continue
        if c in "{[(": livello += 1
        elif c in "}])": livello -= 1
        i += 1
    return livello


VISIBILE = re.compile(r"(fillText|strokeText|drawText|textContent|innerHTML|innerText|title\s*[:=]|alert\(|confirm\(|\.text\s*=|\blabel\s*:|\btext\s*:|okLabel|yesLabel|noLabel)")
FRASE = re.compile(r"[A-Za-zÀ-ÿ]{2,}")
NON_TESTO = re.compile(r"(px\b|rgba?\(|#[0-9a-f]{3}|\.png|\.js|\.json|https?:|/ai/|var\(|\bfont\b|bold|serif|sans|monospace|Segoe|Arial|Helvetica|"
                       r"translate|scale\(|rotate|solid|linear|gradient|transparent|absolute|inherit|<\w|class=|style=|data-|^[a-z][\w-]*$|^[A-Z_]+_[A-Z_]+$)")


def stringhe(testo):
    """Stringhe del codice con il loro numero di riga (salta commenti e template con ${})."""
    out, i, riga = [], 0, 1
    while i < len(testo):
        c = testo[i]
        if c == "\n": riga += 1; i += 1; continue
        if testo.startswith("//", i):
            j = testo.find("\n", i); i = j if j >= 0 else len(testo); continue
        if testo.startswith("/*", i):
            j = testo.find("*/", i); j = j + 2 if j >= 0 else len(testo)
            riga += testo.count("\n", i, j); i = j; continue
        if c in "'\"`":
            j = salta_stringa(testo, i)
            t = testo[i + 1:j - 1]
            if not (c == "`" and "${" in t) and "\n" not in t: out.append((riga, i, t))
            riga += testo.count("\n", i, j); i = j; continue
        i += 1
    return out


def sospetti(testo, escluse, traducibile=None):
    righe = testo.split("\n")
    out = []
    for n, pos, t in stringhe(testo):
        if any(pos >= a and pos < b for a, b in escluse): continue
        r = righe[n - 1]
        if not VISIBILE.search(r) or re.search(r"(host\.log|console\.|MG4Host\.log|\blog\()", r): continue
        # pezzi di scritte composte ('Lv ' + n): il controllo vero lo fa mg4-i18n.js mentre si gioca
        prima = testo[:pos].rstrip()[-1:]
        fine = pos + len(t) + 2
        dopo = testo[fine:fine + 40].lstrip()[:1]
        if prima == "+" or dopo == "+": continue
        if re.search(r"\bdescription\s*:\s*$", testo[max(0, pos - 30):pos]): continue
        t = t.strip()
        if len(t) < 3 or t.startswith(".") or not FRASE.search(t) or NON_TESTO.search(t): continue
        if re.search(r"[;=(){}<>]", t): continue
        if t in NOMI or re.search(r"\+\s*[\w.]+\s*\+", t): continue
        if traducibile is not None and traducibile(t.replace("\\n", "\n")): continue
        out.append((n, t))
    return out


def dizionario_littlejs(T, P):
    """Come mg4-i18n.js: testo esatto, numeri al posto di #, modelli con {}."""
    NUM = re.compile(r"\d+(?:[.:,]\d+)*")
    pats = []
    for k in T:
        if "{}" in k:
            rx = "^" + "(.+?)".join(re.escape(p).replace("\\#", r"(\d+(?:[.:,]\d+)*)").replace("#", r"(\d+(?:[.:,]\d+)*)") for p in k.split("{}")) + "$"
            pats.append(re.compile(rx))
    parole = set(P)

    def ok(s):
        if s in T or s in parole: return True
        if NUM.search(s) and NUM.sub("#", s) in T: return True
        if any(p.match(s) for p in pats): return True
        # scritte fatte solo di nomi (armi, eroi...) o di simboli
        resto = re.sub(r"[\W\d_]+", " ", s).strip()
        if not resto: return True
        return all(w in parole for w in resto.split())
    return ok


def controlla_littlejs():
    p = os.path.join(RADICE, "strumenti/littlejs-testi.py")
    spec = importlib.util.spec_from_file_location("littlejs_testi", p)
    src = open(p, encoding="utf-8").read()
    # carica solo le tabelle, senza scrivere i file
    ns = {}
    exec(src.split("\nif __name__")[0].split("\ndef ")[0], ns)
    global TRADUCIBILE
    TRADUCIBILE = dizionario_littlejs(ns.get("T", {}), ns.get("P", {}))
    errori = []
    for nome in ("T", "P"):
        for k, v in ns.get(nome, {}).items():
            if not isinstance(v, (list, tuple)) or len(v) != 7 or any(not str(x).strip() for x in v):
                errori.append(f"{nome}[{k!r}]: servono 7 traduzioni (it es de fr pl tr pt), trovate {len(v) if isinstance(v, (list, tuple)) else 0}")
    return errori, len(ns.get("T", {})) + len(ns.get("P", {}))


def main():
    breve = "--breve" in sys.argv
    tot_err = 0
    righe = []
    lj_err, lj_n = controlla_littlejs()
    for d in CARTELLE:
        gid = os.path.basename(d)
        file = [f for f in sorted(glob.glob(os.path.join(d, "*.js")) + glob.glob(os.path.join(d, "*.html"))) if not LIBRERIE.search(os.path.basename(f))]
        errori, avvisi, n_tab, n_chiavi = [], [], 0, 0
        for f in file:
            testo = open(f, encoding="utf-8", errors="replace").read()
            tabs = tabelle(testo)
            for a, b, langs in tabs:
                n_tab += 1
                base = chiavi(langs["it"]) if "it" in langs else []
                n_chiavi += len(base)
                for l in LINGUE:
                    if l not in langs:
                        errori.append(f"{os.path.basename(f)}: manca la lingua {l}"); continue
                    ks = chiavi(langs[l])
                    mancano = [k for k in base if k not in ks]
                    if mancano: errori.append(f"{os.path.basename(f)} [{l}]: mancano {', '.join(mancano[:8])}{'…' if len(mancano) > 8 else ''}")
                    vuote = [k for k in ks if valore_vuoto(langs[l], k)]
                    if vuote: avvisi.append(f"{os.path.basename(f)} [{l}]: testi vuoti {', '.join(vuote[:5])}")
            if gid in LITTLEJS:
                for n, t in sospetti(testo, [], TRADUCIBILE):
                    avvisi.append(f"{os.path.basename(f)}:{n}: scritta inglese senza traduzione: \"{t[:60]}\"")
            else:
                for n, t in sospetti(testo, [(a, b) for a, b, _ in tabs]):
                    avvisi.append(f"{os.path.basename(f)}:{n}: testo nel codice? \"{t[:60]}\"")
        if gid in LITTLEJS:
            sistema = f"LittleJS ({lj_n} testi, littlejs-testi.py)"
            errori += lj_err
        else:
            sistema = f"{n_tab} tabelle, {n_chiavi} testi"
            if n_tab == 0: errori.append("nessuna tabella dei testi trovata")
        tot_err += len(errori)
        esito = "✓" if not errori else "✗"
        righe.append((gid, esito, sistema, errori, avvisi))
    for gid, esito, sistema, errori, avvisi in righe:
        print(f"{esito} {gid:18} {sistema}" + (f" · {len(avvisi)} da guardare" if avvisi else ""))
        if not breve:
            for e in errori: print("     ✗ " + e)
            for a in avvisi: print("     ? " + a)
    ok = sum(1 for r in righe if r[1] == "✓")
    print(f"\nGiochi con i testi in 8 lingue: {ok}/{len(righe)}" + ("" if tot_err == 0 else f" · errori: {tot_err}"))
    sys.exit(1 if tot_err else 0)


if __name__ == "__main__":
    main()
