import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { getMessaging } from "firebase/messaging";
import { getDatabase } from "firebase/database";

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyCQRrM46QeIkfctpRGjKsAp5BgRhoZa81Q",
  authDomain: "studentpreneur-ea5be.firebaseapp.com",
  projectId: "studentpreneur-ea5be",
  databaseURL: "https://studentpreneur-ea5be-default-rtdb.firebaseio.com",
  storageBucket: "studentpreneur-ea5be.firebasestorage.app",
  messagingSenderId: "388051740376",
  appId: "1:388051740376:web:34c831719a3e898b20d9ad",
  measurementId: "G-ENCWFR6XBD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const rtdb = getDatabase(app);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
const messaging = typeof window !== 'undefined' ? getMessaging(app) : null;

export { app, auth, db, rtdb, analytics, messaging };
