# Shishu Mandir – Driver App (React Native)

Android and iOS app for drivers. Built with plain **React Native CLI** (no Expo).
Android builds with **Gradle**; iOS builds with **Xcode** on a Mac.

The app uses **Firebase** (Authentication, Firestore, Storage) – no PC server needed.

## 1. Firebase setup

Follow `../FIREBASE-SETUP.md`, then put **`google-services.json`** in `android/app/`
(and `GoogleService-Info.plist` in `ios/ShishuMandirApp/` for iPhone). The build fails without it.

## 2. Android (Windows – Gradle)

Needs Android Studio (for its Java and Android SDK).

> **Windows tip:** Windows limits file paths to 260 characters, and React Native builds create very long paths.
> Build from a short folder such as `C:\sm` (copy or clone the `ShishuMandirApp` folder there), otherwise the C++ step fails with *"Filename longer than 260 characters"*.

```powershell
cd android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleRelease
```

The installable app is created at:

```
android\app\build\outputs\apk\release\app-release.apk
```

Copy it to a phone and open it to install (allow "Install unknown apps").

For development with live reload:

```powershell
npx react-native start          # terminal 1
npx react-native run-android    # terminal 2 (emulator or USB phone)
```

### Before publishing on Google Play
- Create your own signing key (`keytool`) and set it in `android/app/build.gradle` → `signingConfigs.release`
  (it currently uses the debug key, which is only fine for testing).
- Build an app bundle: `.\gradlew.bat bundleRelease`
- Once the server has `https://`, set `android:usesCleartextTraffic="false"` in `android/app/src/main/AndroidManifest.xml`.

## 3. iOS (needs a Mac)

iOS apps can only be built on a Mac with Xcode, and installing on iPhones needs an Apple Developer account.

```
cd ios
bundle install && bundle exec pod install
cd ..
npx react-native run-ios
```

Or open `ios/ShishuMandirApp.xcworkspace` in Xcode → set your Team → Product → Archive.

## Folders
- `App.js` – app start, login state, toasts, confirm box
- `src/screens/` – Login/Register (+OTP), Home, History, Profile
- `src/ui.js` – buttons, inputs, sheets
- `src/art.js` – EV Auto drawing and icons
- `src/backend.js` – all Firebase code (login, OTP, entries, photos)
