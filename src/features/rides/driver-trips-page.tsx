"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { EmptyState } from "@/components/ui/empty-state";
import { LiveLocationSharing } from "@/components/driver/live-location-sharing";
import { WaitingPointEditor } from "@/components/driver/waiting-point-editor";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { PageShell, cardClass } from "@/components/ui/surface";
import { describeApiError } from "@/lib/api/errors";
import { isDriver } from "@/lib/api/schemas/auth";
import {
  cancelRideOffer,
  completeRideOffer,
  listMyRideOffers,
  publishRideOffer,
  startRideOffer,
} from "@/lib/api/trips";
import type { RideOffer, RideOfferStatus } from "@/lib/api/types";
import { formatInstantDeparture, formatKobo, seatsLabel } from "@/lib/format";

const statusLabels: Record<RideOfferStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

const statusTones: Record<
  RideOfferStatus,
  "amber" | "green" | "muted" | "red"
> = {
  DRAFT: "muted",
  PUBLISHED: "amber",
  IN_PROGRESS: "green",
  COMPLETED: "muted",
  CANCELLED: "red",
  EXPIRED: "muted",
};

export function DriverTripsPage() {
  const { user, loading: authLoading } = useAuth();
  const [rides, setRides] = useState<RideOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const eligible = Boolean(user && isDriver(user));

  const load = useCallback(async () => {
    if (!eligible) return;
    setLoading(true);
    setError(null);

    try {
      const page = await listMyRideOffers({ limit: 50 });
      setRides(page.items);
    } catch (loadError) {
      setRides([]);
      setError(describeApiError(loadError, "Could not load your rides."));
    } finally {
      setLoading(false);
    }
  }, [eligible]);

  useEffect(() => {
    if (authLoading) return;
    if (!eligible) {
      setLoading(false);
      return;
    }
    void load();
  }, [authLoading, eligible, load]);

  async function run(
    rideId: string,
    action: string,
    operation: () => Promise<unknown>,
    successMessage: string,
  ) {
    setBusyId(rideId);
    setBusyAction(action);
    setError(null);
    setNotice(null);

    try {
      await operation();
      setNotice(successMessage);
      await load();
    } catch (actionError) {
      setError(describeApiError(actionError, "Could not update that ride."));
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  }

  function handlePublish(ride: RideOffer) {
    void run(
      ride.id,
      "publish",
      () => publishRideOffer(ride.id),
      "Ride published. Riders can now reserve seats.",
    );
  }

  function handleStart(ride: RideOffer) {
    void run(
      ride.id,
      "start",
      () => startRideOffer(ride.id),
      "Ride started. Have a safe trip.",
    );
  }

  function handleComplete(ride: RideOffer) {
    void run(
      ride.id,
      "complete",
      () => completeRideOffer(ride.id),
      "Ride completed.",
    );
  }

  function handleCancel(ride: RideOffer) {
    if (
      !window.confirm(
        "Cancel this ride? Riders will no longer be able to book it.",
      )
    ) {
      return;
    }
    void run(
      ride.id,
      "cancel",
      () => cancelRideOffer(ride.id),
      "Ride cancelled.",
    );
  }

  if (authLoading) {
    return (
      <PageShell>
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Checking your driver account…
        </div>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <EmptyState
          title="Sign in to manage your rides"
          description="Published rides and their booking requests are only visible to the driver who posted them."
          action={{ href: "/login?next=/driver/trips", label: "Sign in" }}
        />
      </PageShell>
    );
  }

  if (!isDriver(user)) {
    return (
      <PageShell>
        <EmptyState
          title="Become a driver to publish rides"
          description="Add your licence, documents and a vehicle, then publish seats on the trips you are already making."
          action={{ href: "/driver", label: "Open driver hub" }}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Driver"
        title="My rides"
        description="Publish drafts, start a trip when you set off, and complete it when you arrive."
        actions={
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
            href="/driver/trips/new"
          >
            Publish a ride
          </Link>
        }
      />

      {notice ? <Notice>{notice}</Notice> : null}

      {error ? (
        <p
          className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading your rides…
        </div>
      ) : rides.length === 0 ? (
        <EmptyState
          title="No rides yet"
          description="Publish the seats you have on your next journey. Riders heading your way can then book and pay."
          action={{ href: "/driver/trips/new", label: "Publish a ride" }}
        />
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {rides.map((ride) => {
            const busy = busyId === ride.id;
            const isCancellable = [
              "DRAFT",
              "PUBLISHED",
              "IN_PROGRESS",
            ].includes(ride.status);

            return (
              <li className={`${cardClass} p-5`} key={ride.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.2px] text-[#a66a24]">
                      {formatInstantDeparture(ride.departureAt)}
                    </p>
                    <h2 className="m-0 font-display text-[18px] font-bold tracking-[-0.6px]">
                      {ride.originLabel} <span className="text-orange">→</span>{" "}
                      {ride.destinationLabel}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={statusTones[ride.status]}>
                      {statusLabels[ride.status]}
                    </Pill>
                    <Pill tone={ride.seatsAvailable === 0 ? "muted" : "green"}>
                      {seatsLabel(ride.seatsAvailable)} left
                    </Pill>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2 text-[11px] max-[520px]:grid-cols-1">
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Pickup
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {ride.originAddress}
                    </dd>
                  </div>
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Drop-off
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {ride.destinationAddress}
                    </dd>
                  </div>
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Fare · seats
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {formatKobo(ride.farePerSeatKobo)} · {ride.seatsAvailable}
                      /{ride.seatsTotal}
                    </dd>
                  </div>
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Booking
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {ride.bookingPolicy === "INSTANT"
                        ? "Instant confirmation"
                        : "Approve each request"}
                    </dd>
                  </div>
                </dl>

                {ride.status === "IN_PROGRESS" ? (
                  <LiveLocationSharing rideOfferId={ride.id} />
                ) : null}

                {(ride.status === "PUBLISHED" ||
                  ride.status === "IN_PROGRESS") ? (
                  <WaitingPointEditor
                    rideOfferId={ride.id}
                    initial={ride.waitingPoint ?? null}
                  />
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#f1e8db] pt-4">
                  <Link
                    className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8ddcc] px-3 text-[10px] font-bold text-[#5c4a37] transition-colors hover:border-[#d9c8ae]"
                    href={`/rides/${ride.id}`}
                  >
                    View ride
                  </Link>

                  {ride.status === "DRAFT" ? (
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-amber px-3 text-[10px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-60"
                      disabled={busy}
                      type="button"
                      onClick={() => handlePublish(ride)}
                    >
                      {busy && busyAction === "publish"
                        ? "Publishing…"
                        : "Publish"}
                    </button>
                  ) : null}

                  {ride.status === "PUBLISHED" ? (
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-amber px-3 text-[10px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-60"
                      disabled={busy}
                      type="button"
                      onClick={() => handleStart(ride)}
                    >
                      {busy && busyAction === "start"
                        ? "Starting…"
                        : "Start trip"}
                    </button>
                  ) : null}

                  {ride.status === "IN_PROGRESS" ? (
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-amber px-3 text-[10px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-60"
                      disabled={busy}
                      type="button"
                      onClick={() => handleComplete(ride)}
                    >
                      {busy && busyAction === "complete"
                        ? "Completing…"
                        : "Complete trip"}
                    </button>
                  ) : null}

                  {isCancellable ? (
                    <button
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#e8ddcc] bg-transparent px-3 text-[10px] font-bold text-[#7b6a57] transition-colors hover:border-[#d9c8ae] disabled:cursor-wait disabled:opacity-60"
                      disabled={busy}
                      type="button"
                      onClick={() => handleCancel(ride)}
                    >
                      {busy && busyAction === "cancel"
                        ? "Cancelling…"
                        : "Cancel"}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
