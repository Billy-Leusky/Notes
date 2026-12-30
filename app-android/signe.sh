#!/bin/bash
# Fabrique l'app (et la petite app « Enregistrer », à côté) et les signe avec la clé tirée du secret CLE_ANDROID. Usage : signe.sh sortie.apk
# Sans ce secret : clé d'essai. L'app s'essaie pareil sur les téléphones simulés, mais publie.sh la refuse.
set -euo pipefail
APK=$(realpath -m "$1"); cd "$(dirname "$0")"; export CLE_ANDROID=${CLE_ANDROID:-"phrase d'essai, sans valeur, jamais publiée"}
D=$(mktemp -d); export KEYSTORE=$D/cle.p12 KEYSTORE_PASS; KEYSTORE_PASS=$(openssl rand -hex 24)
S=$(CLE_PASS=$KEYSTORE_PASS python3 -I cle.py "$KEYSTORE"); unset CLE_ANDROID; echo "Empreinte de la clé : $S"
VERSION_CODE=${GITHUB_RUN_NUMBER:-1} VERSION_NAME=$(tr -d '[:space:]' < VERSION) ./fabrique.sh . "$APK"; VERSION_CODE=${GITHUB_RUN_NUMBER:-1} ./fabrique.sh bouton "$(dirname "$APK")/Enregistrer.apk"; rm -rf "$D"
