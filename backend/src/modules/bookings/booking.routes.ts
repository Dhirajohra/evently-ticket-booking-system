import { Router } from "express";

import { authenticateToken } from "../../middleware/auth.middleware.js";

import {
  createBookingController,
  getMyBookingsController,
  cancelBookingController,
} from "./booking.controller.js";

const bookingRoutes = Router();

// View authenticated customer's booking history
bookingRoutes.get(
  "/my-bookings",
  authenticateToken,
  getMyBookingsController
);

// Cancel an existing booking
bookingRoutes.post(
  "/:id/cancel",
  authenticateToken,
  cancelBookingController
);

// Create a booking
bookingRoutes.post(
  "/",
  authenticateToken,
  createBookingController
);

export default bookingRoutes;