# Role-Based Navigation — Review

Commit: `e5eb046` — feat: role-based navigation and UI per user type  
Files changed: `src/lib/api/schemas/auth.ts`, `src/components/site/site-header.tsx`, `src/components/site/account-menu.tsx`, `src/features/home/components/driver-home-banner.tsx`, `src/features/home/home-page.tsx`

## Verification evidence

Build: commit message records `tsc --noEmit: no errors, exit code 0`. No re-run was performed.  
No new packages: `package.json` and lock files are unchanged in this commit.  
No routing, API client, or auth-provider changes: diff to `src/app/` and API client files is empty.

---

## Requirement checks

### 1. Helper functions — `src/lib/api/schemas/auth.ts` (lines 206–226)

| Helper | Behavior | Correct |
|---|---|---|
| `isPassenger(null)` | returns `true` (line 207) | ✅ |
| `isPassenger({ roles: [] })` | `roles.length === 0` branch → `true` (line 209) | ✅ |
| `isPassenger({ roles: ['passenger'] })` | `roles.includes('passenger')` → `true` | ✅ |
| `isSupport` | `roles.includes('support')` | ✅ |
| `isAdmin` | `roles.includes('admin')` | ✅ |
| `primaryRole` priority | admin > support > driver > passenger (lines 213–221) | ✅ |

### 2. Nav links — `navLinks()` in `site-header.tsx` (lines 20–55)

| Role | Links |
|---|---|
| Unauthenticated | Find a ride, Requests, How it works |
| Admin | Find a ride, Requests, Operator console |
| Support | Find a ride, Requests |
| Driver | Find a ride, My trips, Requests |
| Passenger | Find a ride, Requests |

All match spec. Mobile drawer uses the same `links` array (line 416). ✅

### 3. Desktop CTAs — `site-header.tsx` (lines 257–295)

| Role | CTAs |
|---|---|
| Admin or Support | Operator console |
| Driver | My trips + Post a ride |
| Passenger (else) | Request a ride + Find a ride |
| Unauthenticated | Log in + Sign up + Offer a seat |

Admin/Support are caught first with `isAdmin(user) || isSupport(user)` before the `isDriver` branch, so a multi-role user (driver + support) correctly shows Operator console. ✅

### 4. Mobile drawer CTA — `mobileCta()` (lines 157–210)

| State | CTA |
|---|---|
| Unauthenticated | Offer a seat → `/rides/new` |
| Driver | Post a ride + My trips |
| Support / Admin | Operator console |
| Passenger | Request a ride |

Matches spec. ✅

### 5. Account menu links — `account-menu.tsx` (lines 103–165)

| Role | Links |
|---|---|
| Admin | Operator console (prominent), Profile, Messages, Notifications, Safety centre |
| Support | Profile, Messages, Notifications, Safety centre, Operator console (prominent) |
| Driver | My trips, Earnings, My bookings, Messages, Notifications, Safety centre, Profile |
| Passenger | My bookings, My requests, Messages, Notifications, Payments, Safety centre, Profile |

✅

### 6. Mobile account links — `mobileAccountLinks()` in `site-header.tsx` (lines 103–152)

Mirrors account-menu.tsx exactly for each role (same links, same order). ✅

### 7. `DriverHomeBanner` — `src/features/home/components/driver-home-banner.tsx`

New file, renders a banner with "Post a ride" and "My trips" links. No pre-existing behavior changed. ✅

### 8. `OfferBanner` unchanged

`src/features/home/components/offer-banner.tsx` has no diff in this commit. ✅

### 9. `home-page.tsx` banner logic

```
driver  → DriverHomeBanner
support | admin → null
else (passenger / unauthenticated) → OfferBanner
```

Converted to `'use client'` to use `useAuth`. Its parent `src/app/page.tsx` is a server component with no `'use client'` directive — importing a client component from a server component is a valid Next.js pattern. ✅

---

## Blockers

None.

## Verdict

**APPROVED**
