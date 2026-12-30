# Arcade Minimaliste Android

APK familial qui ouvre la version GitHub Pages de l'arcade dans une WebView Android.
L'URL embarquée ajoute `?tour=off` afin que le guide d'accueil ne masque pas l'interface lors du lancement APK.

## Build local

Le projet utilise le SDK Android local et le plugin Android Gradle. La version release est signée si `signing/keystore.properties` existe.

```powershell
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
.\gradlew.bat :app:assembleRelease
```

## Signature

Le fichier `signing/keystore.properties` n'est pas versionné. Garde le keystore associé en lieu sûr: Android exige la même clé pour installer une mise à jour par-dessus une version existante.

## APK familial historique

La [copie signée](../archive/pre-refonte-2026/site/dist/android/arcade-minimaliste.apk) accompagne l’ancien site. Depuis la racine du dépôt, `npm run start:legacy` sert la [page d’installation locale](http://localhost:8080/install.html).

Le QR code historique pointe vers la page publique `install.html`. La publication web v2 y présente la PWA. Elle ne distribue pas l’APK. Une publication Android doit être préparée séparément.

## Audit portrait ADB

ADB peut être lancé avec le SDK local:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s <serial> install -r ..\archive\pre-refonte-2026\site\dist\android\arcade-minimaliste.apk
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s <serial> shell am start -n fr.chrix.arcademinimaliste/.MainActivity
```

Pour mesurer le site v2, lance `npm start` depuis la racine puis `npm run audit:mobile-portrait` dans un second terminal.
