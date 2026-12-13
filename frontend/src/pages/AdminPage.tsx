import { useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import {
  CalendarDays,
  CalendarPlus,
  ImagePlus,
  MapPin,
  Ticket,
  Users,
  RefreshCw,
  Pencil,
  Trash2,
  Plus,
  X,
  Save,
} from "lucide-react";

import Navbar from "../components/Navbar";
import { useAuth } from "../context/useAuth";

import {
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
  getCancellationPolicies,
  getUpcomingEvents,
  type CancellationPolicy,
  type EventItem,
  type UpdateEventPayload,
} from "../services/events.service";

import "./AdminPage.css";

interface EventForm {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  imageUrl: string;
  startsAt: string;
  ticketPrice: string;
  totalSeats: string;
  cancellationPolicyId: string;
}

const initialForm: EventForm = {
  eventCode: "",
  name: "",
  venue: "",
  category: "Music",
  description: "",
  imageUrl: "",
  startsAt: "",
  ticketPrice: "",
  totalSeats: "",
  cancellationPolicyId: "",
};

function formatPrice(price: number | string): string {
  const amount = Number(price);

  if (!Number.isFinite(amount)) return "Price unavailable";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function toDateTimeInput(value: string): string {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as {
        response?: {
          data?: { message?: string; error?: string };
        };
      }
    ).response;

    const code = response?.data?.error;

    const messages: Record<string, string> = {
      EVENT_NOT_FOUND: "The event could not be found.",
      EVENT_CODE_ALREADY_EXISTS: "This event code is already in use.",
      EVENT_CANCELLED: "Seats cannot be added to a cancelled event.",
      VALIDATION_ERROR: "Please check the event details.",
      AUTHENTICATION_REQUIRED: "Please log in again.",
    };

    return (
      (code && messages[code]) ||
      response?.data?.message ||
      code ||
      "Something went wrong. Please try again."
    );
  }

  return "Something went wrong. Please try again.";
}

function AdminPage() {
  const { user, isAuthenticated } = useAuth();

  const [form, setForm] = useState<EventForm>(initialForm);
  const [policies, setPolicies] = useState<CancellationPolicy[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [addingSeatsId, setAddingSeatsId] = useState<string | null>(null);

  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [policyData, eventData] = await Promise.all([
          getCancellationPolicies(),
          getUpcomingEvents(),
        ]);

        if (!active) return;

        setPolicies(policyData);
        setEvents(eventData);
        setLoadError("");
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }

    if (isAuthenticated && user?.role === "ADMIN") {
      void loadDashboard();
    }

    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.role]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "ADMIN") {
    return <Navigate to="/events" replace />;
  }

  function handleChange(field: keyof EventForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function refreshEventList() {
    const updatedEvents = await getUpcomingEvents();
    setEvents(updatedEvents);
  }

  function clearForm() {
    setForm(initialForm);
    setEditingEventId(null);
    setSubmitError("");
  }

  function handleEdit(event: EventItem) {
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      description: event.description || "",
      imageUrl: event.imageUrl || "",
      startsAt: toDateTimeInput(event.startsAt),
      ticketPrice: String(event.ticketPrice),
      totalSeats: String(event.totalSeats),
      cancellationPolicyId: event.cancellationPolicyId || "",
    });

    setEditingEventId(event.id);
    setSubmitError("");
    setSuccessMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSubmitError("");
    setSuccessMessage("");

    if (!form.cancellationPolicyId) {
      setSubmitError("Please select a cancellation policy.");
      return;
    }

    const eventDate = new Date(form.startsAt);
    const price = Number(form.ticketPrice);

    if (Number.isNaN(eventDate.getTime())) {
      setSubmitError("Please enter a valid event date and time.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setSubmitError("Please enter a valid ticket price.");
      return;
    }

    const payload: UpdateEventPayload = {
      eventCode: form.eventCode.trim().toUpperCase(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim() || null,
      startsAt: eventDate.toISOString(),
      ticketPrice: price,
      cancellationPolicyId: form.cancellationPolicyId,
    };

    if (!payload.eventCode || !payload.name || !payload.venue) {
      setSubmitError("Event code, name and venue are required.");
      return;
    }

    let seats = 0;

    if (!editingEventId) {
      seats = Number(form.totalSeats);

      if (!Number.isInteger(seats) || seats <= 0) {
        setSubmitError("Total seats must be a positive whole number.");
        return;
      }
    }

    setSubmitting(true);

    try {
      if (editingEventId) {
        await updateEvent(editingEventId, payload);
        setSuccessMessage("Event updated successfully!");
      } else {
        await createEvent({
          ...payload,
          totalSeats: seats,
        });
        setSuccessMessage("Event created successfully!");
      }

      clearForm();
      await refreshEventList();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSeats(eventId: string) {
    const seats = Number(seatInputs[eventId]);

    if (!Number.isInteger(seats) || seats <= 0) {
      setSubmitError("Enter a valid positive number of seats.");
      return;
    }

    setAddingSeatsId(eventId);
    setSubmitError("");
    setSuccessMessage("");

    try {
      await addSeats(eventId, seats);

      setSeatInputs((current) => ({
        ...current,
        [eventId]: "",
      }));

      await refreshEventList();

      setSuccessMessage(`${seats} additional seats added successfully!`);
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    } finally {
      setAddingSeatsId(null);
    }
  }

  async function confirmDeleteEvent() {
    if (!eventToDelete) return;

    const target = eventToDelete;

    setDeleting(true);
    setSubmitError("");
    setSuccessMessage("");

    try {
      await deleteEvent(target.id);

      setEvents((current) =>
        current.filter((event) => event.id !== target.id)
      );

      if (editingEventId === target.id) {
        clearForm();
      }

      setEventToDelete(null);
      setSuccessMessage(
        `"${target.name}" was removed from upcoming events.`
      );
    } catch (error) {
      setSubmitError(getErrorMessage(error));
      setEventToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    setLoadError("");

    try {
      await refreshEventList();
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="admin-page">
      <Navbar />

      <main className="admin-container">
        <section className="admin-welcome">
          <div>
            <span className="admin-eyebrow">EVENTLY ADMINISTRATION</span>
            <h1>Admin Dashboard</h1>
            <p>
              Welcome back, {user?.name || "Admin"}. Manage your events
              and keep everything running smoothly.
            </p>
          </div>

          <div className="admin-welcome-icon">
            <CalendarDays size={34} />
          </div>
        </section>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <div className="admin-stat-icon purple">
              <CalendarDays size={21} />
            </div>
            <div>
              <span>Upcoming Events</span>
              <strong>{loading ? "—" : events.length}</strong>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon blue">
              <Ticket size={21} />
            </div>
            <div>
              <span>Cancellation Policies</span>
              <strong>{loading ? "—" : policies.length}</strong>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon green">
              <Users size={21} />
            </div>
            <div>
              <span>Dashboard Status</span>
              <strong className="admin-status-text">Active</strong>
            </div>
          </div>
        </section>

        <section className="admin-content-grid">
          <div className="admin-form-card">
            <div className="admin-section-heading">
              <div className="admin-heading-icon">
                {editingEventId ? <Pencil size={22} /> : <CalendarPlus size={22} />}
              </div>

              <div>
                <h2>{editingEventId ? "Update Event" : "Create New Event"}</h2>
                <p>
                  {editingEventId
                    ? "Edit event information and save your changes."
                    : "Add an event to the Evently platform."}
                </p>
              </div>
            </div>

            {successMessage && (
              <div className="admin-alert success">
                {successMessage}
              </div>
            )}

            {submitError && (
              <div className="admin-alert error">
                {submitError}
              </div>
            )}

            {loadError && (
              <div className="admin-alert error">
                {loadError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="admin-event-form">
              <div className="admin-form-row">
                <label>
                  Event Code
                  <input
                    type="text"
                    value={form.eventCode}
                    onChange={(e) => handleChange("eventCode", e.target.value)}
                    required
                  />
                </label>

                <label>
                  Event Name
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    required
                  />
                </label>
              </div>

              <div className="admin-form-row">
                <label>
                  Category
                  <select
                    value={form.category}
                    onChange={(e) => handleChange("category", e.target.value)}
                    required
                  >
                    <option value="Music">Music</option>
                    <option value="Technology">Technology</option>
                    <option value="Sports">Sports</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Comedy">Comedy</option>
                    <option value="Conference">Conference</option>
                    <option value="Arts & Culture">Arts & Culture</option>
                    <option value="Community">Community</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label>
                  Venue
                  <input
                    type="text"
                    value={form.venue}
                    onChange={(e) => handleChange("venue", e.target.value)}
                    required
                  />
                </label>
              </div>

              <label>
                Event Description
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                />
              </label>

              <label>
                Event Image URL
                <div className="admin-input-with-icon">
                  <ImagePlus size={18} />
                  <input
                    type="url"
                    placeholder="https://example.com/event-image.jpg"
                    value={form.imageUrl}
                    onChange={(e) => handleChange("imageUrl", e.target.value)}
                  />
                </div>
                <small>Use a direct image URL for the event cover.</small>
              </label>

              {form.imageUrl.trim() && (
                <div className="admin-image-preview">
                  <img
                    src={form.imageUrl}
                    alt="Event preview"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <div className="admin-form-row">
                <label>
                  Event Date and Time
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => handleChange("startsAt", e.target.value)}
                    required
                  />
                </label>

                <label>
                  Ticket Price (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.ticketPrice}
                    onChange={(e) => handleChange("ticketPrice", e.target.value)}
                    required
                  />
                </label>
              </div>

              {!editingEventId && (
                <div className="admin-form-row">
                  <label>
                    Total Seats
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.totalSeats}
                      onChange={(e) => handleChange("totalSeats", e.target.value)}
                      required
                    />
                  </label>

                  <label>
                    Cancellation Policy
                    <select
                      value={form.cancellationPolicyId}
                      onChange={(e) =>
                        handleChange("cancellationPolicyId", e.target.value)
                      }
                      required
                    >
                      <option value="">Select a policy</option>
                      {policies.map((policy) => (
                        <option key={policy.id} value={policy.id}>
                          {policy.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {editingEventId && (
                <div className="admin-edit-policy-row">
                  <label>
                    Cancellation Policy
                    <select
                      value={form.cancellationPolicyId}
                      onChange={(e) =>
                        handleChange("cancellationPolicyId", e.target.value)
                      }
                      required
                    >
                      <option value="">Select a policy</option>
                      {policies.map((policy) => (
                        <option key={policy.id} value={policy.id}>
                          {policy.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <p>
                    Use the Add Seats control below to increase capacity.
                    Existing bookings are not overwritten when editing event details.
                  </p>
                </div>
              )}

              {policies.length === 0 && !loading && (
                <p className="admin-form-hint">
                  No cancellation policies are available.
                </p>
              )}

              <button
                type="submit"
                className="admin-submit-button"
                disabled={submitting || loading || policies.length === 0}
              >
                {submitting ? (
                  <>
                    <RefreshCw size={18} className="admin-spin" />
                    {editingEventId ? "Saving Changes..." : "Creating Event..."}
                  </>
                ) : (
                  <>
                    {editingEventId ? <Save size={18} /> : <CalendarPlus size={18} />}
                    {editingEventId ? "Save Changes" : "Create Event"}
                  </>
                )}
              </button>

              {editingEventId && (
                <button
                  type="button"
                  className="admin-cancel-edit"
                  onClick={clearForm}
                  disabled={submitting}
                >
                  <X size={17} />
                  Cancel Editing
                </button>
              )}
            </form>
          </div>

          <aside className="admin-side-panel">
            <div className="admin-side-card">
              <h3>Event Management Guide</h3>
              <p>Manage your events safely:</p>

              <div className="admin-guide-item">
                <Pencil size={18} />
                <span>Edit details, pricing and event information.</span>
              </div>

              <div className="admin-guide-item">
                <Plus size={18} />
                <span>Add seats without overwriting existing bookings.</span>
              </div>

              <div className="admin-guide-item">
                <Trash2 size={18} />
                <span>Remove events from the customer event listing.</span>
              </div>
            </div>

            <div className="admin-side-card admin-policy-card">
              <h3>Available Policies</h3>

              {loading ? (
                <p>Loading policies...</p>
              ) : policies.length > 0 ? (
                policies.map((policy) => (
                  <div className="admin-policy-item" key={policy.id}>
                    <strong>{policy.name}</strong>
                    <span>{policy.type.replaceAll("_", " ")}</span>
                  </div>
                ))
              ) : (
                <p>No policies available.</p>
              )}
            </div>
          </aside>
        </section>

        <section className="admin-events-section">
          <div className="admin-events-heading">
            <div>
              <h2>Manage Events</h2>
              <p>Edit event details, add seats or remove an event.</p>
            </div>

            <button
              type="button"
              className="admin-refresh-button"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw size={16} className={refreshing ? "admin-spin" : ""} />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <p className="admin-empty-message">Loading events...</p>
          ) : events.length === 0 ? (
            <div className="admin-empty-state">
              <CalendarDays size={32} />
              <h3>No upcoming events yet</h3>
              <p>Create your first event using the form above.</p>
            </div>
          ) : (
            <div className="admin-events-list">
              {events.map((event) => (
                <article className="admin-event-row" key={event.id}>
                  <div className="admin-event-primary">
                    <div className="admin-event-thumbnail">
                      {event.imageUrl ? (
                        <img src={event.imageUrl} alt={event.name} />
                      ) : (
                        <CalendarDays size={25} />
                      )}
                    </div>

                    <div className="admin-event-info">
                      <strong>{event.name}</strong>
                      <span>
                        {event.category} · {event.eventCode}
                      </span>
                      <small>
                        {new Date(event.startsAt).toLocaleString("en-IN")}
                      </small>
                    </div>

                    <div className="admin-event-venue">
                      <MapPin size={15} />
                      <span>{event.venue}</span>
                    </div>

                    <div className="admin-event-seats">
                      <strong>{event.availableSeats}</strong>
                      <span>of {event.totalSeats} seats available</span>
                    </div>

                    <div className="admin-event-price">
                      {formatPrice(event.ticketPrice)}
                    </div>
                  </div>

                  <div className="admin-event-actions">
                    <button
                      type="button"
                      className="admin-action-edit"
                      onClick={() => handleEdit(event)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <div className="admin-add-seats-control">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Seats"
                        value={seatInputs[event.id] ?? ""}
                        onChange={(e) =>
                          setSeatInputs((current) => ({
                            ...current,
                            [event.id]: e.target.value,
                          }))
                        }
                        aria-label={`Additional seats for ${event.name}`}
                      />

                      <button
                        type="button"
                        className="admin-action-seats"
                        onClick={() => handleAddSeats(event.id)}
                        disabled={addingSeatsId === event.id}
                      >
                        <Plus size={15} />
                        {addingSeatsId === event.id ? "Adding..." : "Add Seats"}
                      </button>
                    </div>

                    <button
                      type="button"
                      className="admin-action-delete"
                      onClick={() => setEventToDelete(event)}
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {eventToDelete && (
        <div
          className="admin-delete-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setEventToDelete(null);
            }
          }}
        >
          <section
            className="admin-delete-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-delete-title"
          >
            <div className="admin-delete-icon">
              <Trash2 size={25} />
            </div>

            <span className="admin-eyebrow">EVENT MANAGEMENT</span>

            <h2 id="admin-delete-title">Delete this event?</h2>

            <p>
              Are you sure you want to remove{" "}
              <strong>{eventToDelete.name}</strong> from the event listing?
            </p>

            <p className="admin-delete-note">
              This uses a soft delete. The event record is retained in
              the database, but it will no longer appear in upcoming events.
            </p>

            <div className="admin-delete-actions">
              <button
                type="button"
                onClick={() => setEventToDelete(null)}
                disabled={deleting}
              >
                Keep Event
              </button>

              <button
                type="button"
                onClick={confirmDeleteEvent}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes, Delete Event"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default AdminPage;