// Upload the trust's list of drivers (CSV) to Firestore → approvedDrivers
//
// 1. Firebase console → Project settings → Service accounts → "Generate new private key".
//    Save the file as  firebase/service-account.json   (KEEP IT PRIVATE – never share or commit it)
// 2. In this folder:   npm install firebase-admin
// 3. Run:              node import-approved.js approved-drivers.csv
//
// CSV columns (header row optional):  phone, auto_number, name
//   9686357511, TN 03 EZ 009, Lakshmi
// Running it again updates existing numbers; it never deletes anyone.

const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

const csvFile = process.argv[2];
if (!csvFile) {
  console.log('Usage: node import-approved.js <file.csv>');
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(require(path.join(__dirname, 'service-account.json'))) });
const db = admin.firestore();

function parseLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === ';' || ch === '\t') out.push(cur), (cur = '');
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

(async () => {
  const text = fs.readFileSync(csvFile, 'utf8').replace(/^﻿/, '');
  let ok = 0;
  let skipped = 0;
  const batch = db.batch();
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const [phoneCol, autoCol, nameCol] = parseLine(line);
    const phone = String(phoneCol || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      skipped++;
      continue;
    }
    const data = { autoNumber: String(autoCol || '').trim().toUpperCase() };
    if (nameCol) data.name = nameCol.slice(0, 60);
    batch.set(db.collection('approvedDrivers').doc(phone), data, { merge: true });
    ok++;
  }
  await batch.commit();
  console.log(`Uploaded ${ok} drivers to approvedDrivers. Skipped ${skipped} rows (header or bad phone).`);
})().catch((e) => {
  console.error('Failed:', e.message);
  process.exit(1);
});
