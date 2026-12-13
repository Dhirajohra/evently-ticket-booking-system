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
  
  imageUrl: z
    .string()
    .url()
    .max(2048)
    .nullable()
    .optional(),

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
    imageUrl: z
      .string()
      .url()
      .max(2048)
      .nullable()
      .optional(),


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
// SEARCH UPCOMING EVENTS

function parseDateBoundary(
  value: unknown,
  endOfDay: boolean
): unknown {
  if (value === undefined || value === "") {
    return undefined;
  }

  if (typeof value !== "string") {
    return value;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  // Make date-only end dates inclusive.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    if (endOfDay) {
      date.setUTCHours(23, 59, 59, 999);
    } else {
      date.setUTCHours(0, 0, 0, 0);
    }
  }

  return date;
}

const optionalSearchText = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
  z.string().trim().min(1).max(200).optional()
);

const optionalSearchPrice = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.coerce.number().finite().min(0).optional()
);

export const searchEventsSchema = z
  .object({
    name: optionalSearchText,
    venue: optionalSearchText,
    category: optionalSearchText,

    startDate: z.preprocess(
      (value) => parseDateBoundary(value, false),
      z.date().optional()
    ),

    endDate: z.preprocess(
      (value) => parseDateBoundary(value, true),
      z.date().optional()
    ),

    minPrice: optionalSearchPrice,
    maxPrice: optionalSearchPrice,
  })
  .strict()
  .refine(
    (value) =>
      !value.startDate ||
      !value.endDate ||
      value.startDate <= value.endDate,
    {
      message: "Start date cannot be after end date",
      path: ["endDate"],
    }
  )
  .refine(
    (value) =>
      value.minPrice === undefined ||
      value.maxPrice === undefined ||
      value.minPrice <= value.maxPrice,
    {
      message: "Minimum price cannot exceed maximum price",
      path: ["maxPrice"],
    }
  );

export type SearchEventsInput = z.infer<
  typeof searchEventsSchema
>;