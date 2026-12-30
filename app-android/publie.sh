#!/bin/bash
# Signe l'app avec la clé tirée du secret CLE_ANDROID et la met dans « Releases » (étiquette app-android), où Sets & Notes la propose.
# Sans ce secret, rien n'est publié : une app signée avec une clé de passage ne pourrait plus se mettre à jour.
# ESSAI=fichier.apk : fabrique et signe pareil, mais ne publie rien (l'app essayée sur les téléphones simulés).
set -euo pipefail
cd "$(dirname "$0")"; if [ -z "${CLE_ANDROID:-}" ]; then echo "::warning::Secret CLE_ANDROID absent : app essayée mais pas publiée."; exit 0; fi
V=$(tr -d '[:space:]' < VERSION); D=$(mktemp -d); export KEYSTORE=$D/cle.p12 KEYSTORE_PASS; KEYSTORE_PASS=$(openssl rand -hex 24)
S=$(CLE_PASS=$KEYSTORE_PASS python3 -I cle.py "$KEYSTORE"); unset CLE_ANDROID; echo "Empreinte de la clé : $S"
if [ -z "${ESSAI:-}" ] && [ -f EMPREINTE ] && [ "$(tr -d '[:space:]' < EMPREINTE)" != "$S" ]; then echo "::error::Le secret CLE_ANDROID a changé : les téléphones refuseraient la mise à jour. Remets l'ancienne phrase."; exit 1; fi
VERSION_CODE=${GITHUB_RUN_NUMBER:-1} VERSION_NAME=$V ./fabrique.sh . "$D/SetsNotes.apk"; rm -f "$KEYSTORE"
if [ -n "${ESSAI:-}" ]; then cp "$D/SetsNotes.apk" "$ESSAI"; exit 0; fi
N="Sets & Notes pour Android : la même app que sur le web, avec en plus l'enregistrement écran éteint, deux appuis sur le bouton d'alimentation pour enregistrer, tes vidéos dans la galerie, des widgets et le partage depuis les autres apps.

Ouvre SetsNotes.apk sur le téléphone. Empreinte de la clé : \`$S\`"
gh release view app-android > /dev/null 2>&1 || gh release create app-android --target "$GITHUB_SHA" --latest=false --title "Sets & Notes $V" --notes "$N"
gh release upload app-android "$D/SetsNotes.apk" --clobber; gh release edit app-android --title "Sets & Notes $V" --notes "$N"; echo "::notice::Sets & Notes $V publiée."
