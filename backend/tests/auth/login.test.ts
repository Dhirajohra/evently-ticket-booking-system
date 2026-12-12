import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

import { app } from "../../src/app.js";
import { prisma } from "../../src/config/prisma.js";

const userIds: string[] = [];

let email = "";
const password = "SecurePass123!";

beforeEach(async () => {
  email = `login-${randomUUID()}@example.com`;

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      name: "Login Test User",
      email,
      passwordHash,
      role: "CUSTOMER",
    },
  });

  userIds.push(user.id);
});

describe("POST /api/auth/login", () => {
  it("should login successfully and return a JWT", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email, password });

    expect(response.status).toBe(200);

    expect(response.body.token).toBeDefined();

    expect(response.body.user).toMatchObject({
      email,
      role: "CUSTOMER",
    });

    expect(response.body.user.passwordHash).toBeUndefined();

    const decoded = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET!
    );

    expect(decoded).toMatchObject({
      sub: response.body.user.id,
      role: "CUSTOMER",
    });
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: "WrongPassword123!",
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("INVALID_CREDENTIALS");
  });

  it("should reject an email that does not exist", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password,
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("INVALID_CREDENTIALS");
  });

  it("should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password,
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({
    where: {
      id: { in: userIds },
    },
  });

  await prisma.$disconnect();
});