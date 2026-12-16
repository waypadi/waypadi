'use client';

import { useEffect, useRef, useState } from 'react';
import { GoogleMapsPreview } from '@/components/ui/google-maps-preview';
import { getRideOfferLocation } from '@/lib/api/trips';
import type { RideLiveLocation } from '@/lib/api/types';

type LiveTripLocationProps = {
  rideOfferId: string;
};

const POLL_INTERVAL_MS = 5_000;

export function LiveTripLocation({ rideOfferId }: LiveTripLocationProps) {
  const [location, setLocation] = useState<RideLiveLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestInFlight = useRef(false);

  useEffect(() => {
    let active = true;
    async function refresh() {
      if (requestInFlight.current) return;
      requestInFlight.current = true;
      try {
        const current = await getRideOfferLocation(rideOfferId);
        if (active) {
          setLocation(current);
          setError(null);
        }
      } catch {
        if (active) {
          setError('Live location is temporarily unavailable. Please try again.');
        }
      } finally {
        requestInFlight.current = false;
      }
    }

    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [rideOfferId]);

  return (
    <div className="mt-4">
      {error ? (
        <p className="mb-2 rounded-lg border border-[#efd3c9] bg-[#fff4ef] px-3 py-2 text-[10px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}
      {location ? (
        <>
          <span className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold text-[#256b4b]">
            <span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#e18b21]" aria-hidden="true" />
            Live
          </span>
          <GoogleMapsPreview
            marker={location.point}
            title="Driver's live location"
          />
          <p className="mb-0 mt-1 text-[9px] text-[#8a7b67]">
            Last update {new Date(location.updatedAt).toLocaleTimeString()}
          </p>
        </>
      ) : (
        <p className="mb-0 animate-pulse rounded-lg bg-[#fbf7ef] px-3 py-2 text-[10px] leading-[1.5] text-[#8a7b67]">
          Waiting for the driver to share a fresh location. Location points
          expire automatically if sharing stops.
        </p>
      )}
    </div>
  );
}
