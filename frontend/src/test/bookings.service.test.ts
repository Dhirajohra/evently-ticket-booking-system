
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import api from "../lib/api";

import {
  createBooking,
  getMyBookings,
  cancelBooking,
  type Booking,
} from "../services/bookings.service";

vi.mock("../lib/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const testBooking: Booking = {
  id: "booking-001",
  userId: "customer-001",
  eventId: "event-001",
  ticketQuantity: 2,
  unitPriceAtBooking: 500,
  totalPrice: 1000,
  payableTotal: 1000,
  protectionPurchased: false,
  protectionFee: 0,
  convenienceFee: 0,
  discountAmount: 0,
  cancellationPolicyTypeSnapshot: "FLEXIBLE",
  cancellationPolicySnapshot: null,
  idempotencyKey: "test-key",
  status: "CONFIRMED",
  bookedAt: new Date().toISOString(),
};

describe("Booking Service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
  });

  it("should submit a booking with an idempotency key", async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: {
        message: "Booking created",
        booking: testBooking,
      },
    } as never);

    const result = await createBooking(
      "event-001",
      2,
      "test-key"
    );

    expect(api.post).toHaveBeenCalledWith(
      "/bookings",
      {
        eventId: "event-001",
        ticketQuantity: 2,
        idempotencyKey: "test-key",
      }
    );

    expect(result).toEqual(testBooking);
  });

  it("should retrieve the authenticated customer's bookings", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        bookings: [testBooking],
      },
    } as never);

    const result = await getMyBookings();

    expect(api.get).toHaveBeenCalledWith(
      "/bookings/my-bookings"
    );

    expect(result).toEqual([testBooking]);
  });

  it("should submit a cancellation request and return refund information", async () => {
    const cancellationResponse = {
      message: "Booking cancelled",
      booking: {
        id: "booking-001",
        status: "CANCELLED" as const,
      },
      cancellation: {
        refundAmount: 450,
        cancellationFee: 550,
      },
    };

    vi.mocked(api.post).mockResolvedValue({
      data: cancellationResponse,
    } as never);

    const result = await cancelBooking("booking-001");

    expect(api.post).toHaveBeenCalledWith(
      "/bookings/booking-001/cancel"
    );

    expect(result).toEqual(cancellationResponse);
  });
});
