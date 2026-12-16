"use client";

import dynamic from "next/dynamic";
import type { GeoPoint } from "@/lib/api/types";

const MapView = dynamic(() => import("./map-view").then((m) => m.MapView), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] items-center justify-center rounded-2xl border border-[#efe5d7] bg-[#fcfaf6] text-[12px] text-[#857767]">
      Loading map…
    </div>
  ),
});

type GoogleMapsPreviewProps = {
  title: string;
  origin?: GeoPoint | null;
  destination?: GeoPoint | null;
  marker?: GeoPoint | null;
};

/**
 * Map preview (kept under the old name for compatibility).
 * Uses a free OpenStreetMap/Leaflet map instead of paid Google embeds.
 */
export function GoogleMapsPreview({
  title,
  origin = null,
  destination = null,
  marker = null,
}: GoogleMapsPreviewProps) {
  return (
    <MapView
      title={title}
      origin={origin}
      destination={destination}
      marker={marker}
    />
  );
}
