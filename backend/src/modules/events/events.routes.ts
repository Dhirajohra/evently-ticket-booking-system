import { Router } from "express";

import {
  authenticateToken,
  authorizeRoles,
} from "../../middleware/auth.middleware.js";

import {
  createEventController,
  getUpcomingEventsController,
  updateEventController,
  addSeatsController,
  deleteEventController,
  getCancellationPoliciesController,
  searchEventsController,
} from "./events.controller.js";

const eventsRoutes = Router();

// Admin-only event creation
eventsRoutes.post(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  createEventController
);
// Authenticated event search
eventsRoutes.get(
  "/search",
  authenticateToken,
  searchEventsController
);

// Authenticated event listing
eventsRoutes.get(
  "/",
  authenticateToken,
  getUpcomingEventsController
);

// Admin-only event update
eventsRoutes.put(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN"),
  updateEventController
);

// Admin-only seat addition
eventsRoutes.post(
  "/:id/add-seats",
  authenticateToken,
  authorizeRoles("ADMIN"),
  addSeatsController
);

// Admin-only event deletion (soft delete)
eventsRoutes.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN"),
  deleteEventController
);
// Admin-only cancellation policy listing
eventsRoutes.get(
  "/cancellation-policies",
  authenticateToken,
  authorizeRoles("ADMIN"),
  getCancellationPoliciesController
);

export default eventsRoutes;