// Shishu Mandir Autos - Driver app
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let token = localStorage.getItem("smt_token");
let me = null;

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const num = (n) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 1 });
const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const thisMonth = () => localDate().slice(0, 7);
const prettyDate = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const prettyMonth = (m) => new Date(m + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const photoUrl = (name) => `/uploads/${encodeURIComponent(name)}?t=${encodeURIComponent(token)}`;

async function api(path, opts = {}) {
  const res = await fetch(path, {
    method: opts.method || "GET",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    signOut();
    throw new Error("Please login again");
  }
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}

function setMsg(form, text, ok = false) {
  const m = $(".msg", form);
  m.textContent = text;
  m.classList.toggle("ok", ok);
}

let toastTimer;
function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

function busy(btn, on, label) {
  btn.disabled = on;
  if (on) {
    btn.dataset.label = btn.textContent;
    btn.textContent = label || "Please wait...";
  } else if (btn.dataset.label) btn.textContent = btn.dataset.label;
}

// In-app confirmation box (browser pop-ups can be blocked on phones)
function askConfirm(title, text, yesLabel = "Yes", danger = false) {
  return new Promise((resolve) => {
    const d = $("#confirmDialog");
    $("#confirmTitle").textContent = title;
    $("#confirmText").textContent = text;
    const yes = $("#confirmYes");
    yes.textContent = yesLabel;
    yes.classList.toggle("danger", danger);
    const done = (val) => {
      yes.onclick = $("#confirmNo").onclick = d.onclose = null;
      if (d.open) d.close();
      resolve(val);
    };
    yes.onclick = () => done(true);
    $("#confirmNo").onclick = () => done(false);
    d.onclose = () => done(false);
    d.showModal();
  });
}

function showScreen(id) {
  $$(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  window.scrollTo(0, 0);
}

// ---------- auth screen ----------
const tabsEl = $(".tabs");
function showTab(name) {
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  tabsEl.classList.toggle("register", name === "register");
  $("#loginForm").classList.toggle("active", name === "login");
  $("#registerForm").classList.toggle("active", name === "register");
  $$("#authScreen .msg").forEach((m) => (m.textContent = ""));
}
$$(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
$$("[data-goto]").forEach((a) => a.addEventListener("click", (e) => (e.preventDefault(), showTab(a.dataset.goto))));
$("#forgotLink").addEventListener("click", (e) => {
  e.preventDefault();
  setMsg($("#loginForm"), "Please contact the Shishu Mandir office to reset your password.", true);
});

$$(".toggle-pw").forEach((btn) =>
  btn.addEventListener("click", () => {
    const input = btn.previousElementSibling;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
  })
);
$$('input[type="tel"]').forEach((inp) => inp.addEventListener("input", () => (inp.value = inp.value.replace(/\D/g, "").slice(0, 10))));

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const btn = $("button[type=submit]", f);
  if (!/^[6-9]\d{9}$/.test(f.phone.value)) return setMsg(f, "Enter a valid 10-digit phone number");
  if (!f.password.value) return setMsg(f, "Enter your password");
  busy(btn, true, "Logging in...");
  try {
    const r = await api("/api/login", { method: "POST", body: { phone: f.phone.value, password: f.password.value } });
    token = r.token;
    localStorage.setItem("smt_token", token);
    f.reset();
    setMsg(f, "");
    await enterApp();
  } catch (err) {
    setMsg(f, err.message);
  } finally {
    busy(btn, false);
  }
});

// ---------- register: phone -> details from trust records -> OTP ----------
const regForm = $("#registerForm");
const regBtn = $("button[type=submit]", regForm);
let foundPhone = null; // phone number whose details were found

function setLookup(text, kind = "") {
  const el = $("#lookupStatus");
  el.textContent = text;
  el.className = "lookup " + kind;
}

function resetRegister() {
  foundPhone = null;
  $("#regDetails").hidden = true;
  regBtn.disabled = true;
  setLookup("Enter your phone number to find your details");
}
resetRegister();

regForm.phone.addEventListener("input", async () => {
  const phone = regForm.phone.value;
  setMsg(regForm, "");
  if (phone === foundPhone) return;
  if (foundPhone) resetRegister();
  if (phone.length < 10) return setLookup("Enter your phone number to find your details");
  if (!/^[6-9]\d{9}$/.test(phone)) return setLookup("Enter a valid 10-digit mobile number", "err");
  setLookup("Checking Shishu Mandir records...", "wait");
  try {
    const r = await api("/api/register/lookup", { method: "POST", body: { phone } });
    if (regForm.phone.value !== phone) return; // number changed while checking
    foundPhone = phone;
    regForm.autoNumber.value = r.autoNumber || "—";
    if (r.name && !regForm.name.value) regForm.name.value = r.name;
    $("#regDetails").hidden = false;
    regBtn.disabled = false;
    setLookup("✓ Found in Shishu Mandir records", "ok");
    (regForm.name.value ? regForm.password : regForm.name).focus();
  } catch (err) {
    if (regForm.phone.value === phone) setLookup(err.message, "err");
  }
});

regForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = regForm;
  if (!foundPhone || f.phone.value !== foundPhone) return setMsg(f, "Enter your phone number first");
  if (f.name.value.trim().length < 2) return setMsg(f, "Enter your full name");
  if (f.password.value.length < 6) return setMsg(f, "Password must be at least 6 characters");
  if (f.password.value !== f.confirm.value) return setMsg(f, "Passwords do not match");
  busy(regBtn, true, "Sending OTP...");
  try {
    await sendOtp();
    openOtp();
  } catch (err) {
    setMsg(f, err.message);
  } finally {
    busy(regBtn, false);
  }
});

// ---------- OTP ----------
const otpDialog = $("#otpDialog");
const otpForm = $("#otpForm");
let resendTimer;

async function sendOtp() {
  const r = await api("/api/register/send-otp", { method: "POST", body: { phone: foundPhone } });
  $("#testOtp").hidden = !r.testOtp;
  if (r.testOtp) $("#testOtp").textContent = `Test mode (no SMS set up yet) – your OTP is ${r.testOtp}`;
  startResendCountdown(r.resendIn || 30);
}

function startResendCountdown(sec) {
  const b = $("#otpResend");
  clearInterval(resendTimer);
  b.disabled = true;
  const tick = () => {
    if (sec <= 0) {
      clearInterval(resendTimer);
      b.disabled = false;
      b.textContent = "Resend OTP";
    } else b.textContent = `Resend in ${sec--}s`;
  };
  tick();
  resendTimer = setInterval(tick, 1000);
}

function openOtp() {
  otpForm.reset();
  setMsg(otpForm, "");
  $("#otpPhone").textContent = "+91 " + foundPhone;
  otpDialog.showModal();
  otpForm.otp.focus();
}

otpForm.otp.addEventListener("input", () => (otpForm.otp.value = otpForm.otp.value.replace(/\D/g, "").slice(0, 6)));
$("#otpCancel").addEventListener("click", () => otpDialog.close());
otpDialog.addEventListener("close", () => clearInterval(resendTimer));

$("#otpResend").addEventListener("click", async () => {
  setMsg(otpForm, "");
  try {
    await sendOtp();
    setMsg(otpForm, "New OTP sent", true);
  } catch (err) {
    setMsg(otpForm, err.message);
  }
});

otpForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = otpForm.otp.value;
  if (!/^\d{6}$/.test(code)) return setMsg(otpForm, "Enter the 6-digit OTP");
  const btn = $("button[type=submit]", otpForm);
  busy(btn, true, "Verifying...");
  try {
    const r = await api("/api/register", {
      method: "POST",
      body: { phone: foundPhone, otp: code, name: regForm.name.value, password: regForm.password.value },
    });
    otpDialog.close();
    regForm.reset();
    resetRegister();
    token = r.token;
    localStorage.setItem("smt_token", token);
    await enterApp();
    toast("Welcome to Shishu Mandir Autos ✓");
  } catch (err) {
    setMsg(otpForm, err.message);
  } finally {
    busy(btn, false);
  }
});

// ---------- main app ----------
const pageTitles = { home: null, history: "My History", profile: "My Profile" };

function showPage(name) {
  $$(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + name));
  $$(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.page === name));
  $("#topHello").textContent = name === "home" ? `Hello, ${me.name.split(" ")[0]} 👋` : "Shishu Mandir";
  $("#topTitle").textContent = pageTitles[name] || "Shishu Mandir";
  window.scrollTo(0, 0);
  if (name === "history") loadHistory();
  if (name === "profile") renderProfile();
}
$$("[data-page]").forEach((b) => b.addEventListener("click", (e) => (e.preventDefault(), showPage(b.dataset.page))));
$("#avatarBtn").addEventListener("click", () => showPage("profile"));

async function enterApp() {
  me = await api("/api/me");
  $("#avatarBtn").textContent = me.name.charAt(0).toUpperCase();
  showScreen("mainScreen");
  resetEntryForm();
  showPage("home");
  await refreshHome();
  startNotifications();
}

// ---------- notifications (bell at the top) ----------
const NOTIF_EVERY_MS = 60 * 1000;
const notifIcons = { reminder: "⏰", entry: "✅", account: "👤", trust: "📢" };
let notifTimer = null;
let notifItems = [];
let notifKnown = null; // ids already shown, so only new ones pop up

function timeAgo(iso) {
  if (!iso) return "Today";
  const mins = Math.round((Date.now() - new Date(iso)) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + " min ago";
  if (mins < 24 * 60) return Math.round(mins / 60) + " hr ago";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function setBadge(n) {
  const b = $("#bellBadge");
  b.hidden = !n;
  b.textContent = n > 9 ? "9+" : n;
  $("#bellBtn").setAttribute("aria-label", n ? `Notifications, ${n} new` : "Notifications");
}

function renderNotifications() {
  const el = $("#notifList");
  if (!notifItems.length) {
    el.innerHTML = `<div class="empty"><svg viewBox="0 0 320 200"><use href="#evAutoArt" /></svg><p>No notifications yet</p></div>`;
    return;
  }
  el.innerHTML = notifItems
    .map(
      (n) => `
      <div class="notif ${n.unread ? "unread" : ""} ${esc(n.type)}">
        <span class="notif-icon">${notifIcons[n.type] || "🔔"}</span>
        <div class="notif-main">
          <p class="notif-title">${esc(n.title)}</p>
          ${n.body ? `<p class="notif-body">${esc(n.body)}</p>` : ""}
          <p class="notif-time">${esc(timeAgo(n.createdAt))}</p>
        </div>
        ${n.unread ? '<span class="notif-dot"></span>' : ""}
      </div>`
    )
    .join("");
}

function popUp(n) {
  const bell = $("#bellBtn");
  bell.classList.remove("ring");
  void bell.offsetWidth; // restart the animation
  bell.classList.add("ring");
  if (n.type === "trust" || n.type === "reminder") toast("🔔 " + n.title); // your own actions already show their own message
  if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
    try {
      new Notification(n.title, { body: n.body || "", icon: "images/logo.png", tag: n.id });
    } catch {}
  }
}

async function loadNotifications() {
  if (!token) return;
  try {
    const r = await api("/api/notifications?today=" + localDate());
    const fresh = r.items.filter((n) => n.unread && notifKnown && !notifKnown.has(n.id));
    notifItems = r.items;
    notifKnown = new Set(r.items.map((n) => n.id));
    setBadge(r.unread);
    if ($("#notifDialog").open) renderNotifications();
    if (fresh.length) popUp(fresh[0]);
  } catch {}
}

function startNotifications() {
  notifKnown = null; // the first load after login fills the list without popping up
  clearInterval(notifTimer);
  loadNotifications();
  notifTimer = setInterval(loadNotifications, NOTIF_EVERY_MS);
}

function stopNotifications() {
  clearInterval(notifTimer);
  notifTimer = null;
  notifItems = [];
  setBadge(0);
}

document.addEventListener("visibilitychange", () => !document.hidden && token && loadNotifications());

$("#bellBtn").addEventListener("click", async () => {
  renderNotifications();
  $("#notifAllow").hidden = !("Notification" in window) || Notification.permission !== "default";
  $("#notifDialog").showModal();
  if (notifItems.some((n) => n.unread)) {
    try {
      await api("/api/notifications/seen", { method: "POST", body: { today: localDate() } });
    } catch {}
    setBadge(0);
  }
});
// when the list is closed, the ones just read stop looking new
$("#notifDialog").addEventListener("close", () => {
  notifItems = notifItems.map((n) => ({ ...n, unread: false }));
});

$("#notifAllowBtn").addEventListener("click", async () => {
  const p = await Notification.requestPermission();
  $("#notifAllow").hidden = true;
  toast(p === "granted" ? "Notifications turned on ✓" : "Notifications are off");
});

function signOut() {
  stopNotifications();
  token = null;
  me = null;
  localStorage.removeItem("smt_token");
  showScreen("authScreen");
  showTab("login");
}

$("#logoutBtn").addEventListener("click", async () => {
  if (!(await askConfirm("Logout?", "Do you want to logout from Shishu Mandir Autos?", "Logout", true))) return;
  try {
    await api("/api/logout", { method: "POST" });
  } catch {}
  signOut();
});

// ---------- entry card ----------
const entryForm = $("#entryForm");
let photoData = null;
let monthCache = {}; // month -> entries

function resetEntryForm() {
  entryForm.reset();
  entryForm.date.value = localDate();
  entryForm.date.max = localDate();
  clearPhoto();
  setMsg(entryForm, "");
}

function clearPhoto() {
  photoData = null;
  $("#photoPreview").hidden = true;
  $("#photoPreview").removeAttribute("src");
  $("#photoEmpty").hidden = false;
}

// Shrink the photo before upload so it is quick on mobile data
function compressImage(file, maxSide = 1280) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => reject(new Error("Could not read this photo. Please try again."));
    img.src = URL.createObjectURL(file);
  });
}

entryForm.photo.addEventListener("change", async () => {
  const file = entryForm.photo.files[0];
  if (!file) return;
  try {
    photoData = await compressImage(file);
    $("#photoPreview").src = photoData;
    $("#photoPreview").hidden = false;
    $("#photoEmpty").hidden = true;
    setMsg(entryForm, "");
  } catch (err) {
    clearPhoto();
    setMsg(entryForm, err.message);
  }
});

entryForm.date.addEventListener("change", updateEntryState);

function updateEntryState() {
  const d = entryForm.date.value;
  const today = localDate();
  $("#todayPill").textContent = d === today ? "Today" : d ? prettyDate(d) : "Choose date";
  const month = d.slice(0, 7);
  const existing = (monthCache[month] || []).find((e) => e.date === d);
  const btn = $("#entrySubmit");
  if (existing) {
    btn.disabled = true;
    btn.textContent = "Already submitted for this date";
  } else {
    btn.disabled = false;
    btn.textContent = "Submit Entry";
  }
  // Today's done banner
  const todayEntry = (monthCache[today.slice(0, 7)] || []).find((e) => e.date === today);
  $("#todayDone").hidden = !todayEntry;
  if (todayEntry) $("#todayDoneText").textContent = `${num(todayEntry.km)} km · ${money(todayEntry.earnings)}`;
}

entryForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = entryForm;
  const km = f.km.value;
  const earnings = f.earnings.value;
  if (!f.date.value) return setMsg(f, "Choose the date");
  if (km === "" || Number(km) < 0) return setMsg(f, "Enter the kilometers you ran");
  if (Number(km) > 1000) return setMsg(f, "Kilometers look too high. Please check.");
  if (earnings === "" || Number(earnings) < 0) return setMsg(f, "Enter how much you earned");
  if (!photoData) return setMsg(f, "Please take a photo of the km meter");
  const ok = await askConfirm(
    "Submit this entry?",
    `${prettyDate(f.date.value)}\n${num(km)} km  ·  ${money(earnings)}\n\nYou cannot change it later.`,
    "Submit"
  );
  if (!ok) return;

  const btn = $("#entrySubmit");
  busy(btn, true, "Submitting...");
  try {
    await api("/api/entries", { method: "POST", body: { date: f.date.value, km: Number(km), earnings: Number(earnings), photo: photoData } });
    toast("Entry submitted ✓");
    monthCache = {};
    resetEntryForm();
    me = await api("/api/me");
    await refreshHome();
    loadNotifications();
  } catch (err) {
    busy(btn, false);
    setMsg(f, err.message);
  }
});

// ---------- home dashboard ----------
const homeMonth = $("#homeMonth");
homeMonth.value = thisMonth();
homeMonth.max = thisMonth();
homeMonth.addEventListener("change", () => refreshHome());

async function getMonth(month) {
  if (!monthCache[month]) monthCache[month] = (await api("/api/entries?month=" + month)).entries;
  return monthCache[month];
}

const sum = (list) => ({
  days: list.length,
  km: list.reduce((s, e) => s + e.km, 0),
  earnings: list.reduce((s, e) => s + e.earnings, 0),
});

async function refreshHome() {
  const month = homeMonth.value || thisMonth();
  try {
    const [list] = await Promise.all([getMonth(month), getMonth(thisMonth()), getMonth(entryForm.date.value.slice(0, 7) || thisMonth())]);
    const t = sum(list);
    $("#mEarn").textContent = money(t.earnings);
    $("#mKm").textContent = num(t.km);
    $("#mDays").textContent = t.days;
    $("#allEarn").textContent = money(me.totals.earnings);
    $("#allKm").textContent = num(me.totals.km);
    $("#allDays").textContent = me.totals.days;
    renderList($("#recentList"), list.slice(0, 5), `No entries in ${prettyMonth(month)} yet`);
    updateEntryState();
  } catch (err) {
    toast(err.message);
  }
}

function renderList(el, list, emptyText) {
  if (!list.length) {
    el.innerHTML = `<div class="empty"><svg viewBox="0 0 320 200"><use href="#evAutoArt" /></svg><p>${esc(emptyText)}</p></div>`;
    return;
  }
  el.innerHTML = list
    .map(
      (e) => `
      <button class="row" data-photo="${esc(e.photo)}" data-caption="${esc(prettyDate(e.date))} · ${esc(num(e.km))} km · ${esc(money(e.earnings))}">
        <img class="thumb" src="${photoUrl(e.photo)}" alt="" loading="lazy" />
        <div class="row-main">
          <p class="row-date">${esc(prettyDate(e.date))}</p>
          <p class="row-sub">${esc(num(e.km))} km</p>
        </div>
        <p class="row-amt">${esc(money(e.earnings))}</p>
      </button>`
    )
    .join("");
}

// tap a row -> view meter photo
document.addEventListener("click", (e) => {
  const row = e.target.closest(".row[data-photo]");
  if (!row) return;
  $("#photoBig").src = photoUrl(row.dataset.photo);
  $("#photoCaption").textContent = row.dataset.caption;
  $("#photoDialog").showModal();
});

// ---------- history ----------
const historyMonth = $("#historyMonth");
historyMonth.value = thisMonth();
historyMonth.max = thisMonth();
historyMonth.addEventListener("change", () => {
  $("#historyAll").classList.remove("active");
  loadHistory();
});
$("#historyAll").addEventListener("click", () => {
  $("#historyAll").classList.add("active");
  historyMonth.value = "";
  loadHistory();
});

async function loadHistory() {
  const month = historyMonth.value;
  try {
    const r = await api("/api/entries" + (month ? "?month=" + month : ""));
    const label = month ? prettyMonth(month) : "All time";
    $("#historySummary").innerHTML = `
      <p class="sum-title">${esc(label)}</p>
      <div class="sum-grid">
        <div><b>${esc(money(r.totals.earnings))}</b><span>Earned</span></div>
        <div><b>${esc(num(r.totals.km))}</b><span>km</span></div>
        <div><b>${r.totals.days}</b><span>Days</span></div>
      </div>`;
    renderList($("#historyList"), r.entries, month ? `No entries in ${label}` : "No entries yet");
  } catch (err) {
    toast(err.message);
  }
}

// ---------- profile ----------
function renderProfile() {
  $("#pAvatar").textContent = me.name.charAt(0).toUpperCase();
  $("#pName").textContent = me.name;
  $("#pPhone").textContent = "+91 " + me.phone;
  $("#pAuto").textContent = me.autoNumber ? "🛺 " + me.autoNumber : "Auto number not added";
  $("#pEarn").textContent = money(me.totals.earnings);
  $("#pKm").textContent = num(me.totals.km);
  $("#pDays").textContent = me.totals.days;
  $("#pSince").textContent = "Member since " + new Date(me.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

// dialogs
$$("[data-open]").forEach((b) =>
  b.addEventListener("click", () => {
    const d = document.getElementById(b.dataset.open);
    const f = $("form", d);
    if (f) {
      f.reset();
      setMsg(f, "");
    }
    if (d.id === "editDialog") {
      f.name.value = me.name;
      f.autoNumber.value = me.autoNumber;
    }
    d.showModal();
  })
);
$$("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
$$("dialog").forEach((d) => d.addEventListener("click", (e) => e.target === d && d.close()));

$("#editForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.name.value.trim().length < 2) return setMsg(f, "Enter your full name");
  try {
    me = await api("/api/me", { method: "PUT", body: { name: f.name.value } });
    $("#avatarBtn").textContent = me.name.charAt(0).toUpperCase();
    renderProfile();
    f.closest("dialog").close();
    toast("Profile updated ✓");
    loadNotifications();
  } catch (err) {
    setMsg(f, err.message);
  }
});

$("#passwordForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.next.value.length < 6) return setMsg(f, "New password must be at least 6 characters");
  if (f.next.value !== f.confirm.value) return setMsg(f, "New passwords do not match");
  try {
    await api("/api/me/password", { method: "POST", body: { current: f.current.value, next: f.next.value } });
    f.closest("dialog").close();
    toast("Password changed ✓");
    loadNotifications();
  } catch (err) {
    setMsg(f, err.message);
  }
});

// ---------- start ----------
(async () => {
  if (token) {
    try {
      await enterApp();
      return;
    } catch {
      signOut();
    }
  }
  showScreen("authScreen");
})();
