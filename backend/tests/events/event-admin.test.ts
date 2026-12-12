import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";

import request from "supertest";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

import { app } from "../../src/app.js";
import { prisma } from "../../src/config/prisma.js";

let adminId = "";
let customerId = "";
let policyId = "";

let adminToken = "";
let customerToken = "";

const createdEventIds: string[] = [];

function createToken(userId: string, role: "ADMIN" | "CUSTOMER") {
  return jwt.sign(
    { role },
    process.env.JWT_SECRET!,
    {
      subject: userId,
      expiresIn: "1h",
    }
  );
}

async function createTestEvent() {
  const event = await prisma.event.create({
    data: {
      eventCode: `ADMIN-${randomUUID().slice(0, 8)}`,
      name: "Test Event",
      venue: "Mumbai Convention Centre",
      category: "CONFERENCE",
      startsAt: new Date(Date.now() + 15 * 86400000),
      ticketPrice: 499.99,
      totalSeats: 100,
      availableSeats: 100,
      status: "PUBLISHED",
      createdById: adminId,
      cancellationPolicyId: policyId,
    },
  });

  createdEventIds.push(event.id);
  return event;
}

beforeAll(async () => {
  const admin = await prisma.user.create({
    data: {
      name: "Event Admin",
      email: `${randomUUID()}@admin.test`,
      passwordHash: "test-password-hash",
      role: "ADMIN",
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Event Customer",
      email: `${randomUUID()}@customer.test`,
      passwordHash: "test-password-hash",
      role: "CUSTOMER",
    },
  });

  const policy = await prisma.cancellationPolicy.create({
    data: {
      name: `Admin Test Policy ${randomUUID()}`,
      type: "NON_REFUNDABLE",
    },
  });

  adminId = admin.id;
  customerId = customer.id;
  policyId = policy.id;

  adminToken = createToken(adminId, "ADMIN");
  customerToken = createToken(customerId, "CUSTOMER");
});

describe("Event Administration API", () => {
  it("should allow an admin to update an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Technology Summit",
        ticketPrice: 699.50,
      });

    expect(response.status).toBe(200);

    expect(response.body.event).toMatchObject({
      name: "Updated Technology Summit",
    });

    expect(Number(response.body.event.ticketPrice)).toBe(699.50);
  });

  it("should reject event updates by customers", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        name: "Unauthorized Update",
      });

    expect(response.status).toBe(403);
  });

  it("should reject invalid event updates", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ticketPrice: -100,
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });

  it("should allow admins to add seats", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seats: 25,
      });

    expect(response.status).toBe(200);

    expect(response.body.event).toMatchObject({
      totalSeats: 125,
      availableSeats: 125,
    });
  });

  it("should reject invalid seat quantities", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        seats: 0,
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });

  it("should allow admins to delete an event", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);

    const deletedEvent = await prisma.event.findUnique({
      where: {
        id: event.id,
      },
    });

    // Historical event record must be preserved.
    expect(deletedEvent).not.toBeNull();
    expect(deletedEvent?.deletedAt).not.toBeNull();
  });

  it("should reject event deletion by customers", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(403);
  });

  it("should reject seat additions without authentication", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .send({
        seats: 10,
      });

    expect(response.status).toBe(401);
  });
});

afterAll(async () => {
  if (createdEventIds.length > 0) {
    await prisma.event.deleteMany({
      where: {
        id: {
          in: createdEventIds,
        },
      },
    });
  }

  if (adminId && customerId) {
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [adminId, customerId],
        },
      },
    });
  }

  if (policyId) {
    await prisma.cancellationPolicy.delete({
      where: { id: policyId },
    });
  }

  await prisma.$disconnect();
});