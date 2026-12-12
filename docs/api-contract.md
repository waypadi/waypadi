# WayPadi API Contract

_Last updated: frontend wiring of live backend domains._

The `waypadi_backend` NestJS API is authoritative. This document describes the
contract the Next.js frontend consumes; when the backend changes, update the
frontend API layer and this file together.

Base URL: `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:4000/api/v1`).

## Response envelope

Every successful API response is wrapped:

```json
{ "data": { "...": "payload" } }
```

`src/lib/api/client.ts` unwraps `data` before returning payloads. Empty success
bodies (`201`/`204`) resolve to `undefined`.

List endpoints use a cursor envelope:

```ts
{ items: T[]; nextCursor: string | null }
```

The current backend always returns `nextCursor: null` and caps lists server-side.

Errors use problem-details:

```ts
{
  type: string;
  title: string;
  status: number;
  code: string;
  detail: string;
  instance: string;
  requestId: string;
  details?: unknown;
}
```

`ApiError` surfaces `detail` (falling back to `title`, then `code`).

## Web session cookies

| Cookie | Path | Purpose |
| --- | --- | --- |
| `wp_access` | `/api/v1` | Short-lived access token (default 15m) |
| `wp_refresh` | `/api/v1/auth` | Refresh token (default 7d) |
| `wp_csrf` | `/` | Readable CSRF token for mutating requests |

All unsafe cookie-authenticated requests (`POST`/`PATCH`/`PUT`/`DELETE`) send
`x-csrf-token` copied from the readable `wp_csrf` cookie. The client injects it
automatically. `wp_csrf` rotates when the session is refreshed.

On `401`, the client performs a single-flight `POST /auth/refresh` and retries
the original request once. Credential-entry endpoints (`login`, `register`,
`register/verify`, `register/resend`, `otp/*`, `password/reset`) are excluded so
a bad credential is reported directly. Session-bound calls use the
refresh-and-retry path.

## Authentication

| Purpose | Request |
| --- | --- |
| Register (step 1) | `POST /auth/register` `{ firstName, lastName, email?, phone, password, clientType: "web" }` |
| Register (step 2) | `POST /auth/register/verify` `{ phone, code, clientType: "web" }` |
| Resend registration code | `POST /auth/register/resend` `{ phone }` |
| Login | `POST /auth/login` `{ phone \| email, password, clientType: "web" }` |
| Refresh session | `POST /auth/refresh` |
| Logout | `POST /auth/logout` |
| Logout all devices | `POST /auth/logout-all` |
| Current user | `GET /users/me` |
| Update profile | `PATCH /users/me` `{ firstName?, lastName?, email? }` |
| Delete account | `DELETE /users/me` |
| Request OTP | `POST /auth/otp/request` `{ phone \| email, purpose }` |
| Verify OTP | `POST /auth/otp/verify` `{ challengeId, code }` → `{ verificationToken }` |
| Reset password | `POST /auth/password/reset` `{ verificationToken, newPassword }` |
| Change password | `POST /auth/password/change` `{ currentPassword, newPassword }` |
| List sessions | `GET /auth/sessions` |
| Revoke session | `DELETE /auth/sessions/:id` |
| Request email verification | `POST /auth/email/verification/request` |
| Confirm email verification | `POST /auth/email/verification/confirm` `{ challengeId, code }` |

`clientType: "web"` on registration/login makes the API set cookies and return
CSRF/expiry metadata instead of tokens in the body.

### Registration is two-step

1. `POST /auth/register` validates details, creates an **unverified** user, and
   is intended to send a 6-digit OTP. It responds
   `{ verificationRequired: true, phone, message }` and does **not** create a
   session.
2. `POST /auth/register/verify` with `{ phone, code, clientType: "web" }`
   activates the account, marks the phone verified, and issues session cookies.

The UI redirects to `/verify?channel=phone|email` after step 1 and to the
signed-in role home after step 2: `/admin` for admins, `/driver/trips` for
drivers, and `/rides` for everyone else. An explicit `next` query param still
takes precedence.

> **Backend bug:** `register` and `register/resend` call the public
> `otp/request` helper with `purpose: "registration"`, and that helper rejects
> existing accounts. The exception is swallowed by `register`, so no
> registration code is created or delivered. `register/resend` returns
> `409 ACCOUNT_EXISTS` for unverified users. The frontend implements the
> intended contract and surfaces the backend error.

Login does not currently require a verified phone.

### Password and OTP rules

Passwords are 8–128 characters and must contain at least one letter and one
number. Confirmation fields are browser-only and never sent.

OTP purposes are `registration`, `login`, and `password_reset`. Codes are 6
digits and valid for 5 minutes. Responses include `devCode` when the backend runs
with `OTP_DEV_MODE=true`; registration and resend do not return it (it is logged
by the backend). The UI shows a development hint only when `devCode` is present.

## Users

| Purpose | Request |
| --- | --- |
| Current user | `GET /users/me` |
| Update profile | `PATCH /users/me` |
| Delete account | `DELETE /users/me` |
| Admin: set account status | `PATCH /admin/users/:id/status` `{ status: "active" \| "suspended" \| "deactivated" }` |

`User` responses include `id`, `phone`, `phoneVerifiedAt`, `email`,
`emailVerifiedAt`, `status`, `roles`, and `profile`
(`firstName`, `lastName`, `avatarKey`, `ratingAvg`, `ratingCount`).

## Bookings

| Purpose | Request |
| --- | --- |
| Create direct booking | `POST /bookings` + optional `idempotency-key` header |
| My bookings (passenger) | `GET /bookings/me` |
| Bookings on my rides (driver) | `GET /bookings/driver` |
| Booking detail | `GET /bookings/:id` |
| Driver approves | `POST /bookings/:id/approve` |
| Driver declines | `POST /bookings/:id/decline` `{ reason? }` |
| Passenger/driver cancels | `POST /bookings/:id/cancel` `{ reason? }` |

Create payload:

```ts
{
  rideOfferId: string;
  seats: number;            // 1–4
  pickupLabel: string;
  pickupAddress: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLabel: string;
  dropoffAddress: string;
  dropoffLat?: number;
  dropoffLng?: number;
  paymentMethod?: 'ONLINE';
}
```

Statuses: `PENDING_DRIVER_APPROVAL`, `PENDING_PAYMENT`, `CONFIRMED`,
`IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `DECLINED`, `NO_SHOW`.

Payment statuses: `NOT_REQUIRED`, `UNPAID`, `PENDING`, `PAID`, `FAILED`,
`REFUNDED`, `PARTIALLY_REFUNDED`. A payment can only be started while the
booking is `PENDING_PAYMENT`.

The API has no public ride-offer search or create controller yet, so the
frontend cannot create a booking from live data. `createBooking` and the booking
actions are ready for when that controller lands.

## Payments

| Purpose | Request |
| --- | --- |
| Create payment intent | `POST /payments` + optional `idempotency-key` |
| Payment detail | `GET /payments/:id` (includes `booking.rideOffer`) |
| Provider webhook | `POST /payments/webhooks/:provider` (server-to-server) |
| Refund | `POST /payments/:id/refunds` (admin only) |

Create payload: `{ bookingId, provider?: "paystack", method?, callbackUrl? }`.
The response includes `authorizationUrl` while `status === "pending"`; the UI
sends the payer there. Amounts are integer kobo.

There is no per-user payment-list endpoint. `/payments/history` derives payment
state from `GET /bookings/me`.

## Drivers

| Purpose | Request |
| --- | --- |
| Apply | `POST /drivers/apply` `{ licenseNumber, licenseExpiry: "YYYY-MM-DD", yearsExperience? }` |
| My driver profile | `GET /drivers/me` (404 `DRIVER_PROFILE_NOT_FOUND` before applying) |
| Update details | `PATCH /drivers/me` (blocked once approved/suspended) |
| Eligibility | `GET /drivers/me/eligibility` |
| Verification history | `GET /drivers/me/verification-history` |
| Document upload URL | `POST /drivers/me/documents/upload-url` `{ type, mimeType, sizeBytes }` |
| Attach document | `POST /drivers/me/documents` `{ type, fileKey, mimeType, sizeBytes, expiresAt? }` |
| List documents | `GET /drivers/me/documents` |
| Delete pending document | `DELETE /drivers/me/documents/:id` |
| Document download URL | `GET /drivers/me/documents/:id/download-url` |
| Add vehicle | `POST /drivers/me/vehicles` `{ make, model, year, color, plateNumber, seatCapacity }` |
| List vehicles | `GET /drivers/me/vehicles` |
| Update vehicle | `PATCH /drivers/me/vehicles/:id` |
| Vehicle document URL | `POST /drivers/me/vehicles/:id/documents/upload-url` |
| Attach vehicle document | `POST /drivers/me/vehicles/:id/documents` |

Document types: `drivers_license`, `nin`, `proof_of_address`, `guarantor`
(driver-level); `vehicle_registration`, `insurance`, `roadworthiness`,
`vehicle_photo` (vehicle-level). Accepted MIME types are `application/pdf`,
`image/jpeg`, and `image/png`; maximum 10 MB.

Uploads use the presigned `PUT` URL with its returned headers, then attach the
document with the exact `fileKey`, MIME type, and byte size. Mismatches return
`422 DOCUMENT_METADATA_MISMATCH`.

Required driver documents: licence, NIN, proof of address. Required vehicle
documents: registration, insurance, roadworthiness, photo. Eligibility requires
an approved driver, an active account, a valid licence, complete approved
documents, and (to publish trips) an approved vehicle.

## Admin

Admin endpoints need `users.manage`/`users.read` permissions and are wrapped in
`src/lib/api/admin.ts`. The frontend has no admin dashboard yet.

| Purpose | Request |
| --- | --- |
| List drivers | `GET /admin/drivers?status=&cursor=&limit=` |
| Driver detail | `GET /admin/drivers/:id` |
| Verification history | `GET /admin/drivers/:id/verification-history` |
| Approve/reject/suspend driver | `POST /admin/drivers/:id/{approve,reject,suspend}` |
| Review document | `PATCH /admin/drivers/:id/documents/:documentId` `{ status: "approved" \| "rejected", expiresAt?, reason? }` |
| Document download URL | `GET /admin/drivers/:id/documents/:documentId/download-url` |
| List vehicles | `GET /admin/vehicles?status=&cursor=&limit=` |
| Approve/reject/suspend vehicle | `POST /admin/vehicles/:id/{approve,reject,suspend}` |
| List bookings | `GET /admin/bookings` |
| List trips (ride offers) | `GET /admin/trips` |
| List payments | `GET /admin/payments` |
| List/approve refunds | `GET /admin/refunds`, `POST /admin/refunds/:id/approve` |
| Audit search | `GET /admin/audit?entityType=&actorId=&action=` |
| Metrics | `GET /admin/metrics` |
| Manual override | `POST /admin/overrides` |

`AdminController` and `AdminDriversController` both register
`GET /admin/drivers` and the driver action routes. `DriversModule` is imported
before `AdminModule`, so the `AdminDriversController` handlers win and the
duplicates in `AdminController` are shadowed.

## Payouts

| Purpose | Request |
| --- | --- |
| List payouts | `GET /payouts` (admins see all; drivers see their own) |
| Create payout | `POST /payouts` (admin) |
| Mark paid | `POST /payouts/:id/mark-paid` `{ providerTransferReference }` (admin) |
| Ledger entries | `GET /payouts/ledger/entries` (admin) |

## Messaging

| Purpose | Request |
| --- | --- |
| Create or get conversation | `POST /conversations` `{ bookingId }` or `{ requestOfferId }` |
| List my conversations | `GET /conversations` |
| Messages | `GET /conversations/:id/messages` |
| Send message | `POST /conversations/:id/messages` `{ body?, attachmentKey? }` |

Conversation responses may omit participant names, so the UI shows the booking
reference or a short conversation ID.

## Notifications

| Purpose | Request |
| --- | --- |
| List (latest 50) | `GET /notifications` |
| Mark one read | `POST /notifications/:id/read` |
| Mark all read | `POST /notifications/read-all` |

The header bell polls every 60 seconds and the `/notifications` page shows the
full list.

## Reviews

| Purpose | Request |
| --- | --- |
| Create review | `POST /reviews` `{ bookingId, rating: 1–5, comment? }` |
| Reviews for a user | `GET /reviews/users/:id` |

Only completed bookings can be reviewed, once per reviewer per booking.

## Safety

| Purpose | Request |
| --- | --- |
| Report a concern | `POST /safety/reports` `{ bookingId?, reportedUserId?, category?, description, severity? }` |
| List reports (admin/support) | `GET /safety/reports` |
| Update report (admin/support) | `PUT /safety/reports/:id` `{ status?, assignedToId?, resolution? }` |
| Block a user | `POST /safety/block` `{ blockedId }` |
| List blocked users | `GET /safety/blocked` |
| Unblock | `DELETE /safety/block/:blockedId` |

## Health

`GET /health`, `GET /health/live`, `GET /health/dependencies`,
`GET /health/ready`. These are public and skip CSRF/refresh handling.

## Frontend routes

| Route | Domain |
| --- | --- |
| `/login`, `/register`, `/verify`, `/forgot-password`, `/reset-password` | Auth |
| `/profile` | Profile, email verification, password change, sessions |
| `/bookings` | Passenger and driver bookings |
| `/payments/[id]`, `/payments/history` | Payments |
| `/notifications` | Notifications |
| `/messages`, `/messages/[id]` | Conversations |
| `/reviews/[id]` | Reviews for a user |
| `/safety` | Report and block tools |
| `/driver` | Driver application, documents, vehicles, history |

Password reset passes `challengeId` (plus display-only `destination`/`channel`)
through the query string; the password is never placed in a URL. `next`
redirects are sanitized to same-origin paths.

## Not yet supported by the backend

The following frontend routes currently use the local JSON store
(`data/waypadi.json`) and are **not** connected to the API:

- `/rides`, `/rides/new`, `/rides/[id]`
- `/requests`, `/requests/new`
- `/trips`, `/trips/[id]`
- `/driver/trips`, `/driver/trips/new`

There are no live controllers for ride offers, route requests, request offers,
trip search, or locations. The legacy wrappers in `src/lib/api/driver.ts`,
`trips.ts`, `route-requests.ts`, `offers.ts`, and `locations.ts` point at
nonexistent routes and must not be used until those controllers exist.

Other backend gaps:

- Registration OTP delivery (see above).
- No public ride-offer/trip controller, so bookings cannot be created from the
  UI end-to-end.
- No per-user payment list.
- Conversation summaries omit participant names.
- No admin dashboard in the frontend; admin wrappers are typed but unused.
