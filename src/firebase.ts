import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, GoogleAuthProvider, setPersistence } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// These values are public Firebase web configuration, not secrets. Environment variables can
// override them for another deployment. In Firebase Console, authorize the production domain
// (alexflow.vercel.app), localhost, and any preview domains used for Google sign-in. Protect
// Realtime Database data with rules such as:
//   "users": { "$uid": { ".read": "auth != null && auth.uid == $uid",
//                         ".write": "auth != null && auth.uid == $uid" } }
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDkR3xG7YtrLyHYzTlLWvXUf_X_snE7OLU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "alexflow-5fed5.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://alexflow-5fed5-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "alexflow-5fed5",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "alexflow-5fed5.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "700383870038",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:700383870038:web:46c5b2983ee6cd09f64ff7",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
void setPersistence(auth, browserLocalPersistence).catch(() => {});
export const rtdb = getDatabase(app);
