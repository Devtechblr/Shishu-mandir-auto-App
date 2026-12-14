// Shishu Mandir Autos - server
// Run:  node server.js   ->  Driver app: http://localhost:5173
// No packages needed. Data is saved in ./data/db.json, odometer photos in ./uploads/

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 5173;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA = path.join(ROOT, "data");
const UPLOADS = path.join(ROOT, "uploads");
const DB_FILE = path.join(DATA, "db.json");
const SESSION_DAYS = 30;

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });

// ---------- tiny JSON database ----------
let db = fs.existsSync(DB_FILE)
  ? JSON.parse(fs.readFileSync(DB_FILE, "utf8"))
  : { drivers: [], entries: [], sessions: {}, admin: null };
db.notifications ||= []; // { id, driverId, type, title, body, createdAt }

function save() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
  fs.renameSync(tmp, DB_FILE);
}

// ---------- passwords ----------
function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return salt + ":" + crypto.scryptSync(pw, salt, 64).toString("hex");
}
function checkPassword(pw, stored) {
  const [salt, h] = stored.split(":");
  const a = Buffer.from(h, "hex");
  const b = crypto.scryptSync(String(pw), salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- admin account (created on first run) ----------
if (!db.admin) {
  const pw = crypto.randomBytes(6).toString("base64url");
  db.admin = { username: "admin", password: hashPassword(pw) };
  save();
  fs.writeFileSync(
    path.join(DATA, "admin-login.txt"),
    `Shishu Mandir Autos - Admin login\n\nOpen: http://localhost:${PORT}/admin.html\nUsername: admin\nPassword: ${pw}\n\nKeep this file private.\n`
  );
  console.log("Admin account created. Login details saved in data/admin-login.txt");
}

// ---------- helpers ----------
const newId = () => crypto.randomBytes(8).toString("hex");
const isPhone = (p) => /^[6-9]\d{9}$/.test(String(p || ""));
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || "")) && !isNaN(new Date(d));
const isMonth = (m) => /^\d{4}-\d{2}$/.test(String(m || ""));
const clean = (s, max) => String(s || "").trim().slice(0, max);

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}
const fail = (res, code, error) => send(res, code, { error });

function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("Photo is too large"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString() || "{}"));
      } catch {
        reject(new Error("Bad request"));
      }
    });
    req.on("error", reject);
  });
}

function getSession(req, url) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : url.searchParams.get("t");
  const s = token && db.sessions[token];
  if (!s) return null;
  if (Date.now() - s.created > SESSION_DAYS * 864e5) {
    delete db.sessions[token];
    save();
    return null;
  }
  return { ...s, token };
}

function createSession(role, id) {
  const token = crypto.randomBytes(32).toString("hex");
  db.sessions[token] = { role, id, created: Date.now() };
  save();
  return token;
}

function publicDriver(d) {
  const mine = db.entries.filter((e) => e.driverId === d.id);
  return {
    id: d.id,
    name: d.name,
    phone: d.phone,
    autoNumber: d.autoNumber || "",
    createdAt: d.createdAt,
    totals: totals(mine),
  };
}

function totals(list) {
  return {
    days: list.length,
    km: Math.round(list.reduce((s, e) => s + e.km, 0) * 10) / 10,
    earnings: Math.round(list.reduce((s, e) => s + e.earnings, 0) * 100) / 100,
  };
}

function savePhoto(dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(dataUrl || ""));
  if (!m) return null;
  const buf = Buffer.from(m[2], "base64");
  if (buf.length < 100 || buf.length > 6 * 1024 * 1024) return null;
  const name = newId() + "." + (m[1] === "jpeg" ? "jpg" : m[1]);
  fs.writeFileSync(path.join(UPLOADS, name), buf);
  return name;
}

// ---------- trust's list of approved drivers ----------
// data/approved-drivers.csv  (open in Excel)  columns: phone, auto_number, name (name is optional)
const APPROVED_FILE = path.join(DATA, "approved-drivers.csv");
if (!fs.existsSync(APPROVED_FILE)) fs.writeFileSync(APPROVED_FILE, "phone,auto_number,name\r\n");

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') (cur += '"'), i++;
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === "," || ch === ";" || ch === "\t") out.push(cur), (cur = "");
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function loadApproved() {
  const list = {};
  const text = fs.readFileSync(APPROVED_FILE, "utf8").replace(/^﻿/, "");
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const [phoneCol, autoCol, nameCol] = parseCsvLine(line);
    const phone = String(phoneCol || "").replace(/\D/g, "").slice(-10);
    if (!isPhone(phone)) continue; // skips the header row and bad rows
    list[phone] = { autoNumber: clean(autoCol, 20).toUpperCase(), name: clean(nameCol, 60) };
  }
  return list;
}

function checkRegisterable(phone) {
  if (!isPhone(phone)) return { code: 400, error: "Enter a valid 10-digit phone number" };
  if (db.drivers.some((d) => d.phone === phone)) return { code: 409, error: "This number already has an account. Please login." };
  const approved = loadApproved()[phone];
  if (!approved) return { code: 404, error: "This number is not registered with Shishu Mandir. Please contact the office." };
  return { approved };
}

// ---------- notifications ----------
// Messages from the trust to every driver: data/announcements.csv  (open in Excel)
// columns: date (YYYY-MM-DD), title, message
const ANNOUNCE_FILE = path.join(DATA, "announcements.csv");
if (!fs.existsSync(ANNOUNCE_FILE)) fs.writeFileSync(ANNOUNCE_FILE, "date,title,message\r\n");

function loadAnnouncements() {
  const list = [];
  const text = fs.readFileSync(ANNOUNCE_FILE, "utf8").replace(/^\uFEFF/, "");
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const [date, title, body] = parseCsvLine(line);
    if (!isDate(date) || !clean(title, 80)) continue; // skips the header row and bad rows
    list.push({
      id: "a-" + crypto.createHash("sha1").update(line).digest("hex").slice(0, 12),
      type: "trust",
      title: clean(title, 80),
      body: clean(body, 500),
      createdAt: new Date(date + "T08:00:00+05:30").toISOString(),
    });
  }
  return list;
}

function notify(driverId, type, title, body) {
  db.notifications.push({ id: newId(), driverId, type, title, body, createdAt: new Date().toISOString() });
  // keep the newest 50 per driver
  const mine = db.notifications.filter((n) => n.driverId === driverId);
  if (mine.length > 50) {
    const drop = new Set(mine.slice(0, mine.length - 50).map((n) => n.id));
    db.notifications = db.notifications.filter((n) => !drop.has(n.id));
  }
}

function notificationsFor(me, today) {
  const since = me.createdAt; // trust messages from before the driver joined are skipped
  const list = [
    ...db.notifications.filter((n) => n.driverId === me.id),
    ...loadAnnouncements().filter((a) => a.createdAt >= since.slice(0, 10)),
  ]
    .filter((n) => n.createdAt <= new Date().toISOString())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 50);
  const seenAt = me.notifSeenAt || "";
  const items = list.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, createdAt: n.createdAt, unread: n.createdAt > seenAt }));
  // reminder: today's entry not added yet
  if (isDate(today) && !db.entries.some((e) => e.driverId === me.id && e.date === today)) {
    items.unshift({
      id: "remind-" + today,
      type: "reminder",
      title: "Add today's entry",
      body: "You have not added today's kilometers and earnings yet. Add them before the day ends.",
      createdAt: null,
      unread: me.reminderSeen !== today,
    });
  }
  return { items, unread: items.filter((n) => n.unread).length };
}

// ---------- OTP ----------
const OTP_VALID_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 30 * 1000;
const otps = {}; // phone -> { hash, expires, tries, sends[] }  (kept in memory)

// To send real SMS, set FAST2SMS_API_KEY before starting the server.
// Without it the app runs in TEST MODE and shows the OTP on screen.
const SMS_KEY = process.env.FAST2SMS_API_KEY || "";
const SMS_READY = !!SMS_KEY;

async function sendOtpSms(phone, code) {
  if (!SMS_READY) {
    console.log(`[TEST MODE] OTP for ${phone.slice(0, 2)}******${phone.slice(-2)}: ${code}`);
    return;
  }
  const r = await fetch("https://www.fast2sms.com/dev/bulkV2", {
    method: "POST",
    headers: { authorization: SMS_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ route: "otp", variables_values: code, numbers: phone }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.return === false) throw new Error(j.message || "SMS service error " + r.status);
}

// ---------- API ----------
async function api(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  // --- driver registration (only numbers on the trust's list, verified by OTP) ---
  if (p === "/api/register/lookup" && m === "POST") {
    const b = await readBody(req);
    const r = checkRegisterable(b.phone);
    if (r.error) return fail(res, r.code, r.error);
    return send(res, 200, { name: r.approved.name, autoNumber: r.approved.autoNumber });
  }

  if (p === "/api/register/send-otp" && m === "POST") {
    const b = await readBody(req);
    const r = checkRegisterable(b.phone);
    if (r.error) return fail(res, r.code, r.error);
    const now = Date.now();
    const o = otps[b.phone] || { sends: [] };
    o.sends = o.sends.filter((t) => now - t < 3600e3);
    const wait = Math.ceil((OTP_RESEND_MS - (now - (o.sends.at(-1) || 0))) / 1000);
    if (wait > 0) return fail(res, 429, `Please wait ${wait} seconds before asking for a new OTP`);
    if (o.sends.length >= 5) return fail(res, 429, "Too many OTP requests. Please try again after an hour.");
    const code = String(crypto.randomInt(100000, 1000000));
    try {
      await sendOtpSms(b.phone, code);
    } catch (e) {
      console.error("SMS failed:", e.message);
      return fail(res, 502, "Could not send OTP. Please try again.");
    }
    o.sends.push(now);
    Object.assign(o, { hash: hashPassword(code), expires: now + OTP_VALID_MS, tries: 0 });
    otps[b.phone] = o;
    // Test mode (no SMS service set up): show the OTP on screen
    return send(res, 200, { ok: true, resendIn: OTP_RESEND_MS / 1000, ...(SMS_READY ? {} : { testOtp: code }) });
  }

  if (p === "/api/register" && m === "POST") {
    const b = await readBody(req);
    const r = checkRegisterable(b.phone);
    if (r.error) return fail(res, r.code, r.error);
    const name = clean(b.name, 60);
    if (name.length < 2) return fail(res, 400, "Enter your full name");
    if (String(b.password || "").length < 6) return fail(res, 400, "Password must be at least 6 characters");
    const o = otps[b.phone];
    if (!o || !o.hash || Date.now() > o.expires) return fail(res, 400, "OTP expired. Please tap Resend OTP.");
    if (o.tries >= 5) return fail(res, 400, "Too many wrong tries. Please tap Resend OTP.");
    if (!/^\d{6}$/.test(String(b.otp || "")) || !checkPassword(String(b.otp), o.hash)) {
      o.tries++;
      return fail(res, 400, `Wrong OTP. ${5 - o.tries} tries left.`);
    }
    delete otps[b.phone];
    const d = {
      id: newId(),
      name,
      phone: b.phone,
      autoNumber: r.approved.autoNumber,
      password: hashPassword(b.password),
      createdAt: new Date().toISOString(),
    };
    db.drivers.push(d);
    notify(d.id, "account", "Welcome to Shishu Mandir Autos", `Hello ${name}! Your account for auto ${d.autoNumber} is ready. Add your kilometers and earnings every day.`);
    save();
    return send(res, 201, { token: createSession("driver", d.id), driver: publicDriver(d) });
  }

  if (p === "/api/login" && m === "POST") {
    const b = await readBody(req);
    const d = db.drivers.find((x) => x.phone === b.phone);
    if (!d || !checkPassword(b.password || "", d.password)) return fail(res, 401, "Wrong phone number or password");
    return send(res, 200, { token: createSession("driver", d.id), driver: publicDriver(d) });
  }

  if (p === "/api/admin/login" && m === "POST") {
    const b = await readBody(req);
    if (b.username !== db.admin.username || !checkPassword(b.password || "", db.admin.password))
      return fail(res, 401, "Wrong username or password");
    return send(res, 200, { token: createSession("admin", "admin") });
  }

  const s = getSession(req, url);
  if (!s) return fail(res, 401, "Please login again");

  if (p === "/api/logout" && m === "POST") {
    delete db.sessions[s.token];
    save();
    return send(res, 200, { ok: true });
  }

  // --- driver routes ---
  if (s.role === "driver") {
    const me = db.drivers.find((d) => d.id === s.id);
    if (!me) return fail(res, 401, "Please login again");

    if (p === "/api/me" && m === "GET") return send(res, 200, publicDriver(me));

    if (p === "/api/me" && m === "PUT") {
      const b = await readBody(req);
      const name = clean(b.name, 60);
      if (name.length < 2) return fail(res, 400, "Enter your full name");
      const changed = me.name !== name;
      me.name = name; // auto number comes from the trust's records and can't be changed here
      if (changed) notify(me.id, "account", "Profile updated", `Your name was changed to ${name}.`);
      save();
      return send(res, 200, publicDriver(me));
    }

    if (p === "/api/me/password" && m === "POST") {
      const b = await readBody(req);
      if (!checkPassword(b.current || "", me.password)) return fail(res, 400, "Current password is wrong");
      if (String(b.next || "").length < 6) return fail(res, 400, "New password must be at least 6 characters");
      me.password = hashPassword(b.next);
      notify(me.id, "account", "Password changed", "Your password was changed. If you did not do this, contact the Shishu Mandir office at once.");
      save();
      return send(res, 200, { ok: true });
    }

    if (p === "/api/notifications" && m === "GET") {
      return send(res, 200, notificationsFor(me, url.searchParams.get("today")));
    }

    if (p === "/api/notifications/seen" && m === "POST") {
      const b = await readBody(req);
      me.notifSeenAt = new Date().toISOString();
      if (isDate(b.today)) me.reminderSeen = b.today;
      save();
      return send(res, 200, { ok: true });
    }

    if (p === "/api/entries" && m === "GET") {
      const month = url.searchParams.get("month");
      const list = db.entries
        .filter((e) => e.driverId === me.id && (!isMonth(month) || e.date.startsWith(month)))
        .sort((a, b) => b.date.localeCompare(a.date));
      return send(res, 200, { entries: list, totals: totals(list) });
    }

    if (p === "/api/entries" && m === "POST") {
      const b = await readBody(req);
      const km = Number(b.km);
      const earnings = Number(b.earnings);
      const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
      if (!isDate(b.date) || b.date > tomorrow) return fail(res, 400, "Choose a valid date");
      if (!Number.isFinite(km) || km < 0 || km > 1000) return fail(res, 400, "Enter kilometers between 0 and 1000");
      if (!Number.isFinite(earnings) || earnings < 0 || earnings > 100000) return fail(res, 400, "Enter a valid earning amount");
      if (db.entries.some((e) => e.driverId === me.id && e.date === b.date))
        return fail(res, 409, "You already submitted an entry for this date");
      const photo = savePhoto(b.photo);
      if (!photo) return fail(res, 400, "Please add a clear photo of the km meter");
      const entry = {
        id: newId(),
        driverId: me.id,
        date: b.date,
        km: Math.round(km * 10) / 10,
        earnings: Math.round(earnings * 100) / 100,
        photo,
        createdAt: new Date().toISOString(),
      };
      db.entries.push(entry);
      notify(me.id, "entry", "Entry saved", `${b.date}: ${entry.km} km, ₹${entry.earnings.toLocaleString("en-IN")} earned. Thank you!`);
      save();
      return send(res, 201, entry);
    }
  }

  // --- admin routes ---
  if (s.role === "admin") {
    if (p === "/api/admin/drivers" && m === "GET") {
      const month = url.searchParams.get("month");
      return send(res, 200, {
        drivers: db.drivers.map((d) => {
          const pd = publicDriver(d);
          pd.month = totals(db.entries.filter((e) => e.driverId === d.id && isMonth(month) && e.date.startsWith(month)));
          return pd;
        }),
      });
    }

    if (p === "/api/admin/entries" && m === "GET") {
      const month = url.searchParams.get("month");
      const driverId = url.searchParams.get("driver");
      const byId = Object.fromEntries(db.drivers.map((d) => [d.id, d]));
      const list = db.entries
        .filter((e) => (!isMonth(month) || e.date.startsWith(month)) && (!driverId || e.driverId === driverId))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .map((e) => {
          const d = byId[e.driverId] || {};
          return { ...e, driverName: d.name || "(deleted)", driverPhone: d.phone || "", autoNumber: d.autoNumber || "" };
        });
      return send(res, 200, { entries: list, totals: totals(list) });
    }
  }

  return fail(res, 404, "Not found");
}

// ---------- files ----------
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
};

function serveFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end("Not found");
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  });
}

function inside(dir, file) {
  return file === dir || file.startsWith(dir + path.sep);
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    try {
      if (url.pathname.startsWith("/api/")) return await api(req, res, url);

      // Odometer photos: only the admin or the driver who uploaded it
      if (url.pathname.startsWith("/uploads/")) {
        const s = getSession(req, url);
        const name = path.basename(url.pathname);
        const entry = db.entries.find((e) => e.photo === name);
        if (!s || !entry || (s.role === "driver" && entry.driverId !== s.id)) return res.writeHead(403).end();
        return serveFile(res, path.join(UPLOADS, name));
      }

      const rel = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const file = path.join(PUBLIC, rel);
      if (!inside(PUBLIC, file)) return res.writeHead(403).end();
      serveFile(res, file);
    } catch (e) {
      fail(res, 400, e.message || "Something went wrong");
    }
  })
  .listen(PORT, () => {
    console.log(`Shishu Mandir Autos running:`);
    console.log(`  Driver app : http://localhost:${PORT}`);
  });
