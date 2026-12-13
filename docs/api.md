# API documentation

Base URL (production): `https://evently-api-phi.vercel.app/api`  
Local base URL: `http://localhost:5000/api`

## Authentication

Public endpoints:

- `POST /auth/register`
- `POST /auth/login`

Protected routes require a JWT bearer token:

```http
Authorization: Bearer <JWT>
```

Event-management mutations and the cancellation-policy list require the `ADMIN` role. Registration is the customer-facing route; do not send a client-selected ADMIN role. Admin privileges are assigned through controlled database administration.

### Register

`POST /auth/register`

```json
{
  "name": "Sample Customer",
  "email": "customer@example.com",
  "password": "use-a-strong-password"
}
```

The exact validation rules are defined in `backend/src/modules/auth/auth.schema.ts`.

### Login

`POST /auth/login`

```json
{
  "email": "customer@example.com",
  "password": "the-account-password"
}
```

The successful response provides the authenticated user and JWT according to the auth controller/service response shape.

## Health

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/health/ready` | Public |

`GET /health` reports API process health. `GET /health/ready` runs a database query and returns a readiness status.

## Events

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/events` | Authenticated | Upcoming published events. |
| GET | `/events/search` | Authenticated | Filter/search events. |
| POST | `/events` | ADMIN | Create event. |
| PUT | `/events/:id` | ADMIN | Update event. |
| POST | `/events/:id/add-seats` | ADMIN | Add seats. |
| DELETE | `/events/:id` | ADMIN | Soft-delete event. |
| GET | `/events/cancellation-policies` | ADMIN | List policies for admin UI. |

Search query parameters used by the frontend:

| Parameter | Meaning |
|---|---|
| `name` | Partial/field search for event name. |
| `venue` | Search venue. |
| `category` | Filter/search category. |
| `startDate` | Lower date boundary. |
| `endDate` | Upper date boundary. |
| `minPrice` | Minimum ticket price. |
| `maxPrice` | Maximum ticket price. |

The frontend performs name, venue, and category search as separate requests and merges unique events by ID. It combines category/date/price filters with each request.

The event create/update schema includes event code, name, venue, category, description, optional image URL, start date/time, ticket price, total capacity (creation), and cancellation-policy ID. The Zod schema in the backend is authoritative for required fields and validation.

Example event object shape (illustrative):

```json
{
  "eventCode": "EVT-2027-010",
  "name": "Sample Technology Meetup",
  "venue": "VESIT Auditorium, Chembur, Mumbai",
  "category": "Technology",
  "description": "A sample technology event.",
  "imageUrl": null,
  "startsAt": "2027-02-15T10:00:00.000Z",
  "ticketPrice": 499,
  "totalSeats": 100,
  "cancellationPolicyId": "<policy-uuid>"
}
```

`DELETE /events/:id` is implemented as a soft delete; it records deletion state rather than physically removing the row.

## Bookings

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/bookings` | Authenticated | Create a booking. |
| GET | `/bookings/my-bookings` | Authenticated | Get the current user's bookings. |
| POST | `/bookings/:id/cancel` | Authenticated owner | Cancel the specified booking. |

### Create booking

`POST /bookings`

```json
{
  "eventId": "<event-uuid>",
  "ticketQuantity": 2,
  "idempotencyKey": "<unique-request-key>"
}
```

Booking service behavior:

1. If a matching `(userId, idempotencyKey)` request already exists with the same event and quantity, it returns the prior booking as a replay.
2. Reuse of the same key for a different event or quantity is treated as an idempotency conflict.
3. Seats are reserved using a conditional update inside a database transaction. Booking is allowed only for a published, non-deleted future event with enough seats.
4. The booking records the unit price and totals at booking time, plus a cancellation-policy snapshot.

### Booking history

`GET /bookings/my-bookings` returns the authenticated user's bookings, including associated event and cancellation details, ordered newest first.

### Cancel booking

`POST /bookings/:id/cancel`

The authenticated user must own the booking. A booking cannot be cancelled more than once or after the event has started. Cancellation fee/refund calculations are based on the policy snapshot and applicable time-window rule. A successful cancellation records the result and restores the seats.

## Error handling

The controllers use structured error keys such as `VALIDATION_ERROR`, `AUTHENTICATION_REQUIRED`, `EVENT_NOT_FOUND`, `EVENT_CODE_ALREADY_EXISTS`, and `INTERNAL_SERVER_ERROR`. The exact error response for booking/cancellation outcomes is defined by the relevant controller and service.

## Implementation source of truth

- `backend/src/modules/auth/auth.routes.ts`
- `backend/src/modules/events/events.routes.ts`
- `backend/src/modules/events/events.schema.ts`
- `backend/src/modules/bookings/booking.routes.ts`
- `backend/src/modules/bookings/booking.schema.ts`
