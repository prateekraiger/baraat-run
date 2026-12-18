# Android Build Guide — Baraat Run: Dhol Dhamaka

**App Name:** `Baraat Run`  
**Application ID:** `com.baraatrun.dholdhamaka`  
**Web Assets Dir:** `dist`  
**Capacitor Config:** `capacitor.config.ts`

---

## Prerequisites

- **Node.js & npm** (for building the Vite/React/PixiJS web bundle and running Capacitor CLI)
- **JDK 21+** (`JAVA_HOME` configured; e.g., Android Studio's JBR at `D:\editors\android-studio\jbr`)
- **Android SDK** (`ANDROID_HOME` / `ANDROID_SDK_ROOT` configured, or `android/local.properties` with `sdk.dir=...`)

---

## 1. Prepare Web Assets + Debug APK (Testing)

Run from the project root in PowerShell:

```powershell
# 1. Build the web app into dist/
npm run build

# 2. Sync web assets & Capacitor config into android/
npx cap sync android

# 3. Build the Debug APK
cd android
.\gradlew assembleDebug
```

Or use the shortcut npm script:

```powershell
npm run android:apk
```

**Output:**  
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 2. Release Builds (Production / Google Play)

Google Play requires a signed **Android App Bundle (`.aab`)**.

### Generate a Release Keystore (one-time)

```powershell
keytool -genkey -v -keystore baraat-run-release.keystore -alias baraat-run -keyalg RSA -keysize 2048 -validity 10000
```

Keep `baraat-run-release.keystore` and its passwords **out of git**.

### Configure Signing in `android/app/build.gradle`

Add a `signingConfigs` block (reading from `keystore.properties` or environment variables) and attach it to `buildTypes.release` in `android/app/build.gradle`.

### Build the Release AAB

```powershell
# 1. Build web assets & sync to Android
npm run android:sync

# 2. Build the Release AAB
cd android
.\gradlew bundleRelease
```

Or use the shortcut npm script:

```powershell
npm run android:aab
```

**Output:**  
`android/app/build/outputs/bundle/release/app-release.aab`

---

## Handy npm Scripts

| Script | Description |
| :--- | :--- |
| `npm run android:sync` | Runs `npm run build` and `npx cap sync android` |
| `npm run android:apk` | Syncs web assets and builds `app-debug.apk` |
| `npm run android:aab` | Syncs web assets and builds `app-release.aab` |
