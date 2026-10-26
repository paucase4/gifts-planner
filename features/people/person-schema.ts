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
  likes: z
    .string()
    .trim()
    .max(1000, 'El camp és massa llarg.')
    .nullable()
    .optional(),
  dislikes: z
    .string()
    .trim()
    .max(1000, 'El camp és massa llarg.')
    .nullable()
    .optional(),
  needs: z
    .string()
    .trim()
    .max(1000, 'El camp és massa llarg.')
    .nullable()
    .optional(),
  mentioned: z
    .string()
    .trim()
    .max(1000, 'El camp és massa llarg.')
    .nullable()
    .optional(),
});

export type PersonInput = z.infer<typeof personSchema>;
