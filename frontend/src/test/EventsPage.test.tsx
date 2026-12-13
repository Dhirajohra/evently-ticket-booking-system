import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  MemoryRouter,
} from "react-router-dom";

import EventsPage from "../pages/EventsPage";

import { useAuth } from "../context/useAuth";

import type { AuthContextType } from "../context/auth-context";

import {
  getUpcomingEvents,
  searchEvents,
  type EventItem,
} from "../services/events.service";

vi.mock("../context/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../components/Navbar", () => ({
  default: () => <nav>Evently Navigation</nav>,
}));

vi.mock("../services/events.service", () => ({
  getUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const testEvent: EventItem = {
  id: "event-1",
  eventCode: "EVT-001",
  name: "AI Product Summit",
  venue: "VESIT Auditorium",
  category: "Technology",
  description: "Technology innovation event",
  imageUrl: null,
  startsAt: new Date(
    Date.now() + 10 * 24 * 60 * 60 * 1000
  ).toISOString(),
  ticketPrice: 500,
  totalSeats: 100,
  availableSeats: 100,
  status: "PUBLISHED",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function authenticatedUser(): AuthContextType {
  return {
    user: {
      id: "customer-1",
      name: "Test Customer",
      email: "customer@test.com",
      role: "CUSTOMER",
      createdAt: new Date().toISOString(),
    },
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  };
}

function renderEventsPage() {
  return render(
    <MemoryRouter>
      <EventsPage />
    </MemoryRouter>
  );
}

describe("Events Page", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue(authenticatedUser());

    vi.mocked(getUpcomingEvents).mockResolvedValue([testEvent]);
    vi.mocked(searchEvents).mockResolvedValue([testEvent]);
  });

  it("should load and display upcoming events", async () => {
    renderEventsPage();

    expect(
      await screen.findByRole("heading", {
        name: "AI Product Summit",
      })
    ).toBeInTheDocument();

    expect(getUpcomingEvents).toHaveBeenCalled();
    expect(searchEvents).toHaveBeenCalled();
  });

  it("should send text searches to the backend", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByRole("heading", {
      name: "AI Product Summit",
    });

    const searchInput = screen.getByPlaceholderText(
      "Search events, venues or categories..."
    );

    await user.type(searchInput, "VESIT");

    await waitFor(
      () => {
        expect(searchEvents).toHaveBeenLastCalledWith(
          expect.objectContaining({
            search: "VESIT",
          })
        );
      },
      { timeout: 4000 }
    );
  });

  it("should send category filters to the backend", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByRole("heading", {
      name: "AI Product Summit",
    });

    await user.selectOptions(
      screen.getByLabelText("Category"),
      "Technology"
    );

    await waitFor(() => {
      expect(searchEvents).toHaveBeenLastCalledWith(
        expect.objectContaining({
          category: "Technology",
        })
      );
    });
  });

  it("should send date and price filters to the backend", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByRole("heading", {
      name: "AI Product Summit",
    });

    await user.type(
      screen.getByLabelText("From date"),
      "2027-12-20"
    );

    await user.type(
      screen.getByLabelText("To date"),
      "2027-12-25"
    );

    await user.type(
      screen.getByLabelText("Minimum price (₹)"),
      "300"
    );

    await user.type(
      screen.getByLabelText("Maximum price (₹)"),
      "700"
    );

    await waitFor(
      () => {
        expect(searchEvents).toHaveBeenLastCalledWith(
          expect.objectContaining({
            startDate: "2027-12-20",
            endDate: "2027-12-25",
            minPrice: "300",
            maxPrice: "700",
          })
        );
      },
      { timeout: 4000 }
    );
  });

  it("should redirect unauthenticated users to login", () => {
    mockUseAuth.mockReturnValue({
      ...authenticatedUser(),
      user: null,
      isAuthenticated: false,
    });

    render(
      <MemoryRouter initialEntries={["/events"]}>
        <EventsPage />
      </MemoryRouter>
    );

    expect(window.location.pathname).not.toBe("/events");
  });
});
