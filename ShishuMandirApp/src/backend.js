// =====================================================================
//  Firebase backend for the Shishu Mandir driver app
//
//  Firestore:
//    approvedDrivers/{phone}          { autoNumber, name? }   – trust's list (edit in Firebase console)
//    registeredPhones/{phone}         { uid }                 – which numbers already have an account
//    drivers/{uid}                    { name, phone, autoNumber, createdAt }
//    drivers/{uid}/entries/{date}     { date, km, earnings, photoPath, createdAt }   (one per date)
//  Storage:
//    meterPhotos/{uid}/{date}.jpg     – km-meter photo
//
//  Accounts: phone number verified by SMS OTP, plus a password.
//  The password is attached to the same account using an internal e-mail made
//  from the phone number (drivers never see it).
// =====================================================================
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signOut,
  updatePassword,
} from '@react-native-firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from '@react-native-firebase/firestore';
import { getDownloadURL, getStorage, putFile, ref } from '@react-native-firebase/storage';

// ---------------------------------------------------------------
// OTP SWITCH: false = register with phone + password only (no SMS).
// Set to true once SMS OTP is connected (Firebase Blaze + Phone sign-in),
// then also tighten firebase/firestore.rules (see the note there).
// ---------------------------------------------------------------
export const OTP_ENABLED = false;

const auth = getAuth();
const db = getFirestore();
const storage = getStorage();

// snapshot.exists is a function in newer versions, a property in older ones
const has = (snap) => (typeof snap.exists === 'function' ? snap.exists() : !!snap.exists);

const loginEmail = (phone) => `${phone}@drivers.shishumandir.app`;
const e164 = (phone) => `+91${phone}`;

// ---------- friendly error messages ----------
function friendly(e, fallback = 'Something went wrong. Please try again.') {
  const code = e?.code || '';
  const map = {
    'auth/invalid-verification-code': 'Wrong OTP. Please check and try again.',
    'auth/code-expired': 'OTP expired. Please tap Resend OTP.',
    'auth/session-expired': 'OTP expired. Please tap Resend OTP.',
    'auth/too-many-requests': 'Too many tries. Please wait a few minutes and try again.',
    'auth/invalid-phone-number': 'Enter a valid 10-digit phone number',
    'auth/quota-exceeded': 'SMS limit reached for today. Please try again later.',
    'auth/network-request-failed': 'No internet connection. Please check and try again.',
    'auth/wrong-password': 'Wrong phone number or password',
    'auth/user-not-found': 'Wrong phone number or password',
    'auth/invalid-credential': 'Wrong phone number or password',
    'auth/invalid-email': 'Wrong phone number or password',
    'auth/weak-password': 'Password must be at least 6 characters',
    'auth/requires-recent-login': 'Please logout and login again, then try.',
    'firestore/unavailable': 'No internet connection. Please check and try again.',
    'firestore/permission-denied': 'Not allowed. Please contact the Shishu Mandir office.',
    'storage/unauthorized': 'Photo upload not allowed. Please contact the office.',
    'storage/retry-limit-exceeded': 'Photo upload failed. Check your internet and try again.',
  };
  const err = new Error(map[code] || e?.userMessage || fallback);
  err.code = code;
  return err;
}

// ---------- session ----------
let registering = false; // while true, a phone-only sign-in is part of registration, not a login

export function watchSession(onChange) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) return onChange(null);
    if (registering) return; // registration finishes and calls onChange itself
    try {
      onChange(await loadProfile());
    } catch {
      // Signed in but no profile (an unfinished registration): start clean
      await signOut(auth);
      onChange(null);
    }
  });
}

export async function loadProfile() {
  const user = auth.currentUser;
  if (!user) throw new Error('Please login again');
  const snap = await getDoc(doc(db, 'drivers', user.uid));
  if (!has(snap)) throw new Error('Profile not found');
  const d = snap.data();
  const all = await listEntries(null);
  return {
    id: user.uid,
    name: d.name,
    phone: d.phone,
    autoNumber: d.autoNumber || '',
    createdAt: d.createdAt?.toDate ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
    totals: all.totals,
  };
}

export async function logout() {
  await signOut(auth);
}

// ---------- registration ----------
export async function lookupPhone(phone) {
  try {
    const reg = await getDoc(doc(db, 'registeredPhones', phone));
    if (has(reg)) throw Object.assign(new Error(), { userMessage: 'This number already has an account. Please login.' });
    const ap = await getDoc(doc(db, 'approvedDrivers', phone));
    if (!has(ap)) throw Object.assign(new Error(), { userMessage: 'This number is not registered with Shishu Mandir. Please contact the office.' });
    const a = ap.data();
    return { name: a.name || '', autoNumber: String(a.autoNumber || '').toUpperCase() };
  } catch (e) {
    throw friendly(e);
  }
}

let confirmation = null;
let otpPhone = null;

// Sends the SMS OTP. Used for registration and for "forgot password".
export async function sendOtp(phone) {
  try {
    registering = true;
    otpPhone = phone;
    confirmation = await signInWithPhoneNumber(auth, e164(phone));
  } catch (e) {
    registering = false;
    throw friendly(e, 'Could not send OTP. Please try again.');
  }
}

async function confirmOtp(phone, code) {
  // Some Android phones read the SMS and sign in automatically
  if (auth.currentUser?.phoneNumber === e164(phone)) return auth.currentUser;
  if (!confirmation || otpPhone !== phone) throw Object.assign(new Error(), { userMessage: 'Please tap Resend OTP.' });
  const cred = await confirmation.confirm(code);
  return cred?.user || auth.currentUser;
}

export async function completeRegistration({ phone, code, name, password }) {
  try {
    const user = await confirmOtp(phone, code);
    const ap = await getDoc(doc(db, 'approvedDrivers', phone));
    if (!has(ap)) throw Object.assign(new Error(), { userMessage: 'This number is not registered with Shishu Mandir.' });
    // attach the password to this phone account
    await linkWithCredential(user, EmailAuthProvider.credential(loginEmail(phone), password));
    await setDoc(doc(db, 'drivers', user.uid), {
      name: name.trim(),
      phone,
      autoNumber: ap.data().autoNumber,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'registeredPhones', phone), { uid: user.uid });
    registering = false;
    return await loadProfile();
  } catch (e) {
    throw friendly(e);
  }
}

// Registration without OTP: phone number must be on the trust's list
export async function registerWithoutOtp({ phone, name, password }) {
  try {
    registering = true;
    const ap = await getDoc(doc(db, 'approvedDrivers', phone));
    if (!has(ap)) throw Object.assign(new Error(), { userMessage: 'This number is not registered with Shishu Mandir.' });
    if (await isRegistered(phone)) throw Object.assign(new Error(), { userMessage: 'This number already has an account. Please login.' });
    const cred = await createUserWithEmailAndPassword(auth, loginEmail(phone), password);
    await setDoc(doc(db, 'drivers', cred.user.uid), {
      name: name.trim(),
      phone,
      autoNumber: ap.data().autoNumber,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'registeredPhones', phone), { uid: cred.user.uid });
    registering = false;
    return await loadProfile();
  } catch (e) {
    registering = false;
    if (e?.code === 'auth/email-already-in-use') throw new Error('This number already has an account. Please login.');
    if (e?.code === 'auth/operation-not-allowed') throw new Error('Sign-up is not switched on yet. Please contact the Shishu Mandir office.');
    throw friendly(e);
  }
}

export function cancelOtp() {
  registering = false;
  confirmation = null;
  if (auth.currentUser && !auth.currentUser.email) signOut(auth).catch(() => {});
}

// ---------- login / passwords ----------
export async function login(phone, password) {
  try {
    await signInWithEmailAndPassword(auth, loginEmail(phone), password);
    return await loadProfile();
  } catch (e) {
    throw friendly(e, 'Wrong phone number or password');
  }
}

export async function isRegistered(phone) {
  const reg = await getDoc(doc(db, 'registeredPhones', phone));
  return has(reg);
}

// Forgot password: OTP signs the driver in by phone, then we set the new password
export async function resetPasswordWithOtp({ phone, code, newPassword }) {
  try {
    const user = await confirmOtp(phone, code);
    await updatePassword(user, newPassword);
    registering = false;
    return await loadProfile();
  } catch (e) {
    throw friendly(e);
  }
}

export async function changePassword(current, next) {
  const user = auth.currentUser;
  try {
    const phone = user.email.split('@')[0];
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(loginEmail(phone), current));
    await updatePassword(user, next);
  } catch (e) {
    if (['auth/wrong-password', 'auth/invalid-credential'].includes(e?.code)) throw new Error('Current password is wrong');
    throw friendly(e);
  }
}

export async function updateName(name) {
  try {
    await updateDoc(doc(db, 'drivers', auth.currentUser.uid), { name: name.trim() });
    return await loadProfile();
  } catch (e) {
    throw friendly(e);
  }
}

// ---------- daily entries ----------
const entriesCol = () => collection(db, 'drivers', auth.currentUser.uid, 'entries');

export async function listEntries(month) {
  try {
    const q = month
      ? query(entriesCol(), where('date', '>=', `${month}-01`), where('date', '<=', `${month}-31`), orderBy('date', 'desc'))
      : query(entriesCol(), orderBy('date', 'desc'));
    const snap = await getDocs(q);
    const entries = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const totals = entries.reduce((t, e) => ({ days: t.days + 1, km: t.km + e.km, earnings: t.earnings + e.earnings }), { days: 0, km: 0, earnings: 0 });
    return { entries, totals };
  } catch (e) {
    throw friendly(e);
  }
}

export async function addEntry({ date, km, earnings, photoUri, onProgress }) {
  const uid = auth.currentUser.uid;
  try {
    const entryRef = doc(db, 'drivers', uid, 'entries', date);
    if (has(await getDoc(entryRef))) throw Object.assign(new Error(), { userMessage: 'You already submitted an entry for this date' });
    const photoPath = `meterPhotos/${uid}/${date}.jpg`;
    const task = putFile(ref(storage, photoPath), photoUri, { contentType: 'image/jpeg' });
    if (onProgress) task.on('state_changed', (s) => s.totalBytes && onProgress(s.bytesTransferred / s.totalBytes));
    await task;
    await setDoc(entryRef, { date, km, earnings, photoPath, createdAt: serverTimestamp() });
  } catch (e) {
    throw friendly(e, 'Could not submit. Please check your internet and try again.');
  }
}

// ---------- photos ----------
const urlCache = {};
export async function photoUrl(path) {
  if (!urlCache[path]) urlCache[path] = getDownloadURL(ref(storage, path)).catch((e) => {
    delete urlCache[path];
    throw e;
  });
  return urlCache[path];
}
