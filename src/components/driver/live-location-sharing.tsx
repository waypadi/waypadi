'use client';

import { useEffect, useRef, useState } from 'react';
import {
  startRideLocationSharing,
  stopRideLocationSharing,
  updateRideOfferLocation,
} from '@/lib/api/trips';

type LiveLocationSharingProps = {
  rideOfferId: string;
};

const UPDATE_INTERVAL_MS = 5_000;

export function LiveLocationSharing({
  rideOfferId,
}: LiveLocationSharingProps) {
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watchId = useRef<number | null>(null);
  const intervalId = useRef<number | null>(null);
  const latestPosition = useRef<GeolocationPosition | null>(null);
  const updateInFlight = useRef(false);

  function stopBrowserUpdates() {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    if (intervalId.current !== null) {
      window.clearInterval(intervalId.current);
      intervalId.current = null;
    }
    latestPosition.current = null;
  }

  useEffect(() => stopBrowserUpdates, []);

  async function startSharing() {
    setBusy(true);
    setError(null);
    try {
      if (!navigator.geolocation) {
        throw new Error('This browser does not support GPS location sharing.');
      }

      await startRideLocationSharing(rideOfferId);
      setSharing(true);
      watchId.current = navigator.geolocation.watchPosition(
        (position) => {
          latestPosition.current = position;
        },
        () => {
          setError(
            'WayPadi could not read your GPS location. Check location permission and try again.',
          );
        },
        {
          enableHighAccuracy: true,
          maximumAge: 2_000,
          timeout: 15_000,
        },
      );
      intervalId.current = window.setInterval(() => {
        const position = latestPosition.current;
        if (!position || updateInFlight.current) return;

        updateInFlight.current = true;
        void updateRideOfferLocation(
          rideOfferId,
          position.coords.latitude,
          position.coords.longitude,
        )
          .then(() => setError(null))
          .catch(() => {
            setError(
              'Your latest location could not be shared. Check your connection; sharing will retry automatically.',
            );
          })
          .finally(() => {
            updateInFlight.current = false;
          });
      }, UPDATE_INTERVAL_MS);
    } catch (startError) {
      setSharing(false);
      setError(
        startError instanceof Error
          ? startError.message
          : 'Could not start location sharing.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function stopSharing() {
    setBusy(true);
    setError(null);
    stopBrowserUpdates();
    setSharing(false);
    try {
      await stopRideLocationSharing(rideOfferId);
    } catch (stopError) {
      setError(
        stopError instanceof Error
          ? stopError.message
          : 'Could not stop location sharing. The last point expires automatically.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-[#eee4d6] bg-[#fbf7ef] p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="m-0 text-[10px] font-bold uppercase tracking-[0.8px] text-[#715a3f]">
            Live location
          </p>
          <p className="mb-0 mt-1 text-[10px] leading-[1.5] text-[#8a7b67]">
            Only confirmed passengers can see it. Sharing stops when you turn it
            off or finish the trip.
          </p>
        </div>
        <button
          className="inline-flex min-h-9 items-center justify-center rounded-[10px] bg-amber px-3 text-[10px] font-bold text-[#322112] disabled:cursor-wait disabled:opacity-60"
          disabled={busy}
          type="button"
          onClick={() => void (sharing ? stopSharing() : startSharing())}
        >
          {busy
            ? 'Updating…'
            : sharing
              ? 'Stop sharing'
              : 'Share my location'}
        </button>
      </div>
      {sharing ? (
        <p className="mb-0 mt-2 text-[10px] font-semibold text-[#256b4b]" role="status">
          <span className="relative mr-2 inline-flex h-3 w-3 align-middle">
            <span className="animate-broadcast-ring absolute inline-flex h-full w-full rounded-full bg-[#e18b21] opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#e18b21]" />
          </span>
          Sharing a fresh GPS point every five seconds.
        </p>
      ) : null}
      {error ? (
        <p className="mb-0 mt-2 text-[10px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
