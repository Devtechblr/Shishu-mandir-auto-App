// Server functions for the Shishu Mandir admin panel (Firebase Blaze plan).
// Deploy: firebase deploy --only functions --project shishu-mandir-app
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

initializeApp();

// The Super Admin sets a new password for an Admin or Registration Admin.
// Only an active Super Admin may call it, and never for another Super Admin.
exports.setAdminPassword = onCall({ region: 'asia-south1' }, async (request) => {
  const caller = request.auth?.uid;
  if (!caller) throw new HttpsError('unauthenticated', 'Please sign in again.');

  const db = getFirestore();
  const me = (await db.doc(`admins/${caller}`).get()).data();
  if (!me || me.status !== 'Active' || me.role !== 'super-admin') {
    throw new HttpsError('permission-denied', 'Only the Super Admin can change an admin password.');
  }

  const { uid, password } = request.data || {};
  if (typeof uid !== 'string' || !uid || uid.includes('/')) {
    throw new HttpsError('invalid-argument', 'Which admin? The account was not given.');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new HttpsError('invalid-argument', 'Use a password of 8 to 128 characters.');
  }
  if (uid === caller) {
    throw new HttpsError('failed-precondition', 'Change your own password from your Profile.');
  }

  const target = (await db.doc(`admins/${uid}`).get()).data();
  if (!target) throw new HttpsError('not-found', 'This admin account was not found.');
  if (target.role === 'super-admin') {
    throw new HttpsError('permission-denied', 'A Super Admin password cannot be changed here.');
  }

  const auth = getAuth();
  await auth.updateUser(uid, { password });
  // sign the admin out everywhere, so the old password stops working at once
  await auth.revokeRefreshTokens(uid);

  return { ok: true };
});

// The Super Admin deletes an Admin or Registration Admin: their sign-in and their record.
exports.deleteAdmin = onCall({ region: 'asia-south1' }, async (request) => {
  const caller = request.auth?.uid;
  if (!caller) throw new HttpsError('unauthenticated', 'Please sign in again.');

  const db = getFirestore();
  const me = (await db.doc(`admins/${caller}`).get()).data();
  if (!me || me.status !== 'Active' || me.role !== 'super-admin') {
    throw new HttpsError('permission-denied', 'Only the Super Admin can delete an admin account.');
  }

  const { uid } = request.data || {};
  if (typeof uid !== 'string' || !uid || uid.includes('/')) {
    throw new HttpsError('invalid-argument', 'Which admin? The account was not given.');
  }
  if (uid === caller) throw new HttpsError('failed-precondition', 'You cannot delete your own account.');

  const ref = db.doc(`admins/${uid}`);
  const target = (await ref.get()).data();
  if (target && target.role === 'super-admin') {
    throw new HttpsError('permission-denied', 'A Super Admin account cannot be deleted here.');
  }

  await getAuth().deleteUser(uid).catch((e) => {
    if (e.code !== 'auth/user-not-found') throw e;
  });
  await ref.delete();
  return { ok: true };
});
