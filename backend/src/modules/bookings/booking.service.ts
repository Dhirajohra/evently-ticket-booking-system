import { prisma } from "../../config/prisma.js";
import type { CreateBookingInput } from "./booking.schema.js";

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function isSameRequest(
  booking: { eventId: string; ticketQuantity: number },
  input: CreateBookingInput
): boolean {
  return (
    booking.eventId === input.eventId &&
    booking.ticketQuantity === input.ticketQuantity
  );
}

// CREATE BOOKING
export async function createBooking(
  input: CreateBookingInput,
  userId: string
) {
  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Check whether this request was already processed.
      if (input.idempotencyKey) {
        const existingBooking = await tx.booking.findUnique({
          where: {
            userId_idempotencyKey: {
              userId,
              idempotencyKey: input.idempotencyKey,
            },
          },
        });

        if (existingBooking) {
          if (!isSameRequest(existingBooking, input)) {
            return { kind: "idempotency_conflict" as const };
          }

          return {
            kind: "success" as const,
            booking: existingBooking,
            replayed: true,
          };
        }
      }

      // 2. Atomically reserve seats.
      const now = new Date();

      const reservation = await tx.event.updateMany({
        where: {
          id: input.eventId,
          status: "PUBLISHED",
          deletedAt: null,
          startsAt: {
            gt: now,
          },
          availableSeats: {
            gte: input.ticketQuantity,
          },
        },
        data: {
          availableSeats: {
            decrement: input.ticketQuantity,
          },
        },
      });

      // 3. Determine why reservation failed.
      if (reservation.count === 0) {
        const event = await tx.event.findFirst({
          where: {
            id: input.eventId,
            deletedAt: null,
          },
          select: {
            status: true,
            startsAt: true,
            availableSeats: true,
          },
        });

        if (!event) {
          return { kind: "not_found" as const };
        }

        if (
          event.status !== "PUBLISHED" ||
          event.startsAt <= now
        ) {
          return { kind: "not_bookable" as const };
        }

        return { kind: "insufficient_seats" as const };
      }

      // 4. Fetch event details and its cancellation policy.
      const event = await tx.event.findUnique({
        where: {
          id: input.eventId,
        },
        include: {
          cancellationPolicy: true,
        },
      });

      if (!event) {
        // Throwing rolls back the seat reservation.
        throw new Error("Event disappeared during booking");
      }

      // 5. Calculate and preserve booking-time prices.
      const unitPrice = Number(event.ticketPrice);
      const totalPrice = Number(
        (unitPrice * input.ticketQuantity).toFixed(2)
      );

      // 6. Snapshot the cancellation policy.
      const policySnapshot = {
        id: event.cancellationPolicy.id,
        name: event.cancellationPolicy.name,
        type: event.cancellationPolicy.type,
        protectionFeePerTicket:
          event.cancellationPolicy.protectionFeePerTicket?.toString() ?? null,
        protectionCutoffHours:
          event.cancellationPolicy.protectionCutoffHours,
        protectionRefundPercentage:
          event.cancellationPolicy.protectionRefundPercentage?.toString() ?? null,
        refundConvenienceFee:
          event.cancellationPolicy.refundConvenienceFee,
      };

      // 7. Create the booking record.
      const booking = await tx.booking.create({
        data: {
          userId,
          eventId: event.id,
          ticketQuantity: input.ticketQuantity,

          unitPriceAtBooking: unitPrice,
          totalPrice,
          payableTotal: totalPrice,

          protectionPurchased: false,
          protectionFee: 0,
          convenienceFee: 0,
          discountAmount: 0,

          cancellationPolicyTypeSnapshot:
            event.cancellationPolicy.type,

          cancellationPolicySnapshot: policySnapshot,

          idempotencyKey: input.idempotencyKey,
          status: "CONFIRMED",
        },
      });

      return {
        kind: "success" as const,
        booking,
        replayed: false,
      };
    });
  } catch (error) {
    // Handle simultaneous requests using the same idempotency key.
    if (isUniqueConstraintError(error) && input.idempotencyKey) {
      const existingBooking = await prisma.booking.findUnique({
        where: {
          userId_idempotencyKey: {
            userId,
            idempotencyKey: input.idempotencyKey,
          },
        },
      });

      if (existingBooking) {
        if (!isSameRequest(existingBooking, input)) {
          return { kind: "idempotency_conflict" as const };
        }

        return {
          kind: "success" as const,
          booking: existingBooking,
          replayed: true,
        };
      }
    }

    throw error;
  }
}
// GET AUTHENTICATED USER'S BOOKING HISTORY
export async function getMyBookings(userId: string) {
  return prisma.booking.findMany({
    where: {
      userId,
    },
    include: {
      event: true,
      cancellation: true,
    },
    orderBy: {
      bookedAt: "desc",
    },
  });
}
// CANCEL BOOKING
export async function cancelBooking(
  bookingId: string,
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Find booking and its event
    const booking = await tx.booking.findUnique({
      where: {
        id: bookingId,
      },
      include: {
        event: {
          include: {
            cancellationPolicy: {
              include: {
                rules: {
                  orderBy: {
                    minHoursBefore: "desc",
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!booking) {
      return { kind: "not_found" as const };
    }

    // 2. Verify booking ownership
    if (booking.userId !== userId) {
      return { kind: "forbidden" as const };
    }

    // 3. Prevent duplicate cancellation
    if (booking.status === "CANCELLED") {
      return { kind: "already_cancelled" as const };
    }

    // 4. Check event start time
    const now = new Date();

    if (booking.event.startsAt <= now) {
      return { kind: "event_started" as const };
    }

    // 5. Calculate remaining hours before event
    const hoursBefore =
      (booking.event.startsAt.getTime() - now.getTime()) /
      (1000 * 60 * 60);

    const totalPrice = Number(booking.totalPrice);
    const payableTotal = Number(booking.payableTotal);

    let refundAmount = 0;
    let cancellationFee = payableTotal;
    let appliedRuleId: string | null = null;
    let appliedRuleSnapshot: object | null = null;

    const policyType = booking.cancellationPolicyTypeSnapshot;

    // 6. Apply cancellation policy
    if (policyType === "FLEXIBLE") {
      const matchingRule =
        booking.event.cancellationPolicy.rules.find(
          (rule) =>
            hoursBefore >= rule.minHoursBefore &&
            (
              rule.maxHoursBefore === null ||
              hoursBefore <= rule.maxHoursBefore
            )
        );

      if (matchingRule) {
        const refundPercentage = Number(
          matchingRule.refundPercentage
        );

        const minimumFee = Number(
          matchingRule.minimumFee
        );

        cancellationFee = Math.min(
          totalPrice,
          Math.max(
            totalPrice * (1 - refundPercentage / 100),
            minimumFee
          )
        );

        refundAmount = Math.max(
          0,
          totalPrice - cancellationFee
        );

        if (booking.event.cancellationPolicy.refundConvenienceFee) {
          refundAmount += Number(booking.convenienceFee);
        }

        appliedRuleId = matchingRule.id;

        appliedRuleSnapshot = {
          minHoursBefore: matchingRule.minHoursBefore,
          maxHoursBefore: matchingRule.maxHoursBefore,
          refundPercentage,
          minimumFee,
        };
      }
    }

    if (policyType === "PROTECTION_ADDON") {
      const policy = booking.cancellationPolicySnapshot as
        Record<string, unknown> | null;

      const cutoffHours = Number(
        policy?.protectionCutoffHours ?? 0
      );

      const protectionPercentage = Number(
        policy?.protectionRefundPercentage ?? 0
      );

      if (
        booking.protectionPurchased &&
        hoursBefore >= cutoffHours
      ) {
        refundAmount =
          totalPrice * protectionPercentage / 100;

        cancellationFee = Math.max(
          0,
          payableTotal - refundAmount
        );
      }
    }

    // Round financial amounts to two decimal places.
    refundAmount = Math.min(
      payableTotal,
      Number(refundAmount.toFixed(2))
    );

    cancellationFee = Number(
      (payableTotal - refundAmount).toFixed(2)
    );

    // 7. Atomically mark the booking as cancelled.
    const updated = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "CONFIRMED",
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (updated.count === 0) {
      return { kind: "already_cancelled" as const };
    }

    // 8. Restore seats exactly once.
    await tx.event.update({
      where: {
        id: booking.eventId,
      },
      data: {
        availableSeats: {
          increment: booking.ticketQuantity,
        },
      },
    });

    // 9. Create cancellation record.
    await tx.cancellation.create({
      data: {
        bookingId,
        cancellationType: "CUSTOMER_CANCELLED",
        cancellationFee,
        refundAmount,
        policyTypeSnapshot: booking.cancellationPolicyTypeSnapshot,
        policySnapshot: booking.cancellationPolicySnapshot ?? undefined,
        appliedRuleId,
        appliedRuleSnapshot:
          appliedRuleSnapshot ?? undefined,
      },
    });

    // 10. Return updated booking.
    const cancelledBooking = await tx.booking.findUnique({
      where: {
        id: bookingId,
      },
    });

    return {
      kind: "success" as const,
      booking: cancelledBooking,
      cancellation: {
        cancellationFee,
        refundAmount,
      },
    };
  });
}