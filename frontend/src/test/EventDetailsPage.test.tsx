
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Route,
  Routes,
} from "react-router-dom";

import EventDetailsPage from "../pages/EventDetailsPage";
import { useAuth } from "../context/useAuth";

import {
  getUpcomingEvents,
  type EventItem,
} from "../services/events.service";

import {
  createBooking,
  type Booking,
} from "../services/bookings.service";

vi.mock("../context/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../components/Navbar", () => ({
  default: () => <nav>Evently Navigation</nav>,
}));

vi.mock("../services/events.service", () => ({
  getUpcomingEvents: vi.fn(),
}));

vi.mock("../services/bookings.service", () => ({
  createBooking: vi.fn(),
}));


const mockUseAuth = vi.mocked(useAuth);

const testEvent: EventItem = {
  id: "event-1",
  eventCode: "EVT-001",
  name: "AI Innovation Summit",
  venue: "VESIT Auditorium",
  category: "Technology",
  description: "Technology innovation event",
  imageUrl: null,
  startsAt: "2027-12-20T10:00:00.000Z",
  ticketPrice: 500,
  totalSeats: 100,
  availableSeats: 100,
  status: "PUBLISHED",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const testBooking: Booking = {
  id: "booking-001",
  userId: "customer-1",
  eventId: "event-1",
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
  idempotencyKey: null,
  status: "CONFIRMED",
  bookedAt: new Date().toISOString(),
  event: testEvent,
};

function renderPage(authenticated = true) {
  mockUseAuth.mockReturnValue({
    user: authenticated
      ? {
          id: "customer-1",
          name: "Test Customer",
          email: "customer@test.com",
          role: "CUSTOMER",
          createdAt: new Date().toISOString(),
        }
      : null,
    isAuthenticated: authenticated,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  });

  return render(
    <MemoryRouter initialEntries={["/events/event-1"]}>
      <Routes>
        <Route
          path="/events/:id"
          element={<EventDetailsPage />}
        />
        <Route
          path="/login"
          element={<h1>LOGIN_REDIRECTED</h1>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("Event Details and Booking", () => {
  beforeEach(() => {
    vi.mocked(getUpcomingEvents).mockReset();
    vi.mocked(createBooking).mockReset();

    vi.mocked(getUpcomingEvents).mockResolvedValue([testEvent]);
  });

  it("should load and display event details", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "AI Innovation Summit",
      })
    ).toBeInTheDocument();

    expect(screen.getByText("VESIT Auditorium")).toBeInTheDocument();
    expect(screen.getByText("100 seats remaining")).toBeInTheDocument();
  });

  it("should update ticket quantity", async () => {
    const user = userEvent.setup();

    renderPage();

    await screen.findByRole("heading", {
      name: "AI Innovation Summit",
    });

    await user.click(
      screen.getByRole("button", {
        name: "Increase tickets",
      })
    );

    expect(screen.getByText("2", { selector: "strong" }))
      .toBeInTheDocument();

    expect(screen.getAllByText(/1,000/).length)
        .toBeGreaterThan(0);
  });

  it("should create a booking and display confirmation", async () => {
    const user = userEvent.setup();

    vi.stubGlobal("crypto", {
      randomUUID: vi.fn().mockReturnValue("test-idempotency-key"),
    });

    vi.mocked(createBooking).mockResolvedValue(testBooking);

    renderPage();

    await screen.findByRole("heading", {
      name: "AI Innovation Summit",
    });

    await user.click(
      screen.getByRole("button", {
        name: "Increase tickets",
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: /Book Now/,
      })
    );

    expect(createBooking).toHaveBeenCalledWith(
      "event-1",
      2,
      "test-idempotency-key"
    );

    expect(
      await screen.findByRole("heading", {
        name: "Booking Confirmed!",
      })
    ).toBeInTheDocument();

    expect(screen.getByText("booking-001")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "View My Bookings" })
    ).toHaveAttribute("href", "/bookings");
  });

  it("should show sold-out status when no seats are available", async () => {
    vi.mocked(getUpcomingEvents).mockResolvedValue([
      {
        ...testEvent,
        availableSeats: 0,
      },
    ]);

    renderPage();

    expect(
      await screen.findByText("Tickets are currently sold out.")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: /Book Now/ })
    ).not.toBeInTheDocument();
  });

  it("should redirect unauthenticated users to login", async () => {
    renderPage(false);

    expect(
      await screen.findByRole("heading", {
        name: "LOGIN_REDIRECTED",
      })
    ).toBeInTheDocument();

    expect(getUpcomingEvents).not.toHaveBeenCalled();
  });
});
