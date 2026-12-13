import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Ticket,
  XCircle,
} from "lucide-react";

import Navbar from "../components/Navbar";
import { useAuth } from "../context/useAuth";
import {
  getMyBookings,
  cancelBooking,
  type Booking,
} from "../services/bookings.service";

import "./MyBookingsPage.css";

function formatPrice(value: number | string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as {
        response?: {
          data?: { error?: string; message?: string };
        };
      }
    ).response;

    const code = response?.data?.error;

    const messages: Record<string, string> = {
      BOOKING_NOT_FOUND: "Booking not found.",
      BOOKING_NOT_OWNED: "You cannot cancel this booking.",
      BOOKING_ALREADY_CANCELLED: "This booking is already cancelled.",
      EVENT_ALREADY_STARTED: "This event has already started.",
      AUTHENTICATION_REQUIRED: "Please log in again.",
    };

    return (
      (code && messages[code]) ||
      response?.data?.message ||
      "Something went wrong. Please try again."
    );
  }

  return "Something went wrong. Please try again.";
}

function MyBookingsPage() {
  const { isAuthenticated } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] =
  useState<Booking | null>(null);

  useEffect(() => {
    let active = true;

    if (!isAuthenticated) {
        return () => {
            active = false;
        };
    }

    getMyBookings()
      .then((result) => {
        if (active) setBookings(result);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  async function confirmCancellation() {
  if (!bookingToCancel) return;

  const bookingId = bookingToCancel.id;

  setCancellingId(bookingId);
  setError("");
  setNotice("");

  try {
    const result = await cancelBooking(bookingId);

    setNotice(
      `Booking cancelled successfully. Refund: ${formatPrice(
        result.cancellation.refundAmount
      )}. Cancellation fee: ${formatPrice(
        result.cancellation.cancellationFee
      )}.`
    );

    setBookingToCancel(null);

    const updatedBookings = await getMyBookings();
    setBookings(updatedBookings);
  } catch (err) {
    setError(getErrorMessage(err));
  } finally {
    setCancellingId(null);
  }
}

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "CONFIRMED",
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "CANCELLED",
  ).length;

  return (
    <div className="my-bookings-page">
      <Navbar />

      <main className="my-bookings-container">
        <Link to="/events" className="my-bookings-back">
          <ArrowLeft size={17} />
          Explore Events
        </Link>

        <section className="my-bookings-header">
          <div>
            <span>YOUR EVENTLY ACCOUNT</span>
            <h1>My Bookings</h1>
            <p>View your tickets and manage your event reservations.</p>
          </div>

          <div className="my-bookings-header-icon">
            <Ticket size={34} />
          </div>
        </section>

        <section className="my-bookings-stats">
          <div className="my-bookings-stat">
            <span>Total Bookings</span>
            <strong>{bookings.length}</strong>
          </div>

          <div className="my-bookings-stat">
            <span>Confirmed</span>
            <strong className="confirmed-count">{confirmedCount}</strong>
          </div>

          <div className="my-bookings-stat">
            <span>Cancelled</span>
            <strong className="cancelled-count">{cancelledCount}</strong>
          </div>
        </section>

        {notice && (
          <div className="my-bookings-alert success">
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        {error && (
          <div className="my-bookings-alert error">
            <XCircle size={18} />
            {error}
          </div>
        )}

        <section className="my-bookings-list-section">
          <div className="my-bookings-section-heading">
            <div>
              <h2>Your Reservations</h2>
              <p>All your previous and upcoming bookings.</p>
            </div>

            <button
              type="button"
              className="my-bookings-refresh"
              onClick={async () => {
                setLoading(true);
                setError("");

                try {
                  setBookings(await getMyBookings());
                } catch (err) {
                  setError(getErrorMessage(err));
                } finally {
                  setLoading(false);
                }
              }}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="my-bookings-empty">
              Loading your bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="my-bookings-empty">
              <Ticket size={42} />
              <h3>No bookings yet</h3>
              <p>
                You haven't booked any events. Discover an event and
                reserve your tickets.
              </p>
              <Link to="/events" className="my-bookings-explore">
                Explore Events
              </Link>
            </div>
          ) : (
            <div className="my-bookings-list">
              {bookings.map((booking) => {
                const event = booking.event;

                return (
                  <article className="my-booking-card" key={booking.id}>
                    <div className="my-booking-image">
                      {event?.imageUrl ? (
                        <img
                          src={event.imageUrl}
                          alt={event.name}
                        />
                      ) : (
                        <CalendarDays size={34} />
                      )}
                    </div>

                    <div className="my-booking-main">
                      <div className="my-booking-title-row">
                        <div>
                          <span className="my-booking-category">
                            {event?.category || "EVENT"}
                          </span>

                          <h3>{event?.name || "Event details unavailable"}</h3>
                        </div>

                        <span
                          className={`my-booking-status ${
                            booking.status === "CONFIRMED"
                              ? "is-confirmed"
                              : "is-cancelled"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <div className="my-booking-meta">
                        <span>
                          <CalendarDays size={15} />
                          {event ? formatDate(event.startsAt) : "Date unavailable"}
                        </span>

                        <span>
                          <MapPin size={15} />
                          {event?.venue || "Venue unavailable"}
                        </span>

                        <span>
                          <Ticket size={15} />
                          {booking.ticketQuantity} ticket(s)
                        </span>
                      </div>

                      <div className="my-booking-bottom">
                        <div className="my-booking-price">
                          <span>Total amount</span>
                          <strong>{formatPrice(booking.payableTotal)}</strong>
                        </div>

                        <div className="my-booking-actions">
                          {booking.status === "CONFIRMED" && (
                            <button
                              type="button"
                              className="my-booking-cancel"
                              onClick={() => setBookingToCancel(booking)}
                              disabled={cancellingId === booking.id}
                            >
                              {cancellingId === booking.id
                                ? "Cancelling..."
                                : "Cancel Booking"}
                            </button>
                          )}
                        </div>
                      </div>

                      {booking.status === "CANCELLED" &&
                        booking.cancellation && (
                          <div className="my-booking-refund">
                            <strong>Cancellation summary</strong>
                            <span>
                              Refund:{" "}
                              {formatPrice(
                                booking.cancellation.refundAmount,
                              )}
                            </span>
                            <span>
                              Cancellation fee:{" "}
                              {formatPrice(
                                booking.cancellation.cancellationFee,
                              )}
                            </span>
                          </div>
                        )}

                      <div className="my-booking-reference">
                        Booking ID: {booking.id}
                        <span>
                          <Clock size={13} />
                          Booked {formatDate(booking.bookedAt)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {bookingToCancel && (
            <div
                className="cancel-dialog-backdrop"
                onMouseDown={(event) => {
                if (event.target === event.currentTarget && !cancellingId) {
                    setBookingToCancel(null);
                }
                }}
            >
                <section
                className="cancel-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="cancel-dialog-title"
                >
                <div className="cancel-dialog-icon">
                    <XCircle size={29} />
                </div>

                <span className="cancel-dialog-eyebrow">
                    EVENTLY · BOOKING MANAGEMENT
                </span>

                <h2 id="cancel-dialog-title">
                    Cancel your booking?
                </h2>

                <p className="cancel-dialog-description">
                    Are you sure you want to cancel this reservation?
                    Your refund will be calculated according to the
                    event's cancellation policy.
                </p>

                <div className="cancel-dialog-summary">
                    <div>
                    <span>Event</span>
                    <strong>{bookingToCancel.event?.name || "Event"}</strong>
                    </div>

                    <div>
                    <span>Tickets</span>
                    <strong>{bookingToCancel.ticketQuantity}</strong>
                    </div>

                    <div>
                    <span>Booking amount</span>
                    <strong>{formatPrice(bookingToCancel.payableTotal)}</strong>
                    </div>
                </div>

                <p className="cancel-dialog-note">
                    The final refund and cancellation fee will be
                    calculated by Evently.
                </p>

                <div className="cancel-dialog-actions">
                    <button
                    type="button"
                    className="cancel-dialog-keep"
                    onClick={() => setBookingToCancel(null)}
                    disabled={cancellingId !== null}
                    >
                    Keep Booking
                    </button>

                    <button
                    type="button"
                    className="cancel-dialog-confirm"
                    onClick={confirmCancellation}
                    disabled={cancellingId !== null}
                    >
                    {cancellingId
                        ? "Cancelling..."
                        : "Yes, Cancel Booking"}
                    </button>
                </div>
                </section>
            </div>
            )}
        </section>
      </main>
    </div>
  );
}

export default MyBookingsPage;