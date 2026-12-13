import { prisma } from "../../config/prisma.js";
import type {
  CreateEventInput,
  UpdateEventInput,
  AddSeatsInput,
  SearchEventsInput
} from "./events.schema.js";


function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

// CREATE EVENT
export async function createEvent(
  input: CreateEventInput,
  adminId: string
) {
  const existingEvent = await prisma.event.findUnique({
    where: {
      eventCode: input.eventCode,
    },
  });

  if (existingEvent) {
    return null;
  }

  try {
    return await prisma.event.create({
      data: {
        eventCode: input.eventCode,
        name: input.name,
        venue: input.venue,
        category: input.category,
        description: input.description,
        imageUrl: input.imageUrl,
        startsAt: input.startsAt,
        ticketPrice: input.ticketPrice,
        totalSeats: input.totalSeats,
        availableSeats: input.totalSeats,
        status: "PUBLISHED",
        createdById: adminId,
        cancellationPolicyId: input.cancellationPolicyId,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return null;
    }

    throw error;
  }
}

// GET UPCOMING EVENTS
export async function getUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,
      startsAt: {
        gt: new Date(),
      },
    },
    orderBy: {
      startsAt: "asc",
    },
  });
}
// UPDATE EVENT
export async function updateEvent(
  eventId: string,
  input: UpdateEventInput
) {
  const existingEvent = await prisma.event.findFirst({
    where: {
      id: eventId,
      deletedAt: null,
    },
  });

  if (!existingEvent) {
    return { kind: "not_found" as const };
  }

  try {
    const event = await prisma.event.update({
      where: {
        id: eventId,
      },
      data: input,
    });

    return {
      kind: "success" as const,
      event,
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { kind: "conflict" as const };
    }

    throw error;
  }
}

// ADD SEATS TO AN EVENT
export async function addSeats(
  eventId: string,
  input: AddSeatsInput
) {
  const existingEvent = await prisma.event.findFirst({
    where: {
      id: eventId,
      deletedAt: null,
    },
  });

  if (!existingEvent) {
    return { kind: "not_found" as const };
  }

  if (existingEvent.status === "CANCELLED") {
    return { kind: "not_available" as const };
  }

  const result = await prisma.event.updateMany({
    where: {
      id: eventId,
      deletedAt: null,
      status: {
        not: "CANCELLED",
      },
    },
    data: {
      totalSeats: {
        increment: input.seats,
      },
      availableSeats: {
        increment: input.seats,
      },
    },
  });

  if (result.count === 0) {
    return { kind: "not_found" as const };
  }

  const event = await prisma.event.findUnique({
    where: {
      id: eventId,
    },
  });

  if (!event) {
    return { kind: "not_found" as const };
  }

  return {
    kind: "success" as const,
    event,
  };
}

// SOFT DELETE EVENT
export async function deleteEvent(eventId: string) {
  const result = await prisma.event.updateMany({
    where: {
      id: eventId,
      deletedAt: null,
    },
    data: {
      deletedAt: new Date(),
    },
  });

  if (result.count === 0) {
    return null;
  }

  return prisma.event.findUnique({
    where: {
      id: eventId,
    },
  });
}
// GET AVAILABLE CANCELLATION POLICIES
export async function getCancellationPolicies() {
  return prisma.cancellationPolicy.findMany({
    select: {
      id: true,
      name: true,
      type: true,
      protectionFeePerTicket: true,
      protectionCutoffHours: true,
      protectionRefundPercentage: true,
      refundConvenienceFee: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}
// SEARCH UPCOMING EVENTS

export async function searchEvents(
  filters: SearchEventsInput
) {
  const {
    name,
    venue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
  } = filters;

  return prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      deletedAt: null,

      startsAt: {
        gt: new Date(),
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      },

      ...(name
        ? {
            name: {
              contains: name,
              mode: "insensitive",
            },
          }
        : {}),

      ...(venue
        ? {
            venue: {
              contains: venue,
              mode: "insensitive",
            },
          }
        : {}),

      ...(category
        ? {
            category: {
              contains: category,
              mode: "insensitive",
            },
          }
        : {}),

      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            ticketPrice: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {}),
    },

    orderBy: {
      startsAt: "asc",
    },
  });
}