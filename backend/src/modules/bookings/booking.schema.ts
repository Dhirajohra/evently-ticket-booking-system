import { z } from "zod";

export const createBookingSchema = z
  .object({
    eventId: z.string().uuid(),

    ticketQuantity: z.number().int().min(1).max(1000000),

    idempotencyKey: z.string().trim().min(1).max(100).optional(),
  })
  .strict();
export const bookingIdParamsSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
