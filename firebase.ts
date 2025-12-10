
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

// KONFIGURASI FIREBASE ANDA
// Dapatkan data ini dari Firebase Console -> Project Settings -> General -> Your apps -> SDK setup and configuration
const firebaseConfig = {
  // Ganti string di bawah ini dengan config asli dari Firebase Console
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "ISI_DENGAN_API_KEY_FIREBASE_ANDA",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "project-id.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "project-id",
  storageBucket: "project-id.appspot.com",
  messagingSenderId: "sender-id",
  appId: "app-id"
};

// SAFETY CHECK: Memberi peringatan di Console jika config belum diisi
if (firebaseConfig.apiKey.includes("ISI_DENGAN") || !firebaseConfig.apiKey) {
    console.warn("⚠️ PERHATIAN: Konfigurasi Firebase belum diatur di firebase.ts");
    console.warn("Silakan buka firebase.ts dan ganti nilai firebaseConfig dengan data dari Firebase Console Anda agar aplikasi dapat berjalan.");
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app); // Database
export const googleProvider = new GoogleAuthProvider();

export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error login:", error);
    throw error;
  }
};

export const logout = () => {
  return signOut(auth);
};
