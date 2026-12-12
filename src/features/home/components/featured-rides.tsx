"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RideCard } from "@/features/rides/components/ride-card";
import { describeApiError } from "@/lib/api/errors";
import { searchRideOffers } from "@/lib/api/trips";
import type { RideOfferSearchResult } from "@/lib/api/types";

export function FeaturedRides() {
  const [rides, setRides] = useState<RideOfferSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    searchRideOffers({ limit: 6 })
      .then((page) => {
        if (!cancelled) setRides(page.items);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setRides([]);
        setError(
          describeApiError(loadError, "Could not load published rides."),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <section
      className="mx-auto w-full max-w-[1210px] px-4 pb-8 pt-7 sm:px-6 sm:pb-12 sm:pt-10"
      aria-labelledby="featured-rides-title"
    >
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.2px] text-[#a66a24]">
            Departures coming up
          </p>
          <h2
            id="featured-rides-title"
            className="m-0 font-display text-[20px] font-bold tracking-[-0.7px] sm:text-[24px]"
          >
            Published rides
          </h2>
        </div>
        <Link
          className="min-h-10 shrink-0 rounded-[10px] px-2 py-2 text-[11px] font-bold text-[#80541f] hover:bg-[#fff1d2] sm:px-3"
          href="/rides"
        >
          Browse all <span aria-hidden="true">→</span>
        </Link>
      </div>

      {loading ? (
        <div
          className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
          role="status"
          aria-label="Loading published rides"
        >
          {[0, 1, 2].map((item) => (
            <div
              className="h-[184px] animate-pulse rounded-2xl border border-[#efe5d7] bg-paper"
              key={item}
              aria-hidden="true"
            />
          ))}
          <span className="sr-only">Loading published rides…</span>
        </div>
      ) : error ? (
        <div
          className="rounded-2xl border border-[#efd3c9] bg-[#fff4ef] p-4 sm:p-5"
          role="alert"
        >
          <p className="mb-3 text-[12px] font-semibold text-[#a53b2e]">
            {error}
          </p>
          <button
            className="min-h-10 rounded-[10px] border border-[#d9a99c] bg-white px-4 text-[11px] font-bold text-[#813c30]"
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : rides.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {rides.map((ride) => (
            <RideCard key={ride.id} ride={ride} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#dfc9a9] bg-[#fffaf0] px-4 py-6 text-center sm:px-6 sm:py-8">
          <h3 className="mb-2 font-display text-[17px] font-bold">
            No rides published yet
          </h3>
          <p className="mx-auto mb-4 max-w-md text-[12px] leading-5 text-[#786b5d]">
            Tell drivers where you need to go and when. They can offer you a
            seat when a route matches.
          </p>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] hover:bg-[#ffc447]"
            href="/requests/new"
          >
            Request a ride{" "}
            <span className="ml-2" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#ead8ba] bg-[#fff4dc] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <p className="mb-1 text-[12px] font-bold text-[#4b3826]">
            Didn’t find a ride going your way?
          </p>
          <p className="m-0 text-[11px] leading-5 text-[#786b5d]">
            Post your route and drivers can offer you a seat.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[11px] border border-[#d8b576] bg-paper px-4 text-[11px] font-bold text-[#65431b] hover:bg-white"
          href="/requests/new"
        >
          Post a ride request{" "}
          <span className="ml-2" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </section>
  );
}
