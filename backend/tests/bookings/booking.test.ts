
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
let secondCustomerId = "";
let policyId = "";
let flexiblePolicyId = "";

let adminToken = "";
let customerToken = "";
let secondCustomerToken = "";

const createdEventIds: string[] = [];
const createdBookingIds: string[] = [];

// CREATE JWT TOKEN
function createToken(
  userId: string,
  role: "ADMIN" | "CUSTOMER"
) {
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

// CREATE TEST EVENT
async function createTestEvent(options?: {
  seats?: number;
  price?: number;
  startsAt?: Date;
  cancellationPolicyId?: string;
}) {
  const seats = options?.seats ?? 10;

  const event = await prisma.event.create({
    data: {
      eventCode: `BOOK-${randomUUID().slice(0, 12)}`,
      name: "Booking Test Event",
      venue: "Mumbai Convention Centre",
      category: "CONFERENCE",
      description: "Event created for booking tests",
      startsAt:
        options?.startsAt ??
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: options?.price ?? 499.99,
      totalSeats: seats,
      availableSeats: seats,
      status: "PUBLISHED",
      createdById: adminId,
      cancellationPolicyId:
        options?.cancellationPolicyId ?? policyId,
    },
  });

  createdEventIds.push(event.id);

  return event;
}

// TEST DATABASE SETUP
beforeAll(async () => {
  const admin = await prisma.user.create({
    data: {
      name: "Booking Test Admin",
      email: `${randomUUID()}@booking-admin.test`,
      passwordHash: "test-password-hash",
      role: "ADMIN",
    },
  });

  const customer = await prisma.user.create({
    data: {
      name: "Booking Test Customer",
      email: `${randomUUID()}@booking-customer.test`,
      passwordHash: "test-password-hash",
      role: "CUSTOMER",
    },
  });

  const secondCustomer = await prisma.user.create({
    data: {
      name: "Booking Test Customer Two",
      email: `${randomUUID()}@booking-customer.test`,
      passwordHash: "test-password-hash",
      role: "CUSTOMER",
    },
  });

  const policy = await prisma.cancellationPolicy.create({
    data: {
      name: `Booking Test Policy ${randomUUID()}`,
      type: "NON_REFUNDABLE",
    },
  });

  const flexiblePolicy = await prisma.cancellationPolicy.create({
    data: {
      name: `Booking Flexible Test ${randomUUID()}`,
      type: "FLEXIBLE",
      refundConvenienceFee: false,
      rules: {
        create: [
          {
            minHoursBefore: 168,
            maxHoursBefore: null,
            refundPercentage: 90,
            minimumFee: 0,
          },
          {
            minHoursBefore: 48,
            maxHoursBefore: 168,
            refundPercentage: 50,
            minimumFee: 0,
          },
          {
            minHoursBefore: 0,
            maxHoursBefore: 48,
            refundPercentage: 25,
            minimumFee: 0,
          },
        ],
      },
    },
  });

  adminId = admin.id;
  customerId = customer.id;
  secondCustomerId = secondCustomer.id;

  policyId = policy.id;
  flexiblePolicyId = flexiblePolicy.id;

  adminToken = createToken(adminId, "ADMIN");
  customerToken = createToken(customerId, "CUSTOMER");
  secondCustomerToken = createToken(
    secondCustomerId,
    "CUSTOMER"
  );
});

describe("Ticket Booking API", () => {

  // TEST 1: SUCCESSFUL BOOKING
  it("should allow a customer to book available tickets", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    expect(response.status).toBe(201);

    expect(response.body.booking).toMatchObject({
      eventId: event.id,
      userId: customerId,
      ticketQuantity: 2,
      status: "CONFIRMED",
    });

    expect(Number(response.body.booking.unitPriceAtBooking))
      .toBe(499.99);

    expect(Number(response.body.booking.totalPrice))
      .toBe(999.98);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.availableSeats).toBe(8);
  });

  // TEST 2: INVALID TICKET QUANTITIES
  it("should reject zero, negative and fractional ticket quantities", async () => {
    const event = await createTestEvent();

    for (const quantity of [0, -1, 1.5]) {
      const response = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          eventId: event.id,
          ticketQuantity: quantity,
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe("VALIDATION_ERROR");
    }

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.availableSeats).toBe(10);
  });

  // TEST 3: INSUFFICIENT SEATS
  it("should reject bookings when tickets are insufficient", async () => {
    const event = await createTestEvent({ seats: 2 });

    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 3,
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("INSUFFICIENT_SEATS");

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.availableSeats).toBe(2);
  });

  // TEST 4: PAST EVENT BOOKING
  it("should reject bookings for past events", async () => {
    const event = await createTestEvent({
      startsAt: new Date(Date.now() - 60 * 60 * 1000),
    });

    const response = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 1,
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("EVENT_NOT_BOOKABLE");

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.availableSeats).toBe(10);
  });

  // TEST 5: UNAUTHENTICATED BOOKING
  it("should reject unauthenticated booking requests", async () => {
    const event = await createTestEvent();

    const response = await request(app)
      .post("/api/bookings")
      .send({
        eventId: event.id,
        ticketQuantity: 1,
      });

    expect(response.status).toBe(401);
  });

  // TEST 6: IDEMPOTENCY
  it("should not create duplicate bookings for the same idempotency key", async () => {
    const event = await createTestEvent();
    const idempotencyKey = randomUUID();

    const payload = {
      eventId: event.id,
      ticketQuantity: 2,
      idempotencyKey,
    };

    const firstResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send(payload);

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send(payload);

    expect(secondResponse.status).toBe(200);

    expect(secondResponse.body.booking.id)
      .toBe(firstResponse.body.booking.id);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.availableSeats).toBe(8);
  });

  // TEST 7: CUSTOMER BOOKING HISTORY
  it("should return only the authenticated customer's bookings", async () => {
    const event = await createTestEvent();

    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    expect(bookingResponse.status).toBe(201);

    const historyResponse = await request(app)
      .get("/api/bookings/my-bookings")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(historyResponse.status).toBe(200);

    expect(
      historyResponse.body.bookings.some(
        (booking: { id: string }) =>
          booking.id === bookingResponse.body.booking.id
      )
    ).toBe(true);

    expect(
      historyResponse.body.bookings[0].event.name
    ).toBe("Booking Test Event");

    // Another authenticated account must not see this customer's bookings.
    const adminResponse = await request(app)
      .get("/api/bookings/my-bookings")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body.bookings).toHaveLength(0);
  });

  // TEST 8: UNAUTHENTICATED BOOKING HISTORY
  it("should reject unauthenticated booking history requests", async () => {
    const response = await request(app)
      .get("/api/bookings/my-bookings");

    expect(response.status).toBe(401);
  });

  // TEST 9: SUCCESSFUL CANCELLATION
  it("should allow the booking owner to cancel and restore seats", async () => {
    const event = await createTestEvent({ seats: 10 });

    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.booking.id;
    createdBookingIds.push(bookingId);

    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe("CANCELLED");

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.availableSeats).toBe(10);

    const cancellation = await prisma.cancellation.findUnique({
      where: { bookingId },
    });

    expect(cancellation?.cancellationType).toBe("CUSTOMER_CANCELLED");
  });

  // TEST 10: BOOKING OWNERSHIP
  it("should prevent another user from cancelling the booking", async () => {
    const event = await createTestEvent();

    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    const bookingId = bookingResponse.body.booking.id;
    createdBookingIds.push(bookingId);

    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(403);
    expect(response.body.error).toBe("BOOKING_NOT_OWNED");

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.availableSeats).toBe(8);
  });

  // TEST 11: CANCELLATION AFTER EVENT START
  it("should reject cancellation after the event has started", async () => {
    const event = await createTestEvent();

    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    const bookingId = bookingResponse.body.booking.id;
    createdBookingIds.push(bookingId);

    await prisma.event.update({
      where: { id: event.id },
      data: {
        startsAt: new Date(Date.now() - 60 * 1000),
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(409);
    expect(response.body.error).toBe("EVENT_ALREADY_STARTED");

    const unchangedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(unchangedEvent?.availableSeats).toBe(8);
  });

  // TEST 12: DUPLICATE CANCELLATION
  it("should prevent a booking from being cancelled twice", async () => {
    const event = await createTestEvent();

    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    const bookingId = bookingResponse.body.booking.id;
    createdBookingIds.push(bookingId);

    const firstCancellation = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(firstCancellation.status).toBe(200);

    const secondCancellation = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(secondCancellation.status).toBe(409);
    expect(secondCancellation.body.error).toBe("BOOKING_ALREADY_CANCELLED");

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.availableSeats).toBe(10);

    const cancellationCount = await prisma.cancellation.count({
      where: { bookingId },
    });

    expect(cancellationCount).toBe(1);
  });

  // TEST 13: CONCURRENT BOOKING / PREVENT OVERSOLD SEATS
  it("should prevent overselling when customers book the last available seat simultaneously", async () => {
    const event = await createTestEvent({ seats: 1 });

    const [firstResponse, secondResponse] = await Promise.all([
      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          eventId: event.id,
          ticketQuantity: 1,
        }),

      request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${secondCustomerToken}`)
        .send({
          eventId: event.id,
          ticketQuantity: 1,
        }),
    ]);

    const statuses = [
      firstResponse.status,
      secondResponse.status,
    ].sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const successfulResponse =
      firstResponse.status === 201
        ? firstResponse
        : secondResponse;

    expect(successfulResponse.body.booking.status)
      .toBe("CONFIRMED");

    if (successfulResponse.body.booking.id) {
      createdBookingIds.push(successfulResponse.body.booking.id);
    }

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.availableSeats).toBe(0);

    const bookingCount = await prisma.booking.count({
      where: {
        eventId: event.id,
        status: "CONFIRMED",
      },
    });

    expect(bookingCount).toBe(1);
  });

  // TEST 14: CONCURRENT CANCELLATION
  it("should restore seats only once when the same booking is cancelled simultaneously", async () => {
    const event = await createTestEvent({ seats: 10 });

    const bookingResponse = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        eventId: event.id,
        ticketQuantity: 2,
      });

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.booking.id;
    createdBookingIds.push(bookingId);

    const responses = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`),

      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(updatedEvent?.availableSeats).toBe(10);

    const cancellationCount = await prisma.cancellation.count({
      where: { bookingId },
    });

    expect(cancellationCount).toBe(1);
  });

  // TEST 15: FLEXIBLE CANCELLATION REFUND CALCULATIONS
  it("should calculate 90%, 50% and 25% flexible cancellation refunds correctly", async () => {
    const scenarios = [
      {
        hoursBefore: 200,
        expectedRefund: 720,
        expectedFee: 80,
        label: "90% refund",
      },
      {
        hoursBefore: 72,
        expectedRefund: 400,
        expectedFee: 400,
        label: "50% refund",
      },
      {
        hoursBefore: 24,
        expectedRefund: 200,
        expectedFee: 600,
        label: "25% refund",
      },
    ];

    for (const scenario of scenarios) {
      const event = await createTestEvent({
        seats: 10,
        price: 400,
        startsAt: new Date(
          Date.now() + scenario.hoursBefore * 60 * 60 * 1000
        ),
        cancellationPolicyId: flexiblePolicyId,
      });

      const bookingResponse = await request(app)
        .post("/api/bookings")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          eventId: event.id,
          ticketQuantity: 2,
        });

      expect(bookingResponse.status).toBe(201);

      const bookingId = bookingResponse.body.booking.id;
      createdBookingIds.push(bookingId);

      const cancellationResponse = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set("Authorization", `Bearer ${customerToken}`);

      expect(cancellationResponse.status).toBe(200);

      const cancellation = await prisma.cancellation.findUnique({
        where: { bookingId },
      });

      expect(cancellation).not.toBeNull();

      expect(Number(cancellation?.refundAmount))
        .toBe(scenario.expectedRefund);

      expect(Number(cancellation?.cancellationFee))
        .toBe(scenario.expectedFee);

      expect(cancellation?.appliedRuleId).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(updatedEvent?.availableSeats).toBe(10);
    }
  });
});

// TEST DATABASE CLEANUP
afterAll(async () => {
  // Delete cancellation records before deleting bookings.
  if (createdBookingIds.length > 0) {
    await prisma.cancellation.deleteMany({
      where: {
        bookingId: {
          in: createdBookingIds,
        },
      },
    });
  }

  // Delete all bookings associated with test events.
  if (createdEventIds.length > 0) {
    await prisma.booking.deleteMany({
      where: {
        eventId: {
          in: createdEventIds,
        },
      },
    });

    await prisma.event.deleteMany({
      where: {
        id: {
          in: createdEventIds,
        },
      },
    });
  }

  // Delete test users.
  if (adminId && customerId && secondCustomerId) {
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [adminId, customerId, secondCustomerId],
        },
      },
    });
  }

  // Delete non-refundable policy.
  if (policyId) {
    await prisma.cancellationPolicy.delete({
      where: { id: policyId },
    });
  }

  // Delete flexible policy and its rules.
  if (flexiblePolicyId) {
    await prisma.cancellationRule.deleteMany({
      where: {
        policyId: flexiblePolicyId,
      },
    });

    await prisma.cancellationPolicy.delete({
      where: {
        id: flexiblePolicyId,
      },
    });
  }

  await prisma.$disconnect();
});
