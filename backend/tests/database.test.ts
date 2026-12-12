import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

describe("GET /api/health/ready", () => {
  it("should confirm that PostgreSQL is connected", async () => {
    const response = await request(app).get("/api/health/ready");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: "ok",
      database: "connected",
    });
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});