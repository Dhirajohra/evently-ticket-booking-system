# Database design

## PostgreSQL and Prisma

The schema is defined in `backend/prisma/schema.prisma` and is managed through Prisma migrations. Production uses the Neon project `evently-production`, branch `production`, database `neondb`, in AWS Asia Pacific 1 (Singapore).

## Models

| Model | Purpose | Important relationships/fields |
|---|---|---|
| `User` | Customer and admin accounts | Unique email, password hash, `CUSTOMER`/`ADMIN` role; has bookings and events it created. |
| `Event` | Published event and ticket inventory | Unique event code, category, venue, start time, Decimal price, total/available seats, status, creator, cancellation policy, soft-delete timestamp. |
| `Booking` | Ticket reservation | Unique booking reference, user, event, quantity, booking-time price snapshot, payable total, status, idempotency key, policy snapshot. |
| `CancellationPolicy` | Policy configuration | Unique name, policy type, convenience-fee behavior and optional protection fields. |
| `CancellationRule` | Time-based refund rule | Policy, minimum/maximum hours before event, refund percentage, minimum fee. |
| `Cancellation` | Recorded cancellation calculation | One-to-one booking relation, cancellation type, fee, refund, policy/rule snapshots. |

## Enums

- `UserRole`: `CUSTOMER`, `ADMIN`.
- `EventStatus`: `DRAFT`, `PUBLISHED`, `CANCELLED`.
- `BookingStatus`: `CONFIRMED`, `CANCELLED`.
- `CancellationPolicyType`: `NON_REFUNDABLE`, `PROTECTION_ADDON`, `FLEXIBLE`.
- `CancellationType`: `CUSTOMER_CANCELLED`, `EVENT_CANCELLED`.

## Constraints and indexes

- `User.email` is unique.
- `Event.eventCode` is unique.
- `Booking.bookingReference` is unique.
- `(Booking.userId, Booking.idempotencyKey)` is unique.
- `Cancellation.bookingId` is unique, enforcing at most one cancellation row per booking.
- Foreign keys use restrictive delete behavior for core users/events/policies/bookings, protecting linked records.
- Indexes support event date/status and category/date queries, booking lookup by user/date and event/status, and cancellation policy/rule lookup.

## Cancellation rules seeded in production

The production database contains:

| Policy | Type | Rules |
|---|---|---|
| Non-refundable | `NON_REFUNDABLE` | No percentage rules. |
| Flexible Cancellation | `FLEXIBLE` | Three rules below. |

| Hours before event | Refund percentage |
|---|---:|
| 168 hours or more | 90% |
| 48 to less than 168 hours | 50% |
| 0 to less than 48 hours | 25% |

The project seed file `backend/prisma/seed.ts` uses upserts for the two policies and only inserts Flexible Cancellation rules when none exist for that policy. Use it for local development; the production seed was applied to the Neon database during deployment setup.

## Production migration record

The two migrations verified as applied to the Neon `production` branch:

1. `20261212165302_init`
2. `20261213084946_add_event_image_url`

## Verified production data snapshot

A live read-only query on 13 December 2026 returned:

| Table | Rows |
|---|---:|
| User | 3 |
| Event | 3 |
| Booking | 4 |
| Cancellation | 2 |
| CancellationPolicy | 2 |
| CancellationRule | 3 |

The four bookings consist of two `CONFIRMED` and two `CANCELLED` records. Production event seat counts matched the inspected local records at transfer time. This is a point-in-time snapshot, not a permanent count.
