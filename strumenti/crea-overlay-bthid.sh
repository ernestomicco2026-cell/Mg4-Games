#!/bin/bash
# Crea l'overlay che accende il profilo HID host nel Bluetooth dell'auto e lo mette negli asset di MG4 Games.
# Firmato con la chiave delle app MG4 (tools/platform.p12, esclusa da git).
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
SDK=${ANDROID_HOME:-$HOME/android-sdk}
BT=$SDK/build-tools/34.0.0
JAR=$SDK/platforms/android-34/android.jar
W=$(mktemp -d)
"$BT/aapt2" compile --dir "$ROOT/overlay-bthid/res" -o "$W/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest "$ROOT/overlay-bthid/AndroidManifest.xml" "$W/res.zip" -o "$W/unsigned.apk" --min-sdk-version 28 --target-sdk-version 28
"$BT/zipalign" -f 4 "$W/unsigned.apk" "$W/aligned.apk"
mkdir -p "$ROOT/app/src/main/assets/sistema"
"$BT/apksigner" sign --ks "$ROOT/tools/platform.p12" --ks-type PKCS12 --ks-pass pass:android --ks-key-alias platform --v4-signing-enabled false \
  --out "$ROOT/app/src/main/assets/sistema/bthid-overlay.apk" "$W/aligned.apk"
rm -rf "$W"
echo "overlay creato: app/src/main/assets/sistema/bthid-overlay.apk"
