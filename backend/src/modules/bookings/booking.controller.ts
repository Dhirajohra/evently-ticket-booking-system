import type { Request, Response } from "express";

import {
  createBookingSchema,
  bookingIdParamsSchema,
} from "./booking.schema.js";

import {
  createBooking,
  getMyBookings,
  cancelBooking,
} from "./booking.service.js";

// CREATE BOOKING
export async function createBookingController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = createBookingSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: validation.error.issues,
    });
    return;
  }

  const userId = req.auth?.userId;

  if (!userId) {
    res.status(401).json({
      error: "AUTHENTICATION_REQUIRED",
    });
    return;
  }

  try {
    const result = await createBooking(validation.data, userId);

    if (result.kind === "not_found") {
      res.status(404).json({
        error: "EVENT_NOT_FOUND",
      });
      return;
    }

    if (result.kind === "not_bookable") {
      res.status(409).json({
        error: "EVENT_NOT_BOOKABLE",
      });
      return;
    }

    if (result.kind === "insufficient_seats") {
      res.status(409).json({
        error: "INSUFFICIENT_SEATS",
      });
      return;
    }

    if (result.kind === "idempotency_conflict") {
      res.status(409).json({
        error: "IDEMPOTENCY_KEY_REUSED",
      });
      return;
    }

    res.status(result.replayed ? 200 : 201).json({
      message: result.replayed
        ? "Existing booking returned"
        : "Booking created successfully",
      booking: result.booking,
    });
  } catch (error) {
    console.error("Booking creation failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }

}
// GET MY BOOKINGS
export async function getMyBookingsController(
  req: Request,
  res: Response
): Promise<void> {
  const userId = req.auth?.userId;

  if (!userId) {
    res.status(401).json({
      error: "AUTHENTICATION_REQUIRED",
    });
    return;
  }

  try {
    const bookings = await getMyBookings(userId);

    res.status(200).json({
      bookings,
    });
  } catch (error) {
    console.error("Fetching booking history failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}
// CANCEL BOOKING
export async function cancelBookingController(
  req: Request,
  res: Response
): Promise<void> {
  const paramsValidation = bookingIdParamsSchema.safeParse(req.params);

  if (!paramsValidation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: paramsValidation.error.issues,
    });
    return;
  }

  const userId = req.auth?.userId;

  if (!userId) {
    res.status(401).json({
      error: "AUTHENTICATION_REQUIRED",
    });
    return;
  }

  try {
    const result = await cancelBooking(
      paramsValidation.data.id,
      userId
    );

    if (result.kind === "not_found") {
      res.status(404).json({
        error: "BOOKING_NOT_FOUND",
      });
      return;
    }

    if (result.kind === "forbidden") {
      res.status(403).json({
        error: "BOOKING_NOT_OWNED",
      });
      return;
    }

    if (result.kind === "already_cancelled") {
      res.status(409).json({
        error: "BOOKING_ALREADY_CANCELLED",
      });
      return;
    }

    if (result.kind === "event_started") {
      res.status(409).json({
        error: "EVENT_ALREADY_STARTED",
      });
      return;
    }

    res.status(200).json({
      message: "Booking cancelled successfully",
      booking: result.booking,
      cancellation: result.cancellation,
    });
  } catch (error) {
    console.error("Booking cancellation failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}