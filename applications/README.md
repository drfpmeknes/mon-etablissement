# EduManager Pro — applications Windows et Android

Les deux applications ouvrent la même page que le site (`index.html`), avec en plus :

- les bibliothèques (base de données, Excel, PDF…) **embarquées** : l'application démarre et fonctionne sans Internet ;
- une **mise à jour automatique** : quand une nouvelle page est déposée sur le site, l'application la télécharge et l'ouvre
  au démarrage suivant. Il n'y a rien à réinstaller ;
- sur **Android** : impression (ou « Enregistrer en PDF »), fichiers Excel / Word / PDF enregistrés dans
  `Téléchargements/EduManager`, liens WhatsApp / e-mail ouverts dans la bonne application.

## Télécharger les applications

Page permanente, sans compte GitHub :
**https://github.com/drfpmeknes/mon-etablissement/releases/latest**

| Fichier | Pour |
|---|---|
| `EduManagerPro-Installation.exe` | Windows : installe l'application, avec un raccourci sur le bureau |
| `EduManagerPro-Portable.exe` | Windows : s'ouvre sans installation (clé USB) |
| `EduManagerPro.apk` | Android |

- **Windows** : si « Windows a protégé votre ordinateur » s'affiche → **Informations complémentaires › Exécuter quand même**
  (l'application n'est pas signée).
- **Android** : ouvrez l'APK sur le téléphone et autorisez « Installer des applis inconnues ». Si une ancienne version est déjà
  installée, désinstallez-la d'abord.

Sans fichier : dans Chrome ou Edge, ouvrez le site puis menu **⋮ › Installer l'application**.

### Un poste a déjà une ancienne application Windows ?

Ouvrez-la et regardez le titre de la fenêtre, sur l'écran de connexion :

- **EduManager Pro v3.0** : rien à faire. Cette application ouvre le site, elle suit toute seule ses mises à jour ;
- **v2.7, v2.8 ou v2.9** : elle contient sa propre copie de la page et ne se met pas à jour. Elle continue de marcher, mais
  installez le nouveau fichier par-dessus, une seule fois. Les données gardées sur le PC restent.

## Ce qui se passe à chaque dépôt sur GitHub

Déposer un nouvel `index.html` suffit : **il n'est pas nécessaire de supprimer l'ancien avant**. Le site est à jour en une
minute environ, puis les fichiers Windows et Android sont recompilés et republiés sur la page ci-dessus (10 à 15 minutes,
onglet **Actions › Applications Windows et Android**).

## Signature Android stable (facultatif)

Sans clé, chaque APK est signé différemment : Android demande de désinstaller l'ancien avant d'installer le nouveau. Pour
l'éviter, créez une clé et enregistrez-la, encodée en base64, dans **Settings › Secrets and variables › Actions** sous le nom
`ANDROID_CLE` :

```bash
keytool -genkeypair -keystore debug.keystore -storepass android -keypass android -alias androiddebugkey \
        -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=EduManager Pro"
base64 debug.keystore
```

Ne déposez jamais cette clé dans le dépôt : il est public.

## Compiler sur votre PC

```bash
cd applications
npm install
npm run windows          # lance l'application Windows pour l'essayer
npm run build:windows    # crée les .exe dans applications/dist
npm run build:android    # prépare applications/android (puis Android Studio : npx cap open android)
```

## Fichiers

| Chemin | Rôle |
|---|---|
| `theme/ouverture.html`, `demarrage.js` | première page : ouvre la version la plus récente (livrée ou téléchargée) |
| `theme/maj.js` | cherche une nouvelle page sur le site et la garde |
| `theme/preparer.js` | transforme la page du site en page d'application |
| `theme/app-runtime.js` | impression Windows en paysage, pont Android |
| `scripts/build-www.js`, `prepare-android.js` | préparation à la compilation, numéros de version |
| `windows/` | application Windows (Electron) |
| `android-natif/MainActivity.java` | code Android : impression, enregistrement de fichiers, liens |
| `assets/` | icône et écran de démarrage |
