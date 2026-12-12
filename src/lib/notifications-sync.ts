/**
 * Keeps the header bell and the notifications page in sync.
 *
 * Both views can mark notifications read, so each announces a change and the
 * other reloads. Without this the bell badge would stay stale until its next
 * poll. The source is included so a view ignores its own announcement and does
 * not refetch what it just updated locally.
 */
const EVENT = 'waypadi:notifications-changed';

export type NotificationsSource = 'bell' | 'page';

export function announceNotificationsChanged(
  source: NotificationsSource,
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: source }));
}

export function onNotificationsChanged(
  listener: (source: NotificationsSource) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (event: Event) => {
    listener((event as CustomEvent<NotificationsSource>).detail);
  };

  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
