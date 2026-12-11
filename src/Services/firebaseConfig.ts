/**
 * ============================================================================
 * FADELINE FIREBASE CONFIGURATION
 * ============================================================================
 * Paste your Firebase project credentials below to enable instant real-time
 * cloud synchronization across all barbers' and clients' phones via Firestore.
 *
 * While these values remain placeholders, Fadeline automatically runs in
 * Live Local Prototype Mode (with cross-tab BroadcastChannel sync).
 * ============================================================================
 */
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBGjgqoL7Rm4Yv4BoSR6yoAUfRUnvMCUrM",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "fadeline-ac7b5.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "fadeline-ac7b5",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "fadeline-ac7b5.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1059543595793",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1059543595793:web:b017d810946a4ad835aab0",
  measurementId: "G-3959G1Z0J7",
};

export const FIRESTORE_SHOP_ID = 'fadeline_main';

export function isFirebaseConfigured(): boolean {
  const { apiKey, projectId, appId } = FIREBASE_CONFIG;
  if (!apiKey || !projectId || !appId) return false;
  if (apiKey.startsWith('YOUR_') || projectId.startsWith('YOUR_') || appId.startsWith('YOUR_')) {
    return false;
  }
  return true;
}
