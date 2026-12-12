'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Notice } from '@/components/ui/notice';
import { PageHeader } from '@/components/ui/page-header';
import { RouteFilters } from '@/components/ui/route-filters';
import { PageShell, cardClass } from '@/components/ui/surface';
import { Tabs } from '@/components/ui/tabs';
import { RequestCard } from '@/features/requests/components/request-card';
import { ApiError, describeApiError } from '@/lib/api/errors';
import {
  acceptRequestOffer,
  cancelRideRequest,
  declineRequestOffer,
  listAvailableRideRequests,
  listMyRideRequests,
  listRequestOffers,
} from '@/lib/api/route-requests';
import type { RequestOffer, RideRequest } from '@/lib/api/types';

type RequestsPageProps = {
  origin?: string;
  destination?: string;
  date?: string;
  posted?: boolean;
  view?: 'available' | 'mine';
};

type View = 'available' | 'mine';

type ActionError = {
  requestId: string;
  message: string;
};

export function RequestsPage({
  origin,
  destination,
  date,
  posted,
  view: initialView = 'available',
}: RequestsPageProps) {
  const { user, loading: authLoading } = useAuth();
  const [view, setView] = useState<View>(initialView);
  const [requests, setRequests] = useState<RideRequest[]>([]);
  const [offersByRequest, setOffersByRequest] = useState<
    Record<string, RequestOffer[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [driverGate, setDriverGate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<ActionError | null>(null);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setRequests([]);
      setOffersByRequest({});
      setLoading(false);
      setError(null);
      setDriverGate(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setDriverGate(false);

    async function load() {
      if (view === 'available') {
        try {
          const page = await listAvailableRideRequests({
            origin,
            destination,
            date,
            limit: 50,
          });
          if (cancelled) return;
          setRequests(page.items);
          setOffersByRequest({});
        } catch (loadError) {
          if (cancelled) return;
          setRequests([]);
          if (loadError instanceof ApiError && loadError.status === 403) {
            setDriverGate(true);
          } else {
            setError(
              describeApiError(loadError, 'Could not load ride requests.'),
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

      try {
        const page = await listMyRideRequests({
          origin,
          destination,
          date,
          limit: 50,
        });
        if (cancelled) return;
        setRequests(page.items);

        const withOffers = page.items.filter(
          (request) => request.status === 'OPEN' || request.status === 'MATCHED',
        );
        const results = await Promise.allSettled(
          withOffers.map((request) => listRequestOffers(request.id)),
        );
        if (cancelled) return;

        const nextOffers: Record<string, RequestOffer[]> = {};
        results.forEach((result, index) => {
          nextOffers[withOffers[index].id] =
            result.status === 'fulfilled' ? result.value.items : [];
        });
        setOffersByRequest(nextOffers);
      } catch (loadError) {
        if (cancelled) return;
        setRequests([]);
        setOffersByRequest({});
        setError(describeApiError(loadError, 'Could not load your requests.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [user, authLoading, view, origin, destination, date, reloadToken]);

  function reload() {
    setReloadToken((token) => token + 1);
  }

  async function handleAccept(requestId: string, offerId: string) {
    setBusyOfferId(offerId);
    setActionError(null);
    setNotice(null);

    try {
      const booking = await acceptRequestOffer(requestId, offerId);
      setNotice(
        `Offer accepted. Booking ${booking.reference} is waiting for payment.`,
      );
      reload();
    } catch (acceptError) {
      setActionError({
        requestId,
        message: describeApiError(acceptError, 'Could not accept that offer.'),
      });
    } finally {
      setBusyOfferId(null);
    }
  }

  async function handleDecline(requestId: string, offerId: string) {
    setBusyOfferId(offerId);
    setActionError(null);
    setNotice(null);

    try {
      await declineRequestOffer(requestId, offerId);
      reload();
    } catch (declineError) {
      setActionError({
        requestId,
        message: describeApiError(declineError, 'Could not decline that offer.'),
      });
    } finally {
      setBusyOfferId(null);
    }
  }

  async function handleCancel(requestId: string) {
    if (!window.confirm('Cancel this ride request?')) return;

    setBusyRequestId(requestId);
    setActionError(null);
    setNotice(null);

    try {
      await cancelRideRequest(requestId);
      setNotice('Request cancelled.');
      reload();
    } catch (cancelError) {
      setActionError({
        requestId,
        message: describeApiError(cancelError, 'Could not cancel that request.'),
      });
    } finally {
      setBusyRequestId(null);
    }
  }

  const isMine = view === 'mine';
  const isLoading = authLoading || loading;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Ride requests"
        title={isMine ? 'Your ride requests' : 'Someone is going your way'}
        description={
          isMine
            ? 'Track the requests you posted, compare the driver offers that come in, and accept the one that fits.'
            : 'Riders post the route, time, and price they are hoping for. If you are driving that way, offer them a seat.'
        }
        actions={
          <ButtonLink href="/requests/new" variant="small">
            Post a request <span aria-hidden="true">→</span>
          </ButtonLink>
        }
      />

      <Tabs
        items={[
          { href: '/rides', label: 'Rides' },
          { href: '/requests', label: 'Requests' },
        ]}
        active="requests"
      />

      <div className="mb-5 flex w-fit gap-1 rounded-xl border border-[#f1e9dc] bg-[#fbf7ef] p-1 max-[760px]:w-full">
        <button
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[10px] font-bold transition-colors ${
            view === 'available'
              ? 'bg-[#f9bd3f] text-[#392616] shadow-[0_2px_5px_rgba(99,61,12,0.1)]'
              : 'text-[#807364] hover:text-[#392616]'
          }`}
          type="button"
          onClick={() => {
            setView('available');
            setNotice(null);
            setActionError(null);
          }}
        >
          Open requests
        </button>
        <button
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[10px] font-bold transition-colors ${
            view === 'mine'
              ? 'bg-[#f9bd3f] text-[#392616] shadow-[0_2px_5px_rgba(99,61,12,0.1)]'
              : 'text-[#807364] hover:text-[#392616]'
          }`}
          type="button"
          onClick={() => {
            setView('mine');
            setNotice(null);
            setActionError(null);
          }}
        >
          My requests
        </button>
      </div>

      {posted && isMine ? (
        <Notice>
          Your request is live. Drivers heading your way can now offer a seat.
        </Notice>
      ) : null}
      {notice ? <Notice>{notice}</Notice> : null}

      <RouteFilters
        action="/requests"
        submitLabel="Filter requests"
        clearHref={`/requests?view=${view}`}
        origin={origin}
        destination={destination}
        date={date}
        hidden={{ view }}
      />

      {isLoading ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading requests…
        </div>
      ) : !user ? (
        <EmptyState
          title="Sign in to see ride requests"
          description="Ride requests are available to WayPadi members. Sign in to post your own or offer a seat as a driver."
          action={{ href: '/login?next=/requests', label: 'Sign in' }}
        />
      ) : error ? (
        <p
          className="rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : driverGate && !isMine ? (
        <EmptyState
          title="Become a driver to see requests"
          description="Open ride requests are shown to approved drivers so they can offer a seat. Finish your driver setup, or post a request of your own."
          action={{ href: '/driver', label: 'Open driver hub' }}
        />
      ) : (
        <>
          <p
            className="mb-3 text-[10px] font-semibold uppercase tracking-[1.2px] text-[#a0907c]"
            role="status"
          >
            {requests.length === 0
              ? isMine
                ? 'No requests yet'
                : 'No open requests found'
              : `${requests.length} ${isMine ? 'posted' : 'open'} ${
                  requests.length === 1 ? 'request' : 'requests'
                }`}
          </p>

          {requests.length > 0 ? (
            <div className="grid gap-4 min-[760px]:grid-cols-2">
              {requests.map((request) => (
                <RequestCard
                  actionError={
                    actionError?.requestId === request.id
                      ? actionError.message
                      : null
                  }
                  busy={busyRequestId === request.id}
                  busyOfferId={busyOfferId}
                  key={request.id}
                  mode={isMine ? 'mine' : 'available'}
                  offers={offersByRequest[request.id] ?? []}
                  request={request}
                  onAccept={
                    isMine
                      ? (offerId) => handleAccept(request.id, offerId)
                      : undefined
                  }
                  onCancel={
                    isMine ? () => handleCancel(request.id) : undefined
                  }
                  onDecline={
                    isMine
                      ? (offerId) => handleDecline(request.id, offerId)
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title={
                isMine
                  ? 'No ride requests yet'
                  : 'No open requests on that route'
              }
              description={
                isMine
                  ? 'Post the route, time and budget you are hoping for. Driver offers will appear here.'
                  : 'Try a wider search, or post your own request so drivers going your way can find you.'
              }
              action={{ href: '/requests/new', label: 'Post a request' }}
            />
          )}
        </>
      )}
    </PageShell>
  );
}
