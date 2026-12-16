'use client';

import Link from 'next/link';
import { Pill } from '@/components/ui/pill';
import { cardClass } from '@/components/ui/surface';
import type {
  RequestOffer,
  RequestOfferStatus,
  RideOfferDriver,
  RideRequest,
  RideRequestStatus,
} from '@/lib/api/types';
import {
  formatInstantDay,
  formatInstantDeparture,
  formatKobo,
  formatRelativeTime,
  seatsLabel,
} from '@/lib/format';

type RequestCardProps = {
  request: RideRequest;
  mode: 'available' | 'mine';
  offers?: RequestOffer[];
  busy?: boolean;
  busyOfferId?: string | null;
  actionError?: string | null;
  onAccept?: (offerId: string) => void;
  onDecline?: (offerId: string) => void;
  onCancel?: () => void;
};

const statusLabels: Record<RideRequestStatus, string> = {
  OPEN: 'Open',
  MATCHED: 'Matched',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

const statusTones: Record<
  RideRequestStatus,
  'amber' | 'green' | 'muted' | 'red'
> = {
  OPEN: 'amber',
  MATCHED: 'green',
  CANCELLED: 'muted',
  EXPIRED: 'muted',
};

const offerLabels: Record<RequestOfferStatus, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn',
  EXPIRED: 'Expired',
};

const offerTones: Record<
  RequestOfferStatus,
  'amber' | 'green' | 'muted' | 'red'
> = {
  PENDING: 'amber',
  ACCEPTED: 'green',
  DECLINED: 'red',
  WITHDRAWN: 'muted',
  EXPIRED: 'muted',
};

function personName(person?: RideOfferDriver | null): string {
  const profile = person?.profile;
  const name = [profile?.firstName, profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');
  return name || person?.phone || 'WayPadi member';
}

function departureWindow(request: RideRequest): string {
  const earliest = formatInstantDeparture(request.earliestDepartureAt);
  const latest = request.latestDepartureAt
    ? formatInstantDeparture(request.latestDepartureAt)
    : null;

  if (!latest) return earliest;
  return `${earliest} — ${latest}`;
}

export function RequestCard({
  request,
  mode,
  offers = [],
  busy = false,
  busyOfferId = null,
  actionError,
  onAccept,
  onDecline,
  onCancel,
}: RequestCardProps) {
  const isOpen = request.status === 'OPEN';
  const budget =
    request.budgetPerSeatKobo === null
      ? 'Open to offers'
      : `${formatKobo(request.budgetPerSeatKobo)} per seat`;

  return (
    <article className={`${cardClass} flex h-full flex-col p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_28px_60px_rgba(72,48,20,0.14)] active:scale-[0.98] animate-fade-in`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.2px] text-[#a66a24]">
            {departureWindow(request)}
          </p>
          <h2 className="m-0 font-display text-[19px] font-bold leading-[1.25] tracking-[-0.7px]">
            {request.originLabel} <span className="text-orange">→</span>{' '}
            {request.destinationLabel}
          </h2>
        </div>
        <div className="flex flex-none flex-col items-end gap-1.5">
          <Pill tone={statusTones[request.status]}>
            {statusLabels[request.status]}
          </Pill>
          <Pill tone="muted">{seatsLabel(request.seatsNeeded)}</Pill>
        </div>
      </div>

      <dl className="mt-[18px] space-y-[7px] text-[11px] leading-[1.5]">
        <div className="flex gap-2">
          <dt className="w-[58px] flex-none font-semibold text-[#a0907c]">
            Pickup
          </dt>
          <dd className="m-0 text-[#6f604f]">{request.originAddress}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-[58px] flex-none font-semibold text-[#a0907c]">
            Rider
          </dt>
          <dd className="m-0 text-[#6f604f]">
            {mode === 'mine' ? 'You' : personName(request.passenger)}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-[58px] flex-none font-semibold text-[#a0907c]">
            Latest
          </dt>
          <dd className="m-0 text-[#6f604f]">
            {formatInstantDay(request.latestDepartureAt)}
          </dd>
        </div>
        {request.notes ? (
          <div className="flex gap-2">
            <dt className="w-[58px] flex-none font-semibold text-[#a0907c]">
              Note
            </dt>
            <dd className="m-0 text-[#6f604f]">{request.notes}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#f1e8db] pt-4">
        <p className="m-0">
          <strong className="font-display text-[17px] font-bold">{budget}</strong>
          {request.budgetPerSeatKobo !== null ? (
            <span className="ml-1 text-[10px] text-[#9a8b79]">budget</span>
          ) : null}
        </p>

        {mode === 'available' ? (
          isOpen ? (
            <Link
              className="inline-flex min-h-9 items-center gap-2 rounded-[10px] bg-[#3c291a] px-[14px] text-[10px] font-bold text-[#fff7e8] transition-colors hover:bg-[#55371e]"
              href={`/rides/new?request=${request.id}`}
            >
              Offer this ride <span aria-hidden="true">→</span>
            </Link>
          ) : null
        ) : request.status === 'MATCHED' ? (
          <Link
            className="inline-flex min-h-9 items-center gap-2 rounded-[10px] bg-[#3c291a] px-[14px] text-[10px] font-bold text-[#fff7e8] transition-colors hover:bg-[#55371e]"
            href="/bookings"
          >
            View booking <span aria-hidden="true">→</span>
          </Link>
        ) : isOpen && onCancel ? (
          <button
            className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-[#e8ddcc] bg-transparent px-[14px] text-[10px] font-bold text-[#7b6a57] transition-colors hover:border-[#d9c8ae] disabled:cursor-wait disabled:opacity-60"
            disabled={busy}
            type="button"
            onClick={onCancel}
          >
            {busy ? 'Cancelling…' : 'Cancel request'}
          </button>
        ) : null}
      </div>

      {mode === 'mine' ? (
        <div className="mt-4 border-t border-[#f1e8db] pt-4">
          <p className="mb-2 text-[9px] font-bold uppercase tracking-[1.2px] text-[#a0907c]">
            Driver offers
          </p>

          {actionError ? (
            <p
              className="mb-2 rounded-lg border border-[#efd3c9] bg-[#fff4ef] px-3 py-2 text-[10px] font-semibold text-[#a53b2e]"
              role="alert"
            >
              {actionError}
            </p>
          ) : null}

          {offers.length === 0 ? (
            <p className="m-0 rounded-lg bg-[#fbf7ef] px-3 py-2 text-[10px] text-[#918373]">
              No driver offers yet. We will show them here as soon as a driver
              responds.
            </p>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {offers.map((offer) => {
                const canRespond = isOpen && offer.status === 'PENDING';
                const isBusy = busyOfferId === offer.id;

                return (
                  <li
                    className="rounded-lg border border-[#f1e8db] bg-[#fffdf8] px-3 py-2.5"
                    key={offer.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="m-0 text-[11px] font-bold text-[#4b3826]">
                          {personName(offer.driver)}
                        </p>
                        <p className="m-0 text-[10px] text-[#918373]">
                          {formatKobo(offer.proposedFarePerSeatKobo)} per seat ·{' '}
                          {seatsLabel(offer.seatsOffered)} ·{' '}
                          {formatRelativeTime(offer.createdAt)}
                        </p>
                        <p className="m-0 text-[10px] text-[#918373]">
                          Pickup {offer.pickupLabel} ·{' '}
                          {formatInstantDeparture(offer.pickupAt)}
                        </p>
                      </div>
                      <Pill tone={offerTones[offer.status]}>
                        {offerLabels[offer.status]}
                      </Pill>
                    </div>

                    {offer.message ? (
                      <p className="mb-0 mt-1.5 text-[10px] leading-[1.6] text-[#6f604f]">
                        {offer.message}
                      </p>
                    ) : null}

                    {canRespond ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-amber px-3 text-[10px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-60"
                          disabled={isBusy}
                          type="button"
                          onClick={() => onAccept?.(offer.id)}
                        >
                          {isBusy ? 'Working…' : 'Accept offer'}
                        </button>
                        <button
                          className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-lg border border-[#e8ddcc] bg-transparent px-3 text-[10px] font-bold text-[#7b6a57] transition-colors hover:border-[#d9c8ae] disabled:cursor-wait disabled:opacity-60"
                          disabled={isBusy}
                          type="button"
                          onClick={() => onDecline?.(offer.id)}
                        >
                          Decline
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </article>
  );
}
