import type { OccasionRow } from '@/types/database';

export type OccasionOccurrence = {
  occurrenceId: string;
  occasionId: string;
  personId: string;
  personName: string;
  title: string;
  date: Date;
  dateKey: string;
  recurrence: OccasionRow['recurrence'];
};

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function fromDateKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + days);
  return result;
}

export function daysBetween(start: Date, end: Date): number {
  const startUtc = Date.UTC(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endUtc - startUtc) / 86_400_000);
}

function annualDateInYear(month: number, day: number, year: number): Date {
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const safeDay = month === 2 && day === 29 && !isLeapYear ? 28 : day;
  return new Date(year, month - 1, safeDay);
}

export function expandOccasionRange(
  occasions: OccasionRow[],
  peopleById: Map<string, string>,
  rangeStart: Date,
  rangeEnd: Date,
): OccasionOccurrence[] {
  const start = new Date(
    rangeStart.getFullYear(),
    rangeStart.getMonth(),
    rangeStart.getDate(),
  );
  const end = new Date(
    rangeEnd.getFullYear(),
    rangeEnd.getMonth(),
    rangeEnd.getDate(),
  );
  const occurrences: OccasionOccurrence[] = [];

  for (const occasion of occasions) {
    const personName = peopleById.get(occasion.person_id);
    if (!personName) continue;

    if (occasion.recurrence === 'once' && occasion.event_date) {
      const date = fromDateKey(occasion.event_date);
      if (date >= start && date <= end) {
        const dateKey = toDateKey(date);
        occurrences.push({
          occurrenceId: `${occasion.id}:${dateKey}`,
          occasionId: occasion.id,
          personId: occasion.person_id,
          personName,
          title: occasion.title,
          date,
          dateKey,
          recurrence: occasion.recurrence,
        });
      }
      continue;
    }

    if (occasion.recurrence !== 'yearly' || !occasion.month || !occasion.day)
      continue;
    for (let year = start.getFullYear(); year <= end.getFullYear(); year += 1) {
      const date = annualDateInYear(occasion.month, occasion.day, year);
      if (date < start || date > end) continue;
      const dateKey = toDateKey(date);
      occurrences.push({
        occurrenceId: `${occasion.id}:${dateKey}`,
        occasionId: occasion.id,
        personId: occasion.person_id,
        personName,
        title: occasion.title,
        date,
        dateKey,
        recurrence: occasion.recurrence,
      });
    }
  }

  return occurrences.sort(
    (left, right) => left.date.getTime() - right.date.getTime(),
  );
}
