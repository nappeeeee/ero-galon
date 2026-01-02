import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyBnBBtWXyzxu4r76fyrh5Lpx5ZfXY6HHNU",
  authDomain: "ero-galon.firebaseapp.com",
  projectId: "ero-galon",
  storageBucket: "ero-galon.firebasestorage.app",
  messagingSenderId: "715341734614",
  appId: "1:715341734614:web:3376e87d56e824dbe61f77",
  measurementId: "G-3RBF189R6X"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
