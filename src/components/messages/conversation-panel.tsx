'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { PageShell, cardClass } from '@/components/ui/surface';
import { getMessages, sendMessage } from '@/lib/api/conversations';
import type { Message } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

export function ConversationPanel({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=/messages/${conversationId}`);
    }
  }, [loading, user, router, conversationId]);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const page = await getMessages(conversationId);
      setMessages(page.items);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load messages',
      );
    } finally {
      setFetching(false);
    }
  }, [user, conversationId]);

  useEffect(() => {
    if (!user) return;
    void load();
    const timer = window.setInterval(() => void load(), 10_000);
    return () => window.clearInterval(timer);
  }, [user, load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    setError(null);
    try {
      const message = await sendMessage(conversationId, { body });
      setMessages((current) => [...current, message]);
      setDraft('');
    } catch (sendError) {
      setError(
        sendError instanceof Error ? sendError.message : 'Could not send message',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <PageShell className="max-w-[900px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            className="text-[11px] font-bold text-[#8a5a1c] hover:text-orange"
            href="/messages"
          >
            ← All conversations
          </Link>
          <h1 className="m-0 mt-2 font-display text-[28px] font-extrabold tracking-[-1.4px] text-[#33251a]">
            Conversation
          </h1>
          <p className="m-0 mt-1 text-[10px] font-semibold uppercase tracking-[0.8px] text-[#b3a593]">
            {conversationId}
          </p>
        </div>
        <Link
          className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] px-3 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
          href="/bookings"
        >
          View booking
        </Link>
      </div>

      {error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}

      <div className={`${cardClass} flex min-h-[420px] flex-col overflow-hidden`}>
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#fffdf8] p-4">
          {fetching ? (
            <p className="m-0 text-center text-[12px] text-[#918373]">
              Loading messages…
            </p>
          ) : messages.length === 0 ? (
            <p className="m-0 py-10 text-center text-[12px] text-[#918373]">
              No messages yet. Send the first one below.
            </p>
          ) : (
            messages.map((message) => {
              const own = message.senderId === user?.id;
              return (
                <div
                  className={`flex ${own ? 'justify-end' : 'justify-start'}`}
                  key={message.id}
                >
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 ${
                      own
                        ? 'bg-[#3c291a] text-[#fff7e8]'
                        : 'border border-[#f0e7da] bg-white text-[#3b2a1c]'
                    }`}
                  >
                    <p className="m-0 whitespace-pre-wrap break-words text-[12px] leading-[1.6]">
                      {message.body || '📎 Attachment'}
                    </p>
                    <p
                      className={`m-0 mt-1 text-[9px] ${
                        own ? 'text-[#c9b9a5]' : 'text-[#b3a593]'
                      }`}
                    >
                      {formatDateTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form
          className="flex items-center gap-2 border-t border-[#f0e7da] bg-paper p-3"
          onSubmit={handleSend}
        >
          <input
            className="min-h-10 flex-1 rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 text-[12px] font-semibold text-[#3b2a1c] outline-none placeholder:font-normal placeholder:text-[#a3988a] focus:border-[#e6a12b]"
            placeholder="Write a message…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={2000}
            aria-label="Message"
          />
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
            type="submit"
            disabled={sending || !draft.trim()}
          >
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </div>
    </PageShell>
  );
}
