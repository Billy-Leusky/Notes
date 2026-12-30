#!/bin/bash
# Fabrique un APK avec les outils Android seuls (sans Gradle ni bibliothèque extérieure).
# Usage : fabrique.sh [dossier] [fichier.apk]. Clé de signature : KEYSTORE / KEYSTORE_PASS, sinon une clé d'essai créée pour l'occasion.
set -euo pipefail
D=$(cd "${1:-$(dirname "$0")}" && pwd); APK=$(realpath -m "${2:-$D/SetsNotes.apk}"); cd "$D"
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | grep -v rc | sort -V | tail -1); JAR=${JAR:-$(ls "$ANDROID_HOME"/platforms/android-35/android.jar)}
O=$(mktemp -d); mkdir -p $O/classes $O/gen $O/dex; R=()
if [ -d res ]; then "$BT/aapt2" compile --dir res -o $O/res.zip; R=($O/res.zip); fi
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --java $O/gen --replace-version --version-code "${VERSION_CODE:-1}" --version-name "${VERSION_NAME:-1.0}" -o $O/base.apk "${R[@]}"
javac --release 11 -encoding UTF-8 -Xlint:-options -cp "$JAR" -d $O/classes $(find src $O/gen -name '*.java') 2>&1 | grep -v '^Note:' || true
[ -n "$(find $O/classes -name '*.class' | head -1)" ]
"$BT/d8" --release --lib "$JAR" --min-api 29 --output $O/dex $(find $O/classes -name '*.class')
(cd $O/dex && zip -q ../base.apk classes*.dex)
"$BT/zipalign" -f -p 4 $O/base.apk $O/aligne.apk
if [ -z "${KEYSTORE:-}" ]; then KEYSTORE=${TMPDIR:-/tmp}/essai-setsnotes.jks; KEYSTORE_PASS=android; [ -f "$KEYSTORE" ] || keytool -genkeypair -keystore "$KEYSTORE" -storepass android -alias cle -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Sets et Notes (essai)" 2>/dev/null; fi
export KEYSTORE_PASS; "$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --out "$APK" $O/aligne.apk; rm -f "$APK.idsig"; rm -rf "$O"
"$BT/apksigner" verify --print-certs "$APK" | grep -i 'SHA-256' | head -1; "$BT/aapt2" dump badging "$APK" | grep -E "^package|targetSdk|launchable"; ls -l "$APK"
