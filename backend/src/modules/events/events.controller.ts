import type { Request, Response } from "express";


import {
  createEventSchema,
  updateEventSchema,
  addSeatsSchema,
  eventIdParamsSchema,
  searchEventsSchema,
} from "./events.schema.js";

import {
  createEvent,
  getUpcomingEvents,
  getCancellationPolicies,
  updateEvent,
  addSeats,
  deleteEvent,
  searchEvents,
} from "./events.service.js";

// CREATE EVENT
export async function createEventController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = createEventSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: validation.error.issues,
    });

    return;
  }

  const adminId = req.auth?.userId;

  if (!adminId) {
    res.status(401).json({
      error: "AUTHENTICATION_REQUIRED",
    });

    return;
  }

  try {
    const event = await createEvent(validation.data, adminId);

    if (!event) {
      res.status(409).json({
        error: "EVENT_CODE_ALREADY_EXISTS",
      });

      return;
    }

    res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    console.error("Event creation failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}

// GET UPCOMING EVENTS
export async function getUpcomingEventsController(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const events = await getUpcomingEvents();

    res.status(200).json({
      events,
    });
  } catch (error) {
    console.error("Fetching events failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}
// UPDATE EVENT
export async function updateEventController(
  req: Request,
  res: Response
): Promise<void> {
  const paramsValidation = eventIdParamsSchema.safeParse(req.params);
  const bodyValidation = updateEventSchema.safeParse(req.body);

  if (!paramsValidation.success || !bodyValidation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: [
        ...(paramsValidation.success ? [] : paramsValidation.error.issues),
        ...(bodyValidation.success ? [] : bodyValidation.error.issues),
      ],
    });
    return;
  }

  try {
    const result = await updateEvent(
      paramsValidation.data.id,
      bodyValidation.data
    );

    if (result.kind === "not_found") {
      res.status(404).json({ error: "EVENT_NOT_FOUND" });
      return;
    }

    if (result.kind === "conflict") {
      res.status(409).json({ error: "EVENT_CODE_ALREADY_EXISTS" });
      return;
    }

    res.status(200).json({
      message: "Event updated successfully",
      event: result.event,
    });
  } catch (error) {
    console.error("Event update failed:", error);
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
  }
}

// ADD SEATS
export async function addSeatsController(
  req: Request,
  res: Response
): Promise<void> {
  const paramsValidation = eventIdParamsSchema.safeParse(req.params);
  const bodyValidation = addSeatsSchema.safeParse(req.body);

  if (!paramsValidation.success || !bodyValidation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: [
        ...(paramsValidation.success ? [] : paramsValidation.error.issues),
        ...(bodyValidation.success ? [] : bodyValidation.error.issues),
      ],
    });
    return;
  }

  try {
    const result = await addSeats(
      paramsValidation.data.id,
      bodyValidation.data
    );

    if (result.kind === "not_found") {
      res.status(404).json({ error: "EVENT_NOT_FOUND" });
      return;
    }

    if (result.kind === "not_available") {
      res.status(409).json({ error: "EVENT_CANCELLED" });
      return;
    }

    res.status(200).json({
      message: "Seats added successfully",
      event: result.event,
    });
  } catch (error) {
    console.error("Adding seats failed:", error);
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
  }
}

// SOFT DELETE EVENT
export async function deleteEventController(
  req: Request,
  res: Response
): Promise<void> {
  const paramsValidation = eventIdParamsSchema.safeParse(req.params);

  if (!paramsValidation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: paramsValidation.error.issues,
    });
    return;
  }

  try {
    const event = await deleteEvent(paramsValidation.data.id);

    if (!event) {
      res.status(404).json({ error: "EVENT_NOT_FOUND" });
      return;
    }

    res.status(200).json({
      message: "Event deleted successfully",
      event,
    });
  } catch (error) {
    console.error("Event deletion failed:", error);
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR" });
  }
}
// GET CANCELLATION POLICIES
export async function getCancellationPoliciesController(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const policies = await getCancellationPolicies();

    res.status(200).json({
      policies,
    });
  } catch (error) {
    console.error("Fetching cancellation policies failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}
// SEARCH EVENTS
export async function searchEventsController(
  req: Request,
  res: Response
): Promise<void> {
  const validation = searchEventsSchema.safeParse(req.query);

  if (!validation.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      details: validation.error.issues,
    });
    return;
  }

  try {
    const events = await searchEvents(validation.data);

    res.status(200).json({
      events,
      count: events.length,
    });
  } catch (error) {
    console.error("Event search failed:", error);

    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
    });
  }
}