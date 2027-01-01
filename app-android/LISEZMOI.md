# Sets & Notes pour Android

Une seule app : le site https://billy-leusky.github.io/Notes/ en plein écran (dans Chrome : même compte, mêmes données),
et ce qu'un site ne peut pas faire : enregistrer écran éteint, copier les vidéos dans la galerie, widgets, bouton du volet
rapide, partage depuis les autres apps, liaison MIDI Wi-Fi avec Logic Pro (iPad). Java seul, sans Gradle ni bibliothèque.

## Publier une version

1. Monter le numéro dans `VERSION` (la page « App Android » propose alors la mise à jour).
2. Pousser sur la branche. GitHub Actions (« App Android ») fabrique l'app, l'essaie sur dix-huit téléphones simulés
   (Android 11 à 17), puis met ce même fichier, `SetsNotes.apk`, dans la release `app-android`.

Les améliorations du site arrivent toutes seules dans l'app : une nouvelle version n'est utile que si ce dossier change.

## Signature

La clé est calculée à partir d'une phrase secrète gardée dans les secrets GitHub du dépôt, sous le nom `CLE_ANDROID`
(au moins 20 caractères). Même phrase, même clé : les mises à jour s'installent par-dessus. Phrase perdue ou changée :
il faudrait désinstaller l'app avant d'installer la suivante. `EMPREINTE` contient l'empreinte publique de la clé ; la
publication s'arrête si elle ne correspond plus. La même empreinte est dans `.well-known/assetlinks.json` du dépôt
`billy-leusky.github.io` : c'est ce qui enlève la barre d'adresse.

## Où regarder

| Fichier | Rôle |
| --- | --- |
| `Accueil`, `Navigateur` | page de bienvenue, ouverture du site en plein écran |
| `Moteur` | service : enregistrement, notification, liaison avec la page |
| `Enregistreur`, `Mp4`, `Stereo` | micro → fichier .m4a, récupérable même après une coupure nette |
| `Enregistrer`, `Tuile`, `Widget*` | deux appuis sur le bouton d'alimentation, volet rapide, widgets |
| `bouton/` | petite app « Enregistrer » (`app.setsnotes.rec`) : lance l'enregistreur, pour la liste des deux appuis de Samsung |
| `Calme`, `Demarrage` | mode culte : « Ne pas déranger » pendant le mode scène, toujours remis ensuite |
| `Sauve` | copie des données et des sons dans Documents › Sets & Notes |
| `Travail`, `Lecteur`, `Ecouter`, `ListeTravail` | widget « À travailler » : sons des prochains sets et lecture |
| `Pont`, `LocalHttp` | la page parle à l'app sur 127.0.0.1:47816, avec une clé propre au téléphone |
| `RtpMidi` | liaison MIDI Wi-Fi avec l'iPad |
| `Transfert`, `Copies` | vidéos d'un appareil à l'autre, app fermée : en direct sur le Wi-Fi (chiffré), sinon par la fonction `video-relay` ; réveil toutes les 15 minutes |
| `Galerie`, `Partage`, `Boite` | vidéos dans la galerie, fichiers reçus, enregistrements en attente |

`test/echanges.py` et `test/medias.py` vérifient le cœur sans téléphone, `test/deuxtel.sh` les copies entre deux téléphones (avec la vraie fonction `video-relay` sur un faux cloud) ; `test/emulateur.sh <API> <ouverture|micro|autour|culte|son|copie>`
lance un téléphone simulé.
