# Test report

**Evidence date:** 13 December 2026. This report records the test output screenshots supplied for the Evently project. Re-run the commands before final handoff if code has changed since the screenshots were captured.

## Automated test summary

| Area | Test files | Tests | Result |
|---|---:|---:|---|
| Backend | 8 | 51 | Passed |
| Frontend | 8 | 36 | Passed |
| **Total** | **16** | **87** | **Passed in captured runs** |

## Backend test breakdown

The captured backend run showed these files and counts:

| Test file | Count |
|---|---:|
| `tests/auth/auth-middleware.test.ts` | 6 |
| `tests/database.test.ts` | 1 |
| `tests/events/event-admin.test.ts` | 8 |
| `tests/events/events.test.ts` | 11 |
| `tests/bookings/booking.test.ts` | 15 |
| `tests/app.test.ts` | 1 |
| `tests/auth/register.test.ts` | 5 |
| `tests/auth/login.test.ts` | 4 |
| **Total** | **51** |

The booking tests include validation, idempotency, capacity handling, cancellation behavior, and concurrency scenarios such as preventing overselling and duplicate seat restoration.

## Frontend test breakdown

The captured frontend run showed these files and counts:

| Test file | Count |
|---|---:|
| `src/test/events.service.test.ts` | 2 |
| `src/test/AuthProvider.test.tsx` | 4 |
| `src/test/EventDetailsPage.test.tsx` | 5 |
| `src/test/MyBookingsPage.test.tsx` | 5 |
| `src/test/AdminPage.test.tsx` | 7 |
| `src/test/bookings.service.test.ts` | 3 |
| `src/test/EventsPage.test.tsx` | 5 |
| `src/test/AuthPages.test.tsx` | 5 |
| **Total** | **36** |

The frontend tests cover auth state/forms, event listing and searching, event details/booking, booking history, admin event workflows, and API service functions.

## Build and schema checks captured during deployment preparation

| Check | Result in supplied terminal output |
|---|---|
| Backend `npm run typecheck` | Passed |
| Backend `npm run build` | Passed |
| `npx prisma validate` | Passed; schema valid |
| `npx prisma generate` | Passed; Prisma Client 7.10.1 generated |
| Frontend `npm run build` | Passed; Vite production bundle generated |
| Production `npx prisma migrate deploy` | Passed; both migrations applied |

The frontend `npm run lint` script exists, but no successful lint output was supplied for this report; it is not claimed as passed.

## Reproduction commands

Backend:

```bash
cd backend
npm test
npm run typecheck
npm run build
npx prisma validate
```

Frontend:

```bash
cd frontend
npm test
npm run build
npm run lint
```

## Screenshot evidence

- [`32-backend-test-results-51-passed.png`](screenshots/32-backend-test-results-51-passed.png)
- [`33-frontend-test-results-36-passed.png`](screenshots/33-frontend-test-results-36-passed.png)

## Limitations

This report records the test outputs that were captured and supplied. It is not a coverage report; no coverage percentage is claimed. It does not assert that every production scenario has been exhaustively tested. The live deployment should be smoke-tested again immediately before the assessment handoff.
