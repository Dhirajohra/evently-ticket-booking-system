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

let adminToken: string;
let customerToken: string;

let adminId = "";
let customerId = "";
let policyId = "";

const createdEventIds: string[] = [];
const testPrefix = `TEST-${randomUUID().slice(0, 8)}`;

function createToken(userId: string, role: "ADMIN" | "CUSTOMER") {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { role },
    secret,
    {
      subject: userId,
      expiresIn: "1h",
    }
  );
}

function validEventPayload() {
  return {
    eventCode: `${testPrefix}-${randomUUID().slice(0, 6)}`,
    name: "Tech Innovation Summit",
    venue: "Mumbai Convention Centre",
    category: "CONFERENCE",
    description: "Technology and innovation conference",
    startsAt: new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString(),
    ticketPrice: 499.99,
    totalSeats: 100,
    cancellationPolicyId: policyId,
  };
}

beforeAll(async () => {
  const admin = await prisma.user.create({
    data: {
      name: "Test Admin",
      email: `${randomUUID()}@admin.test`,
      passwordHash: "test-password-hash",
      role: "ADMIN",
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Test Customer",
      email: `${randomUUID()}@customer.test`,
      passwordHash: "test-password-hash",
      role: "CUSTOMER",
    },
  });

  const policy = await prisma.cancellationPolicy.create({
    data: {
      name: `Test Policy ${randomUUID()}`,
      type: "NON_REFUNDABLE",
    },
  });

  adminId = admin.id;
  customerId = customer.id;
  policyId = policy.id;

  adminToken = createToken(adminId, "ADMIN");
  customerToken = createToken(customerId, "CUSTOMER");
});

describe("Event Management API", () => {
  it("should allow an admin to create an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEventPayload());

    expect(response.status).toBe(201);

    expect(response.body.event).toMatchObject({
      name: "Tech Innovation Summit",
      venue: "Mumbai Convention Centre",
      totalSeats: 100,
      availableSeats: 100,
      status: "PUBLISHED",
    });

    createdEventIds.push(response.body.event.id);
  });

  it("should reject event creation by a customer", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${customerToken}`)
      .send(validEventPayload());

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("FORBIDDEN");
  });

  it("should reject event creation without authentication", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(validEventPayload());

    expect(response.status).toBe(401);
  });

  it("should reject duplicate event codes", async () => {
    const payload = validEventPayload();

    const firstResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(firstResponse.status).toBe(201);

    createdEventIds.push(firstResponse.body.event.id);

    const secondResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(secondResponse.status).toBe(409);
    expect(secondResponse.body.error).toBe("EVENT_CODE_ALREADY_EXISTS");
  });

  it("should reject invalid seat quantities", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEventPayload(),
        totalSeats: 0,
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("VALIDATION_ERROR");
  });

  it("should allow authenticated users to view upcoming events", async () => {
    const payload = validEventPayload();

    const createResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(createResponse.status).toBe(201);

    createdEventIds.push(createResponse.body.event.id);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);

    expect(
      response.body.events.some(
        (event: { eventCode: string }) =>
          event.eventCode === payload.eventCode.toUpperCase()
      )
    ).toBe(true);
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
  it("should search events by name", async () => {
  const searchName = `Searchable Summit ${randomUUID()}`;

  const event = await prisma.event.create({
    data: {
      eventCode: `SEARCH-${randomUUID().slice(0, 8)}`,
      name: searchName,
      venue: "Mumbai Convention Centre",
      category: "CONFERENCE",
      startsAt: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 500,
      totalSeats: 50,
      availableSeats: 50,
      createdById: adminId,
      cancellationPolicyId: policyId,
    },
  });

  createdEventIds.push(event.id);

  const response = await request(app)
    .get("/api/events/search")
    .query({ name: searchName })
    .set("Authorization", `Bearer ${customerToken}`);

  expect(response.status).toBe(200);
  expect(response.body.events.some(
    (item: { id: string }) => item.id === event.id
  )).toBe(true);
});

it("should search events by venue", async () => {
  const venue = `SearchVenue-${randomUUID()}`;

  const event = await prisma.event.create({
    data: {
      eventCode: `VENUE-${randomUUID().slice(0, 8)}`,
      name: "Venue Search Event",
      venue,
      category: "CONFERENCE",
      startsAt: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 500,
      totalSeats: 50,
      availableSeats: 50,
      createdById: adminId,
      cancellationPolicyId: policyId,
    },
  });

  createdEventIds.push(event.id);

  const response = await request(app)
    .get("/api/events/search")
    .query({ venue })
    .set("Authorization", `Bearer ${customerToken}`);

  expect(response.status).toBe(200);
  expect(response.body.events.some(
    (item: { id: string }) => item.id === event.id
  )).toBe(true);
});

it("should filter events by category", async () => {
  const event = await prisma.event.create({
    data: {
      eventCode: `CATEGORY-${randomUUID().slice(0, 8)}`,
      name: "Sports Search Event",
      venue: "Sports Arena",
      category: "SPORTS",
      startsAt: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 500,
      totalSeats: 50,
      availableSeats: 50,
      createdById: adminId,
      cancellationPolicyId: policyId,
    },
  });

  createdEventIds.push(event.id);

  const response = await request(app)
    .get("/api/events/search")
    .query({ category: "SPORTS" })
    .set("Authorization", `Bearer ${customerToken}`);

  expect(response.status).toBe(200);
  expect(response.body.events.some(
    (item: { id: string }) => item.id === event.id
  )).toBe(true);
});

it("should filter events by ticket price range", async () => {
  const event = await prisma.event.create({
    data: {
      eventCode: `PRICE-${randomUUID().slice(0, 8)}`,
      name: "Price Search Event",
      venue: "Search Arena",
      category: "CONFERENCE",
      startsAt: new Date(Date.now() + 10 * 86400000),
      ticketPrice: 750,
      totalSeats: 50,
      availableSeats: 50,
      createdById: adminId,
      cancellationPolicyId: policyId,
    },
  });

  createdEventIds.push(event.id);

  const response = await request(app)
    .get("/api/events/search")
    .query({ minPrice: 700, maxPrice: 800 })
    .set("Authorization", `Bearer ${customerToken}`);

  expect(response.status).toBe(200);
  expect(response.body.events.some(
    (item: { id: string }) => item.id === event.id
  )).toBe(true);
});

it("should filter events by date range", async () => {
  const eventDate = new Date(Date.now() + 15 * 86400000);

  const event = await prisma.event.create({
    data: {
      eventCode: `DATE-${randomUUID().slice(0, 8)}`,
      name: "Date Search Event",
      venue: "Date Search Arena",
      category: "CONFERENCE",
      startsAt: eventDate,
      ticketPrice: 500,
      totalSeats: 50,
      availableSeats: 50,
      createdById: adminId,
      cancellationPolicyId: policyId,
    },
  });

  createdEventIds.push(event.id);

  const startDate = new Date(eventDate.getTime() - 86400000);
  const endDate = new Date(eventDate.getTime() + 86400000);

  const response = await request(app)
    .get("/api/events/search")
    .query({
      dateFrom: startDate.toISOString(),
      dateTo: endDate.toISOString(),
    })
    .set("Authorization", `Bearer ${customerToken}`);

  expect(response.status).toBe(200);
  expect(response.body.events.some(
    (item: { id: string }) => item.id === event.id
  )).toBe(true);
});
});