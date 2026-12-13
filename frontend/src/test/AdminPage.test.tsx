
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
  Route,
  Routes,
} from "react-router-dom";

import AdminPage from "../pages/AdminPage";
import { useAuth } from "../context/useAuth";

import type { AuthContextType } from "../context/auth-context";

import {
  addSeats,
  createEvent,
  deleteEvent,
  getCancellationPolicies,
  getUpcomingEvents,
  updateEvent,
  type CancellationPolicy,
  type EventItem,
} from "../services/events.service";

vi.mock("../context/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../components/Navbar", () => ({
  default: () => <nav>Evently Navigation</nav>,
}));

vi.mock("../services/events.service", () => ({
  addSeats: vi.fn(),
  createEvent: vi.fn(),
  deleteEvent: vi.fn(),
  getCancellationPolicies: vi.fn(),
  getUpcomingEvents: vi.fn(),
  updateEvent: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const testPolicy: CancellationPolicy = {
  id: "policy-001",
  name: "Flexible Cancellation",
  type: "FLEXIBLE",
  protectionFeePerTicket: null,
  protectionCutoffHours: null,
  protectionRefundPercentage: null,
  refundConvenienceFee: false,
};

const testEvent: EventItem = {
  id: "event-001",
  eventCode: "EVT-001",
  name: "AI Innovation Summit",
  venue: "VESIT Auditorium",
  category: "Technology",
  description: "Technology event",
  imageUrl: null,
  startsAt: "2027-12-20T10:00:00.000Z",
  ticketPrice: 500,
  totalSeats: 100,
  availableSeats: 80,
  cancellationPolicyId: testPolicy.id,
  status: "PUBLISHED",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

function createAuth(
  role: "ADMIN" | "CUSTOMER" | null
): AuthContextType {
  return {
    user: role
      ? {
          id: "user-001",
          name: "Test User",
          email: "test@example.com",
          role,
          createdAt: new Date().toISOString(),
        }
      : null,
    isAuthenticated: Boolean(role),
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  };
}

function renderAdmin(role: "ADMIN" | "CUSTOMER" | null = "ADMIN") {
  mockUseAuth.mockReturnValue(createAuth(role));

  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route
          path="/login"
          element={<h1>LOGIN_REDIRECTED</h1>}
        />
        <Route
          path="/events"
          element={<h1>EVENTS_REDIRECTED</h1>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("Admin Dashboard", () => {
  beforeEach(() => {
    vi.mocked(addSeats).mockReset();
    vi.mocked(createEvent).mockReset();
    vi.mocked(deleteEvent).mockReset();
    vi.mocked(getCancellationPolicies).mockReset();
    vi.mocked(getUpcomingEvents).mockReset();
    vi.mocked(updateEvent).mockReset();

    vi.mocked(getCancellationPolicies).mockResolvedValue([
      testPolicy,
    ]);

    vi.mocked(getUpcomingEvents).mockResolvedValue([
      testEvent,
    ]);

    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn(),
    });
  });

  it("should redirect unauthenticated users to login", async () => {
    renderAdmin(null);

    expect(
      await screen.findByRole("heading", {
        name: "LOGIN_REDIRECTED",
      })
    ).toBeInTheDocument();

    expect(getUpcomingEvents).not.toHaveBeenCalled();
  });

  it("should prevent customers from accessing the admin dashboard", async () => {
    renderAdmin("CUSTOMER");

    expect(
      await screen.findByRole("heading", {
        name: "EVENTS_REDIRECTED",
      })
    ).toBeInTheDocument();

    expect(getUpcomingEvents).not.toHaveBeenCalled();
  });

  it("should load the admin dashboard and event list", async () => {
    renderAdmin();

    expect(
      await screen.findByRole("heading", {
        name: "Admin Dashboard",
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByText("AI Innovation Summit")
    ).toBeInTheDocument();

    expect(getUpcomingEvents).toHaveBeenCalled();
    expect(getCancellationPolicies).toHaveBeenCalled();
  });

  it("should create a new event with valid form data", async () => {
    const user = userEvent.setup();

    vi.mocked(createEvent).mockResolvedValue(testEvent);

    renderAdmin();

    await screen.findByText("AI Innovation Summit");

    await user.type(
      screen.getByLabelText("Event Code"),
      "new-event-001"
    );

    await user.type(
      screen.getByLabelText("Event Name"),
      "New Technology Summit"
    );

    await user.selectOptions(
      screen.getByLabelText("Category"),
      "Technology"
    );

    await user.type(
      screen.getByLabelText("Venue"),
      "Mumbai Convention Centre"
    );

    fireEvent.change(
      screen.getByLabelText("Event Date and Time"),
      {
        target: {
          value: "2099-06-01T10:00",
        },
      }
    );

    await user.type(
      screen.getByLabelText("Ticket Price (₹)"),
      "500"
    );

    await user.type(
      screen.getByLabelText("Total Seats"),
      "200"
    );

    await user.selectOptions(
      screen.getByLabelText("Cancellation Policy"),
      testPolicy.id
    );

    await user.click(
      screen.getByRole("button", {
        name: "Create Event",
      })
    );

    await waitFor(() => {
      expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: "NEW-EVENT-001",
          name: "New Technology Summit",
          venue: "Mumbai Convention Centre",
          ticketPrice: 500,
          totalSeats: 200,
          cancellationPolicyId: testPolicy.id,
        })
      );
    });

    expect(
      await screen.findByText("Event created successfully!")
    ).toBeInTheDocument();
  });

  it("should add seats to an existing event", async () => {
    const user = userEvent.setup();

    vi.mocked(addSeats).mockResolvedValue({
      ...testEvent,
      totalSeats: 105,
      availableSeats: 85,
    });

    renderAdmin();

    await screen.findByText("AI Innovation Summit");

    await user.type(
      screen.getByLabelText(
        "Additional seats for AI Innovation Summit"
      ),
      "5"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Add Seats",
      })
    );

    await waitFor(() => {
      expect(addSeats).toHaveBeenCalledWith(
        testEvent.id,
        5
      );
    });

    expect(
      await screen.findByText(
        "5 additional seats added successfully!"
      )
    ).toBeInTheDocument();
  });

  it("should update an existing event", async () => {
    const user = userEvent.setup();

    vi.mocked(updateEvent).mockResolvedValue({
      ...testEvent,
      name: "Updated AI Summit",
    });

    renderAdmin();

    await screen.findByText("AI Innovation Summit");

    await user.click(
      screen.getByRole("button", { name: "Edit" })
    );

    expect(
      screen.getByRole("heading", {
        name: "Update Event",
      })
    ).toBeInTheDocument();

    const nameInput = screen.getByLabelText("Event Name");

    await user.clear(nameInput);
    await user.type(nameInput, "Updated AI Summit");

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    await waitFor(() => {
      expect(updateEvent).toHaveBeenCalledWith(
        testEvent.id,
        expect.objectContaining({
          name: "Updated AI Summit",
          eventCode: "EVT-001",
        })
      );
    });

    expect(
      await screen.findByText("Event updated successfully!")
    ).toBeInTheDocument();
  });

  it("should delete an event after confirmation", async () => {
    const user = userEvent.setup();

    vi.mocked(deleteEvent).mockResolvedValue(testEvent);

    renderAdmin();

    await screen.findByText("AI Innovation Summit");

    await user.click(
      screen.getByRole("button", { name: "Delete" })
    );

    expect(
      screen.getByRole("dialog")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Yes, Delete Event",
      })
    );

    await waitFor(() => {
      expect(deleteEvent).toHaveBeenCalledWith(testEvent.id);
    });

    expect(
      await screen.findByText(
        '"AI Innovation Summit" was removed from upcoming events.'
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByText("AI Innovation Summit")
    ).not.toBeInTheDocument();
  });
});
