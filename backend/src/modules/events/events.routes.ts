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
} from "./events.controller.js";

const eventsRoutes = Router();

// Admin-only event creation
eventsRoutes.post(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  createEventController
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

export default eventsRoutes;