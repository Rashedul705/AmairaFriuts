import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD0z5iuTsEfx_GCpY0_rU0FFW1IwHUC_E8",
  authDomain: "amaira-fruits.firebaseapp.com",
  projectId: "amaira-fruits",
  storageBucket: "amaira-fruits.firebasestorage.app",
  messagingSenderId: "867968665087",
  appId: "1:867968665087:web:06dbe950f59f87a5f793ca",
};

// Prevent duplicate initialization during hot reloads
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

// Store analytics run through Google Tag Manager. Firebase Analytics stays off
// so a mismatched measurement ID cannot warn on every page.
const analytics = null;

export { auth, analytics };
