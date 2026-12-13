# Architecture and design notes

## Application shape

Evently is implemented as a React single-page application calling a modular Express API. The API is divided into three business modules: authentication, events, and bookings. Middleware verifies JWTs and enforces role checks. Prisma is the persistence layer over PostgreSQL.

## Runtime request path

1. A customer or administrator opens the React app from Vercel.
2. The frontend API client uses `VITE_API_URL` and attaches the stored JWT as a bearer token when available.
3. The Vercel Express function receives the `/api` request.
4. Authentication middleware verifies the token; event-admin routes also check the ADMIN role.
5. A controller validates request data with Zod and calls the corresponding service.
6. The service performs reads or transactions through Prisma and PostgreSQL.
7. The API returns JSON; the React app updates the visible page.

## Backend modules

- **Auth:** customer registration, password hashing, login, and JWT issuance.
- **Events:** upcoming event listing, search/filter, creation, update, seat addition, soft deletion, and policy lookup.
- **Bookings:** booking creation, idempotency, booking history, cancellation validation, seat restoration, and cancellation records.

## Booking consistency

Seat reservation is an atomic conditional update within a Prisma transaction. The update checks event state, start time, and current availability before decrementing available seats. The booking row is created in the same transaction. If the reservation condition is not satisfied, a booking is not created and seat availability is unchanged.

Idempotency is enforced by a composite unique constraint on `(userId, idempotencyKey)`. The booking service checks whether a request with the key already exists and verifies whether its event and quantity match before returning the existing result.

## Cancellation consistency

Cancellation verifies booking existence, ownership, current status, and that the event has not started. It calculates the applicable fee/refund using the event's cancellation policy and its rules, writes a cancellation record, marks the booking cancelled, and restores the reserved capacity transactionally. The refund value is a calculation/record; no payment processor is configured in this project evidence.

## Diagrams

- `01-system-architecture.png` — logical system components.
- `02a-dfd-level-0-context.png` — context-level data flow.
- `02b-dfd-level-1.png` — decomposed data flow.
- `02c-registration-login-flow.png` — authentication flow.
- `02d-ticket-booking-flow.png` — booking process.
- `02e-customer-ticket-cancellation-flow.png` — customer cancellation process.
- `03-database-erd.png` — entity relationships.
- `04-ticket-booking-sequence.png` — booking sequence.
- `05a-customer-cancellation-sequence.png` — cancellation sequence.
- `05b-admin-event-cancellation-sequence.png` — admin event-cancellation design flow.
- `06-deployment-architecture.png` — updated live deployment topology (Vercel + Neon).

Some flow diagrams express design/business logic rather than proof of a separate deployed subsystem. The current deployed API routes are documented in [API documentation](api.md). The initial deployment concept is retained as `06-deployment-architecture-initial-design.png` for traceability only; it is not the current deployment topology.
