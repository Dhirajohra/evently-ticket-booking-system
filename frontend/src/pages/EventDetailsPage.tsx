import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from "lucide-react";

import Navbar from "../components/Navbar";
import { useAuth } from "../context/useAuth";
import {
  getUpcomingEvents,
  type EventItem,
} from "../services/events.service";
import { createBooking, type Booking } from "../services/bookings.service";

import "./EventDetailsPage.css";

function formatPrice(value: number | string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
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
      EVENT_NOT_FOUND: "This event could not be found.",
      EVENT_NOT_BOOKABLE: "This event is no longer available for booking.",
      INSUFFICIENT_SEATS: "Not enough seats are available.",
      IDEMPOTENCY_KEY_REUSED: "Please retry your booking.",
      AUTHENTICATION_REQUIRED: "Please log in to continue.",
    };

    return (
      (code && messages[code]) ||
      response?.data?.message ||
      "Unable to complete your booking. Please try again."
    );
  }

  return "Unable to complete your booking. Please try again.";
}

function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [bookingError, setBookingError] = useState("");

  const idempotencyKey = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!isAuthenticated || !id) {
      return () => {
        active = false;
      };
    }

    getUpcomingEvents()
      .then((events) => {
        if (!active) return;

        const matchingEvent = events.find((item) => item.id === id);

        if (matchingEvent) {
          setEvent(matchingEvent);
        } else {
          setError("Event not found or no longer available.");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  function updateQuantity(nextQuantity: number) {
    if (!event) return;

    const maximum = Math.min(event.availableSeats, 10);

    setQuantity(Math.max(1, Math.min(maximum, nextQuantity)));
    idempotencyKey.current = null;
  }

  async function handleBooking(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault();

    if (!event || submitting) return;

    setSubmitting(true);
    setBookingError("");

    try {
      if (!idempotencyKey.current) {
        idempotencyKey.current = crypto.randomUUID();
      }

      const result = await createBooking(
        event.id,
        quantity,
        idempotencyKey.current,
      );

      setBooking(result);
      idempotencyKey.current = null;
    } catch (err) {
      setBookingError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="event-details-page">
        <Navbar />
        <div className="event-details-message">Loading event details...</div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="event-details-page">
        <Navbar />
        <div className="event-details-message">
          <h2>Event unavailable</h2>
          <p>{error || "This event could not be found."}</p>
          <Link to="/events" className="details-back-link">
            <ArrowLeft size={17} /> Back to events
          </Link>
        </div>
      </div>
    );
  }

  const unitPrice = Number(event.ticketPrice);
  const totalPrice = unitPrice * quantity;
  const canBook = event.availableSeats > 0;

  return (
    <div className="event-details-page">
      <Navbar />

      <main className="event-details-container">
        <Link to="/events" className="details-back-link">
          <ArrowLeft size={17} />
          Back to events
        </Link>

        <section className="details-hero">
          {event.imageUrl ? (
            <img
              src={event.imageUrl}
              alt={event.name}
              className="details-hero-image"
            />
          ) : (
            <div className="details-hero-placeholder">
              <CalendarDays size={60} />
            </div>
          )}

          <span className="details-category">{event.category}</span>
        </section>

        <section className="details-content">
          <div className="details-main">
            <div className="details-title-area">
              <span className="details-eyebrow">EVENT DETAILS</span>
              <h1>{event.name}</h1>
              <p className="details-code">Event Code: {event.eventCode}</p>
            </div>

            <div className="details-information">
              <div className="details-information-item">
                <CalendarDays size={21} />
                <div>
                  <span>Date</span>
                  <strong>
                    {new Date(event.startsAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </strong>
                </div>
              </div>

              <div className="details-information-item">
                <Clock size={21} />
                <div>
                  <span>Time</span>
                  <strong>
                    {new Date(event.startsAt).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </strong>
                </div>
              </div>

              <div className="details-information-item">
                <MapPin size={21} />
                <div>
                  <span>Venue</span>
                  <strong>{event.venue}</strong>
                </div>
              </div>

              <div className="details-information-item">
                <Users size={21} />
                <div>
                  <span>Availability</span>
                  <strong>{event.availableSeats} seats remaining</strong>
                </div>
              </div>
            </div>

            <div className="details-description">
              <h2>About this event</h2>
              <p>
                {event.description || "More details about this event will be announced soon."}
              </p>
            </div>
          </div>

          <aside className="booking-card">
            {booking ? (
              <div className="booking-success">
                <CheckCircle2 size={48} />
                <h2>Booking Confirmed!</h2>
                <p>Your tickets have been reserved successfully.</p>

                <div className="booking-success-details">
                  <span>Booking ID</span>
                  <strong>{booking.id}</strong>

                  <span>Tickets</span>
                  <strong>{booking.ticketQuantity}</strong>

                  <span>Total paid amount</span>
                  <strong>{formatPrice(booking.payableTotal)}</strong>

                  <span>Status</span>
                  <strong className="booking-confirmed-status">
                    {booking.status}
                  </strong>
                </div>

                <Link to="/bookings" className="booking-confirmation-link">
                  View My Bookings
                </Link>
              </div>
            ) : (
              <>
                <div className="booking-card-heading">
                  <span>BOOK YOUR TICKETS</span>
                  <h2>{formatPrice(unitPrice)}</h2>
                  <small>per ticket</small>
                </div>

                {!canBook ? (
                  <div className="booking-sold-out">
                    Tickets are currently sold out.
                  </div>
                ) : (
                  <form onSubmit={handleBooking}>
                    <label className="quantity-label">
                      Number of tickets
                    </label>

                    <div className="quantity-selector">
                      <button
                        type="button"
                        onClick={() => updateQuantity(quantity - 1)}
                        disabled={quantity <= 1}
                        aria-label="Decrease tickets"
                      >
                        <Minus size={17} />
                      </button>

                      <strong>{quantity}</strong>

                      <button
                        type="button"
                        onClick={() => updateQuantity(quantity + 1)}
                        disabled={
                          quantity >= Math.min(event.availableSeats, 10)
                        }
                        aria-label="Increase tickets"
                      >
                        <Plus size={17} />
                      </button>
                    </div>

                    <p className="booking-seat-note">
                      Maximum 10 tickets per booking.
                    </p>

                    <div className="booking-price-breakdown">
                      <div>
                        <span>
                          {formatPrice(unitPrice)} × {quantity}
                        </span>
                        <strong>{formatPrice(totalPrice)}</strong>
                      </div>

                      <div className="booking-total">
                        <span>Total amount</span>
                        <strong>{formatPrice(totalPrice)}</strong>
                      </div>
                    </div>

                    {bookingError && (
                      <div className="booking-error">{bookingError}</div>
                    )}

                    <button
                      type="submit"
                      className="booking-submit-button"
                      disabled={submitting || !canBook}
                    >
                      <Ticket size={19} />
                      {submitting ? "Processing..." : "Book Now"}
                    </button>

                    <p className="booking-security-note">
                      Your seat reservation is processed securely.
                    </p>
                  </form>
                )}
              </>
            )}
          </aside>
        </section>
      </main>
    </div>
  );
}

export default EventDetailsPage;