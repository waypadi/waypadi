"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoPoint } from "@/lib/api/types";
import { Skeleton } from "@/components/ui/skeleton";

type MapViewProps = {
  title?: string;
  /** Route start (driver origin). */
  origin?: GeoPoint | null;
  /** Route end (driver destination). */
  destination?: GeoPoint | null;
  /** Single marker (e.g. live driver location / parked waiting point). */
  marker?: GeoPoint | null;
  /** Optional route line as [lat, lng] pairs. */
  route?: [number, number][];
  /** Allow user to pick a point by clicking/dragging. */
  pickable?: boolean;
  picked?: GeoPoint | null;
  onPick?: (point: GeoPoint) => void;
  className?: string;
  height?: number;
};

type LeafletNs = typeof import("leaflet");

function toLatLng(point: GeoPoint): [number, number] {
  return [point.coordinates[1], point.coordinates[0]];
}

function toPoint(lat: number, lng: number): GeoPoint {
  return { type: "Point", coordinates: [lng, lat] };
}

function googleDirectionsUrl(
  origin?: GeoPoint | null,
  destination?: GeoPoint | null,
  marker?: GeoPoint | null,
) {
  if (origin && destination) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin.coordinates[1]},${origin.coordinates[0]}&destination=${destination.coordinates[1]},${destination.coordinates[0]}&travelmode=driving`;
  }
  const target = marker ?? destination ?? origin;
  if (!target) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${target.coordinates[1]},${target.coordinates[0]}&travelmode=walking`;
}

export function MapView({
  title = "Map",
  origin = null,
  destination = null,
  marker = null,
  route,
  pickable = false,
  picked = null,
  onPick,
  className = "",
  height = 320,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const leafletRef = useRef<LeafletNs | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const [ready, setReady] = useState(false);

  const directionsUrl = useMemo(
    () => googleDirectionsUrl(origin, destination, marker ?? picked),
    [origin, destination, marker, picked],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;
      leafletRef.current = L;

      // Fix default marker icons when bundled.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current, {
        zoomControl: true,
        attributionControl: true,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      map.setView([9.082, 8.6753], 6); // Nigeria default
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer || !ready) return;

    layer.clearLayers();
    const bounds: [number, number][] = [];

    const addMarker = (point: GeoPoint, label: string, color?: string) => {
      const latlng = toLatLng(point);
      bounds.push(latlng);
      const m = L.marker(latlng, {
        draggable: pickable && label === "Selected point",
      });
      m.addTo(layer).bindPopup(label);
      if (pickable && label === "Selected point") {
        m.on("dragend", () => {
          const pos = m.getLatLng();
          onPick?.(toPoint(pos.lat, pos.lng));
        });
      }
      return m;
    };

    if (origin) addMarker(origin, "Pickup / origin");
    if (destination) addMarker(destination, "Drop-off / destination");
    if (marker) addMarker(marker, "Vehicle location");
    if (picked) addMarker(picked, "Selected point");

    if (route && route.length > 1) {
      const line = L.polyline(route, {
        color: "#f59e0b",
        weight: 5,
        opacity: 0.85,
      });
      line.addTo(layer);
      route.forEach((p) => bounds.push(p));
    } else if (origin && destination) {
      // Visual fallback when no stored polyline is available.
      const line = L.polyline([toLatLng(origin), toLatLng(destination)], {
        color: "#f59e0b",
        weight: 4,
        opacity: 0.7,
        dashArray: "8 8",
      });
      line.addTo(layer);
    }

    if (pickable) {
      const onClick = (e: import("leaflet").LeafletMouseEvent) => {
        onPick?.(toPoint(e.latlng.lat, e.latlng.lng));
      };
      map.on("click", onClick);
      return () => {
        map.off("click", onClick);
      };
    }

    if (bounds.length === 1) map.setView(bounds[0], 15);
    else if (bounds.length > 1)
      map.fitBounds(L.latLngBounds(bounds), { padding: [24, 24] });
  }, [ready, origin, destination, marker, route, pickable, picked, onPick]);

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-[#efe5d7] bg-[#fcfaf6] ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#efe5d7] px-4 py-3">
        <div>
          <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#a1886d]">
            {title}
          </p>
          <p className="m-0 mt-1 text-[11px] text-[#746454]">
            Free map (OpenStreetMap).{" "}
            {pickable
              ? "Click or drag the pin to set the exact point."
              : "Use directions for turn-by-turn navigation."}
          </p>
        </div>
        {directionsUrl ? (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center rounded-lg border border-[#e7dbc8] bg-white px-3 py-2 text-[11px] font-semibold text-[#5d4c39] hover:bg-[#fbf7f1]"
          >
            Directions
          </a>
        ) : null}
      </div>
      <div
        className={`w-full${ready ? " animate-fade-in" : ""}`}
        style={{ height }}
      >
        {/* Leaflet owns this div's class list. React must not re-render its
            className, or the `leaflet-container` class (and Leaflet's CSS)
            is lost after setReady triggers a re-render. */}
        <div ref={containerRef} style={{ height: "100%", width: "100%" }} />
      </div>
      {!ready && <Skeleton className="w-full" style={{ height }} />}
    </div>
  );
}
