#!/bin/bash
# Démarre un téléphone Android simulé (avec un son dans le micro) puis lance un essai : emulateur.sh <API> <essai>
set -u
API=$1; ESSAI=$2; cd "$(dirname "$0")"; SM=$ANDROID_HOME/cmdline-tools/latest/bin; export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
export ANDROID_USER_HOME=$HOME/.android ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME" # sans ça, le téléphone est créé dans ~/.config et l'émulateur ne le trouve pas
rate() { echo "KO  $1"; tail -25 /tmp/emu.log 2>/dev/null; exit 1; }
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules > /dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
(sudo apt-get install -y -q ffmpeg pulseaudio pulseaudio-utils > /tmp/apt.log 2>&1 || (sudo apt-get update -q > /dev/null && sudo apt-get install -y -q ffmpeg pulseaudio pulseaudio-utils > /tmp/apt.log 2>&1); pip install -q --break-system-packages pillow websocket-client 2>&1 | tail -1) & P=$!
$SM/sdkmanager --list 2>/dev/null | grep -oE 'system-images;android-3[4-9][^ ]*x86_64' | sort -u | tr '\n' ' '; echo
IMG="system-images;android-$API;google_apis;x86_64"; yes 2>/dev/null | $SM/sdkmanager --install "$IMG" emulator platform-tools > /tmp/sdk.log 2>&1 || { tail -5 /tmp/sdk.log; exit 1; }
wait $P
export XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}; [ -w "$XDG_RUNTIME_DIR" ] || { export XDG_RUNTIME_DIR=$HOME/xdg; mkdir -p -m 700 "$XDG_RUNTIME_DIR"; } # l'émulateur y cherche le serveur de son
pulseaudio --start --exit-idle-time=-1; export QEMU_PA_SERVER=unix:$XDG_RUNTIME_DIR/pulse/native; ls "$XDG_RUNTIME_DIR/pulse"; pactl load-module module-null-sink sink_name=faux > /dev/null; pactl set-default-sink faux; pactl set-default-source faux.monitor
ffmpeg -nostdin -loglevel error -re -f lavfi -i "sine=440:r=48000,volume=0.5" -t 3000 -f pulse -device faux essai > /dev/null 2>&1 &
echo no | $SM/avdmanager create avd -n t -k "$IMG" -d pixel_6 --force > /dev/null; printf 'hw.ramSize=4096\nhw.cpu.ncore=4\ndisk.dataPartition.size=5G\nhw.keyboard=no\nhw.audioInput=yes\n' >> "$ANDROID_AVD_HOME/t.avd/config.ini" || rate 'téléphone simulé non créé'
QEMU_AUDIO_DRV=pa emulator -avd t -no-window -gpu swiftshader_indirect -no-snapshot -no-boot-anim -allow-host-audio -camera-back none -camera-front none -timezone Europe/Paris > /tmp/emu.log 2>&1 & E=$!
pret() { for i in $(seq 180); do [ "$(timeout 10 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && return; kill -0 $E 2>/dev/null || rate 'émulateur arrêté'; sleep 2; done; rate 'démarrage trop long'; }
pret; adb root > /dev/null; sleep 2; timeout 60 adb wait-for-device || rate 'téléphone perdu'
adb shell 'setprop persist.sys.locale fr-FR; setprop sys.boot_completed 0; setprop ctl.restart zygote'; sleep 6; pret # en français : Android redémarre une fois, avant les essais
if ! pactl list short clients | grep -i qemu; then # micro simulé absent : dire pourquoi
  head -30 /tmp/emu.log | grep -v pubkey | cut -c1-160; Q=$(ls "$ANDROID_HOME"/emulator/qemu/linux-x86_64/qemu-system-x86_64* | head -1); grep -aoE 'QEMU_(PA|AUDIO|ALSA)_[A-Z_]+|lib(pulse|asound)[A-Za-z0-9._-]*|[ -~]{0,60}pulse[ -~]{0,60}' "$Q" | sort -u | head -40; ls "$ANDROID_HOME"/emulator/lib64 | grep -iE 'pulse|asound'; ldconfig -p | grep -iE 'pulse|asound'
fi; echo "prêt en ${SECONDS}s : Android $(adb shell getprop ro.build.version.release), $(adb shell getprop persist.sys.locale)"; grep -iE 'error|warn.*audio|kvm' /tmp/emu.log | head -5
for i in $(seq 40); do adb shell dumpsys activity activities 2>/dev/null | grep -qi 'resumed.*launcher' && break; sleep 2; done
for a in SetsNotes aide; do timeout 120 adb install -r $a.apk || rate "$a : installation"; done; adb logcat -c; timeout 1000 python3 -u tel_$ESSAI.py; R=$?; echo "fini en ${SECONDS}s"; exit $R
