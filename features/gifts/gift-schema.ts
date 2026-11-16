import { z } from 'zod';

export const giftIdeaSchema = z.object({
  title: z.string().trim().min(1, 'Escriu la idea de regal.').max(120),
  category: z
    .enum([
      'product',
      'travel',
      'experience',
      'meal',
      'service',
      'handmade',
      'time',
      'other',
    ])
    .nullable()
    .optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  product_url: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || z.string().url().safeParse(value).success,
      'Escriu un enllaç vàlid.',
    )
    .refine(
      (value) => value === '' || /^https?:\/\//i.test(value),
      'L’enllaç ha de començar amb http o https.',
    )
    .nullable()
    .optional(),
  estimated_price: z.number().finite().nonnegative().nullable().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable()
    .optional(),
  priority: z.enum(['low', 'normal', 'high']),
  status: z.enum([
    'idea',
    'planned',
    'purchased',
    'booked',
    'prepared',
    'given',
    'completed',
    'discarded',
  ]),
});

export type GiftIdeaInput = z.infer<typeof giftIdeaSchema>;
