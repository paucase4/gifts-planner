import {
  doc,
  deleteDoc,
  type DocumentReference,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  orderBy,
  writeBatch,
} from 'firebase/firestore';

import {
  requireUserId,
  userCollection,
  userDocument,
} from '@/lib/authenticated-user';
import { db } from '@/lib/firebase';
import type { GiftIdeaRow, OccasionRow, PersonRow } from '@/types/database';

import type { PersonInput } from './person-schema';

function normalizePerson(data: Omit<PersonRow, 'id'>, id: string): PersonRow {
  return {
    ...data,
    id,
    notes: data.notes ?? null,
    likes: data.likes ?? null,
    dislikes: data.dislikes ?? null,
    needs: data.needs ?? null,
    mentioned: data.mentioned ?? null,
  };
}

export async function listPeople(): Promise<PersonRow[]> {
  const ownerId = await requireUserId();
  const people = await userCollection<PersonRow>('people');
  const snapshot = await getDocs(
    query(people, where('owner_id', '==', ownerId), orderBy('name')),
  );
  return snapshot.docs.map((item) => normalizePerson(item.data(), item.id));
}

export async function getPerson(personId: string): Promise<PersonRow> {
  const reference = await userDocument('people', personId);
  const snapshot = await getDoc(reference);
  if (!snapshot.exists()) throw new Error('No s’ha trobat aquesta persona.');
  return normalizePerson(snapshot.data() as Omit<PersonRow, 'id'>, snapshot.id);
}

export async function createPerson(input: PersonInput): Promise<PersonRow> {
  const ownerId = await requireUserId();
  const people = await userCollection<PersonRow>('people');
  const now = new Date().toISOString();
  const row = {
    owner_id: ownerId,
    name: input.name,
    notes: input.notes || null,
    likes: input.likes || null,
    dislikes: input.dislikes || null,
    needs: input.needs || null,
    mentioned: input.mentioned || null,
    created_at: now,
    updated_at: now,
  };
  const reference = doc(people);
  await setDoc(reference, row);
  return { ...row, id: reference.id };
}

export async function updatePerson(
  personId: string,
  input: PersonInput,
): Promise<PersonRow> {
  const reference = await userDocument('people', personId);
  await getPerson(personId);
  await updateDoc(reference, {
    name: input.name,
    notes: input.notes || null,
    likes: input.likes || null,
    dislikes: input.dislikes || null,
    needs: input.needs || null,
    mentioned: input.mentioned || null,
    updated_at: new Date().toISOString(),
  });
  return getPerson(personId);
}

export async function deletePerson(personId: string): Promise<void> {
  const ownerId = await requireUserId();
  const [occasions, gifts] = await Promise.all([
    getDocs(
      query(
        await userCollection<OccasionRow>('occasions'),
        where('owner_id', '==', ownerId),
        where('person_id', '==', personId),
      ),
    ),
    getDocs(
      query(
        await userCollection<GiftIdeaRow>('gift_ideas'),
        where('owner_id', '==', ownerId),
        where('person_id', '==', personId),
      ),
    ),
  ]);
  const docs: DocumentReference[] = [
    ...occasions.docs.map((item) => item.ref as DocumentReference),
    ...gifts.docs.map((item) => item.ref as DocumentReference),
  ];

  for (let offset = 0; offset < docs.length; offset += 450) {
    const batch = writeBatch(db);
    docs
      .slice(offset, offset + 450)
      .forEach((reference) => batch.delete(reference));
    await batch.commit();
  }
  await deleteDoc(await userDocument('people', personId));
}
