// =====================================================================
//  App data for the admin panel – live from Firebase (project shishu-mandir-app),
//  the same database the Shishu Mandir driver app (Android + web) uses.
//
//  Shared with the driver app:
//    approvedDrivers/{phone}          trust's list – a driver can register in the app only if listed
//    drivers/{uid}                    driver app accounts (name, phone, autoNumber, createdAt)
//    drivers/{uid}/entries/{date}     daily km + earnings + km-meter photo
//    announcements/{id}               messages to every driver (bell in the app)
//  Admin panel only:
//    admins/{uid}                     admin & super-admin accounts (role, hub, status)
//    driverRecords/{phone}            full driver profile kept by the trust
//    driverFiles/{phone}              uploaded documents (Aadhaar, licence, RC, photo)
//    hubs/{id}, approvalRequests/{id}, activityLogs/{id}, emailChanges/{id}
//    settings/org                     organization e-mail
//    settings/owner                   who the first Super Admin is
// =====================================================================
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, callFunction, db, isPhone, normalizePhone, withSecondaryApp } from '../lib/firebase';
import { formatRegistrationNumber, nextStage, stepByKey } from '../lib/applicationSteps';
import {
  ActivityLog,
  Announcement,
  DriverMessage,
  AdminAccount,
  ApplicationStepKey,
  ApprovalRequest,
  AuthSession,
  AutoAllotment,
  DriverApplication,
  Driver,
  DriverDocument,
  EmailChangeRequest,
  Hub,
  UserRole,
} from '../types';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface AppContextType {
  session: AuthSession | null;
  authReady: boolean;
  drivers: Driver[];
  hubs: Hub[];
  approvalRequests: ApprovalRequest[];
  admins: AdminAccount[];
  activityLogs: ActivityLog[];
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  /** signs in any admin; resolves with the account's role */
  login: (email: string, password: string) => Promise<UserRole>;
  logout: () => void;
  ownerExists: () => Promise<boolean>;
  setupOwner: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  /** the signed-in admin changes their own name / phone */
  updateMyProfile: (p: { name: string; phone: string }) => Promise<void>;
  /** the signed-in admin changes their own password (needs the current one) */
  changeMyPassword: (current: string, next: string) => Promise<void>;
  submitEditDriverRequest: (
    driverId: string,
    previousData: Partial<Driver>,
    proposedData: Partial<Driver>,
    asDraft?: boolean
  ) => ApprovalRequest;
  submitDraftRequest: (requestId: string) => void;
  approveRequest: (requestId: string) => void;
  rejectRequest: (requestId: string, reason: string) => void;
  toggleDriverStatus: (driverId: string) => void;
  /** creates the login with the password the Super Admin chose; rejects with a readable message */
  addAdmin: (admin: Omit<AdminAccount, 'id' | 'joinedDate' | 'lastActive' | 'avatarUrl'>, password: string) => Promise<void>;
  updateAdmin: (id: string, updates: Partial<AdminAccount>) => void;
  toggleAdminStatus: (id: string) => void;
  setAdminPassword: (id: string, password: string) => Promise<void>;
  deleteAdmin: (id: string) => Promise<void>;
  addHub: (hub: Omit<Hub, 'id' | 'establishedDate'>) => void;
  organizationEmail: string;
  emailChangeHistory: EmailChangeRequest[];
  requestEmailChange: (payload: {
    targetType: 'Organization' | 'Admin';
    targetId: string;
    accountName: string;
    previousEmail: string;
    newEmail: string;
    reason?: string;
  }) => EmailChangeRequest;
  verifyEmailChange: (requestId: string) => void;
  rejectEmailChange: (requestId: string) => void;
  // new driver applications (Registration Admin)
  applications: DriverApplication[];
  /** every daily entry from the driver app, with the driver's phone (= driver id) */
  /** one per driver per day; photoPath = km-meter photo in Storage, savedAt = ISO time it was saved */
  dailyEntries: { driverId: string; date: string; km: number; earnings: number; photoPath: string; savedAt: string }[];
  /** messages to all drivers, shown in the driver app's bell (newest first) */
  announcements: Announcement[];
  sendAnnouncement: (a: { title: string; message: string; date: string; kind: string }) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  /** messages to one driver */
  driverMessages: DriverMessage[];
  sendDriverMessage: (m: { driverId: string; title: string; message: string; kind: string }) => Promise<void>;
  deleteDriverMessage: (id: string) => Promise<void>;
  /** which live lists have arrived (screens show skeletons until then) */
  loaded: { drivers: boolean; entries: boolean; applications: boolean; notices: boolean; admins: boolean };
  createApplication: (
    data: Omit<DriverApplication, 'id' | 'stage' | 'status' | 'steps' | 'createdBy' | 'createdById' | 'createdAt' | 'updatedAt'>
  ) => Promise<string>;
  recordStep: (
    applicationId: string,
    step: ApplicationStepKey,
    outcome: 'pass' | 'fail',
    details: { reason?: string; notes?: string; dlNumber?: string; visitDate?: string }
  ) => Promise<void>;
  allotAuto: (applicationId: string, auto: AutoAllotment, notes?: string) => Promise<string>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// ---------- helpers ----------
const today = () => new Date().toISOString().slice(0, 10);
const nowStamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
const newId = (prefix: string) =>
  `${prefix}-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
const avatarFor = (name: string, bg = '4c1d95') =>
  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name || 'Driver')}&backgroundColor=${bg}&textColor=ffffff&fontWeight=600`;
const toDateString = (v: unknown): string => {
  const t = v as { toDate?: () => Date } | undefined;
  if (t?.toDate) return t.toDate().toISOString().slice(0, 10);
  return typeof v === 'string' ? v : '';
};

// Firestore does not accept `undefined` values
function clean<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj ?? null));
}

const DOC_KEYS = ['aadhaar', 'licence', 'rc', 'photo'] as const;
type DocKey = (typeof DOC_KEYS)[number];
const DOC_NAMES: Record<DocKey, string> = {
  aadhaar: 'Aadhaar Card',
  licence: 'Driving Licence',
  rc: 'Auto Registration Certificate',
  photo: 'Driver Photograph',
};

function emptyDocuments(): Driver['documents'] {
  const make = (k: DocKey): DriverDocument => ({
    name: DOC_NAMES[k],
    fileName: 'Not uploaded',
    uploadedAt: '',
    verificationStatus: 'Pending',
    previewType: k,
  });
  return { aadhaar: make('aadhaar'), licence: make('licence'), rc: make('rc'), photo: make('photo') };
}

// Shrink a photo (as a data URL) so documents fit in the database
function shrinkImage(dataUrl: string, maxSide = 1200, quality = 0.72): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

const MAX_FILES_CHARS = 950_000; // one Firestore document is at most 1 MB

// Takes the uploaded files out of a driver (they are kept in driverFiles/{phone})
async function splitFiles(data: Partial<Driver>) {
  const files: Partial<Record<DocKey, DriverDocument>> = {};
  const rest: Partial<Driver> = { ...data };
  if (data.documents) {
    const docs = { ...data.documents };
    for (const k of DOC_KEYS) {
      const d = docs[k];
      if (d?.fileDataUrl) {
        const url = d.fileDataUrl.startsWith('data:image/') ? await shrinkImage(d.fileDataUrl) : d.fileDataUrl;
        files[k] = { ...d, fileDataUrl: url };
        docs[k] = { ...d, fileDataUrl: undefined };
      }
    }
    rest.documents = docs;
  }
  if (rest.photoUrl?.startsWith('data:')) rest.photoUrl = avatarFor(rest.fullName || '');
  const size = Object.values(files).reduce((s, f) => s + (f?.fileDataUrl?.length || 0), 0);
  if (size > MAX_FILES_CHARS) {
    throw new Error('The uploaded documents are too big (1 MB in total). Please upload smaller photos or PDFs.');
  }
  return { files, rest };
}

const friendly = (e: unknown): string => {
  const code = (e as { code?: string })?.code || '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Wrong e-mail or password.',
    'auth/wrong-password': 'Wrong e-mail or password.',
    'auth/user-not-found': 'Wrong e-mail or password.',
    'auth/invalid-email': 'Enter a valid e-mail address.',
    'auth/too-many-requests': 'Too many tries. Please wait a few minutes.',
    'auth/email-already-in-use': 'This e-mail already has an account.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/network-request-failed': 'No internet connection.',
    'auth/operation-not-allowed': 'E-mail/password sign-in is not switched on in Firebase.',
    'permission-denied': 'You do not have permission to do this.',
    unavailable: 'No internet connection.',
  };
  return map[code] || (e as Error)?.message || 'Something went wrong. Please try again.';
};

// ---------- raw data from Firebase ----------
interface AppDriverAccount {
  uid: string;
  notifSeenAt: number;
  name: string;
  phone: string;
  autoNumber: string;
  createdAt: string;
}
interface EntryRow {
  uid: string;
  date: string;
  km: number;
  earnings: number;
  photoPath: string;
  savedAt: string;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [records, setRecords] = useState<Driver[]>([]);
  const [files, setFiles] = useState<Record<string, Partial<Record<DocKey, DriverDocument>>>>({});
  const [accounts, setAccounts] = useState<AppDriverAccount[]>([]);
  const [entries, setEntries] = useState<EntryRow[]>([]);
  const [hubs] = useState<Hub[]>([]);
  const [approvalRequests] = useState<ApprovalRequest[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [activityLogs] = useState<ActivityLog[]>([]);
  const [organizationEmail] = useState('');
  const [emailChangeHistory] = useState<EmailChangeRequest[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [applications, setApplications] = useState<DriverApplication[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [driverMessages, setDriverMessages] = useState<DriverMessage[]>([]);
  const [got, setGot] = useState<Record<string, boolean>>({});
  const markGot = (k: string) => setGot((p) => (p[k] ? p : { ...p, [k]: true }));

  const showToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500);
  };
  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const fail = (title: string) => (e: unknown) => showToast({ type: 'error', title, message: friendly(e) });

  // ---------- sign-in state ----------
  // while the first Super Admin is being set up, the account exists before its admin record
  const settingUp = useRef(false);

  const loadSession = async (uid: string, fallbackEmail: string) => {
    const a = (await getDoc(doc(db, 'admins', uid))).data();
    if (!a || a.status !== 'Active') {
      await signOut(auth);
      setSession(null);
      return;
    }
    setSession({
      role: a.role,
      userId: uid,
      name: a.name,
      email: a.email || fallbackEmail,
      assignedHub: a.assignedHub || undefined,
      avatarUrl: a.avatarUrl || avatarFor(a.name, a.role === 'super-admin' ? '4c1d95' : '1e3a8a'),
      phone: a.phone || '',
      joinedDate: a.joinedDate || '',
      // the previous sign-in, before this one is recorded
      lastActive: a.lastActive || '',
    });
    updateDoc(doc(db, 'admins', uid), { lastActive: nowStamp() }).catch(() => {});
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (settingUp.current) return;
      if (!user) {
        setSession(null);
        setAuthReady(true);
        return;
      }
      try {
        await loadSession(user.uid, user.email || '');
      } catch {
        setSession(null);
      }
      setAuthReady(true);
    });
  }, []);

  // ---------- live data (only while signed in) ----------
  useEffect(() => {
    if (!session) return;
    const subs: Unsubscribe[] = [];
    const listen = <T,>(key: string, q: Parameters<typeof onSnapshot>[0], map: (id: string, d: any) => T, set: (v: T[]) => void) =>
      subs.push(
        onSnapshot(
          q as any,
          (snap: any) => {
            set(snap.docs.map((d: any) => map(d.id, d.data())));
            markGot(key);
          },
          (e) => {
            console.error('Firebase listen failed:', e);
            markGot(key); // stop the skeleton; the screen shows what it has
          }
        )
      );

    listen('records', collection(db, 'driverRecords'), (id, d) => ({ ...d, id }) as Driver, setRecords);
    listen('files', collection(db, 'driverFiles'), (id, d) => ({ id, ...d }), (rows: any[]) =>
      setFiles(Object.fromEntries(rows.map((r) => [r.id, r])))
    );
    listen(
      'accounts',
      collection(db, 'drivers'),
      (uid, d) => ({
        uid,
        name: d.name || '',
        phone: d.phone || '',
        autoNumber: d.autoNumber || '',
        createdAt: toDateString(d.createdAt),
        notifSeenAt: d.notifSeenAt?.toMillis ? d.notifSeenAt.toMillis() : 0,
      }),
      setAccounts
    );
    // daily entries of every driver; the driver's uid is the parent document id
    subs.push(
      onSnapshot(
        collectionGroup(db, 'entries'),
        (snap) => {
          markGot('entries');
          setEntries(
            snap.docs.map((d) => ({
              uid: d.ref.parent.parent?.id || '',
              date: d.data().date,
              km: Number(d.data().km) || 0,
              earnings: Number(d.data().earnings) || 0,
              photoPath: d.data().photoPath || '',
              savedAt: d.data().createdAt?.toMillis ? new Date(d.data().createdAt.toMillis()).toISOString() : '',
            }))
          );
        },
        (e) => {
          console.error('Firebase listen failed (entries):', e);
          markGot('entries');
        }
      )
    );
    listen('admins', collection(db, 'admins'), (id, d) => ({ ...d, id }) as AdminAccount & { role?: string }, (v) =>
      setAdmins(v.filter((a: any) => a.role !== 'super-admin'))
    );
    listen('applications', collection(db, 'applications'), (id, d) => ({ ...d, id }) as DriverApplication, (v) =>
      setApplications(v.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')))
    );
    listen(
      'announcements',
      collection(db, 'announcements'),
      (id, d) => ({
        id,
        date: d.date || '',
        title: d.title || '',
        message: d.message || '',
        sentBy: d.sentBy || '',
        kind: d.kind || 'general',
        sentById: d.sentById || '',
        sentAt: d.createdAt?.toMillis ? new Date(d.createdAt.toMillis()).toISOString() : '',
      }),
      (v: Announcement[]) => setAnnouncements(v.sort((a, b) => (b.date + b.sentAt).localeCompare(a.date + a.sentAt)))
    );
    listen(
      'messages',
      query(collection(db, 'driverMessages'), orderBy('createdAt', 'desc'), limit(300)),
      (id, d) => ({
        id,
        toUid: d.toUid || '',
        toPhone: d.toPhone || '',
        toName: d.toName || '',
        kind: d.kind || 'general',
        title: d.title || '',
        message: d.message || '',
        sentBy: d.sentBy || '',
        sentById: d.sentById || '',
        sentAt: d.createdAt?.toMillis ? new Date(d.createdAt.toMillis()).toISOString() : new Date().toISOString(),
      }),
      setDriverMessages
    );

    return () => subs.forEach((u) => u());
  }, [session?.userId]);

  // ---------- drivers = trust's record + driver app account + daily entries ----------
  const dailyEntries = useMemo(() => {
    const phoneByUid = new Map(accounts.map((a) => [a.uid, a.phone]));
    return entries
      .filter((e) => phoneByUid.has(e.uid))
      .map((e) => ({ driverId: phoneByUid.get(e.uid)!, date: e.date, km: e.km, earnings: e.earnings, photoPath: e.photoPath, savedAt: e.savedAt }));
  }, [entries, accounts]);

  const drivers = useMemo<Driver[]>(() => {
    const byPhone = new Map<string, Driver>();
    for (const r of records) byPhone.set(r.id, r);
    const accountByPhone = new Map(accounts.map((a) => [a.phone, a]));
    // drivers who registered in the app but have no record in the panel yet
    for (const a of accounts) {
      if (!a.phone || byPhone.has(a.phone)) continue;
      byPhone.set(a.phone, {
        id: a.phone,
        fullName: a.name,
        dateOfBirth: '',
        gender: 'Female',
        phone: a.phone,
        email: '',
        address: '',
        photoUrl: avatarFor(a.name),
        licenceNumber: '',
        licenceExpiry: '',
        autoRegistrationNumber: a.autoNumber,
        assignedHubId: '',
        assignedHubName: 'Not assigned',
        yearsOfExperience: 0,
        status: 'Active',
        verificationStatus: 'Pending',
        joinedDate: a.createdAt,
        lastUpdated: a.createdAt,
        totalRides: 0,
        distanceKm: 0,
        earningsInr: 0,
        lastActiveAt: a.createdAt,
        rating: 0,
        documents: emptyDocuments(),
      });
    }
    const entriesByUid = new Map<string, EntryRow[]>();
    for (const e of entries) {
      if (!entriesByUid.has(e.uid)) entriesByUid.set(e.uid, []);
      entriesByUid.get(e.uid)!.push(e);
    }
    return [...byPhone.values()].map((d) => {
      const acct = accountByPhone.get(d.id);
      const mine = acct ? entriesByUid.get(acct.uid) || [] : [];
      const lastEntry = mine.reduce((m, e) => (e.date > m ? e.date : m), '');
      const f = files[d.id] || {};
      const documents = { ...emptyDocuments(), ...(d.documents || {}) };
      for (const k of DOC_KEYS) if (f[k]) documents[k] = { ...documents[k], ...f[k] };
      return {
        ...d,
        photoUrl: f.photo?.fileDataUrl || d.photoUrl || avatarFor(d.fullName),
        documents,
        totalRides: mine.length,
        distanceKm: Math.round(mine.reduce((s, e) => s + e.km, 0) * 10) / 10,
        earningsInr: Math.round(mine.reduce((s, e) => s + e.earnings, 0)),
        lastActiveAt: lastEntry || d.lastActiveAt || d.lastUpdated || d.joinedDate,
        appRegistered: Boolean(acct),
        appUid: acct?.uid || '',
        notifSeenAt: acct?.notifSeenAt || 0,
      } as Driver;
    });
  }, [records, accounts, entries, files]);

  // ---------- activity log ----------
  const addLog = (action: string, target: string, type: ActivityLog['type']) => {
    addDoc(collection(db, 'activityLogs'), {
      actorName: session?.name || 'System',
      actorRole: session?.role || 'admin',
      actorId: session?.userId || '',
      action,
      target,
      timestamp: nowStamp(),
      type,
      createdAt: serverTimestamp(),
    }).catch((e) => console.error('Could not save activity log', e));
  };

  // ---------- sign in / out ----------
  const login = async (email: string, password: string): Promise<UserRole> => {
    let uid: string;
    try {
      uid = (await signInWithEmailAndPassword(auth, email.trim(), password)).user.uid;
    } catch (e) {
      throw new Error(friendly(e));
    }
    const a = (await getDoc(doc(db, 'admins', uid)).catch(() => null))?.data();
    const role = a?.role as UserRole | undefined;
    if (!a || a.status !== 'Active' || !role || !['super-admin', 'registration-admin', 'admin'].includes(role)) {
      await signOut(auth);
      throw new Error(
        !a || !role
          ? 'This account is not an admin of the Shishu Mandir panel.'
          : 'This account is switched off. Please contact the Super Admin.'
      );
    }
    showToast({
      type: 'success',
      title: `Welcome, ${role === 'super-admin' ? 'Super Admin' : role === 'registration-admin' ? 'Registration Admin' : 'Admin'}`,
      message: `Signed in as ${a.name}.`,
    });
    return role;
  };

  const logout = () => {
    // stop the live data first, then sign out (avoids "permission denied" noise)
    setSession(null);
    setTimeout(() => signOut(auth).catch(() => {}), 0);
    showToast({ type: 'info', title: 'Signed out', message: 'Your session has been ended safely.' });
  };

  // Firebase sends the mail only if this exact address has a login; for safety it never says which
  const resetPassword = async (email: string) => {
    const address = email.trim().toLowerCase();
    try {
      // after choosing a new password, the "Continue" button brings the person back to this sign-in page
      await sendPasswordResetEmail(auth, address, { url: window.location.origin + '/' });
    } catch (e: any) {
      if (e?.code === 'auth/unauthorized-continue-uri' || e?.code === 'auth/invalid-continue-uri') {
        try {
          await sendPasswordResetEmail(auth, address);
          return;
        } catch (e2) {
          throw new Error(friendly(e2));
        }
      }
      throw new Error(friendly(e));
    }
  };

  // First-time setup: the very first Super Admin account
  const updateMyProfile: AppContextType['updateMyProfile'] = async ({ name, phone }) => {
    if (!session) throw new Error('Please sign in again.');
    const n = name.trim();
    const p = phone.replace(/[^\d+ ]/g, '').trim();
    if (n.length < 2) throw new Error('Enter your full name.');
    if (p && p.replace(/\D/g, '').length < 10) throw new Error('Enter a valid phone number.');
    try {
      await updateDoc(doc(db, 'admins', session.userId), { name: n, phone: p });
    } catch (e) {
      throw new Error(friendly(e));
    }
    setSession({ ...session, name: n, phone: p });
    showToast({ type: 'success', title: 'Profile updated', message: 'Your details have been saved.' });
  };

  const changeMyPassword: AppContextType['changeMyPassword'] = async (current, next) => {
    const user = auth.currentUser;
    if (!user?.email) throw new Error('Please sign in again.');
    if (next.length < 8) throw new Error('Use a new password of at least 8 characters.');
    if (next === current) throw new Error('The new password must be different from the current one.');
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
    } catch (e) {
      const code = (e as { code?: string })?.code || '';
      throw new Error(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password' ? 'Your current password is not correct.' : friendly(e)
      );
    }
    try {
      await updatePassword(user, next);
    } catch (e) {
      throw new Error(friendly(e));
    }
    addLog('Changed own password', session?.name || '', 'admin');
    showToast({ type: 'success', title: 'Password changed', message: 'Use the new password next time you sign in.' });
  };

  const ownerExists = async () => (await getDoc(doc(db, 'settings', 'owner'))).exists();

  const setupOwner = async (name: string, email: string, password: string) => {
    if (name.trim().length < 2) throw new Error('Enter your full name.');
    if (await ownerExists()) throw new Error('The Super Admin account is already set up. Please sign in.');
    let uid: string;
    settingUp.current = true;
    try {
      uid = (await createUserWithEmailAndPassword(auth, email.trim(), password)).user.uid;
    } catch (e) {
      settingUp.current = false;
      throw new Error(friendly(e));
    }
    const batch = writeBatch(db);
    batch.set(doc(db, 'settings', 'owner'), { uid, createdAt: serverTimestamp() });
    batch.set(doc(db, 'admins', uid), {
      role: 'super-admin',
      name: name.trim(),
      email: email.trim(),
      phone: '',
      assignedHub: '',
      status: 'Active',
      joinedDate: today(),
      lastActive: nowStamp(),
      avatarUrl: avatarFor(name.trim()),
    });
    try {
      await batch.commit();
    } catch (e) {
      await auth.currentUser?.delete().catch(() => {});
      settingUp.current = false;
      setSession(null);
      throw new Error(friendly(e));
    }
    settingUp.current = false;
    await loadSession(uid, email.trim());
    setAuthReady(true);
  };

  // ---------- driver requests ----------
  const makeRequest = (
    type: ApprovalRequest['requestType'],
    driverId: string,
    driverName: string,
    asDraft: boolean,
    proposedData: Partial<Driver>,
    previousData?: Partial<Driver>
  ): ApprovalRequest => ({
    requestId: newId('REQ'),
    driverId,
    driverName,
    requestType: type,
    submittedBy: `${session?.name || 'Admin'} (${session?.role === 'super-admin' ? 'Super Admin' : 'Admin'})`,
    submittedById: session?.userId || '',
    submittedDate: today(),
    status: asDraft ? 'Draft' : 'Pending Approval',
    proposedData,
    ...(previousData ? { previousData } : {}),
  });

  const saveRequest = async (req: ApprovalRequest, newFiles: Partial<Record<DocKey, DriverDocument>>) => {
    if (Object.keys(newFiles).length) {
      await setDoc(doc(db, 'driverFiles', req.driverId), clean(newFiles), { merge: true });
    }
    await setDoc(doc(db, 'approvalRequests', req.requestId), clean({ ...req, requestId: undefined }));
  };

  const submitEditDriverRequest = (
    driverId: string,
    previousData: Partial<Driver>,
    proposedData: Partial<Driver>,
    asDraft = false
  ): ApprovalRequest => {
    const driverName = proposedData.fullName || previousData.fullName || driverId;
    // the phone number is the driver's login in the app, so it cannot change here
    const { phone: _p, id: _i, ...changes } = proposedData;
    const req = makeRequest('Profile Update', driverId, driverName, asDraft, changes, previousData);
    (async () => {
      const { files: f, rest } = await splitFiles(req.proposedData);
      const prev = (await splitFiles(previousData).catch(() => ({ rest: previousData }))).rest;
      await saveRequest({ ...req, proposedData: rest, previousData: prev }, f);
      addLog(asDraft ? 'Saved driver edit draft' : 'Submitted driver profile update', `${driverName} (${req.requestId})`, 'update');
      showToast({
        type: 'success',
        title: asDraft ? 'Changes Saved as Draft' : 'Profile Update Submitted',
        message: asDraft
          ? `Draft ${req.requestId} created. Official record remains unchanged until approved.`
          : `Request ${req.requestId} sent to Super Admin. Existing driver record will update upon approval.`,
      });
    })().catch(fail('Could not save the request'));
    return req;
  };

  const submitDraftRequest = (requestId: string) => {
    updateDoc(doc(db, 'approvalRequests', requestId), { status: 'Pending Approval', submittedDate: today() })
      .then(() => {
        addLog('Submitted draft for approval', requestId, 'update');
        showToast({ type: 'success', title: 'Request Submitted', message: `${requestId} is now Pending Approval by Super Admin.` });
      })
      .catch(fail('Could not submit the draft'));
  };

  // Approving adds the driver to the trust's list (approvedDrivers), so they can register in the app
  const approveRequest = (requestId: string) => {
    const target = approvalRequests.find((r) => r.requestId === requestId);
    if (!target) return;
    const reviewedBy = `${session?.name || 'Super Admin'} (Super Admin)`;
    const batch = writeBatch(db);
    batch.update(doc(db, 'approvalRequests', requestId), {
      status: 'Approved',
      reviewedBy,
      reviewedDate: today(),
      rejectionReason: null,
    });
    const phone = target.driverId;
    const existing = records.find((r) => r.id === phone);
    const merged = clean({
      ...(target.requestType === 'Profile Update' ? existing || drivers.find((d) => d.id === phone) || {} : {}),
      ...target.proposedData,
      id: phone,
      phone,
      verificationStatus: 'Verified',
      lastUpdated: today(),
    }) as Driver;
    // live figures come from the app, not from the stored record
    const { totalRides: _t, distanceKm: _d, earningsInr: _e, appRegistered: _a, ...toStore } = merged as Driver & { appRegistered?: boolean };
    batch.set(doc(db, 'driverRecords', phone), toStore);
    batch.set(doc(db, 'approvedDrivers', phone), {
      autoNumber: String(merged.autoRegistrationNumber || '').toUpperCase(),
      name: merged.fullName || '',
    });
    batch
      .commit()
      .then(() => {
        addLog(`Approved ${target.requestType.toLowerCase()}`, `${target.driverName} (${requestId})`, 'approval');
        showToast({
          type: 'success',
          title: 'Request Approved',
          message:
            target.requestType === 'New Registration'
              ? `${target.driverName} can now register in the driver app with ${phone}.`
              : `${target.driverName}'s profile has been updated.`,
        });
      })
      .catch(fail('Could not approve'));
  };

  const rejectRequest = (requestId: string, reason: string) => {
    const target = approvalRequests.find((r) => r.requestId === requestId);
    if (!target) return;
    updateDoc(doc(db, 'approvalRequests', requestId), {
      status: 'Rejected',
      rejectionReason: reason,
      reviewedBy: `${session?.name || 'Super Admin'} (Super Admin)`,
      reviewedDate: today(),
    })
      .then(() => {
        addLog(`Rejected ${target.requestType.toLowerCase()}`, `${target.driverName} (${requestId})`, 'rejection');
        showToast({ type: 'info', title: 'Request Rejected', message: `Rejection reason recorded and visible to Admin for ${requestId}.` });
      })
      .catch(fail('Could not reject'));
  };

  const toggleDriverStatus = (driverId: string) => {
    const d = drivers.find((x) => x.id === driverId);
    if (!d) return;
    const status = d.status === 'Active' ? 'Absent' : 'Active';
    const record = records.find((r) => r.id === driverId);
    const base = record ? {} : (() => {
      const { totalRides: _t, distanceKm: _d, earningsInr: _e, appRegistered: _a, ...rest } = d as Driver & { appRegistered?: boolean };
      return rest;
    })();
    setDoc(
      doc(db, 'driverRecords', driverId),
      clean({
        ...base,
        status,
        lastUpdated: today(),
        absenceDate: status === 'Absent' ? today() : null,
      }),
      { merge: true }
    )
      .then(() => {
        addLog(`Marked driver ${status}`, `${d.fullName} (${driverId})`, 'update');
        showToast({ type: 'success', title: 'Driver Status Updated', message: `${d.fullName} is now ${status}.` });
      })
      .catch(fail('Could not change status'));
  };

  // ---------- admins ----------
  const addAdmin = async (admin: Omit<AdminAccount, 'id' | 'joinedDate' | 'lastActive' | 'avatarUrl'>, password: string) => {
    try {
      const email = admin.email.trim();
      if (password.length < 8) throw new Error('Use a password of at least 8 characters.');
      // created on a second Firebase app so the Super Admin stays signed in
      const uid = await withSecondaryApp(async (secondaryAuth) => {
        const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        await signOut(secondaryAuth);
        return cred.user.uid;
      });
      await setDoc(doc(db, 'admins', uid), {
        ...clean(admin),
        email,
        role: admin.role === 'registration-admin' ? 'registration-admin' : 'admin',
        joinedDate: today(),
        lastActive: 'Never',
        avatarUrl: avatarFor(admin.name, '1e3a8a'),
      });
      addLog('Created new Admin account', `${admin.name} (${email})`, 'admin');
      showToast({
        type: 'success',
        title: 'Admin Account Created',
        message: `Give ${admin.name} the e-mail ${email} and the password you set.`,
      });
    } catch (e) {
      throw new Error(e instanceof Error && !(e as any).code ? e.message : friendly(e));
    }
  };

  const updateAdmin = (id: string, updates: Partial<AdminAccount>) => {
    // the login e-mail is changed through Email Management, not here
    const { id: _i, email: _e, ...rest } = updates;
    updateDoc(doc(db, 'admins', id), clean(rest) as { [key: string]: any })
      .then(() => {
        addLog('Updated Admin account', id, 'admin');
        showToast({ type: 'success', title: 'Admin Updated', message: `${updates.name || 'Admin'} details updated.` });
      })
      .catch(fail('Could not update the admin'));
  };

  // Super Admin gives an Admin a new password (server function setAdminPassword)
  const setAdminPassword = async (id: string, password: string) => {
    const a = admins.find((x) => x.id === id);
    try {
      await callFunction('setAdminPassword', { uid: id, password });
    } catch (e) {
      const code = String((e as any)?.code || '');
      if (!navigator.onLine) throw new Error('You are offline. Check the internet connection and try again.');
      // the function is missing or not built yet: the browser gets no answer (internal / not-found)
      if (code.endsWith('internal') || code.endsWith('unavailable') || (code.endsWith('not-found') && !(e as any)?.message?.includes('admin')))
        throw new Error('Changing passwords here is not ready yet on the server. For now, use “Send password reset link” in View.');
      throw new Error((e as Error).message || 'The password was not changed.');
    }
    addLog('Changed Admin password', a ? `${a.name} (${a.email})` : id, 'admin');
    showToast({ type: 'success', title: 'Password changed', message: `${a?.name || 'The admin'} must now sign in with the new password.` });
  };

  // Super Admin deletes an Admin / Registration Admin. The server function removes the
  // sign-in too; if it is not available, the record is removed, which already blocks all access.
  const deleteAdmin = async (id: string) => {
    const a = admins.find((x) => x.id === id);
    try {
      await callFunction('deleteAdmin', { uid: id });
    } catch (e) {
      const code = String((e as any)?.code || '');
      if (!navigator.onLine) throw new Error('You are offline. Check the internet connection and try again.');
      const notReady =
        code.endsWith('internal') || code.endsWith('unavailable') || (code.endsWith('not-found') && !(e as any)?.message?.includes('admin'));
      if (!notReady) throw new Error((e as Error).message || 'The account was not deleted.');
      try {
        await deleteDoc(doc(db, 'admins', id));
      } catch (err) {
        throw new Error(friendly(err));
      }
    }
    addLog('Deleted Admin account', a ? `${a.name} (${a.email})` : id, 'admin');
    showToast({ type: 'success', title: 'Account deleted', message: `${a?.name || 'The admin'} can no longer sign in.` });
  };

  const toggleAdminStatus = (id: string) => {
    const a = admins.find((x) => x.id === id);
    if (!a) return;
    const status = a.status === 'Active' ? 'Inactive' : 'Active';
    updateDoc(doc(db, 'admins', id), { status })
      .then(() => {
        addLog(`${status === 'Active' ? 'Switched on' : 'Switched off'} Admin account`, a.name, 'admin');
        showToast({ type: 'info', title: 'Account Status Changed', message: `${a.name} is now ${status}.` });
      })
      .catch(fail('Could not change the status'));
  };

  // ---------- hubs ----------
  const addHub = (hub: Omit<Hub, 'id' | 'establishedDate'>) => {
    addDoc(collection(db, 'hubs'), clean({ ...hub, establishedDate: today() }))
      .then((ref) => {
        addLog('Added new Hub', `${hub.name} (${ref.id})`, 'hub');
        showToast({ type: 'success', title: 'Hub Created', message: `${hub.name} is now active in the network.` });
      })
      .catch(fail('Could not add the hub'));
  };

  // ---------- e-mail changes ----------
  const requestEmailChange = (payload: {
    targetType: 'Organization' | 'Admin';
    targetId: string;
    accountName: string;
    previousEmail: string;
    newEmail: string;
    reason?: string;
  }): EmailChangeRequest => {
    const req: EmailChangeRequest = {
      requestId: newId('EML'),
      ...payload,
      changedBy: `${session?.name || 'Super Admin'} (Super Admin)`,
      requestDate: today(),
      status: 'Pending Verification',
    };
    setDoc(doc(db, 'emailChanges', req.requestId), clean({ ...req, requestId: undefined }))
      .then(() => {
        addLog('Requested email change', `${payload.accountName} (${req.requestId})`, 'admin');
        showToast({ type: 'info', title: 'Verification Pending', message: `Email change request ${req.requestId} is awaiting verification confirmation.` });
      })
      .catch(fail('Could not save the e-mail change'));
    return req;
  };

  const verifyEmailChange = (requestId: string) => {
    const target = emailChangeHistory.find((r) => r.requestId === requestId);
    if (!target) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'emailChanges', requestId), { status: 'Verified' });
    if (target.targetType === 'Organization') {
      batch.set(doc(db, 'settings', 'org'), { organizationEmail: target.newEmail }, { merge: true });
    } else {
      batch.update(doc(db, 'admins', target.targetId), { email: target.newEmail });
    }
    batch
      .commit()
      .then(() => {
        addLog('Verified & applied email change', `${target.accountName} → ${target.newEmail}`, 'admin');
        showToast({
          type: 'success',
          title: 'Email Verified & Updated',
          message:
            target.targetType === 'Admin'
              ? `Contact e-mail updated. ${target.accountName} still signs in with their old e-mail.`
              : `Organization e-mail is now ${target.newEmail}.`,
        });
      })
      .catch(fail('Could not apply the e-mail change'));
  };

  const rejectEmailChange = (requestId: string) => {
    const target = emailChangeHistory.find((r) => r.requestId === requestId);
    if (!target) return;
    updateDoc(doc(db, 'emailChanges', requestId), { status: 'Rejected' })
      .then(() => {
        addLog('Rejected email change', `${target.accountName} (${requestId})`, 'rejection');
        showToast({ type: 'info', title: 'Email Change Rejected', message: `Request ${requestId} was rejected. Previous email remains active.` });
      })
      .catch(fail('Could not reject'));
  };

  // ---------- new driver applications ----------
  const me = () => ({
    by: `${session?.name || 'Admin'} (${session?.role === 'super-admin' ? 'Super Admin' : 'Registration Admin'})`,
    byId: session?.userId || '',
    at: nowStamp(),
  });

  const canNotify = () => session?.role === 'super-admin' || session?.role === 'admin';
  const NOTICE_KINDS = ['general', 'meeting', 'holiday', 'training', 'documents', 'urgent'];

  const sendAnnouncement: AppContextType['sendAnnouncement'] = async ({ title, message, date, kind }) => {
    if (!session || !canNotify()) throw new Error('Only the Admin and Super Admin can send notifications.');
    if (title.trim().length < 3) throw new Error('Enter a title (at least 3 letters).');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Pick the date to show it.');
    await addDoc(collection(db, 'announcements'), {
      title: title.trim().slice(0, 120),
      message: message.trim().slice(0, 1000),
      date,
      kind: NOTICE_KINDS.includes(kind) ? kind : 'general',
      sentBy: session.name,
      sentById: session.userId,
      createdAt: serverTimestamp(),
    });
    showToast({ type: 'success', title: 'Notification sent', message: 'Every driver will see it in the app.' });
  };

  const sendDriverMessage: AppContextType['sendDriverMessage'] = async ({ driverId, title, message, kind }) => {
    if (!session || !canNotify()) throw new Error('Only the Admin and Super Admin can send notifications.');
    const d = drivers.find((x) => x.id === driverId);
    if (!d) throw new Error('Choose the driver.');
    if (!d.appUid) throw new Error(`${d.fullName} has not registered in the driver app yet, so she cannot get messages.`);
    if (title.trim().length < 3) throw new Error('Enter a title (at least 3 letters).');
    await addDoc(collection(db, 'driverMessages'), {
      toUid: d.appUid,
      toPhone: d.phone,
      toName: d.fullName,
      kind: NOTICE_KINDS.includes(kind) ? kind : 'general',
      title: title.trim().slice(0, 120),
      message: message.trim().slice(0, 1000),
      sentBy: session.name,
      sentById: session.userId,
      createdAt: serverTimestamp(),
    });
    showToast({ type: 'success', title: 'Message sent', message: `${d.fullName} will see it in the app.` });
  };

  const deleteDriverMessage: AppContextType['deleteDriverMessage'] = async (id) => {
    await deleteDoc(doc(db, 'driverMessages', id));
    showToast({ type: 'info', title: 'Message removed', message: 'The driver will no longer see it.' });
  };

  const deleteAnnouncement: AppContextType['deleteAnnouncement'] = async (id) => {
    await deleteDoc(doc(db, 'announcements', id));
    showToast({ type: 'info', title: 'Notification removed', message: 'Drivers will no longer see it.' });
  };

  const createApplication: AppContextType['createApplication'] = async (data) => {
    const phone = normalizePhone(data.phone);
    if (!isPhone(phone)) throw new Error("Enter the applicant's 10-digit mobile number.");
    if (data.fullName.trim().length < 2) throw new Error('Enter the full name.');
    if (applications.some((a) => a.phone === phone && a.status === 'In Progress')) {
      throw new Error(`An application for ${phone} is already in progress.`);
    }
    if (drivers.some((d) => d.id === phone)) throw new Error(`${phone} is already a registered driver.`);
    const id = newId('APP');
    const stamp = nowStamp();
    await setDoc(
      doc(db, 'applications', id),
      clean({
        ...data,
        fullName: data.fullName.trim(),
        phone,
        stage: 'application',
        status: 'In Progress',
        steps: {},
        createdBy: me().by,
        createdById: me().byId,
        createdAt: stamp,
        updatedAt: stamp,
      })
    );
    addLog('Created new driver application', `${data.fullName.trim()} (${id})`, 'registration');
    showToast({ type: 'success', title: 'Application created', message: `${id}: next step is the application review.` });
    return id;
  };

  const recordStep: AppContextType['recordStep'] = async (applicationId, step, outcome, details) => {
    const app = applications.find((a) => a.id === applicationId);
    const def = stepByKey(step);
    if (!app || !def) throw new Error('Application not found.');
    if (app.status !== 'In Progress' || app.stage !== step) throw new Error('This step is already done.');
    const reason = (details.reason || '').trim();
    if (outcome === 'fail' && reason.length < 3) throw new Error('Please enter the reason.');
    const dlNumber = (details.dlNumber || '').trim().toUpperCase();
    if (outcome === 'pass' && def.needsDlNumber && dlNumber.length < 5) throw new Error('Please enter the DL number.');
    const visitDate = (details.visitDate || '').trim();
    if (def.needsVisitDate && !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) throw new Error('Please enter the date of the house visit.');
    const record = clean({
      outcome,
      result: outcome === 'pass' ? def.passLabel : def.failLabel,
      reason: outcome === 'fail' ? reason : undefined,
      notes: (details.notes || '').trim() || undefined,
      date: def.needsVisitDate ? visitDate : undefined,
      ...me(),
    });
    await updateDoc(doc(db, 'applications', applicationId), {
      [`steps.${step}`]: record,
      ...(outcome === 'pass' ? { stage: nextStage(step) } : { status: 'Rejected' }),
      ...(outcome === 'pass' && def.needsDlNumber ? { dlNumber } : {}),
      ...(def.needsVisitDate && app.form ? { 'form.houseVisitDate': visitDate } : {}),
      updatedAt: nowStamp(),
    });
    addLog(
      `${def.title}: ${record.result}`,
      `${app.fullName} (${applicationId})${outcome === 'fail' ? ' – ' + reason : ''}`,
      outcome === 'pass' ? 'approval' : 'rejection'
    );
    showToast({
      type: outcome === 'pass' ? 'success' : 'info',
      title: `${def.title}: ${record.result}`,
      message: outcome === 'pass' ? `${app.fullName} moves to the next step.` : `${app.fullName}'s application is closed.`,
    });
  };

  // Step 6: auto allotted -> registration number, driver record, and the trust's list (so she can register in the app)
  const allotAuto: AppContextType['allotAuto'] = async (applicationId, autoIn, notes) => {
    const app = applications.find((a) => a.id === applicationId);
    if (!app) throw new Error('Application not found.');
    if (app.status !== 'In Progress' || app.stage !== 'auto-allotment') throw new Error('This application is not at the auto allotment step.');
    const auto: AutoAllotment = {
      autoNumber: autoIn.autoNumber.trim().toUpperCase(),
      location: autoIn.location.trim(),
      insuranceNumber: autoIn.insuranceNumber.trim().toUpperCase(),
      fcNumber: autoIn.fcNumber.trim().toUpperCase(),
    };
    if (auto.autoNumber.length < 4) throw new Error('Enter the auto number.');
    if (!auto.location) throw new Error('Enter the location.');
    if (!auto.insuranceNumber) throw new Error('Enter the insurance number.');
    if (!auto.fcNumber) throw new Error('Enter the FC number.');

    const year = new Date().getFullYear();
    const regNo = await runTransaction(db, async (tx) => {
      const counterRef = doc(db, 'settings', 'counters');
      const counter = await tx.get(counterRef);
      const seq = (counter.exists() ? Number(counter.data().registrationSeq) || 0 : 0) + 1;
      const registrationNumber = formatRegistrationNumber(year, seq);
      const date = today();
      const record = {
        outcome: 'pass',
        result: 'Allotted',
        ...(notes?.trim() ? { notes: notes.trim() } : {}),
        ...me(),
      };
      tx.set(counterRef, { registrationSeq: seq }, { merge: true });
      tx.update(doc(db, 'applications', applicationId), {
        'steps.auto-allotment': record,
        auto,
        registrationNumber,
        stage: 'completed',
        status: 'Completed',
        updatedAt: nowStamp(),
      });
      tx.set(
        doc(db, 'driverRecords', app.phone),
        clean({
          id: app.phone,
          fullName: app.fullName,
          dateOfBirth: app.dateOfBirth,
          gender: app.gender || 'Female',
          phone: app.phone,
          email: app.email,
          address: app.address,
          photoUrl: avatarFor(app.fullName),
          licenceNumber: app.dlNumber || '',
          licenceExpiry: '',
          autoRegistrationNumber: auto.autoNumber,
          assignedHubId: app.hubId,
          assignedHubName: app.hubName || 'Not assigned',
          yearsOfExperience: 0,
          status: 'Active',
          verificationStatus: 'Verified',
          joinedDate: date,
          lastUpdated: date,
          lastActiveAt: date,
          rating: 0,
          documents: emptyDocuments(),
          registrationNumber,
          applicationId,
          insuranceNumber: auto.insuranceNumber,
          fcNumber: auto.fcNumber,
          autoLocation: auto.location,
        })
      );
      tx.set(doc(db, 'approvedDrivers', app.phone), { autoNumber: auto.autoNumber, name: app.fullName });
      return registrationNumber;
    });
    addLog('Auto allotted – driver registered', `${app.fullName} (${regNo}, auto ${auto.autoNumber})`, 'approval');
    showToast({
      type: 'success',
      title: `Registered: ${regNo}`,
      message: `${app.fullName} can now register in the driver app with ${app.phone}.`,
    });
    return regNo;
  };

  return (
    <AppContext.Provider
      value={{
        session,
        authReady,
        drivers,
        hubs,
        approvalRequests,
        admins,
        activityLogs,
        toasts,
        showToast,
        dismissToast,
        login,
        logout,
        ownerExists,
        setupOwner,
        resetPassword,
        updateMyProfile,
        changeMyPassword,
        submitEditDriverRequest,
        submitDraftRequest,
        approveRequest,
        rejectRequest,
        toggleDriverStatus,
        addAdmin,
        updateAdmin,
        toggleAdminStatus,
        setAdminPassword,
        deleteAdmin,
        addHub,
        organizationEmail,
        emailChangeHistory,
        requestEmailChange,
        verifyEmailChange,
        rejectEmailChange,
        applications,
        dailyEntries,
        announcements,
        sendAnnouncement,
        deleteAnnouncement,
        driverMessages,
        sendDriverMessage,
        deleteDriverMessage,
        loaded: {
          drivers: Boolean(got.records && got.accounts),
          entries: Boolean(got.entries),
          applications: Boolean(got.applications),
          notices: Boolean(got.announcements && got.messages),
          admins: Boolean(got.admins),
        },
        createApplication,
        recordStep,
        allotAuto,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
