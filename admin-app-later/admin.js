// Shishu Mandir Autos - Admin dashboard
const $ = (s) => document.querySelector(s);
let token = sessionStorage.getItem("smt_admin");
let drivers = [];
let entries = [];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const num = (n) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 1 });
const localMonth = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 7); };
const prettyDate = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const prettyMonth = (m) => new Date(m + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const dateTime = (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const photoUrl = (name) => `/uploads/${encodeURIComponent(name)}?t=${encodeURIComponent(token)}`;

async function api(path, opts = {}) {
  const res = await fetch(path, {
    method: opts.method || "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { logout(); throw new Error("Please login again"); }
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

// ---------- login ----------
$("#adminLogin").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  try {
    const r = await api("/api/admin/login", { method: "POST", body: { username: f.username.value.trim(), password: f.password.value } });
    token = r.token;
    sessionStorage.setItem("smt_admin", token);
    f.reset();
    f.querySelector(".msg").textContent = "";
    showDash();
  } catch (err) {
    f.querySelector(".msg").textContent = err.message;
  }
});

function logout() {
  if (token) fetch("/api/logout", { method: "POST", headers: { Authorization: "Bearer " + token } }).catch(() => {});
  token = null;
  sessionStorage.removeItem("smt_admin");
  $("#dashView").hidden = true;
  $("#loginView").hidden = false;
}
$("#logoutBtn").addEventListener("click", logout);

// ---------- filters ----------
const fMonth = $("#fMonth");
const fDriver = $("#fDriver");
fMonth.value = localMonth();
fMonth.addEventListener("change", () => { $("#fAll").classList.toggle("active", !fMonth.value); load(); });
fDriver.addEventListener("change", load);
$("#fAll").addEventListener("click", () => { fMonth.value = ""; $("#fAll").classList.add("active"); load(); });
$("#refreshBtn").addEventListener("click", load);

async function showDash() {
  $("#loginView").hidden = true;
  $("#dashView").hidden = false;
  await load();
}

async function load() {
  const month = fMonth.value;
  const driver = fDriver.value;
  try {
    const q = new URLSearchParams();
    if (month) q.set("month", month);
    if (driver) q.set("driver", driver);
    const [d, e] = await Promise.all([api("/api/admin/drivers" + (month ? "?month=" + month : "")), api("/api/admin/entries?" + q)]);
    drivers = d.drivers;
    entries = e.entries;
    fillDriverSelect(driver);
    render(e.totals, month, driver);
  } catch (err) {
    alert(err.message);
  }
}

function fillDriverSelect(selected) {
  fDriver.innerHTML =
    `<option value="">All drivers (${drivers.length})</option>` +
    [...drivers]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((d) => `<option value="${esc(d.id)}" ${d.id === selected ? "selected" : ""}>${esc(d.name)} · ${esc(d.phone)}</option>`)
      .join("");
}

function render(t, month, driverId) {
  $("#cDrivers").textContent = drivers.length;
  $("#cEntries").textContent = t.days;
  $("#cKm").textContent = num(t.km);
  $("#cEarn").textContent = money(t.earnings);
  $("#summaryLabel").textContent = month ? prettyMonth(month) : "All time";

  // driver summary (computed from the filtered entries)
  const per = {};
  for (const e of entries) {
    const p = (per[e.driverId] ||= { days: 0, km: 0, earnings: 0 });
    p.days++; p.km += e.km; p.earnings += e.earnings;
  }
  const list = drivers
    .filter((d) => !driverId || d.id === driverId)
    .map((d) => ({ ...d, f: per[d.id] || { days: 0, km: 0, earnings: 0 } }))
    .sort((a, b) => b.f.earnings - a.f.earnings || a.name.localeCompare(b.name));

  $("#driverRows").innerHTML = list.length
    ? list.map((d) => `
      <tr>
        <td><button class="link-btn" data-driver="${esc(d.id)}">${esc(d.name)}</button></td>
        <td>${esc(d.phone)}</td>
        <td>${esc(d.autoNumber || "—")}</td>
        <td class="r">${d.f.days}</td>
        <td class="r">${num(d.f.km)}</td>
        <td class="r money">${money(d.f.earnings)}</td>
        <td class="r">${money(d.totals.earnings)}</td>
        <td>${prettyDate(d.createdAt.slice(0, 10))}</td>
      </tr>`).join("")
    : `<tr class="empty-row"><td colspan="8">No drivers registered yet</td></tr>`;

  $("#entryRows").innerHTML = entries.length
    ? entries.map((e) => `
      <tr>
        <td>${prettyDate(e.date)}</td>
        <td>${esc(e.driverName)}</td>
        <td>${esc(e.driverPhone)}</td>
        <td>${esc(e.autoNumber || "—")}</td>
        <td class="r">${num(e.km)}</td>
        <td class="r money">${money(e.earnings)}</td>
        <td><img class="thumb" src="${photoUrl(e.photo)}" alt="meter" loading="lazy"
             data-caption="${esc(e.driverName)} · ${esc(prettyDate(e.date))} · ${esc(num(e.km))} km · ${esc(money(e.earnings))}" /></td>
        <td class="muted">${dateTime(e.createdAt)}</td>
      </tr>`).join("")
    : `<tr class="empty-row"><td colspan="8">No records for this filter</td></tr>`;
}

// click driver name -> filter by that driver
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-driver]");
  if (b) { fDriver.value = b.dataset.driver; load(); return; }
  const img = e.target.closest("img.thumb");
  if (img) {
    $("#photoBig").src = img.src;
    $("#photoCaption").textContent = img.dataset.caption;
    $("#photoDialog").showModal();
  }
});

// ---------- CSV export ----------
$("#exportBtn").addEventListener("click", () => {
  const head = ["Date", "Driver", "Phone", "Auto number", "Km", "Earnings (INR)", "Submitted at"];
  const rows = entries.map((e) => [e.date, e.driverName, e.driverPhone, e.autoNumber, e.km, e.earnings, new Date(e.createdAt).toLocaleString("en-IN")]);
  const csv = [head, ...rows]
    .map((r) => r.map((v) => {
      let s = String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formulas
      return `"${s.replace(/"/g, '""')}"`;
    }).join(","))
    .join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `shishu-mandir-autos-${fMonth.value || "all-time"}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

// ---------- start ----------
if (token) showDash();
