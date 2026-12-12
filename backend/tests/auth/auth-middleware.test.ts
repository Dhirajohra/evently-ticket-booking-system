import { describe, expect, it, beforeAll } from "vitest";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";

import {
  authenticateToken,
  authorizeRoles,
} from "C:/Users/taniy/Documents/event_ticket_booking_system/backend/src/middleware/auth.middleware.ts";

const TEST_SECRET = "test-secret-for-auth-middleware";

beforeAll(() => {
  process.env.JWT_SECRET = TEST_SECRET;
});

const testApp = express();

testApp.get(
  "/protected",
  authenticateToken,
  (req, res) => {
    res.status(200).json({
      userId: req.auth?.userId,
      role: req.auth?.role,
    });
  }
);

testApp.get(
  "/admin",
  authenticateToken,
  authorizeRoles("ADMIN"),
  (_req, res) => {
    res.status(200).json({
      message: "Admin access granted",
    });
  }
);

function createToken(role: "CUSTOMER" | "ADMIN") {
  return jwt.sign(
    { role },
    TEST_SECRET,
    { subject: "test-user-123", expiresIn: "1h" }
  );
}

describe("Authentication Middleware", () => {
  it("should reject requests without a token", async () => {
    const response = await request(testApp).get("/protected");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("TOKEN_REQUIRED");
  });

  it("should reject invalid tokens", async () => {
    const response = await request(testApp)
      .get("/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("INVALID_TOKEN");
  });

  it("should allow requests with a valid customer token", async () => {
    const token = createToken("CUSTOMER");

    const response = await request(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      userId: "test-user-123",
      role: "CUSTOMER",
    });
  });

  it("should reject expired tokens", async () => {
    const token = jwt.sign(
      { role: "CUSTOMER" },
      TEST_SECRET,
      {
        subject: "test-user-123",
        expiresIn: "-1s",
      }
    );

    const response = await request(testApp)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("INVALID_TOKEN");
  });
});

describe("Role-Based Access Control", () => {
  it("should reject customers accessing admin routes", async () => {
    const token = createToken("CUSTOMER");

    const response = await request(testApp)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("FORBIDDEN");
  });

  it("should allow admins to access admin routes", async () => {
    const token = createToken("ADMIN");

    const response = await request(testApp)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Admin access granted");
  });
});