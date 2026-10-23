import { getAuth } from 'firebase/auth';

import { firebaseApp } from '@/lib/firebase-app';

export { db, isFirebaseConfigured } from '@/lib/firebase-app';
export const auth = getAuth(firebaseApp);
