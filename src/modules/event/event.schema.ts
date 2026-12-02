import { z } from 'zod';

const isoDateString = z.string().trim().refine(
  (val) => !Number.isNaN(Date.parse(val)),
  { message: 'Must be a valid date-time string' }
);

const nonNegativePrice = z.union([z.number(), z.string()]).transform((val, ctx) => {
  const num = typeof val === 'number' ? val : Number(val);
  if (typeof val === 'string' && val.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Price is required' });
    return z.NEVER;
  }
  if (!Number.isFinite(num) || num < 0) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Price must be 0 or greater' });
    return z.NEVER;
  }
  return Number(num.toFixed(2));
});

const positiveSeats = z.union([z.number(), z.string()]).transform((val, ctx) => {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isInteger(num) || num <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'total_seats must be an integer greater than 0',
    });
    return z.NEVER;
  }
  return num;
});

export const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255),
  description: z.string().trim().min(1, 'Description is required'),
  category: z.string().trim().min(1, 'Category is required').max(100),
  date: isoDateString,
  location: z.string().trim().min(1, 'Location is required').max(255),
  total_seats: positiveSeats,
  price: nonNegativePrice,
});

export const updateEventSchema = z.object({
  title: z.string().trim().min(1, 'Title cannot be empty').max(255).optional(),
  description: z.string().trim().min(1, 'Description cannot be empty').optional(),
  category: z.string().trim().min(1, 'Category cannot be empty').max(100).optional(),
  date: isoDateString.optional(),
  location: z.string().trim().min(1, 'Location cannot be empty').max(255).optional(),
  total_seats: positiveSeats.optional(),
  price: nonNegativePrice.optional(),
}).refine(
  (data) =>
    data.title !== undefined ||
    data.description !== undefined ||
    data.category !== undefined ||
    data.date !== undefined ||
    data.location !== undefined ||
    data.total_seats !== undefined ||
    data.price !== undefined,
  { message: 'At least one updatable field must be provided' }
);

export const listEventsQuerySchema = z.object({ search: z.string().optional() });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
