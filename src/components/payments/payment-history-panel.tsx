'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pill } from '@/components/ui/pill';
import { PageShell, cardClass } from '@/components/ui/surface';
import { getMyBookings } from '@/lib/api/bookings';
import type { Booking, BookingPaymentStatus } from '@/lib/api/types';
import { formatDateTime, formatKobo } from '@/lib/format';

const paymentLabels: Record<BookingPaymentStatus, string> = {
  NOT_REQUIRED: 'No payment needed',
  UNPAID: 'Unpaid',
  PENDING: 'Pending',
  PAID: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partly refunded',
};

const paymentTones: Record<
  BookingPaymentStatus,
  'amber' | 'green' | 'muted' | 'red'
> = {
  NOT_REQUIRED: 'muted',
  UNPAID: 'muted',
  PENDING: 'amber',
  PAID: 'green',
  FAILED: 'red',
  REFUNDED: 'muted',
  PARTIALLY_REFUNDED: 'amber',
};

export function PaymentHistoryPanel() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login?next=/payments/history');
    }
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);
    try {
      const page = await getMyBookings();
      setBookings(page.items);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load your booking payments',
      );
    } finally {
      setFetching(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const relevant = bookings.filter(
    (booking) => booking.paymentStatus !== 'NOT_REQUIRED',
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Payment state for every booking, read directly from your booking records."
        actions={
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
            href="/bookings"
          >
            My bookings
          </Link>
        }
      />

      <p className="mb-5 rounded-xl border border-[#efdcbf] bg-[#fff7e9] px-4 py-3 text-[11px] leading-[1.6] text-[#8a5a1c]">
        The API does not expose a per-user payment list yet, so this view derives
        payment state from <code>GET /bookings/me</code>. Individual payment
        receipts open from a pending booking.
      </p>

      {error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}

      {fetching ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading payment history…
        </div>
      ) : relevant.length === 0 ? (
        <EmptyState
          title="No payments yet"
          description="When you approve a booking and pay for your seat, the payment state will appear here."
          action={{ href: '/rides', label: 'Find a ride' }}
        />
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {relevant.map((booking) => (
            <li className={`${cardClass} p-5`} key={booking.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="m-0 text-[12px] font-bold text-[#3b2a1c]">
                    {booking.rideOffer
                      ? `${booking.rideOffer.originLabel} → ${booking.rideOffer.destinationLabel}`
                      : `${booking.pickupLabel} → ${booking.dropoffLabel}`}
                  </h2>
                  <p className="mb-0 mt-1 text-[10px] font-semibold uppercase tracking-[0.7px] text-[#b3a593]">
                    {booking.reference} · {formatDateTime(booking.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={paymentTones[booking.paymentStatus]}>
                    {paymentLabels[booking.paymentStatus]}
                  </Pill>
                  <span className="text-[12px] font-bold text-[#3b2a1c]">
                    {formatKobo(booking.totalKobo)}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-[#918373]">
                <span>
                  Booking status:{' '}
                  <strong className="text-[#594a3a]">
                    {booking.status.replaceAll('_', ' ').toLowerCase()}
                  </strong>
                </span>
                <span>{booking.seats} seats</span>
                {booking.status === 'PENDING_PAYMENT' ? (
                  <Link
                    className="font-bold text-[#8a5a1c] hover:text-orange"
                    href="/bookings"
                  >
                    Finish payment →
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
