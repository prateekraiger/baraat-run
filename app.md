# Android Build Commands — Baraat Run

## 1. Prepare Web Assets + Debug APK

Build the web bundle, sync it into the Capacitor Android project, and compile a debug APK for testing:

```powershell
npm run build
npx cap sync android
cd android
.\gradlew assembleDebug
```

Shortcut:

```powershell
npm run android:apk
```

Debug APK output:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 2. Release Builds for Production / Google Play

Build the web bundle, sync it to Android, and generate a release Android App Bundle (`.aab`) for Google Play:

```powershell
npm run build
npx cap sync android
cd android
.\gradlew bundleRelease
```

Shortcut:

```powershell
npm run android:aab
```

Release AAB output:
`android/app/build/outputs/bundle/release/app-release.aab`

> **Signing note:** Before uploading to Google Play, create an upload keystore (`keytool -genkey -v -keystore baraat-run-release.keystore -alias baraat-run -keyalg RSA -keysize 2048 -validity 10000`) and configure `signingConfigs.release` in `android/app/build.gradle` (never commit the keystore or passwords to git).
