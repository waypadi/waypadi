'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import { SkeletonCard } from '@/components/ui/skeleton';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api/notifications';
import type { Notification } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';
import {
  announceNotificationsChanged,
  onNotificationsChanged,
} from '@/lib/notifications-sync';

export function NotificationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/notifications');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);
    try {
      const page = await listNotifications();
      setItems(page.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load your notifications',
      );
    } finally {
      setFetching(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  useEffect(() => {
    if (!user) return;
    return onNotificationsChanged((source) => {
      if (source !== 'page') void load();
    });
  }, [user, load]);

  const unread = items.filter((item) => !item.readAt).length;

  async function handleRead(item: Notification) {
    if (item.readAt) return;
    setBusy(true);
    try {
      await markNotificationRead(item.id);
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, readAt: new Date().toISOString() }
            : entry,
        ),
      );
      announceNotificationsChanged('page');
    } catch (readError) {
      setError(
        readError instanceof Error
          ? readError.message
          : 'Could not mark that notification as read',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReadAll() {
    setBusy(true);
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((current) =>
        current.map((entry) => ({ ...entry, readAt: entry.readAt ?? now })),
      );
      announceNotificationsChanged('page');
    } catch (readError) {
      setError(
        readError instanceof Error
          ? readError.message
          : 'Could not mark all notifications as read',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Booking updates, payment reminders, and safety notices from WayPadi."
        actions={
          unread > 0 ? (
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726] disabled:opacity-60"
              type="button"
              onClick={handleReadAll}
              disabled={busy}
            >
              Mark all read
            </button>
          ) : null
        }
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}

      {fetching && items.length === 0 ? (
        <div className="grid gap-4 min-[760px]:grid-cols-2">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="When a driver responds to your booking or a payment changes state, it will show up here."
          action={{ href: '/rides', label: 'Find a ride' }}
        />
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {items.map((item, index) => (
            <li
              className={`${cardClass} flex flex-wrap items-start justify-between gap-4 p-5 animate-slide-up ${index === 0 ? 'stagger-1' : index === 1 ? 'stagger-2' : index === 2 ? 'stagger-3' : ''
                } ${item.readAt ? '' : 'border-[#efdcbf]'
                }`}
              key={item.id}
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={`mt-1.5 h-2 w-2 flex-none rounded-full ${item.readAt ? 'bg-[#d8ccbc]' : 'bg-[#e18b21] animate-pulse-dot'
                    }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="m-0 text-[13px] font-bold text-[#3b2a1c]">
                    {item.title}
                  </h2>
                  <p className="mb-0 mt-1 text-[12px] leading-[1.6] text-[#786b5d]">
                    {item.body}
                  </p>
                  <p className="mb-0 mt-2 text-[10px] font-semibold uppercase tracking-[0.6px] text-[#b3a593]">
                    {item.type.replaceAll('_', ' ')} · {formatDateTime(item.createdAt)}
                  </p>
                </div>
              </div>
              {!item.readAt ? (
                <button
                  className="inline-flex min-h-8 items-center justify-center rounded-[9px] border border-[#e8e0d5] bg-transparent px-3 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726] disabled:opacity-60"
                  type="button"
                  onClick={() => handleRead(item)}
                  disabled={busy}
                >
                  Mark read
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
