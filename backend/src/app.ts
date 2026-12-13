import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./modules/auth/auth.routes.js";
import { prisma } from "./config/prisma.js";
import eventsRoutes from "./modules/events/events.routes.js";
import bookingRoutes from "./modules/bookings/booking.routes.js";

export const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",
  })
);

app.use(express.json());

// Basic health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "event-ticket-booking-api",
  });
});

// Database readiness check
app.get("/api/health/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch {
    res.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }
});
app.use("/api/auth", authRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/bookings", bookingRoutes);
export default app;