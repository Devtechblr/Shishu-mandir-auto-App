// Firebase connection – the same project as the Shishu Mandir driver app (shishu-mandir-app).
// These web settings are not secret: every visitor's browser receives them. The data is
// protected by the Firestore rules (firebase/firestore.rules in the driver app repo).
// A .env.local with VITE_FIREBASE_* values (see .env.example) overrides them, e.g. for a test project.
import { initializeApp, getApp, getApps, deleteApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const env = import.meta.env;
export const firebaseConfig: FirebaseOptions = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyCJKp5rYM3JsFQqTDdQ7DJU5ZGuSKlpNoM',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'shishu-mandir-app.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'shishu-mandir-app',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'shishu-mandir-app.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '950109186896',
  appId: env.VITE_FIREBASE_APP_ID || '1:950109186896:web:93483cd14960a2c37f9a55',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Server functions (functions/ in the driver app repo), same region as Firestore.
// Loaded only when used, so the panel opens faster.
export async function callFunction<T = unknown>(name: string, data: unknown): Promise<T> {
  const { getFunctions, httpsCallable } = await import('firebase/functions');
  const res = await httpsCallable(getFunctions(app, 'asia-south1'), name)(data);
  return res.data as T;
}

// A second, temporary Firebase app, used to create another person's login
// without signing the Super Admin out.
export async function withSecondaryApp<T>(fn: (secondaryAuth: ReturnType<typeof getAuth>) => Promise<T>): Promise<T> {
  const secondary = initializeApp(firebaseConfig, `secondary-${Date.now()}`);
  try {
    return await fn(getAuth(secondary));
  } finally {
    await deleteApp(secondary).catch(() => {});
  }
}

// 10-digit Indian mobile number from anything the user typed ("+91 98450 00000" -> "9845000000")
export function normalizePhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export const isPhone = (p: string) => /^[6-9]\d{9}$/.test(p);

// Download address of a km-meter photo (meterPhotos/{uid}/{date}.jpg), cached per path
const photoUrls = new Map<string, Promise<string>>();
export function meterPhotoUrl(path: string): Promise<string> {
  if (!photoUrls.has(path)) {
    // Storage code loads with the first photo
    const p = import('firebase/storage').then(({ getStorage, ref, getDownloadURL }) => getDownloadURL(ref(getStorage(app), path)));
    p.catch(() => photoUrls.delete(path));
    photoUrls.set(path, p);
  }
  return photoUrls.get(path)!;
}
