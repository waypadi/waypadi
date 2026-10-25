# WayPadi API Endpoint Inventory

_Last updated: Phase 00 (repository inspection)_

Ride/request/booking operations still use **Next.js Server Actions** and a **file-backed JSON store** (`data/waypadi.json`). Authentication uses the external REST API configured by `NEXT_PUBLIC_API_BASE_URL`.

## Discovered API surface (current implementation)

| Area | Method/Mechanism | Endpoint/Path | Auth | Consumed by | Notes |
|---|---|---|---|---|---|
| Rides list | Server Component read | `lib/server/rides.ts::listRides` | None | `/rides` | Filters by origin/destination/date, filters upcoming |
| Ride detail | Server Component read | `lib/server/rides.ts::getRide` | None | `/rides/[id]` | Returns ride or undefined |
| Create ride | Server Action | `features/rides/actions.ts::createRideAction` | None (no auth yet) | `/rides/new` | Validates, creates ride, optionally marks request matched, redirects |
| Book ride | Server Action | `features/rides/actions.ts::bookRideAction` | None (no auth yet) | `/rides/[id]` booking form | Serializes via store write queue, decrements seats atomically in queue |
| Requests list | Server Component read | `lib/server/requests.ts::listRequests` | None | `/requests` | Filters open + upcoming |
| Request detail | Server Component read | `lib/server/requests.ts::getRequest` | None | `/rides/new?request=...` | Prefills offer form |
| Create request | Server Action | `features/requests/actions.ts::createRequestAction` | None (no auth yet) | `/requests/new` | Validates, creates open request, redirects |
| Register | `POST` | `/auth/register` | API-managed web session | `/register` | Sends name, email, password, and `clientType: "web"`; password confirmation stays client-side |
| Login | `POST` | `/auth/login` | API-managed web session | `/login` | Sends `clientType: "web"` and includes credentials |
| Current user | `GET` | `/users/me` | API-managed web session | `/profile` | Accepts a user or `{ user }` response; 401/403 means signed out |
| Logout | `POST` | `/auth/logout` | API-managed web session | `/profile` | Clears the API session |
| Request password reset | `POST` | `/auth/otp/request` | None | `/forgot-password` | Uses `purpose: "password_reset"` and expects `challengeId` |
| Verify reset code | `POST` | `/auth/otp/verify` | None | `/reset-password` | Expects `challengeId` and code; returns `verificationToken` |
| Reset password | `POST` | `/auth/password/reset` | Verification token | `/reset-password` | Sends `verificationToken` and `newPassword` |

## Missing / to be discovered

- Backend REST API (if exists separately) — **not found in this repo**
- Admin endpoints — **not implemented**
- Payments — **not implemented**
- Notifications — **not implemented**
- File uploads — **not implemented**

## Action items

1. If a separate backend repo exists, clone/inspect it to populate real endpoints.
2. If backend lives elsewhere, add `NEXT_PUBLIC_API_BASE_URL` and wire `lib/api/client.ts`.
3. Replace Server Actions direct store calls with API calls once contract is known, or keep as-is if backend is Next.js API routes.
4. Add auth/session integration when backend auth is identified.
