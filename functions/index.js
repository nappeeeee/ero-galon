import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();

// Fungsi untuk membuat user baru oleh admin
export const createUserAdmin = functions.https.onCall(async (data, context) => {
  // Pastikan hanya admin yang bisa akses
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "User must be logged in."
    );
  }

  // Ambil custom claim admin
  const token = await admin.auth().getUser(context.auth.uid);
  if (!token.customClaims?.admin) {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Only admins can create users."
    );
  }

  const { email, password, name, role } = data;

  // Buat user di Firebase Auth
  const userRecord = await admin.auth().createUser({
    email,
    password,
    displayName: name,
  });

  // Simpan data tambahan di Firestore
  await admin.firestore().doc(`users/${userRecord.uid}`).set({
    email,
    name,
    role,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { uid: userRecord.uid };
});
