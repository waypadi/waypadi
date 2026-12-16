"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { getRideOffer } from "@/lib/api/trips";
import type { WaitingPoint } from "@/lib/api/types";

const MapView = dynamic(
  () => import("@/components/ui/map-view").then((m) => m.MapView),
  { ssr: false },
);

export function BookingWaitingPoint({ rideOfferId }: { rideOfferId: string }) {
  const [point, setPoint] = useState<WaitingPoint | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getRideOffer(rideOfferId)
      .then((offer) => {
        if (active) setPoint(offer.waitingPoint ?? null);
      })
      .catch(() => {
        if (active) setPoint(null);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [rideOfferId]);

  if (!loaded || !point) return null;

  return (
    <div className="mt-4 space-y-2">
      <div className="rounded-xl border border-[#efe5d7] bg-[#fffdf8] p-3">
        <p className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#a1886d]">
          Vehicle waiting point
        </p>
        <p className="m-0 mt-1 text-[13px] font-bold text-[#2f2419]">
          {point.label}
        </p>
        <p className="m-0 mt-1 text-[11px] text-[#746454]">{point.address}</p>
        {point.note ? (
          <p className="m-0 mt-1 text-[11px] text-[#8a7a67]">{point.note}</p>
        ) : null}
      </div>
      <MapView
        title="Where your vehicle is waiting"
        marker={point.point}
        height={260}
      />
    </div>
  );
}
