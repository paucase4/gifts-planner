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
} from 'firebase/firestore';

import {
  requireUserId,
  userCollection,
  userDocument,
} from '@/lib/authenticated-user';
import { getPerson } from '@/features/people/people-service';
import type { GiftIdeaRow, GiftStatus } from '@/types/database';

import type { GiftIdeaInput } from './gift-schema';

function normalizeGift(data: Omit<GiftIdeaRow, 'id'>, id: string): GiftIdeaRow {
  return {
    ...data,
    id,
    category: data.category ?? null,
    occasion_id: data.occasion_id ?? null,
  };
}

async function validateRelations(
  personId: string,
  occasionId?: string,
): Promise<void> {
  await getPerson(personId);
  if (!occasionId) return;

  const occasion = await getDoc(await userDocument('occasions', occasionId));
  if (!occasion.exists() || occasion.data().person_id !== personId) {
    throw new Error('L’ocasió no pertany a aquesta persona.');
  }
}

export async function listPersonGiftIdeas(
  personId: string,
): Promise<GiftIdeaRow[]> {
  const ownerId = await requireUserId();
  const gifts = await userCollection<GiftIdeaRow>('gift_ideas');
  const snapshot = await getDocs(
    query(
      gifts,
      where('owner_id', '==', ownerId),
      where('person_id', '==', personId),
      orderBy('created_at', 'desc'),
    ),
  );
  return snapshot.docs.map((item) => normalizeGift(item.data(), item.id));
}

export async function createGiftIdea(
  personId: string,
  input: GiftIdeaInput,
  occasionId?: string,
): Promise<GiftIdeaRow> {
  const ownerId = await requireUserId();
  await validateRelations(personId, occasionId);
  const gifts = await userCollection<GiftIdeaRow>('gift_ideas');
  const now = new Date().toISOString();
  const row = {
    owner_id: ownerId,
    person_id: personId,
    occasion_id: occasionId || null,
    title: input.title,
    category: input.category || null,
    notes: input.notes || null,
    product_url: input.product_url || null,
    estimated_price: input.estimated_price ?? null,
    currency: input.estimated_price == null ? null : input.currency || 'EUR',
    priority: input.priority,
    status: input.status,
    created_at: now,
    updated_at: now,
  };
  const reference = doc(gifts);
  await setDoc(reference, row);
  return { ...row, id: reference.id };
}

export async function updateGiftStatus(
  giftIdeaId: string,
  status: GiftStatus,
): Promise<GiftIdeaRow> {
  const reference = await userDocument('gift_ideas', giftIdeaId);
  const existing = await getDoc(reference);
  if (!existing.exists()) throw new Error('No s’ha trobat aquesta idea.');
  if (existing.data().owner_id !== (await requireUserId())) {
    throw new Error('No tens accés a aquesta idea.');
  }
  await updateDoc(reference, { status, updated_at: new Date().toISOString() });
  const updated = await getDoc(reference);
  return normalizeGift(updated.data() as Omit<GiftIdeaRow, 'id'>, updated.id);
}

export async function updateGiftIdea(
  giftIdeaId: string,
  input: GiftIdeaInput,
  occasionId?: string,
): Promise<GiftIdeaRow> {
  const reference = await userDocument('gift_ideas', giftIdeaId);
  const existing = await getDoc(reference);
  if (!existing.exists()) throw new Error('No s’ha trobat aquesta idea.');
  if (existing.data().owner_id !== (await requireUserId())) {
    throw new Error('No tens accés a aquesta idea.');
  }
  await validateRelations(existing.data().person_id, occasionId);
  await updateDoc(reference, {
    occasion_id: occasionId || null,
    title: input.title,
    category: input.category || null,
    notes: input.notes || null,
    product_url: input.product_url || null,
    estimated_price: input.estimated_price ?? null,
    currency: input.estimated_price == null ? null : input.currency || 'EUR',
    priority: input.priority,
    status: input.status,
    updated_at: new Date().toISOString(),
  });
  const updated = await getDoc(reference);
  return normalizeGift(updated.data() as Omit<GiftIdeaRow, 'id'>, updated.id);
}

export async function deleteGiftIdea(giftIdeaId: string): Promise<void> {
  const reference = await userDocument('gift_ideas', giftIdeaId);
  const existing = await getDoc(reference);
  if (!existing.exists()) throw new Error('No s’ha trobat aquesta idea.');
  if (existing.data().owner_id !== (await requireUserId())) {
    throw new Error('No tens accés a aquesta idea.');
  }
  await deleteDoc(reference);
}
