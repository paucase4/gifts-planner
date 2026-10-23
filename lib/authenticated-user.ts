import {
  collection,
  doc,
  type CollectionReference,
  type DocumentData,
} from 'firebase/firestore';

import { auth, db } from '@/lib/firebase';

export async function requireUserId(): Promise<string> {
  const userId = auth.currentUser?.uid;
  if (!userId) {
    throw new Error('La sessió ha caducat. Torna a iniciar sessió.');
  }
  return userId;
}

export async function userCollection<T extends DocumentData = DocumentData>(
  name: 'people' | 'occasions' | 'gift_ideas',
): Promise<CollectionReference<Omit<T, 'id'>>> {
  const userId = await requireUserId();
  return collection(db, 'users', userId, name) as CollectionReference<
    Omit<T, 'id'>
  >;
}

export async function userDocument(
  name: 'people' | 'occasions' | 'gift_ideas',
  id: string,
) {
  const userId = await requireUserId();
  return doc(db, 'users', userId, name, id);
}
