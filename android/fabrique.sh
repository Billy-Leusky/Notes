#!/bin/bash
# Fabrique SetsNotesMIDI.apk avec les outils Android seuls (sans Gradle ni bibliothèque extérieure).
# Clé de signature : KEYSTORE / KEYSTORE_PASS si présentes, sinon une clé d'essai créée pour l'occasion.
set -euo pipefail
cd "$(dirname "$0")"
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | grep -v rc | sort -V | tail -1); JAR=$(ls "$ANDROID_HOME"/platforms/android-3[5-9]/android.jar | sort -V | head -1)
O=sortie; rm -rf $O; mkdir -p $O/classes $O/gen $O/dex
"$BT/aapt2" compile --dir res -o $O/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --java $O/gen -o $O/base.apk $O/res.zip
javac --release 11 -encoding UTF-8 -cp "$JAR" -d $O/classes $(find src $O/gen -name '*.java')
"$BT/d8" --release --lib "$JAR" --min-api 26 --output $O/dex $(find $O/classes -name '*.class')
(cd $O/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 $O/base.apk $O/aligne.apk
if [ -z "${KEYSTORE:-}" ]; then KEYSTORE=$O/essai.jks; KEYSTORE_PASS=android; keytool -genkeypair -keystore $KEYSTORE -storepass android -alias cle -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Sets et Notes (essai)" 2>/dev/null; fi
export KEYSTORE_PASS; "$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --out SetsNotesMIDI.apk $O/aligne.apk
"$BT/apksigner" verify --verbose SetsNotesMIDI.apk | head -4; "$BT/aapt2" dump badging SetsNotesMIDI.apk | grep -E "^package|targetSdk|launchable"; ls -l SetsNotesMIDI.apk
