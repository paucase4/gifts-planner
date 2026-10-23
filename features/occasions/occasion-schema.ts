import { z } from 'zod';

export const occasionSchema = z
  .object({
    title: z.string().trim().min(1, 'Escriu el nom de l’ocasió.').max(100),
    recurrence: z.enum(['yearly', 'once']),
    event_date: z.string().nullable().optional(),
    month: z.number().int().min(1).max(12).nullable().optional(),
    day: z.number().int().min(1).max(31).nullable().optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .superRefine((occasion, context) => {
    if (occasion.recurrence === 'once' && !occasion.event_date) {
      context.addIssue({
        code: 'custom',
        path: ['event_date'],
        message: 'Tria una data.',
      });
    } else if (occasion.recurrence === 'once' && occasion.event_date) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(occasion.event_date);
      const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : null;
      if (
        !date ||
        !match ||
        date.getFullYear() !== Number(match[1]) ||
        date.getMonth() !== Number(match[2]) - 1 ||
        date.getDate() !== Number(match[3])
      ) {
        context.addIssue({
          code: 'custom',
          path: ['event_date'],
          message: 'La data no és vàlida.',
        });
      }
    }

    if (
      occasion.recurrence === 'yearly' &&
      (occasion.month == null || occasion.day == null)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['month'],
        message: 'Tria el dia i el mes.',
      });
    } else if (
      occasion.recurrence === 'yearly' &&
      occasion.month != null &&
      occasion.day != null
    ) {
      const maxDay = [4, 6, 9, 11].includes(occasion.month)
        ? 30
        : occasion.month === 2
          ? 29
          : 31;
      if (occasion.day > maxDay) {
        context.addIssue({
          code: 'custom',
          path: ['day'],
          message: 'El dia no existeix en aquest mes.',
        });
      }
    }
  });

export type OccasionInput = z.infer<typeof occasionSchema>;
