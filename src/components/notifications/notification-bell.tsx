'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api/notifications';
import type { Notification } from '@/lib/api/types';
import { formatRelativeTime } from '@/lib/format';
import {
  announceNotificationsChanged,
  onNotificationsChanged,
} from '@/lib/notifications-sync';

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const page = await listNotifications();
      setItems(page.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load notifications',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    const stopListening = onNotificationsChanged((source) => {
      if (source !== 'bell') void load();
    });
    return () => {
      window.clearInterval(timer);
      stopListening();
    };
  }, [user, load]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const unread = items.filter((item) => !item.readAt).length;

  async function handleOpen() {
    const next = !open;
    setOpen(next);
    if (next) await load();
  }

  async function handleRead(item: Notification) {
    if (item.readAt) return;
    try {
      await markNotificationRead(item.id);
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, readAt: new Date().toISOString() }
            : entry,
        ),
      );
      announceNotificationsChanged('bell');
    } catch (readError) {
      setError(
        readError instanceof Error
          ? readError.message
          : 'Could not mark notification as read',
      );
    }
  }

  async function handleReadAll() {
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((current) =>
        current.map((entry) => ({ ...entry, readAt: entry.readAt ?? now })),
      );
      announceNotificationsChanged('bell');
    } catch (readError) {
      setError(
        readError instanceof Error
          ? readError.message
          : 'Could not mark all notifications as read',
      );
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#eadfce] bg-[#fffdf8] text-[#594a3a] transition-colors hover:border-[#dcceb9] hover:text-orange"
        type="button"
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'
        }
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleOpen}
      >
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M10 2.5a5 5 0 0 0-5 5v3l-1.4 2.5a.8.8 0 0 0 .7 1.2h11.4a.8.8 0 0 0 .7-1.2L15 10.5v-3a5 5 0 0 0-5-5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M8 16.2a2.2 2.2 0 0 0 4 0"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#d8611f] px-1 text-[9px] font-extrabold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[310px] overflow-hidden rounded-2xl border border-[#eee1d1] bg-paper shadow-[0_18px_44px_rgba(72,48,20,0.16)]"
          role="menu"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#f0e7da] px-3.5 py-3">
            <span className="text-[12px] font-bold text-[#3b2a1c]">
              Notifications
            </span>
            {unread > 0 ? (
              <button
                className="border-0 bg-transparent p-0 text-[10px] font-bold text-[#8a5a1c] hover:text-orange"
                type="button"
                onClick={handleReadAll}
              >
                Mark all read
              </button>
            ) : null}
          </div>

          {error ? (
            <p className="m-0 px-3.5 py-2 text-[10px] font-semibold text-[#a53b2e]" role="alert">
              {error}
            </p>
          ) : null}

          {loading && items.length === 0 ? (
            <p className="m-0 px-3.5 py-6 text-center text-[11px] text-[#918373]">
              Loading…
            </p>
          ) : items.length === 0 ? (
            <p className="m-0 px-3.5 py-6 text-center text-[11px] text-[#918373]">
              You have no notifications yet.
            </p>
          ) : (
            <ul className="m-0 max-h-[330px] list-none overflow-y-auto p-1.5">
              {items.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <button
                    className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#fbf1df] ${
                      item.readAt ? 'opacity-65' : ''
                    }`}
                    type="button"
                    role="menuitem"
                    onClick={() => void handleRead(item)}
                  >
                    <span className="flex items-start gap-2">
                      <span
                        className={`mt-1 h-1.5 w-1.5 flex-none rounded-full ${
                          item.readAt ? 'bg-[#d8ccbc]' : 'bg-[#e18b21]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold text-[#3b2a1c]">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-[1.5] text-[#918373]">
                          {item.body}
                        </span>
                        <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.6px] text-[#b3a593]">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Link
            className="block border-t border-[#f0e7da] px-3.5 py-2.5 text-[10px] font-bold text-[#8a5a1c] transition-colors hover:bg-[#fff7e9]"
            href="/notifications"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            View all notifications
          </Link>
        </div>
      ) : null}
    </div>
  );
}
