import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'not-configured',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'not-configured',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'not-configured',
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'not-configured',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || 'not-configured',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || 'not-configured',
};

const requiredFirebaseConfig = [
  firebaseConfig.apiKey,
  firebaseConfig.authDomain,
  firebaseConfig.projectId,
  firebaseConfig.appId,
  firebaseConfig.messagingSenderId,
];

export const isFirebaseConfigured = requiredFirebaseConfig.every(
  (value) => value !== 'not-configured',
);

export const firebaseApp =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(firebaseApp);
