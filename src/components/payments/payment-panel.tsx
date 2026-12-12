'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { PageHeader } from '@/components/ui/page-header';
import { Pill } from '@/components/ui/pill';
import { PageShell, cardClass } from '@/components/ui/surface';
import { getPayment } from '@/lib/api/payments';
import { ApiError } from '@/lib/api/errors';
import type { Payment } from '@/lib/api/types';
import { formatDateTime, formatKobo } from '@/lib/format';

const statusTone: Record<string, 'amber' | 'green' | 'muted' | 'red'> = {
  succeeded: 'green',
  paid: 'green',
  pending: 'amber',
  failed: 'red',
  refunded: 'muted',
};

export function PaymentPanel({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=/payments/${paymentId}`);
    }
  }, [loading, user, router, paymentId]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    setFetching(true);
    setError(null);
    getPayment(paymentId)
      .then((result) => {
        if (active) setPayment(result);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        if (loadError instanceof ApiError && loadError.status === 404) {
          setError('That payment could not be found.');
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Could not load that payment',
        );
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [user, paymentId]);

  const booking = payment?.booking;

  return (
    <PageShell className="max-w-[900px]">
      <PageHeader
        eyebrow="Payments"
        title="Payment status"
        description="Status is read from the backend and reconciled with the booking state — client flags are never trusted."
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
        <div className={`${cardClass} p-6`}>
          <p className="m-0 text-[12px] font-semibold text-[#a53b2e]" role="alert">
            {error}
          </p>
        </div>
      ) : fetching ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading payment…
        </div>
      ) : payment ? (
        <div className="grid gap-4">
          <div className={`${cardClass} p-6`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="m-0 text-[10px] font-bold uppercase tracking-[1.1px] text-[#b3a593]">
                  Amount
                </p>
                <p className="m-0 mt-1 font-display text-[34px] font-extrabold tracking-[-1.6px] text-[#33251a]">
                  {formatKobo(payment.amountKobo)}
                </p>
                <p className="m-0 mt-1 text-[11px] text-[#918373]">
                  {payment.currency} · {payment.provider}
                </p>
              </div>
              <Pill tone={statusTone[payment.status] ?? 'muted'}>
                {payment.status}
              </Pill>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[11px] max-[560px]:grid-cols-1">
              <div>
                <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                  Payment reference
                </dt>
                <dd className="m-0 break-all font-semibold text-[#594a3a]">
                  {payment.providerReference || payment.id}
                </dd>
              </div>
              <div>
                <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                  Method
                </dt>
                <dd className="m-0 font-semibold capitalize text-[#594a3a]">
                  {payment.method.replaceAll('_', ' ')}
                </dd>
              </div>
              <div>
                <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                  Created
                </dt>
                <dd className="m-0 font-semibold text-[#594a3a]">
                  {formatDateTime(payment.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                  Paid
                </dt>
                <dd className="m-0 font-semibold text-[#594a3a]">
                  {formatDateTime(payment.paidAt)}
                </dd>
              </div>
            </dl>

            {payment.failureMessage ? (
              <p className="mb-0 mt-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[11px] font-semibold text-[#a53b2e]">
                {payment.failureMessage}
              </p>
            ) : null}

            {payment.status === 'pending' && payment.authorizationUrl ? (
              <a
                className="mt-5 inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
                href={payment.authorizationUrl}
                target="_blank"
                rel="noreferrer"
              >
                Continue to payment provider →
              </a>
            ) : null}
          </div>

          {booking ? (
            <div className={`${cardClass} p-6`}>
              <h2 className="m-0 font-display text-[17px] font-bold tracking-[-0.5px] text-[#33251a]">
                Booking {booking.reference}
              </h2>
              <p className="mb-0 mt-1 text-[11px] text-[#918373]">
                {booking.rideOffer
                  ? `${booking.rideOffer.originLabel} → ${booking.rideOffer.destinationLabel}`
                  : `${booking.pickupLabel} → ${booking.dropoffLabel}`}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[11px] max-[560px]:grid-cols-1">
                <div>
                  <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                    Booking status
                  </dt>
                  <dd className="m-0 font-semibold text-[#594a3a]">
                    {booking.status.replaceAll('_', ' ').toLowerCase()}
                  </dd>
                </div>
                <div>
                  <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                    Payment status
                  </dt>
                  <dd className="m-0 font-semibold text-[#594a3a]">
                    {booking.paymentStatus.replaceAll('_', ' ').toLowerCase()}
                  </dd>
                </div>
                <div>
                  <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                    Seats
                  </dt>
                  <dd className="m-0 font-semibold text-[#594a3a]">
                    {booking.seats}
                  </dd>
                </div>
                <div>
                  <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                    Booking total
                  </dt>
                  <dd className="m-0 font-semibold text-[#594a3a]">
                    {formatKobo(booking.totalKobo)}
                  </dd>
                </div>
              </dl>
              {booking.holdExpiresAt && booking.status === 'PENDING_PAYMENT' ? (
                <p className="mb-0 mt-4 rounded-lg bg-[#fff7e9] px-3 py-2 text-[10px] font-semibold text-[#8a5a1c]">
                  Seats are held until {formatDateTime(booking.holdExpiresAt)}.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </PageShell>
  );
}
