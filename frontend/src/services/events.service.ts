
import api from "../lib/api";

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  cancellationPolicyId?: string;
  description: string | null;
  imageUrl: string | null;
  startsAt: string;
  ticketPrice: number | string;
  totalSeats: number;
  availableSeats: number;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

interface UpcomingEventsResponse {
  events: EventItem[];
}

// FETCH UPCOMING EVENTS
export async function getUpcomingEvents(): Promise<EventItem[]> {
  const response = await api.get<UpcomingEventsResponse>("/events");

  return response.data.events;
}

export interface CancellationPolicy {
  id: string;
  name: string;
  type: "NON_REFUNDABLE" | "FLEXIBLE" | "PROTECTION_ADDON";
  protectionFeePerTicket: number | string | null;
  protectionCutoffHours: number | null;
  protectionRefundPercentage: number | string | null;
  refundConvenienceFee: boolean;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description?: string;
  imageUrl: string | null;
  startsAt: string;
  ticketPrice: number;
  totalSeats: number;
  cancellationPolicyId: string;
}

// FETCH CANCELLATION POLICIES
export async function getCancellationPolicies(): Promise<CancellationPolicy[]> {
  const response = await api.get<{
    policies: CancellationPolicy[];
  }>("/events/cancellation-policies");

  return response.data.policies;
}
export interface SearchEventsFilters {
  search?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

interface SearchEventsResponse {
  events: EventItem[];
  count: number;
}

// SEARCH EVENTS THROUGH BACKEND API
export async function searchEvents(
  filters: SearchEventsFilters
): Promise<EventItem[]> {
  const {
    search,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
  } = filters;

  const params: Record<string, string> = {};

  if (category && category !== "All") {
    params.category = category;
  }

  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  if (minPrice !== undefined && minPrice !== "") {
    params.minPrice = minPrice;
  }
  if (maxPrice !== undefined && maxPrice !== "") {
    params.maxPrice = maxPrice;
  }

  const request = async (
    extraParams: Record<string, string> = {}
  ): Promise<EventItem[]> => {
    const response = await api.get<SearchEventsResponse>(
      "/events/search",
      {
        params: {
          ...params,
          ...extraParams,
        },
      }
    );

    return response.data.events;
  };

  const query = search?.trim();

  // No text search: apply the selected filters directly.
  if (!query) {
    return request();
  }

  // Search the name, venue and category independently.
  // Merge the results to provide OR-style text searching.
  const fields = ["name", "venue", "category"] as const;

  const results = await Promise.all(
    fields.map((field) =>
      request({ [field]: query })
    )
  );

  const uniqueEvents = new Map<string, EventItem>();

  results.flat().forEach((event) => {
    uniqueEvents.set(event.id, event);
  });

  return Array.from(uniqueEvents.values());
}

// CREATE EVENT (ADMIN)
export async function createEvent(
  payload: CreateEventPayload
): Promise<EventItem> {
  const response = await api.post<{
    message: string;
    event: EventItem;
  }>("/events", payload);

  return response.data.event;
}

export interface UpdateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  imageUrl: string | null;
  startsAt: string;
  ticketPrice: number;
  cancellationPolicyId: string;
}

interface EventMutationResponse {
  message: string;
  event: EventItem;
}

// UPDATE EVENT
export async function updateEvent(
  eventId: string,
  payload: UpdateEventPayload
): Promise<EventItem> {
  const response = await api.put<EventMutationResponse>(
    `/events/${eventId}`,
    payload
  );

  return response.data.event;
}

// DELETE EVENT (backend performs a soft delete)
export async function deleteEvent(
  eventId: string
): Promise<EventItem> {
  const response = await api.delete<EventMutationResponse>(
    `/events/${eventId}`
  );

  return response.data.event;
}

// ADD SEATS TO EVENT
export async function addSeats(
  eventId: string,
  seats: number
): Promise<EventItem> {
  const response = await api.post<EventMutationResponse>(
    `/events/${eventId}/add-seats`,
    { seats }
  );

  return response.data.event;
}