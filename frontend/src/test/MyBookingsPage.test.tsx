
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

import MyBookingsPage from "../pages/MyBookingsPage";
import { useAuth } from "../context/useAuth";

import {
  getMyBookings,
  cancelBooking,
  type Booking,
} from "../services/bookings.service";

vi.mock("../context/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../components/Navbar", () => ({
  default: () => <nav>Evently Navigation</nav>,
}));

vi.mock("../services/bookings.service", () => ({
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const confirmedBooking: Booking = {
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
  event: {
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
  },
};

const cancelledBooking: Booking = {
  ...confirmedBooking,
  status: "CANCELLED",
  cancellation: {
    id: "cancellation-001",
    refundAmount: 450,
    cancellationFee: 550,
  },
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
    <MemoryRouter initialEntries={["/bookings"]}>
      <Routes>
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route
          path="/login"
          element={<h1>LOGIN_REDIRECTED</h1>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("My Bookings Page", () => {
  beforeEach(() => {
    vi.mocked(getMyBookings).mockReset();
    vi.mocked(cancelBooking).mockReset();

    vi.mocked(getMyBookings).mockResolvedValue([
      confirmedBooking,
    ]);
  });

  it("should display the customer's booking history", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "AI Innovation Summit",
      })
    ).toBeInTheDocument();

    expect(screen.getByText("2 ticket(s)")).toBeInTheDocument();
    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();

    expect(
      screen.getByText(`Booking ID: ${confirmedBooking.id}`)
    ).toBeInTheDocument();
  });

  it("should open and close the cancellation confirmation dialog", async () => {
    const user = userEvent.setup();

    renderPage();

    await screen.findByRole("heading", {
      name: "AI Innovation Summit",
    });

    await user.click(
      screen.getByRole("button", {
        name: "Cancel Booking",
      })
    );

    expect(
      screen.getByRole("dialog")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Keep Booking",
      })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelBooking).not.toHaveBeenCalled();
  });

  it("should cancel a booking and show refund information", async () => {
    const user = userEvent.setup();

    vi.mocked(getMyBookings)
      .mockResolvedValueOnce([confirmedBooking])
      .mockResolvedValueOnce([cancelledBooking]);

    vi.mocked(cancelBooking).mockResolvedValue({
      message: "Booking cancelled",
      booking: {
        id: confirmedBooking.id,
        status: "CANCELLED",
      },
      cancellation: {
        refundAmount: 450,
        cancellationFee: 550,
      },
    });

    renderPage();

    await screen.findByRole("heading", {
      name: "AI Innovation Summit",
    });

    await user.click(
      screen.getByRole("button", {
        name: "Cancel Booking",
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Yes, Cancel Booking",
      })
    );

    expect(cancelBooking).toHaveBeenCalledWith(
      confirmedBooking.id
    );

    expect(
      await screen.findByText(/Booking cancelled successfully/)
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Cancellation summary")
    ).toBeInTheDocument();

    expect(screen.getByText("CANCELLED")).toBeInTheDocument();
  });

  it("should display an empty state when the customer has no bookings", async () => {
    vi.mocked(getMyBookings).mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByRole("heading", {
        name: "No bookings yet",
      })
    ).toBeInTheDocument();
  });

  it("should redirect unauthenticated users to login", async () => {
    renderPage(false);

    expect(
      await screen.findByRole("heading", {
        name: "LOGIN_REDIRECTED",
      })
    ).toBeInTheDocument();

    expect(getMyBookings).not.toHaveBeenCalled();
  });
});
