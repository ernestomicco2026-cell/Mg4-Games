# Fix Bluetooth per i pad (SWI68 R69)

Su Android 9 i canali L2CAP aperti dalle app ammettono solo la modalità ERTM; i pad usano la modalità base,
quindi il collegamento diretto falliva con "Peer does not support our desired channel types".

Il fix è un aggiornamento dell'app di sistema `com.android.bluetooth` (stessa chiave di piattaforma) che si
installa da MG4 Games (`app/src/main/assets/sistema/BluetoothPad-R69.apk`, codice in `BtFix.kt`).
I file di sistema restano originali; tutto avviene in memoria, solo nel processo Bluetooth:

1. `AdapterApp` (classe dell'app Bluetooth) carica `libmg4btfix.so` invece di `libbluetooth_jni`
   (un'app di sistema aggiornata non vede più le librerie private di `/system`);
2. `mg4btfix.c` carica lo stack originale con `__loader_dlopen` (trovato nella tabella dei simboli del linker);
3. cambia in `libbluetooth.so`, solo se trova i byte esatti attesi:
   - tabella `obex_l2c_etm_opt`: modalità ammesse `0x08` → `0x09` (ERTM o base);
   - `bta_jv_l2cap_connect` e `bta_jv_l2cap_start_server`: `orr w8, wzr, #0x8` → `mov w8, #9`
     (la pagina di codice viene copiata, corretta e rimessa al suo posto con `mremap`);
4. carica `libbluetooth_jni.so` e chiama il suo `JNI_OnLoad`.

I telefoni continuano a usare ERTM; la modalità base scatta solo con chi non supporta ERTM (i pad).

## Come si ricostruisce l'APK Bluetooth

Servono i file del firmware R69 (cartella ProgettiMG4, non nel repository):
`Bluetooth_nfore_eh32.apk` e `oat/arm64/Bluetooth_nfore_eh32.vdex`.

1. `vdexExtractor -i Bluetooth_nfore_eh32.vdex -o dex` → `classes.cdex` (CompactDex);
2. `Cdex2Dex.java` (con smali-dexlib2 3.0.9) → `classes.dex` normale;
3. `baksmali d -a 28 classes.dex -o sm`; in `AdapterApp.smali` sostituire
   `System.loadLibrary("bluetooth_jni")` con `System.loadLibrary("mg4btfix")` + `Mg4Fix.load()`;
   aggiungere `Mg4Fix.smali`; `smali a -a 28 sm -o classes.dex`;
4. NDK: `aarch64-linux-android28-clang -shared -fPIC -O2 mg4btfix.c -llog -ldl -o libmg4btfix.so`;
5. APK originale senza `META-INF`, più `classes.dex` e `lib/arm64-v8a/libmg4btfix.so` (non compresso),
   `zipalign -p 4`, firma v1+v2 con la chiave di piattaforma;
6. aggiornare `FIX_SHA` in `BtFix.kt` con l'impronta della nuova `libmg4btfix.so`.
