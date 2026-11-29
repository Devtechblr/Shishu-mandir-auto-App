// ============================================================
//  SERVER ADDRESS
//  The phone app talks to the Shishu Mandir server (server.js).
//  The app tries these addresses in order and uses the first one that answers.
//
//  - Real phone on the same Wi-Fi as this computer : http://<computer's IP>:5173
//  - Android emulator on this computer            : http://10.0.2.2:5173
//  - After the server is put online               : https://your-domain.com  (put it first)
//
//  Change the list, then rebuild the app.
// ============================================================
export const API_URLS = [
  'http://192.168.100.2:5173', // this computer on Wi-Fi
  'http://192.168.1.33:5173', // this computer on Ethernet network
  'http://10.0.2.2:5173', // Android emulator
];
