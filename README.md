# WayPadi

WayPadi's Next.js App Router frontend, wired to the `waypadi_backend` API for
authentication and the live ride-hailing domains.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Start the backend on
`http://localhost:4000` first (or set `NEXT_PUBLIC_API_BASE_URL`).

> **Run only one Next.js server per checkout.** `next dev` and `next start`
> both write to the same `.next` directory. If both run at once, one of them
> overwrites the other's build and its CSS chunks can return HTTP 500, so every
> page renders unstyled. Pick one mode: for local work run `npm run dev` (and
> stop any `npm start` process); to preview a production build, stop the dev
> server, run `npm run build`, then `npm start`. To check what is already
> running, use `lsof -nP -iTCP:3000 -sTCP:LISTEN`.

## Authentication

Auth is served by the `waypadi_backend` project over `NEXT_PUBLIC_API_BASE_URL`
(default `http://localhost:4000/api/v1`), so start the backend before using
`/login`, `/register`, `/verify`, `/forgot-password`, `/reset-password`, or
`/profile`.

Web sessions use HTTP-only cookies set by the API. Mutating requests send the
CSRF token from the readable `wp_csrf` cookie, and expired access tokens are
refreshed automatically. See [`docs/api-contract.md`](docs/api-contract.md) for
endpoints and payloads.

After login, registration or verification the UI lands on a role home instead
of `/profile`: admins go to `/admin`, drivers to `/driver/trips` (My rides with
a Publish CTA), and everyone else to `/rides`. An explicit `next` query param
still wins, and `/profile` stays reachable from the account menu.

For local registration the backend must run with `OTP_DEV_MODE=true`; the
6-digit registration code is written to the backend log. Password-reset and
email-verification responses also include a `devCode` in development.

> The backend currently creates no registration OTP, so the full
> register → verify flow cannot complete until that backend bug is fixed. The
> frontend implements the intended contract and surfaces the error.

## Wired features

- Auth: register (two-step), login, logout, logout-all, refresh, password reset,
  password change, email verification, session management.
- Profile at `/profile`.
- Bookings at `/bookings`: passenger and driver views, approve/decline/cancel,
  pay, message, review.
- Payments at `/payments/[id]` and `/payments/history`.
- Notifications: header bell, `/notifications`.
- Messaging: `/messages` and `/messages/[id]`.
- Reviews: `/reviews/[id]`.
- Safety: `/safety` report and block tools.
- Driver hub at `/driver`: application, eligibility, verification documents
  (presigned uploads), vehicles, verification history.
- Marketplace: ride search, ride requests, driver offers, seat bookings and
  driver trip management use the backend API.
- Maps: Google Places-powered place search, route previews and directions.
  Ride creation computes route geometry on the backend.
- Live tracking: drivers can explicitly share GPS during an in-progress trip;
  passengers with an in-progress booking can view the latest point.

Admin, payout, and health endpoints have typed wrappers in `src/lib/api` but no
screens yet.

## Integration configuration

- Set backend `GOOGLE_MAPS_API_KEY` for Places Text Search and Routes API. Map
  creation/search will report an API error until this credential and its APIs
  are enabled.
- Set `NEXT_PUBLIC_MAPS_API_KEY` for embedded maps; restrict it by website
  referrer and the Maps Embed API. This key is public by design; never use the
  backend key in the browser.
- Enable Redis (`REDIS_ENABLED=true`) for live tracking. It stores only the
  latest GPS point, expiring after 60 seconds without an update.
- Paystack checkout can use backend mock mode locally; use sandbox credentials
  and verified webhooks for integration testing. Do not expose the Paystack
  secret key to the browser.

## Project structure

```text
src/
  app/                  # Next.js routes, root layout, and global styles
  components/
    auth/                # Auth forms and session provider
    bookings/            # Passenger/driver booking actions
    driver/              # Driver application, documents, vehicles
    messages/            # Conversation list and thread
    notifications/       # Bell and notifications page
    payments/            # Payment status and history
    reviews/             # Review lists
    safety/              # Report and block tools
    site/                # Shared site header, account menu, footer
    ui/                  # Small reusable brand, button, field components
  features/              # Marketplace ride and request pages
  lib/
    api/                 # Typed API client, endpoints, wrappers, schemas
```

Styling uses Tailwind CSS v4 utilities, with shared theme tokens in
`src/app/globals.css`.
