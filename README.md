# Shishu Mandir – Driver App

This repo has:
- `public/` – the web version of the driver app, on Firebase: **https://shishu-mandir-app.web.app** (see FIREBASE-SETUP.md)
- `server.js` – old local server; now only used to try the web pages on your PC (the data below is the old local data)
- `ShishuMandirApp/` – the **React Native** Android & iOS app (see its README)
- `admin-app-later/` – draft admin dashboard (not in use)

Private data (`data/`, `uploads/`) is never committed.

The driver (user) app for EV Autos given by the Shishu Mandir trust.

## Start the app

```
node server.js
```

Then open http://localhost:5173

## Adding drivers (trust's list)
Only phone numbers on the trust's list can register. Open `data/approved-drivers.csv` in Excel and add one row per driver:

| phone | auto_number | name (optional) |
|-------|-------------|-----------------|
| 98xxxxxxxx | TN 01 AB 1234 | Lakshmi Devi |

Save it as CSV. No restart needed – the app reads the file each time.

## Notifications (bell at the top)
Drivers see a bell at the top of the app. A red number shows how many notifications are new. New notifications arrive on their own while the app is open (it checks every minute).

They get:
- a reminder when today's entry is not added yet
- a welcome message, and a notice when an entry is saved, the password is changed or the profile is updated
- **messages from the trust**

To send a message to every driver, open `data/announcements.csv` in Excel and add one row:

| date | title | message |
|------|-------|---------|
| 2026-12-20 | Holiday notice | The office will be closed on 25 December. |

Save it as CSV. No restart needed. A row with a future date shows up on that day.

## Registration and OTP
1. Driver types their phone number → the app finds their auto number (and name) from the trust's list.
2. Driver enters name, password, confirm password → **Create Account** → an OTP is sent to their phone.
3. Correct OTP → account created and logged in.

**Real SMS:** sign up with Fast2SMS (fast2sms.com), get an API key, and start the server with it:

```
$env:FAST2SMS_API_KEY = "your-key"; node server.js
```

Without a key the app runs in **test mode** and shows the OTP on the screen. Turn on the key before real drivers use the app.

## What drivers can do
- Register (trust's list + OTP) and login with phone number and password
- Home:
  - **My Earnings** – this month's earnings, km and days, choose any month, and all-time earnings
  - **Daily Entry** – kilometers, earnings and a photo of the km meter (one entry per date)
  - Recent entries
- History: every entry with its meter photo, filtered by month or all time
- Profile: details, edit profile, change password, privacy policy, help, about, logout

## Where the data is kept
- `data/db.json` – drivers and entries (passwords are stored encrypted)
- `uploads/` – km meter photos

Back these two folders up. Do not share them.

## Admin
The admin dashboard is not part of this app. Its earlier draft is kept in `admin-app-later/` (not served).
The server still saves every entry, so a separate admin app can read them later.

## Folders
- `public/` – the driver app pages
- `server.js` – the server (no extra packages needed, only Node.js)
