"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { RouteFilters } from "@/components/ui/route-filters";
import { PageShell } from "@/components/ui/surface";
import { Tabs } from "@/components/ui/tabs";
import { SkeletonCard } from "@/components/ui/skeleton";
import { RideCard } from "@/features/rides/components/ride-card";
import { describeApiError } from "@/lib/api/errors";
import { searchRideOffers } from "@/lib/api/trips";
import type { RideOfferSearchResult } from "@/lib/api/types";

type RidesPageProps = {
  origin?: string;
  destination?: string;
  date?: string;
  posted?: boolean;
};

export function RidesPage({
  origin,
  destination,
  date,
  posted,
}: RidesPageProps) {
  const [rides, setRides] = useState<RideOfferSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    searchRideOffers({ origin, destination, date, limit: 50 })
      .then((page) => {
        if (!cancelled) setRides(page.items);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setRides([]);
        setError(describeApiError(loadError, "Could not load rides."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [origin, destination, date]);

  const requestParams = new URLSearchParams();
  if (origin) requestParams.set("origin", origin);
  if (destination) requestParams.set("destination", destination);
  if (date) requestParams.set("date", date);
  const requestQuery = requestParams.toString();
  const requestHref = requestQuery
    ? `/requests/new?${requestQuery}`
    : "/requests/new";

  return (
    <PageShell>
      <PageHeader
        eyebrow="Find a ride"
        title="Seats going your way"
        description="Browse rides posted by drivers heading your direction. Pick a departure, reserve a seat, and meet your driver at the pickup joint."
        actions={
          <ButtonLink href="/rides/new" variant="small">
            Offer a seat <span aria-hidden="true">→</span>
          </ButtonLink>
        }
      />

      <Tabs
        items={[
          { href: "/rides", label: "Rides" },
          { href: "/requests", label: "Requests" },
        ]}
        active="rides"
      />

      {posted && (
        <Notice>
          Your ride is live. Riders can now find it and reserve a seat.
        </Notice>
      )}

      <RouteFilters
        action="/rides"
        submitLabel="Search rides"
        clearHref="/rides"
        origin={origin}
        destination={destination}
        date={date}
      />

      {loading ? (
        <div className="grid gap-4 min-[760px]:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : error ? (
        <p
          className="rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : (
        <>
          <p
            className="mb-3 text-[10px] font-semibold uppercase tracking-[1.2px] text-[#a0907c]"
            role="status"
          >
            {rides.length === 0
              ? "No upcoming rides found"
              : `${rides.length} upcoming ${rides.length === 1 ? "ride" : "rides"}`}
          </p>

          {rides.length > 0 ? (
            <div className="grid gap-4 min-[760px]:grid-cols-2">
              {rides.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No seats on that route yet"
              description="Post your route and departure time so drivers can offer you a seat when they are going your way."
              action={{ href: requestHref, label: "Request this route" }}
            />
          )}
        </>
      )}
    </PageShell>
  );
}
