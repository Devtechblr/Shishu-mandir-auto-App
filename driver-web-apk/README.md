# Shishu Mandir Driver – Android app (web)

A small Android app that opens the driver web app (https://shishu-mandir-app.web.app) full screen.
Every deploy of the web app reaches the app at once; a new APK is only needed to change the app itself.

- Package: `com.shishumandir.driverweb` (installs next to the older React Native app, `com.shishumandir.driver`)
- Meter photo: camera first, gallery as the other choice
- Back button goes back inside the app; phone calls and other links open in their own apps
- No internet: a "Try again" page (the small grey line names the error)

## Build (Windows)

```powershell
cd driver-web-apk
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleRelease
```

The APK: `app\build\outputs\apk\release\app-release.apk`

## Signing key – keep it safe

`shishu-mandir-driver.keystore` and `keystore.properties` (its password) are on the build computer only and are
not in Git. Keep a copy somewhere safe: phones only accept an update signed with the same key.
For each update, raise `versionCode` in `app/build.gradle`.
