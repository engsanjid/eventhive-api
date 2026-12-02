import { z } from 'zod';

const positiveInt = z.union([z.number(), z.string()]).transform((val, ctx) => {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isInteger(num) || num <= 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Must be a positive integer' });
    return z.NEVER;
  }
  return num;
});

export const createBookingSchema = z.object({
  event_id: positiveInt,
  tickets_booked: positiveInt,
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
