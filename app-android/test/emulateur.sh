#!/bin/bash
# Démarre un téléphone Android simulé (avec un son dans le micro) puis lance un essai : emulateur.sh <API> <essai>
set -u
API=$1; ESSAI=$2; cd "$(dirname "$0")"; SM=$ANDROID_HOME/cmdline-tools/latest/bin; export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
export ANDROID_USER_HOME=$HOME/.android ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME" # sans ça, le téléphone est créé dans ~/.config et l'émulateur ne le trouve pas
rate() { echo "KO  $1"; tail -25 /tmp/emu.log 2>/dev/null; exit 1; }
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules > /dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
(sudo apt-get install -y -q ffmpeg > /tmp/apt.log 2>&1 || (sudo apt-get update -q > /dev/null && sudo apt-get install -y -q ffmpeg > /tmp/apt.log 2>&1); pip install -q --break-system-packages pillow websocket-client numpy grpcio grpcio-tools 2>&1 | tail -1) & P=$!
IMG="system-images;android-$API;google_apis;x86_64"; sdk() { yes 2>/dev/null | $SM/sdkmanager --install "$IMG" emulator platform-tools > /tmp/sdk.log 2>&1; }; sdk || { sleep 8; sdk; } || { tail -5 /tmp/sdk.log; exit 1; }
wait $P
OPT=''; if [ "${API%%.*}" -ge 34 ]; then # la carte son simulée des images récentes (virtio) reste muette, même pour Chrome ; sans carte son, Android donne au micro une note pure
  F=$ANDROID_HOME/system-images/android-$API/google_apis/x86_64/advancedFeatures.ini; sed -i -E 's/^(VirtioSnd[A-Za-z]*) *=.*/\1 = off/I' "$F"; OPT='-feature -VirtioSndCard'
fi
echo no | $SM/avdmanager create avd -n t -k "$IMG" -d pixel_6 --force > /dev/null; printf 'hw.ramSize=4096\nhw.cpu.ncore=4\ndisk.dataPartition.size=5G\nhw.keyboard=no\nhw.audioInput=yes\n' >> "$ANDROID_AVD_HOME/t.avd/config.ini" || rate 'téléphone simulé non créé'
emulator -avd t $OPT -no-window -gpu swiftshader_indirect -no-snapshot -no-boot-anim -no-metrics -grpc 8554 -camera-back none -camera-front none -timezone Europe/Paris > /tmp/emu.log 2>&1 & E=$!
pret() { for i in $(seq 180); do [ "$(timeout 10 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && return; kill -0 $E 2>/dev/null || rate 'émulateur arrêté'; sleep 2; done; rate 'démarrage trop long'; }
pret; adb root > /dev/null; sleep 2; timeout 60 adb wait-for-device || rate 'téléphone perdu'
adb shell 'setprop persist.sys.locale fr-FR; setprop sys.boot_completed 0; setprop ctl.restart zygote'; sleep 6; pret # en français : Android redémarre une fois, avant les essais
python3 -u faux_micro.py > /tmp/micro.log 2>&1 &
echo "prêt en ${SECONDS}s : Android $(adb shell getprop ro.build.version.release), $(adb shell getprop persist.sys.locale)"; grep -iE 'error|warn.*audio|kvm' /tmp/emu.log | head -5
for i in $(seq 40); do adb shell dumpsys activity activities 2>/dev/null | grep -qi 'resumed.*launcher' && break; sleep 2; done
for a in SetsNotes aide; do timeout 120 adb install -r $a.apk || rate "$a : installation"; done; adb logcat -c
if [ $ESSAI = copie ]; then # l'autre téléphone et le cloud
  mkdir -p /tmp/b; curl -sfL -o /tmp/json.jar https://repo1.maven.org/maven2/org/json/json/20240303/json-20240303.jar; javac --release 11 -encoding UTF-8 -cp /tmp/json.jar -d /tmp/b ../src/app/setsnotes/Transfert.java DeuxTel.java UnTel.java || rate 'autre téléphone'; node --experimental-strip-types nuage.mjs 8799 > /tmp/nuage.log 2>&1 &
  sleep 2
fi
timeout 1000 python3 -u tel_$ESSAI.py; R=$?; echo '--- micro simulé ---'; tail -5 /tmp/micro.log | cut -c1-300; echo "fini en ${SECONDS}s"; exit $R
