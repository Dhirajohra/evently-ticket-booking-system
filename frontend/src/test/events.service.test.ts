import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import api from "../lib/api";

import {
  searchEvents,
  type EventItem,
} from "../services/events.service";

vi.mock("../lib/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const eventOne: EventItem = {
  id: "event-1",
  eventCode: "EVT-001",
  name: "AI Innovation Summit",
  venue: "VESIT",
  category: "Technology",
  description: "AI event",
  imageUrl: null,
  startsAt: "2027-12-20T10:00:00.000Z",
  ticketPrice: 500,
  totalSeats: 100,
  availableSeats: 100,
  status: "PUBLISHED",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const eventTwo: EventItem = {
  ...eventOne,
  id: "event-2",
  eventCode: "EVT-002",
  name: "Technology Expo",
  venue: "Mumbai Convention Centre",
};

describe("Event Search Service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it("should apply category and price filters through the API", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        events: [eventOne],
        count: 1,
      },
    } as never);

    const result = await searchEvents({
      category: "Technology",
      minPrice: "300",
      maxPrice: "700",
    });

    expect(api.get).toHaveBeenCalledWith(
      "/events/search",
      {
        params: {
          category: "Technology",
          minPrice: "300",
          maxPrice: "700",
        },
      }
    );

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("event-1");
  });

  it("should search event names, venues and categories and remove duplicates", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({
        data: { events: [eventOne], count: 1 },
      } as never)
      .mockResolvedValueOnce({
        data: { events: [eventTwo], count: 1 },
      } as never)
      .mockResolvedValueOnce({
        data: { events: [eventOne, eventTwo], count: 2 },
      } as never);

    const results = await searchEvents({
      search: "AI",
      category: "Technology",
      minPrice: "300",
    });

    expect(api.get).toHaveBeenCalledTimes(3);

    expect(api.get).toHaveBeenNthCalledWith(
      1,
      "/events/search",
      {
        params: {
          category: "Technology",
          minPrice: "300",
          name: "AI",
        },
      }
    );

    expect(results).toHaveLength(2);
    expect(
      results.map((event: EventItem) => event.id).sort()
    ).toEqual(["event-1", "event-2"]);
  });
});
