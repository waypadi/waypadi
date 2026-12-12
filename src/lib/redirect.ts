import type { User } from '@/lib/api/schemas/auth';

export function safeRedirectPath(
  value: string | null | undefined,
  fallback = '/rides',
): string {
  if (!value) return fallback;

  // Only allow same-site absolute paths, never protocol-relative or external URLs.
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;

  return value;
}

/**
 * The default signed-in destination for each role: admins manage the
 * platform, drivers manage and publish rides, everyone else finds a ride.
 * `/profile` stays available from the account menu, but is no longer where
 * people land after signing in.
 */
export function homePathForUser(user: User | null | undefined): string {
  if (!user) return '/rides';
  if (user.roles.includes('admin')) return '/admin';
  if (user.roles.includes('driver')) return '/driver/trips';
  return '/rides';
}

/**
 * Resolve where to send someone after they authenticate. An explicit `next`
 * (for example a protected page that redirected them to log in) still wins;
 * otherwise they land on their role home.
 */
export function postAuthPath(
  user: User | null | undefined,
  next: string | null | undefined,
): string {
  const fallback = homePathForUser(user);
  if (!next) return fallback;
  return safeRedirectPath(next, fallback);
}
