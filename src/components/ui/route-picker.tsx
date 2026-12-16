"use client";

import { useState } from "react";
import { MapView } from "@/components/ui/map-view";
import type { GeoPoint, Place } from "@/lib/api/types";

type RoutePickerProps = {
  origin: Place | null;
  destination: Place | null;
  onChange: (which: "origin" | "destination", place: Place) => void;
  title?: string;
  height?: number;
};

/** Free map with click-to-drop pins for confirming exact route endpoints. */
export function RoutePicker({
  origin,
  destination,
  onChange,
  title = "Route preview",
  height = 320,
}: RoutePickerProps) {
  const [target, setTarget] = useState<"origin" | "destination">("origin");
  const [pinHint, setPinHint] = useState(false);

  function handlePick(point: GeoPoint) {
    const current = target === "origin" ? origin : destination;
    // The map pin is a refinement tool only — it needs an autocomplete-selected
    // place to inherit a valid serviceAreaId from. Without one, show a hint.
    if (!current) {
      setPinHint(true);
      return;
    }
    setPinHint(false);
    onChange(target, {
      id: `map-pin-${point.coordinates.join(",")}`,
      serviceAreaId: current.serviceAreaId,
      name: current.name,
      address: current.address || "Selected on map",
      landmark: current.landmark ?? null,
      location: point,
      source: "map_pin",
      distanceM: 0,
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setTarget("origin"); setPinHint(false); }}
          className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition-[background-color,color,border-color] duration-150 ${target === "origin"
            ? "bg-amber text-[#322112]"
            : "border border-[#e7dbc8] bg-white text-[#5d4c39]"
            }`}
        >
          Pin origin
        </button>
        <button
          type="button"
          onClick={() => { setTarget("destination"); setPinHint(false); }}
          className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition-[background-color,color,border-color] duration-150 ${target === "destination"
            ? "bg-amber text-[#322112]"
            : "border border-[#e7dbc8] bg-white text-[#5d4c39]"
            }`}
        >
          Pin destination
        </button>
        <span className="self-center text-[11px] text-[#857767]">
          Click the map to fine-tune the exact spot.
        </span>
      </div>
      {pinHint ? (
        <p className="m-0 rounded-xl border border-[#f1e8db] bg-[#fbf7ef] px-3 py-2 text-[11px] text-[#786b5d]">
          Select a location from the search box first, then fine-tune with the
          pin.
        </p>
      ) : null}
      <MapView
        title={title}
        origin={origin?.location ?? null}
        destination={destination?.location ?? null}
        picked={(target === "origin" ? origin : destination)?.location ?? null}
        pickable
        onPick={handlePick}
        height={height}
      />
    </div>
  );
}
