import assert from 'node:assert/strict';
import test from 'node:test';

import { expandOccasionRange } from '../features/occasions/date-utils.ts';
import { occasionSchema } from '../features/occasions/occasion-schema.ts';
import { giftIdeaSchema } from '../features/gifts/gift-schema.ts';
import { personSchema } from '../features/people/person-schema.ts';

function yearlyOccasion(month, day) {
  return {
    id: 'occasion-1',
    owner_id: 'owner-1',
    person_id: 'person-1',
    title: 'Aniversari',
    recurrence: 'yearly',
    event_date: null,
    month,
    day,
    notes: null,
    created_at: '',
    updated_at: '',
  };
}

test('29 de febrer es mou al 28 en anys no bixestos', () => {
  const events = expandOccasionRange(
    [yearlyOccasion(2, 29)],
    new Map([['person-1', 'Laia']]),
    new Date(2025, 0, 1),
    new Date(2028, 11, 31),
  );

  assert.deepEqual(
    events.map((event) => event.dateKey),
    ['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29'],
  );
});

test('les recurrències anuals inclouen correctament el canvi d’any i els límits', () => {
  const events = expandOccasionRange(
    [yearlyOccasion(1, 1), yearlyOccasion(12, 31)],
    new Map([['person-1', 'Laia']]),
    new Date(2026, 11, 31),
    new Date(2027, 0, 1),
  );

  assert.deepEqual(
    events.map((event) => event.dateKey),
    ['2026-12-31', '2027-01-01'],
  );
});

test('els camps opcionals de regal no impedeixen desar una idea', () => {
  assert.equal(
    giftIdeaSchema.safeParse({
      title: 'Llibre',
      priority: 'normal',
      status: 'idea',
    }).success,
    true,
  );
});

test('les idees admeten categories no físiques i estats de preparació', () => {
  assert.equal(
    giftIdeaSchema.safeParse({
      title: 'Cap de setmana junts',
      category: 'travel',
      status: 'planned',
      priority: 'normal',
    }).success,
    true,
  );
  assert.equal(
    giftIdeaSchema.safeParse({
      title: 'Cuinar plegats',
      category: 'time',
      status: 'completed',
      priority: 'low',
    }).success,
    true,
  );
});

test('les preferències personals són opcionals i es validen', () => {
  assert.equal(personSchema.safeParse({ name: 'Laia' }).success, true);
  assert.equal(
    personSchema.safeParse({ name: 'Laia', likes: 'Música i muntanya' })
      .success,
    true,
  );
  assert.equal(
    personSchema.safeParse({ name: 'Laia', dislikes: 'x'.repeat(1001) })
      .success,
    false,
  );
});

test('els enllaços de regal només accepten http o https', () => {
  const idea = { title: 'Cafetera', priority: 'normal', status: 'idea' };
  assert.equal(
    giftIdeaSchema.safeParse({ ...idea, product_url: 'https://example.com' })
      .success,
    true,
  );
  assert.equal(
    giftIdeaSchema.safeParse({ ...idea, product_url: 'javascript:alert(1)' })
      .success,
    false,
  );
});

test('les dates puntuals i les recurrències anuals rebutgen dates inexistents', () => {
  assert.equal(
    occasionSchema.safeParse({
      title: 'Celebració',
      recurrence: 'once',
      event_date: '2026-02-30',
    }).success,
    false,
  );
  assert.equal(
    occasionSchema.safeParse({
      title: 'Celebració',
      recurrence: 'yearly',
      month: 4,
      day: 31,
    }).success,
    false,
  );
  assert.equal(
    occasionSchema.safeParse({
      title: 'Aniversari',
      recurrence: 'yearly',
      month: 2,
      day: 29,
    }).success,
    true,
  );
});
