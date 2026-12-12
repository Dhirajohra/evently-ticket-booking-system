import { z } from "zod";

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/)
    .transform((value) => value.toUpperCase()),

  name: z.string().trim().min(3).max(160),

  venue: z.string().trim().min(2).max(200),

  category: z.string().trim().min(2).max(80),

  description: z.string().max(5000).optional(),

  startsAt: z
    .string()
    .datetime({ offset: true })
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      "Event must be scheduled in the future"
    )
    .transform((value) => new Date(value)),

  ticketPrice: z
    .number()
    .finite()
    .positive()
    .refine(
      (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
      "Ticket price can have at most two decimal places"
    ),

  totalSeats: z.number().int().min(1).max(1000000),

  cancellationPolicyId: z.string().uuid(),
}).strict();

export type CreateEventInput = z.infer<typeof createEventSchema>;
// UPDATE EVENT
export const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(3)
      .max(50)
      .regex(/^[A-Za-z0-9_-]+$/)
      .transform((value) => value.toUpperCase()),

    name: z.string().trim().min(3).max(160),

    venue: z.string().trim().min(2).max(200),

    category: z.string().trim().min(2).max(80),

    description: z.string().max(5000),

    startsAt: z
      .string()
      .datetime({ offset: true })
      .refine(
        (value) => new Date(value).getTime() > Date.now(),
        "Event must be scheduled in the future"
      )
      .transform((value) => new Date(value)),

    ticketPrice: z
      .number()
      .finite()
      .positive()
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
        "Ticket price can have at most two decimal places"
      ),

    cancellationPolicyId: z.string().uuid(),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for an update",
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

// ADD SEATS
export const addSeatsSchema = z
  .object({
    seats: z.number().int().min(1).max(1000000),
  })
  .strict();

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

// EVENT ID PARAMETER
export const eventIdParamsSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();
