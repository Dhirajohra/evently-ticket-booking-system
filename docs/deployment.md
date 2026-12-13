# Deployment guide

## Production architecture

- React + Vite frontend: Vercel project `evently-frontend`.
- Express API: Vercel project `evently-api`.
- PostgreSQL: Neon project `evently-production`, branch `production`, database `neondb`.
- Git source: public GitHub repository, branch `main`.

See [the updated deployment architecture diagram](diagrams/06-deployment-architecture.png).

## Public URLs

- Frontend: https://evently-frontend-two.vercel.app
- API base: https://evently-api-phi.vercel.app/api
- API health: https://evently-api-phi.vercel.app/api/health
- Database readiness: https://evently-api-phi.vercel.app/api/health/ready
- GitHub: https://github.com/Dhirajohra/evently-ticket-booking-system

## Vercel frontend project

| Setting | Value |
|---|---|
| Project | `evently-frontend` |
| Root directory | `frontend` |
| Framework | Vite |
| Install | `npm install` |
| Build | `npm run build` |
| Output | `dist` |
| Environment | `VITE_API_URL=https://evently-api-phi.vercel.app/api` |

`VITE_API_URL` is a frontend variable that is embedded in browser code; it is a public API base URL, not a secret. The production environment must be selected and the project redeployed after changing it.

## Vercel backend project

| Setting | Value |
|---|---|
| Project | `evently-api` |
| Root directory | `backend` |
| Framework | Express |
| Install | `npm install` |
| Build | `npm run build` |
| Entry/export | `src/app.ts` exports the Express app as default |

Backend environment variables:

| Variable | Value/source | Sensitivity |
|---|---|---|
| `DATABASE_URL` | Neon pooled URL (host includes `-pooler`) | Secret |
| `DATABASE_URL_UNPOOLED` | Neon direct URL (host has no `-pooler`) | Secret |
| `JWT_SECRET` | Fresh random signing secret | Secret |
| `JWT_EXPIRES_IN` | Configured token expiry | Config/private deployment value |
| `FRONTEND_ORIGIN` | Exact deployed frontend origin | Public origin/config |

Do not document or commit actual values. Rotate credentials that have been exposed. `FRONTEND_ORIGIN` must match the browser origin exactly; it must not include `/api` or a trailing slash.

## Neon connection modes

- **Pooled (`DATABASE_URL`):** used by the API runtime and intended for serverless connection reuse.
- **Direct (`DATABASE_URL_UNPOOLED`):** used for Prisma migrations and operations that need a direct PostgreSQL session.

Both connection strings point to the same Neon database and branch. Their hostnames differ by the `-pooler` component.

## Applying migrations

From the backend directory, expose the direct connection URL to the Prisma CLI without placing it in source control:

```bash
read -s -p "Paste DIRECT Neon URL: " DATABASE_URL_UNPOOLED
echo
export DATABASE_URL_UNPOOLED
npx prisma migrate deploy
unset DATABASE_URL_UNPOOLED
```

The migrations verified on the production branch are `20261212165302_init` and `20261213084946_add_event_image_url`. Do not use `migrate reset` or `db push` against production.

## CORS and frontend API configuration

The backend reads `FRONTEND_ORIGIN` and defaults locally to `http://localhost:5173`. Set the production value to the exact frontend Vercel domain, then redeploy the backend so it takes effect. The frontend reads `VITE_API_URL`; Vite values are captured at build time, so redeploy the frontend after changing it.

## Deployment smoke test

1. `GET /api/health` returns an `ok` status.
2. `GET /api/health/ready` returns database `connected`.
3. Frontend loads and event requests reach the API.
4. Customer can register/login and open My Bookings.
5. Admin account can open the dashboard and manage events.
6. Booking changes seat availability once; cancellation records refund calculation and restores seats once.

## Rollback / recovery note

Vercel supports redeploying a previous known-good deployment. Database schema rollback should be handled with a reviewed forward migration or a Neon restore/branch workflow; do not blindly reset the production database. Keep a backup/snapshot before high-risk schema changes.
