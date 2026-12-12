'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import { getMyBookings } from '@/lib/api/bookings';
import {
  blockUser,
  createSafetyReport,
  listBlockedUsers,
  unblockUser,
} from '@/lib/api/safety';
import type { BlockedUser, Booking } from '@/lib/api/types';
import { describeApiError } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';

const categories = [
  { value: 'safety', label: 'Safety concern' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'behaviour', label: 'Unacceptable behaviour' },
  { value: 'payment', label: 'Payment dispute' },
  { value: 'other', label: 'Something else' },
];

const severities = [
  { value: 'low', label: 'Low — inconvenient' },
  { value: 'medium', label: 'Medium — needs review' },
  { value: 'high', label: 'High — unsafe' },
  { value: 'critical', label: 'Critical — immediate danger' },
];

const safetyHabits = [
  {
    title: 'Share details',
    description:
      'Confirm pickup joint, time, and fare before setting off. Share trip details with a trusted contact when you feel safer doing so.',
  },
  {
    title: 'Verify first',
    description:
      'Check names, route, and seats in the app before getting in. Use the contact details provided for the confirmed trip.',
  },
  {
    title: 'Meet in safe spots',
    description:
      'Stick to well-lit, public pickup points where possible and confirm the vehicle details with your driver or passenger.',
  },
  {
    title: 'Trust your instincts',
    description:
      'If something feels off, speak up or cancel through the appropriate channel. Your comfort and safety come first.',
  },
];

export function SafetyCenter() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [bookingId, setBookingId] = useState('');
  const [reportedUserId, setReportedUserId] = useState('');
  const [category, setCategory] = useState('safety');
  const [severity, setSeverity] = useState('medium');
  const [description, setDescription] = useState('');
  const [reporting, setReporting] = useState(false);

  const [blockId, setBlockId] = useState('');
  const [blocking, setBlocking] = useState(false);
  const [busyBlockId, setBusyBlockId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/safety');
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);

    const [bookingResult, blockedResult] = await Promise.allSettled([
      getMyBookings(),
      listBlockedUsers(),
    ]);

    if (bookingResult.status === 'fulfilled') {
      setBookings(bookingResult.value.items);
    } else {
      setBookings([]);
    }

    if (blockedResult.status === 'fulfilled') {
      setBlocked(blockedResult.value.items);
    } else {
      setBlocked([]);
      setError(
        describeApiError(
          blockedResult.reason,
          'Could not load blocked accounts.',
        ),
      );
    }

    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  async function handleReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setError('Please describe what happened in at least 10 characters.');
      return;
    }

    setReporting(true);
    setError(null);
    setNotice(null);
    try {
      await createSafetyReport({
        description: trimmed,
        category,
        severity: severity as 'low' | 'medium' | 'high' | 'critical',
        ...(bookingId ? { bookingId } : {}),
        ...(reportedUserId.trim()
          ? { reportedUserId: reportedUserId.trim() }
          : {}),
      });
      setDescription('');
      setReportedUserId('');
      setBookingId('');
      setCategory('safety');
      setSeverity('medium');
      setNotice(
        'Report received. The safety team will review it and follow up if needed.',
      );
    } catch (reportError) {
      setError(describeApiError(reportError, 'Could not submit that report.'));
    } finally {
      setReporting(false);
    }
  }

  async function handleBlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = blockId.trim();
    if (!id) return;
    if (id === user?.id) {
      setError('You cannot block your own account.');
      return;
    }

    setBlocking(true);
    setError(null);
    setNotice(null);
    try {
      await blockUser(id);
      setBlockId('');
      setNotice('That account has been blocked.');
      await load();
    } catch (blockError) {
      setError(describeApiError(blockError, 'Could not block that account.'));
    } finally {
      setBlocking(false);
    }
  }

  async function handleUnblock(id: string) {
    setBusyBlockId(id);
    setError(null);
    setNotice(null);
    try {
      await unblockUser(id);
      setBlocked((current) =>
        current.filter((entry) => entry.blockedId !== id),
      );
      setNotice('That account has been unblocked.');
    } catch (unblockError) {
      setError(
        describeApiError(unblockError, 'Could not unblock that account.'),
      );
    } finally {
      setBusyBlockId(null);
    }
  }

  if (loading) {
    return (
      <PageShell>
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading safety tools…
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <PageHeader
          eyebrow="Safety"
          title="Safety centre"
          description="Report a concern or block an account. Sign in to use these tools."
        />
        <EmptyState
          title="Sign in to continue"
          description="Reports and blocks are tied to your WayPadi account so the safety team can follow up."
          action={{ href: '/login?next=/safety', label: 'Log in' }}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Safety"
        title="Safety centre"
        description="Report a safety concern, block an account, and review the accounts you have blocked."
      />

      {error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mb-4 rounded-xl border border-[#cfe3d7] bg-[#eef7f1] px-4 py-3 text-[12px] font-semibold text-[#256b4b]" role="status">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-4 min-[980px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className={`${cardClass} p-6`}>
          <h2 className="m-0 font-display text-[18px] font-bold tracking-[-0.6px] text-[#33251a]">
            Report a concern
          </h2>
          <p className="mb-0 mt-1 text-[11px] leading-[1.7] text-[#918373]">
            If someone is in immediate danger, contact local emergency services
            first. Use this form for follow-up and account-level action.
          </p>

          <form className="mt-4 grid gap-3" onSubmit={handleReport}>
            <Field
              label="Related booking"
              hint="Optional — links the report to a journey"
            >
              <SelectInput
                value={bookingId}
                onChange={(event) => setBookingId(event.target.value)}
              >
                <option value="">No booking selected</option>
                {bookings.map((booking) => (
                  <option key={booking.id} value={booking.id}>
                    {booking.reference} · {booking.pickupLabel} →{' '}
                    {booking.dropoffLabel}
                  </option>
                ))}
              </SelectInput>
            </Field>

            <Field
              label="Account to report"
              hint="Optional — the user ID of the other party"
            >
              <TextInput
                value={reportedUserId}
                onChange={(event) => setReportedUserId(event.target.value)}
                placeholder="User ID"
              />
            </Field>

            <div className="grid gap-3 min-[620px]:grid-cols-2">
              <Field label="Category">
                <SelectInput
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Severity">
                <SelectInput
                  value={severity}
                  onChange={(event) => setSeverity(event.target.value)}
                >
                  {severities.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>

            <Field label="What happened">
              <TextArea
                rows={5}
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the incident, including what was said or done and when it happened."
                required
              />
            </Field>

            <div>
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                disabled={reporting}
              >
                {reporting ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          </form>
        </div>

        <div className={`${cardClass} p-6`}>
          <h2 className="m-0 font-display text-[18px] font-bold tracking-[-0.6px] text-[#33251a]">
            Blocked accounts
          </h2>
          <p className="mb-0 mt-1 text-[11px] leading-[1.7] text-[#918373]">
            Blocked accounts cannot book your trips or message you. You can undo
            this at any time.
          </p>

          <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={handleBlock}>
            <Field label="Block an account" className="min-w-[180px] flex-1">
              <TextInput
                value={blockId}
                onChange={(event) => setBlockId(event.target.value)}
                placeholder="User ID"
                required
              />
            </Field>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-[#efd3c9] bg-transparent px-3.5 text-[10px] font-bold text-[#a53b2e] transition-colors hover:bg-[#fff4ef] disabled:opacity-60"
              type="submit"
              disabled={blocking}
            >
              {blocking ? 'Blocking…' : 'Block'}
            </button>
          </form>

          {fetching ? (
            <p className="mb-0 mt-4 text-[11px] text-[#918373]">
              Loading blocked accounts…
            </p>
          ) : blocked.length === 0 ? (
            <p className="mb-0 mt-4 text-[11px] text-[#918373]">
              You haven&apos;t blocked anyone.
            </p>
          ) : (
            <ul className="m-0 mt-4 grid list-none gap-2 p-0">
              {blocked.map((entry) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f0e7da] bg-[#fffdf8] px-3 py-2.5"
                  key={entry.blockedId}
                >
                  <div className="min-w-0">
                    <p className="m-0 break-all text-[11px] font-bold text-[#3b2a1c]">
                      {entry.blockedId}
                    </p>
                    <p className="m-0 mt-0.5 text-[10px] text-[#918373]">
                      Blocked {formatDate(entry.createdAt)}
                    </p>
                  </div>
                  <button
                    className="inline-flex min-h-8 items-center justify-center rounded-[9px] border border-[#e8e0d5] bg-transparent px-2.5 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726] disabled:opacity-60"
                    type="button"
                    onClick={() => handleUnblock(entry.blockedId)}
                    disabled={busyBlockId === entry.blockedId}
                  >
                    {busyBlockId === entry.blockedId ? 'Unblocking…' : 'Unblock'}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {blocked.length > 0 ? (
            <p className="mb-0 mt-4 text-[10px] leading-[1.6] text-[#b3a593]">
              Latest block recorded {formatDateTime(blocked[0].createdAt)}.
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="m-0 font-display text-[20px] font-bold tracking-[-0.8px] text-[#33251a]">
          Everyday habits that help
        </h2>
        <p className="mb-4 mt-1 text-[12px] leading-[1.7] text-[#786b5d]">
          WayPadi is built around shared journeys. A few simple habits go a long
          way in Lagos traffic.
        </p>
        <div className="grid gap-4 min-[760px]:grid-cols-2">
          {safetyHabits.map((item) => (
            <article className={`${cardClass} p-5`} key={item.title}>
              <h3 className="mb-2 font-display text-lg font-bold tracking-[-0.6px]">
                {item.title}
              </h3>
              <p className="m-0 text-[12px] leading-[1.7] text-[#918373]">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
