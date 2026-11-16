import {
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import {
  requireUserId,
  userCollection,
  userDocument,
} from '@/lib/authenticated-user';
import { db } from '@/lib/firebase';
import type { GiftIdeaRow, OccasionRow } from '@/types/database';
import { getPerson, listPeople } from '@/features/people/people-service';

import {
  expandOccasionRange,
  toDateKey,
  type OccasionOccurrence,
} from './date-utils';
import type { OccasionInput } from './occasion-schema';

export async function listPersonOccasions(
  personId: string,
): Promise<OccasionRow[]> {
  const ownerId = await requireUserId();
  const occasions = await userCollection<OccasionRow>('occasions');
  const snapshot = await getDocs(
    query(
      occasions,
      where('owner_id', '==', ownerId),
      where('person_id', '==', personId),
      orderBy('title'),
    ),
  );
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

export async function createOccasion(
  personId: string,
  input: OccasionInput,
): Promise<OccasionRow> {
  await getPerson(personId);
  const ownerId = await requireUserId();
  const occasions = await userCollection<OccasionRow>('occasions');
  const now = new Date().toISOString();
  const row = {
    owner_id: ownerId,
    person_id: personId,
    title: input.title,
    recurrence: input.recurrence,
    event_date: input.recurrence === 'once' ? input.event_date || null : null,
    month: input.recurrence === 'yearly' ? input.month || null : null,
    day: input.recurrence === 'yearly' ? input.day || null : null,
    notes: input.notes || null,
    created_at: now,
    updated_at: now,
  };
  const reference = doc(occasions);
  await setDoc(reference, row);
  return { ...row, id: reference.id };
}

export async function createOccasionsForPeople(
  personIds: string[],
  input: OccasionInput,
): Promise<OccasionRow[]> {
  const uniquePersonIds = [...new Set(personIds)];
  if (uniquePersonIds.length === 0) {
    throw new Error('Tria almenys una persona.');
  }

  await Promise.all(uniquePersonIds.map((personId) => getPerson(personId)));
  const ownerId = await requireUserId();
  const occasions = await userCollection<OccasionRow>('occasions');
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  const rows = uniquePersonIds.map((personId) => {
    const row = {
      owner_id: ownerId,
      person_id: personId,
      title: input.title,
      recurrence: input.recurrence,
      event_date: input.recurrence === 'once' ? input.event_date || null : null,
      month: input.recurrence === 'yearly' ? input.month || null : null,
      day: input.recurrence === 'yearly' ? input.day || null : null,
      notes: input.notes || null,
      created_at: now,
      updated_at: now,
    };
    const reference = doc(occasions);
    batch.set(reference, row);
    return { ...row, id: reference.id };
  });

  await batch.commit();
  return rows;
}

export async function updateOccasion(
  occasionId: string,
  input: OccasionInput,
): Promise<OccasionRow> {
  const reference = await userDocument('occasions', occasionId);
  const current = await getDoc(reference);
  if (!current.exists()) throw new Error('No s’ha trobat aquesta ocasió.');
  await getPerson(current.data().person_id);
  await updateDoc(reference, {
    title: input.title,
    recurrence: input.recurrence,
    event_date: input.recurrence === 'once' ? input.event_date || null : null,
    month: input.recurrence === 'yearly' ? input.month || null : null,
    day: input.recurrence === 'yearly' ? input.day || null : null,
    notes: input.notes || null,
    updated_at: new Date().toISOString(),
  });
  const updated = await getDoc(reference);
  return { ...updated.data(), id: updated.id } as OccasionRow;
}

export async function deleteOccasion(occasionId: string): Promise<void> {
  const ownerId = await requireUserId();
  const gifts = await getDocs(
    query(
      await userCollection<GiftIdeaRow>('gift_ideas'),
      where('owner_id', '==', ownerId),
      where('occasion_id', '==', occasionId),
    ),
  );
  for (let offset = 0; offset < gifts.docs.length; offset += 450) {
    const batch = writeBatch(db);
    gifts.docs.slice(offset, offset + 450).forEach((gift) =>
      batch.update(gift.ref, {
        occasion_id: null,
        updated_at: new Date().toISOString(),
      }),
    );
    await batch.commit();
  }
  await deleteDoc(await userDocument('occasions', occasionId));
}

export async function listOccurrencesInRange(
  start: Date,
  end: Date,
): Promise<OccasionOccurrence[]> {
  const ownerId = await requireUserId();
  const occasions = await userCollection<OccasionRow>('occasions');
  const [yearlyResult, onceResult, people] = await Promise.all([
    getDocs(
      query(
        occasions,
        where('owner_id', '==', ownerId),
        where('recurrence', '==', 'yearly'),
      ),
    ),
    getDocs(
      query(
        occasions,
        where('owner_id', '==', ownerId),
        where('recurrence', '==', 'once'),
        where('event_date', '>=', toDateKey(start)),
        where('event_date', '<=', toDateKey(end)),
      ),
    ),
    listPeople(),
  ]);

  const rows = [...yearlyResult.docs, ...onceResult.docs].map((item) => ({
    ...item.data(),
    id: item.id,
  }));
  const peopleById = new Map(people.map((person) => [person.id, person.name]));
  return expandOccasionRange(rows, peopleById, start, end);
}
