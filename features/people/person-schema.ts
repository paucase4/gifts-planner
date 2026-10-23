import { z } from 'zod';

export const personSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escriu el nom.')
    .max(80, 'El nom és massa llarg.'),
  notes: z
    .string()
    .trim()
    .max(1000, 'La nota és massa llarga.')
    .nullable()
    .optional(),
});

export type PersonInput = z.infer<typeof personSchema>;
