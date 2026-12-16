"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { EmptyState } from "@/components/ui/empty-state";
import { GoogleMapsPreview } from "@/components/ui/google-maps-preview";
import { Notice } from "@/components/ui/notice";
import { Pill, seatTone } from "@/components/ui/pill";
import { PageShell, cardClass } from "@/components/ui/surface";
import { BookingForm } from "@/features/rides/components/booking-form";
import { DetourCheck } from "@/features/rides/components/detour-check";
import { ApiError, describeApiError } from "@/lib/api/errors";
import { getRideOffer } from "@/lib/api/trips";
import type { GeoPoint, RideOffer } from "@/lib/api/types";
import {
  formatInstantDay,
  formatInstantDeparture,
  formatKobo,
  seatsLabel,
} from "@/lib/format";

type RideDetailPageProps = {
  rideId: string;
  posted?: boolean;
  booked?: boolean;
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#f1e8db] bg-[#fffdf8] px-3 py-2.5">
      <dt className="mb-1 text-[9px] font-semibold uppercase tracking-[1.1px] text-[#a0907c]">
        {label}
      </dt>
      <dd className="m-0 text-[12px] font-semibold text-[#4b3826]">{value}</dd>
    </div>
  );
}

function driverName(ride: RideOffer): string {
  const profile = ride.driver?.profile;
  const name = [profile?.firstName, profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(" ");
  return name || ride.driver?.phone || "Verified driver";
}

function vehicleLabel(ride: RideOffer): string {
  const vehicle = ride.vehicle;
  if (!vehicle) return "";
  return `${vehicle.make} ${vehicle.model} · ${vehicle.color}`;
}

function distanceLabel(metres: number): string {
  if (!metres) return "—";
  return metres >= 1000
    ? `${(metres / 1000).toFixed(1)} km`
    : `${Math.round(metres)} m`;
}

export function RideDetailPage({
  rideId,
  posted,
  booked,
}: RideDetailPageProps) {
  const { user, loading: authLoading } = useAuth();
  const [ride, setRide] = useState<RideOffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [bookingPoints, setBookingPoints] = useState<{
    pickup: GeoPoint;
    dropoff: GeoPoint;
  } | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setBookingPoints(null);

    getRideOffer(rideId)
      .then((offer) => {
        if (!cancelled) setRide(offer);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        if (loadError instanceof ApiError && loadError.status === 404) {
          setNotFound(true);
        } else {
          setError(describeApiError(loadError, "Could not load that ride."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [rideId, user, authLoading]);

  if (authLoading || loading) {
    return (
      <PageShell>
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading ride…
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <EmptyState
          title="Sign in to see this ride"
          description="Ride details and seat reservations are available to WayPadi members."
          action={{ href: `/login?next=/rides/${rideId}`, label: "Sign in" }}
        />
      </PageShell>
    );
  }

  if (notFound) {
    return (
      <PageShell>
        <EmptyState
          title="Ride not found"
          description="This ride may have been cancelled or removed. Browse other departures heading your way."
          action={{ href: "/rides", label: "Browse rides" }}
        />
      </PageShell>
    );
  }

  if (error || !ride) {
    return (
      <PageShell>
        <p
          className="rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error ?? "Could not load that ride."}
        </p>
        <Link
          className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold text-[#8a7358] hover:text-orange"
          href="/rides"
        >
          <span aria-hidden="true">←</span> Back to rides
        </Link>
      </PageShell>
    );
  }

  const isFull = ride.seatsAvailable === 0;
  const vehicle = vehicleLabel(ride);

  return (
    <PageShell>
      <Link
        className="mb-4 inline-flex items-center gap-2 text-[11px] font-bold text-[#8a7358] hover:text-orange"
        href="/rides"
      >
        <span aria-hidden="true">←</span> Back to rides
      </Link>

      {posted && (
        <Notice>
          Ride published. Riders can now reserve seats on this trip.
        </Notice>
      )}
      {booked && (
        <Notice>
          Seat reserved. Track approval and payment from your bookings page.
        </Notice>
      )}

      <div className="grid items-start gap-5 min-[900px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <article className={`${cardClass} p-6 max-[760px]:p-5`}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={seatTone(ride.seatsAvailable)}>
              {isFull ? "Full" : `${seatsLabel(ride.seatsAvailable)} left`}
            </Pill>
            <Pill tone="muted">{formatInstantDay(ride.departureAt)}</Pill>
          </div>

          <h1 className="mb-2 mt-4 font-display text-[clamp(26px,3.4vw,38px)] font-extrabold leading-[1.12] tracking-[-1.6px] max-[760px]:text-[27px] max-[760px]:tracking-[-1px]">
            {ride.originLabel} <span className="text-orange">→</span>{" "}
            {ride.destinationLabel}
          </h1>
          <p className="mb-0 text-[12px] font-semibold text-[#8a7358]">
            {formatInstantDeparture(ride.departureAt)}
          </p>

          <dl className="mt-6 grid gap-3 min-[560px]:grid-cols-2">
            <Detail label="Pickup" value={ride.originAddress} />
            <Detail label="Drop-off" value={ride.destinationAddress} />
            <Detail
              label="Seats open"
              value={`${ride.seatsAvailable} of ${ride.seatsTotal}`}
            />
            <Detail
              label="Price per seat"
              value={formatKobo(ride.farePerSeatKobo)}
            />
            <Detail
              label="Distance"
              value={distanceLabel(ride.routeDistanceM)}
            />
            <Detail
              label="Driver"
              value={`${driverName(ride)}${vehicle ? ` · ${vehicle}` : ""}`}
            />
          </dl>

          <div className="mt-5">
            <GoogleMapsPreview
              destination={ride.destination}
              origin={ride.origin}
              title="Route and directions"
            />
          </div>

          {user?.id !== ride.driverId ? (
            <DetourCheck
              ride={ride}
              onPinsChange={(pickup, dropoff) =>
                setBookingPoints({ pickup, dropoff })
              }
            />
          ) : null}

          {ride.notes && (
            <div className="mt-5 rounded-xl border border-[#efdcbf] bg-[#fff7e9] px-4 py-3">
              <p className="mb-1 text-[9px] font-bold uppercase tracking-[1.2px] text-[#a66a24]">
                Driver note
              </p>
              <p className="m-0 text-[11px] leading-[1.65] text-[#6f604f]">
                {ride.notes}
              </p>
            </div>
          )}

          <p className="mb-0 mt-5 text-[10px] leading-[1.6] text-[#9a8b79]">
            Seats are held when you book. The driver approves the request before
            payment, and you can cancel from your bookings page.
          </p>
        </article>

        <aside className={`${cardClass} p-5`}>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <div>
              <p className="mb-1 text-[9px] font-bold uppercase tracking-[1.2px] text-[#a66a24]">
                Reserve your seat
              </p>
              <p className="m-0">
                <strong className="font-display text-[24px] font-extrabold tracking-[-1px]">
                  {formatKobo(ride.farePerSeatKobo)}
                </strong>
                <span className="ml-1 text-[10px] text-[#9a8b79]">
                  per seat
                </span>
              </p>
            </div>
            <Pill tone={seatTone(ride.seatsAvailable)}>
              {isFull ? "Full" : `${ride.seatsAvailable} left`}
            </Pill>
          </div>

          <BookingForm
            ride={ride}
            pickup={bookingPoints?.pickup}
            dropoff={bookingPoints?.dropoff}
            onBooked={(created) =>
              setRide((current) =>
                current
                  ? {
                      ...current,
                      seatsAvailable: Math.max(
                        0,
                        current.seatsAvailable - created.seats,
                      ),
                    }
                  : current,
              )
            }
          />
        </aside>
      </div>
    </PageShell>
  );
}
