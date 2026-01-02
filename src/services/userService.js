import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import {
  collection,
  onSnapshot,
  query,
  where,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";

/* =========================
   CREATE USER
   (Admin membuat user tanpa auto-login)
========================= */
export const createUser = async ({ email, password, name, role }) => {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  const uid = userCredential.user.uid;

  await setDoc(doc(db, "users", uid), {
    email,
    name,
    role,
    createdAt: serverTimestamp(),
  });

  // Logout user baru supaya tidak otomatis login
  await signOut(auth);

  return uid;
};

/* =========================
   LIST USER BY ROLE
========================= */
export const listenUsersByRole = (role, callback) => {
  const q = query(collection(db, "users"), where("role", "==", role));

  return onSnapshot(q, (snapshot) => {
    const users = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(users);
  });
};

/* =========================
   DELETE USER (FIRESTORE)
========================= */
export const deleteUserData = async (uid) => {
  await deleteDoc(doc(db, "users", uid));
};

/* =========================
   LIST ORDERS BY STATUS
========================= */
export const listenOrdersByStatus = (status, callback) => {
  const q = query(collection(db, "orders"), where("status", "==", status));

  return onSnapshot(q, (snapshot) => {
    const orders = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(orders);
  });
};
