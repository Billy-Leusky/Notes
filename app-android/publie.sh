#!/bin/bash
# Met dans « Releases » (étiquette app-android), où Sets & Notes la propose, l'app qui vient d'être essayée. Usage : publie.sh SetsNotes.apk
# Seule la clé d'EMPREINTE est acceptée : signée avec une autre, l'app ne pourrait plus se mettre à jour sur les téléphones.
set -euo pipefail
APK=$(realpath "$1"); cd "$(dirname "$0")"; V=$(tr -d '[:space:]' < VERSION); BT=$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | grep -v rc | sort -V | tail -1)
S=$("$BT/apksigner" verify --print-certs "$APK" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1 | tr a-f A-F | sed 's/../&:/g; s/:$//'); echo "Empreinte de la clé : $S"
if [ -z "$S" ] || [ "$S" != "$(tr -d '[:space:]' < EMPREINTE)" ]; then echo "::error::Pas publiée : le secret CLE_ANDROID manque ou a changé. Remets la phrase d'origine (GitHub › Settings › Secrets)."; exit 1; fi
N="Sets & Notes pour Android : la même app que sur le web, avec en plus l'enregistrement écran éteint, deux appuis sur le bouton d'alimentation pour enregistrer, tes vidéos dans la galerie, des widgets et le partage depuis les autres apps.

Ouvre SetsNotes.apk sur le téléphone. Enregistrer.apk ajoute « Enregistrer » à la liste de Samsung, pour les deux appuis. Empreinte de la clé : \`$S\`"
gh release view app-android > /dev/null 2>&1 || gh release create app-android --target "$GITHUB_SHA" --latest=false --title "Sets & Notes $V" --notes "$N"
gh release upload app-android "$APK" "$(dirname "$APK")/Enregistrer.apk" --clobber; gh release edit app-android --title "Sets & Notes $V" --notes "$N"; echo "::notice::Sets & Notes $V publiée."
