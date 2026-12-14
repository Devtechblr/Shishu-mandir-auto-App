# Firebase setup – Shishu Mandir driver app

The Android/iOS app now uses **Firebase** (no PC server needed):

| What | Where in Firebase |
|---|---|
| Driver login (phone OTP + password) | Authentication |
| Trust's list of allowed drivers | Firestore → `approvedDrivers` |
| Driver profiles | Firestore → `drivers` |
| Daily entries (km, earnings) | Firestore → `drivers/{id}/entries` |
| Km-meter photos | Storage → `meterPhotos/` |

## 1. Create the project (once)
1. Open https://console.firebase.google.com → **Add project** → name `shishu-mandir`.
2. **Upgrade to Blaze** (bottom-left "Spark" → Upgrade). Needed for Storage and unlimited SMS OTP.
   Set a **budget alert** (e.g. ₹500) in Google Cloud Billing so you are warned early.

## 2. Add the Android app
1. Project overview → **Add app → Android**.
2. Android package name: **`com.shishumandir.driver`**
3. Add both fingerprints (Project settings → Your apps → Add fingerprint):
   - SHA-1: `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`
   - SHA-256: `FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C`
   > These belong to the standard React Native **testing** key. Before publishing on Google Play,
   > create your own signing key and add its fingerprints here too.
4. Download **`google-services.json`** and put it in `ShishuMandirApp/android/app/`.
   (It is git-ignored – it is not pushed to the public GitHub repo.)

## 3. Turn on sign-in methods
Authentication → **Sign-in method** → enable **Phone** and **Email/Password**.
(Email/Password is used internally to store the driver's password; drivers only see phone + password.)

Optional for testing without SMS: Phone → **Phone numbers for testing** → add e.g. `+91 9000000001` with code `123456`.

## 4. Create Firestore and Storage
- **Firestore Database** → Create → Production mode → location **asia-south1 (Mumbai)**.
- **Storage** → Get started → same location.

## 5. Publish the security rules
- Firestore → **Rules** → paste `firebase/firestore.rules` → Publish.
- Storage → **Rules** → paste `firebase/storage.rules` → Publish.

(Or with the Firebase CLI from this folder: `firebase deploy --only firestore:rules,storage`.)

## 6. Add the trust's drivers
**One by one:** Firestore → Start collection `approvedDrivers` → Document ID = 10-digit phone (e.g. `9686357511`) →
fields `autoNumber` (string, e.g. `TN 03 EZ 009`) and optional `name` (string).

**From Excel/CSV:** see `firebase/import-approved.js` (needs a private service-account key – never share it).

## 7. Build the app
See `ShishuMandirApp/README.md` (build from a short folder like `C:\sm`).

## Where the trust sees the data
Firebase console → Firestore → `drivers` → each driver → `entries`; photos in Storage → `meterPhotos`.
(An admin dashboard can be built on top of this later.)

## Web app (Firebase Hosting)
The web version in `public/` uses the same Firebase data as the phone app and is live at
**https://shishu-mandir-app.web.app**.

- Web config: `public/firebase-config.js` (git-ignored). To make it on a new computer, copy
  `public/firebase-config.example.js` and fill it in from `firebase apps:sdkconfig WEB --project shishu-mandir-app`.
- Publish changes: `firebase deploy --only hosting` (rules: `firebase deploy --only firestore:rules,storage`).
- Try it on your PC first: `node server.js` and open http://localhost:5173 (it only serves the pages; the data is in Firebase).

## Notifications (bell)
- Each driver's own notices (welcome, entry saved, password / profile changed): Firestore → `drivers/{id}/notifications`.
- **Messages from the trust to every driver:** Firestore → collection `announcements` → Add document (auto ID) with fields
  `date` (string, e.g. `2026-12-20`), `title` (string), `message` (string). It shows on that date.
- A reminder shows by itself when today's entry is not added yet.
