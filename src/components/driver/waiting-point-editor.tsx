"use client";

import { useState } from "react";
import { MapView } from "@/components/ui/map-view";
import {
  clearRideOfferWaitingPoint,
  setRideOfferWaitingPoint,
} from "@/lib/api/trips";
import type { WaitingPoint } from "@/lib/api/types";

type Props = {
  rideOfferId: string;
  initial: WaitingPoint | null | undefined;
};

export function WaitingPointEditor({ rideOfferId, initial }: Props) {
  const [point, setPoint] = useState<WaitingPoint | null>(initial ?? null);
  const [label, setLabel] = useState(initial?.label ?? "Meeting point");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [lat, setLat] = useState<number | null>(
    initial?.point.coordinates[1] ?? null,
  );
  const [lng, setLng] = useState<number | null>(
    initial?.point.coordinates[0] ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setMessage("Geolocation is not available in this browser.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setMessage("Location captured. Add a label/address, then save.");
        setBusy(false);
      },
      () => {
        setMessage(
          "Could not read your location. Allow location access and try again.",
        );
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function save() {
    if (lat === null || lng === null) {
      setMessage("Pick a location first.");
      return;
    }
    if (!label.trim() || !address.trim()) {
      setMessage("Label and address are required.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const updated = await setRideOfferWaitingPoint(rideOfferId, {
        label: label.trim(),
        address: address.trim(),
        latitude: lat,
        longitude: lng,
        note: note.trim() || undefined,
      });
      setPoint(updated.waitingPoint ?? null);
      setMessage(
        "Waiting point saved. Confirmed passengers can now see where to meet you.",
      );
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not save waiting point.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    setBusy(true);
    setMessage(null);
    try {
      await clearRideOfferWaitingPoint(rideOfferId);
      setPoint(null);
      setLat(null);
      setLng(null);
      setMessage("Waiting point removed.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not remove waiting point.",
      );
    } finally {
      setBusy(false);
    }
  }

  const picked =
    lat !== null && lng !== null
      ? { type: "Point" as const, coordinates: [lng, lat] as [number, number] }
      : null;

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-[#efe5d7] bg-[#fffdf8] p-4">
      <div>
        <p className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#a1886d]">
          Passenger meeting point
        </p>
        <p className="m-0 mt-1 text-[12px] text-[#746454]">
          Set where the vehicle is parked/waiting so confirmed passengers can
          get directions.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#e7dbc8] bg-white px-3 text-[11px] font-semibold text-[#5d4c39] disabled:opacity-60"
        >
          Use my current location
        </button>
        {point ? (
          <button
            type="button"
            onClick={() => void clear()}
            disabled={busy}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#f1d6d1] bg-white px-3 text-[11px] font-semibold text-[#8f3a2f] disabled:opacity-60"
          >
            Remove
          </button>
        ) : null}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.8px] text-[#958777]">
            Label
          </span>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px]"
            placeholder="e.g. Gate 2 parking"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.8px] text-[#958777]">
            Address / landmark
          </span>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px]"
            placeholder="Describe where to meet"
          />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.8px] text-[#958777]">
          Note (optional)
        </span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px]"
          placeholder="e.g. White Toyota, call when close"
        />
      </label>

      <MapView
        title="Waiting point"
        marker={picked}
        pickable
        picked={picked}
        onPick={(p) => {
          setLat(p.coordinates[1]);
          setLng(p.coordinates[0]);
        }}
        height={260}
      />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-amber px-4 text-[11px] font-bold text-[#322112] disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save waiting point"}
        </button>
        {message ? (
          <p className="m-0 text-[11px] text-[#746454]">{message}</p>
        ) : null}
      </div>
    </div>
  );
}
