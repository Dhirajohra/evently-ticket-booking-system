import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";

import { app } from "../../src/app.js";
import { prisma } from "../../src/config/prisma.js";

describe("POST /api/auth/register", () => {
  it("should register a new customer successfully", async () => {
    const password = "SecurePass123!";
    const email = `customer-${randomUUID()}@example.com`;

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test Customer",
        email,
        password,
      });

    expect(response.status).toBe(201);

    expect(response.body.user).toMatchObject({
      name: "Test Customer",
      email,
      role: "CUSTOMER",
    });

    expect(response.body.user.passwordHash).toBeUndefined();

    const savedUser = await prisma.user.findUnique({
      where: { email },
    });

    expect(savedUser).not.toBeNull();
    expect(savedUser!.passwordHash).not.toBe(password);

    const passwordMatches = await bcrypt.compare(
      password,
      savedUser!.passwordHash
    );

    expect(passwordMatches).toBe(true);
  });

  it("should reject duplicate email addresses", async () => {
    const email = `duplicate-${randomUUID()}@example.com`;

    const payload = {
      name: "Test Customer",
      email,
      password: "SecurePass123!",
    };

    const firstResponse = await request(app)
      .post("/api/auth/register")
      .send(payload);

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post("/api/auth/register")
      .send(payload);

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test Customer",
        email: "invalid-email",
        password: "SecurePass123!",
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });

  it("should reject passwords shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test Customer",
        email: `short-${randomUUID()}@example.com`,
        password: "12345",
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });

  it("should not allow public users to register as ADMIN", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Admin Attempt",
        email: `admin-${randomUUID()}@example.com`,
        password: "SecurePass123!",
        role: "ADMIN",
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});