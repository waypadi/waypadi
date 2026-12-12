'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { Notice } from '@/components/ui/notice';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import { OfferForm } from '@/features/rides/components/offer-form';
import { describeApiError } from '@/lib/api/errors';
import { listAvailableRideRequests } from '@/lib/api/route-requests';
import type { RideRequest } from '@/lib/api/types';

type NewRidePageProps = {
  minDeparture: string;
  requestId?: string;
};

function passengerName(request: RideRequest): string {
  const profile = request.passenger?.profile;
  const name = [profile?.firstName, profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');
  return name || request.passenger?.phone || 'this rider';
}

export function NewRidePage({ minDeparture, requestId }: NewRidePageProps) {
  const { user, loading: authLoading } = useAuth();
  const [request, setRequest] = useState<RideRequest | null>(null);
  const [loading, setLoading] = useState(Boolean(requestId));
  const [missing, setMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!requestId || authLoading) return;

    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setMissing(false);
    setLoadError(null);

    listAvailableRideRequests({ limit: 50 })
      .then((page) => {
        if (cancelled) return;
        const match = page.items.find((item) => item.id === requestId);
        if (match) {
          setRequest(match);
        } else {
          setRequest(null);
          setMissing(true);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setRequest(null);
        setLoadError(
          describeApiError(
            error,
            'Could not load that ride request. You can still publish a ride from scratch.',
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [requestId, user, authLoading]);

  const title = request
    ? `Offer a ride to ${passengerName(request)}`
    : 'Share your next trip';

  const description = request
    ? `They are heading from ${request.originLabel} to ${request.destinationLabel}. Confirm the details below and publish your seats.`
    : 'Already driving somewhere? Post your route, pickup joint, takeoff time, and price per seat so riders can reserve.';

  return (
    <PageShell>
      <PageHeader eyebrow="Offer a seat" title={title} description={description} />

      {requestId && (authLoading || loading) ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading that ride request…
        </div>
      ) : requestId && !user ? (
        <EmptyState
          title="Sign in to offer this ride"
          description="Drivers must be signed in and verified before they can offer a seat."
          action={{ href: `/login?next=/rides/new?request=${requestId}`, label: 'Sign in' }}
        />
      ) : requestId && missing ? (
        <EmptyState
          title="This request is no longer available"
          description="It may have been matched, cancelled or expired. Browse the other open requests and offer one of those instead."
          action={{ href: '/requests', label: 'Browse open requests' }}
        />
      ) : (
        <>
          {loadError ? <Notice tone="info">{loadError}</Notice> : null}
          <OfferForm minDeparture={minDeparture} request={request ?? undefined} />
        </>
      )}

      <div className="mt-5 grid gap-3 text-[11px] leading-[1.6] text-[#918373] min-[760px]:grid-cols-3">
        <p className="m-0 rounded-xl border border-[#efe5d7] bg-paper px-4 py-3">
          <strong className="block text-[11px] text-[#4b3826]">Be specific</strong>
          A clear pickup joint and takeoff time means fewer calls and less waiting.
        </p>
        <p className="m-0 rounded-xl border border-[#efe5d7] bg-paper px-4 py-3">
          <strong className="block text-[11px] text-[#4b3826]">Price fairly</strong>
          Riders compare your price per seat with the requests board before booking.
        </p>
        <p className="m-0 rounded-xl border border-[#efe5d7] bg-paper px-4 py-3">
          <strong className="block text-[11px] text-[#4b3826]">Keep seats honest</strong>
          Booking reduces your available seats automatically so you never oversell.
        </p>
      </div>
    </PageShell>
  );
}
