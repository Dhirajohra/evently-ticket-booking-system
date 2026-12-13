import api from "../lib/api";
import type { EventItem } from "./events.service";

export interface Booking {
  id: string;
  userId: string;
  eventId: string;

  ticketQuantity: number;

  unitPriceAtBooking: number | string;
  totalPrice: number | string;
  payableTotal: number | string;

  protectionPurchased: boolean;
  protectionFee: number | string;
  convenienceFee: number | string;
  discountAmount: number | string;

  cancellationPolicyTypeSnapshot: string;
  cancellationPolicySnapshot: unknown;

  idempotencyKey: string | null;
  status: "CONFIRMED" | "CANCELLED";

  bookedAt: string;

  event?: EventItem;

  cancellation?: {
    id: string;
    cancellationFee: number | string;
    refundAmount: number | string;
  } | null;
}

export interface CreateBookingResponse {
  message: string;
  booking: Booking;
}

export interface CancelBookingResponse {
  message: string;
  booking: {
    id: string;
    status: "CANCELLED";
  };
  cancellation: {
    cancellationFee: number;
    refundAmount: number;
  };
}

// CREATE BOOKING
export async function createBooking(
  eventId: string,
  ticketQuantity: number,
  idempotencyKey: string
): Promise<Booking> {
  const response = await api.post<CreateBookingResponse>(
    "/bookings",
    {
      eventId,
      ticketQuantity,
      idempotencyKey,
    }
  );

  return response.data.booking;
}

// GET CUSTOMER BOOKING HISTORY
export async function getMyBookings(): Promise<Booking[]> {
  const response = await api.get<{ bookings: Booking[] }>(
    "/bookings/my-bookings"
  );

  return response.data.bookings;
}

// CANCEL BOOKING
export async function cancelBooking(
  bookingId: string
): Promise<CancelBookingResponse> {
  const response = await api.post<CancelBookingResponse>(
    `/bookings/${bookingId}/cancel`
  );

  return response.data;
}