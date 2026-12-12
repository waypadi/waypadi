'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import { listConversations } from '@/lib/api/conversations';
import type { Conversation } from '@/lib/api/types';
import { formatRelativeTime } from '@/lib/format';

export function MessagesPanel() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/messages');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);
    try {
      const page = await listConversations();
      setConversations(page.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load conversations',
      );
    } finally {
      setFetching(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Messages"
        title="Conversations"
        description="Coordinate pickup details with your driver or passenger without leaving WayPadi."
        actions={
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
            href="/bookings"
          >
            My bookings
          </Link>
        }
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}

      {fetching ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading conversations…
        </div>
      ) : conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Open a booking and choose Message to start a conversation with the other side."
          action={{ href: '/bookings', label: 'Go to bookings' }}
        />
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {conversations.map((conversation) => {
            const last = conversation.messages[0];
            const others = conversation.participants.filter(
              (participant) => participant.userId !== user?.id,
            );

            return (
              <li key={conversation.id}>
                <Link
                  className={`${cardClass} flex items-center gap-4 p-4 transition-colors hover:border-[#e6d5bd]`}
                  href={`/messages/${conversation.id}`}
                >
                  <span
                    className="grid h-11 w-11 flex-none place-items-center rounded-full bg-[#fff1d6] text-[16px] text-[#b76c1c]"
                    aria-hidden="true"
                  >
                    ✉
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[#3b2a1c]">
                        {conversation.bookingId
                          ? `Booking ${conversation.bookingId.slice(0, 8)}`
                          : 'Journey conversation'}
                      </span>
                      <span className="text-[10px] text-[#b3a593]">
                        {formatRelativeTime(
                          last?.createdAt ?? conversation.updatedAt,
                        )}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-[11px] text-[#918373]">
                      {last?.body || 'No messages yet — say hello.'}
                    </span>
                    <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.7px] text-[#b3a593]">
                      {others.length > 0
                        ? `${others.length} other participant${others.length === 1 ? '' : 's'}`
                        : 'Just you so far'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
