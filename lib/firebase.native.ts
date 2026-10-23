import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';

import { firebaseApp } from '@/lib/firebase-app';

export { db, isFirebaseConfigured } from '@/lib/firebase-app';
export const auth = initializeAuth(firebaseApp, {
  persistence: getReactNativePersistence(AsyncStorage),
});
