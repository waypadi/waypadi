"use client";

import { useState } from "react";
import { MapView } from "@/components/ui/map-view";
import { describeApiError } from "@/lib/api/errors";
import { evaluateRideDetour } from "@/lib/api/trips";
import type { DetourEvaluation, GeoPoint, RideOffer } from "@/lib/api/types";

type DetourCheckProps = {
  ride: RideOffer;
  onPinsChange?: (pickup: GeoPoint, dropoff: GeoPoint) => void;
};

function minutes(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)} min`;
}

export function DetourCheck({ ride, onPinsChange }: DetourCheckProps) {
  const [target, setTarget] = useState<"pickup" | "dropoff">("pickup");
  const [pickup, setPickup] = useState<GeoPoint>(ride.origin);
  const [dropoff, setDropoff] = useState<GeoPoint>(ride.destination);
  const [result, setResult] = useState<DetourEvaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const evaluation = await evaluateRideDetour(ride.id, {
        pickupLat: pickup.coordinates[1],
        pickupLng: pickup.coordinates[0],
        dropoffLat: dropoff.coordinates[1],
        dropoffLng: dropoff.coordinates[0],
      });
      setResult(evaluation);
    } catch (cause) {
      setError(
        describeApiError(
          cause,
          "Could not calculate the detour for these pins.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const route = result?.route.coordinates.map(
    ([lng, lat]) => [lat, lng] as [number, number],
  );

  return (
    <div className="mt-5 space-y-3">
      <div>
        <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#a1886d]">
          Join this route
        </p>
        <p className="m-0 mt-1 text-[11px] leading-[1.6] text-[#746454]">
          Drop your pickup and drop-off pins near the driver&apos;s line. We
          check the corridor locally first, then call the routing provider only
          for a shortlisted ride.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTarget("pickup")}
          className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
            target === "pickup"
              ? "bg-amber text-[#322112]"
              : "border border-[#e7dbc8] bg-white text-[#5d4c39]"
          }`}
        >
          Set pickup pin
        </button>
        <button
          type="button"
          onClick={() => setTarget("dropoff")}
          className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
            target === "dropoff"
              ? "bg-amber text-[#322112]"
              : "border border-[#e7dbc8] bg-white text-[#5d4c39]"
          }`}
        >
          Set drop-off pin
        </button>
        <button
          type="button"
          onClick={() => void check()}
          disabled={busy}
          className="rounded-lg bg-[#3f6d54] px-3 py-2 text-[11px] font-bold text-white disabled:opacity-60"
        >
          {busy ? "Checking…" : "Check detour"}
        </button>
      </div>

      <MapView
        title="Your pickup and drop-off on this route"
        origin={ride.origin}
        destination={ride.destination}
        marker={target === "pickup" ? pickup : dropoff}
        picked={target === "pickup" ? pickup : dropoff}
        route={route}
        pickable
        onPick={(point) => {
          if (target === "pickup") {
            setPickup(point);
            onPinsChange?.(point, dropoff);
          } else {
            setDropoff(point);
            onPinsChange?.(pickup, point);
          }
        }}
        height={300}
      />

      {error ? (
        <p
          className="m-0 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-3 py-2 text-[11px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {result ? (
        <div
          className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${
            result.accepted
              ? "border-[#cfe3d7] bg-[#eef7f1] text-[#1f5b3e]"
              : "border-[#efd3c9] bg-[#fff4ef] text-[#a53b2e]"
          }`}
        >
          {result.accepted
            ? `Fits your route: about ${minutes(result.detourSeconds)} extra driving.`
            : `Detour is ${minutes(result.detourSeconds)}, above the ${minutes(result.maxDetourSeconds)} limit.`}
        </div>
      ) : null}
    </div>
  );
}
