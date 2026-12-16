"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { searchPlaces } from "@/lib/api/locations";
import { describeApiError } from "@/lib/api/errors";
import type { Place } from "@/lib/api/types";
import { Field, TextInput } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";

type LocationInputProps = {
  label: string;
  selected: Place | null;
  onSelect: (place: Place | null) => void;
  initialQuery?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  className?: string;
};

/**
 * Address picker backed by `/locations/search`.
 *
 * The marketplace needs coordinates for every origin and destination, so the
 * form only accepts a place chosen from the list. Typing invalidates the
 * current selection until a new place is picked.
 */
export function LocationInput({
  label,
  selected,
  onSelect,
  initialQuery = "",
  placeholder = "Search a place or landmark",
  hint,
  error,
  className,
}: LocationInputProps) {
  const listId = useId();
  const [query, setQuery] = useState(selected?.name ?? initialQuery);
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selected) setQuery(selected.name);
  }, [selected]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setSearchError(null);

    const timer = setTimeout(() => {
      searchPlaces(query)
        .then((places) => {
          if (cancelled) return;
          setResults(places);
          setActiveIndex(0);
        })
        .catch((searchFailure: unknown) => {
          if (cancelled) return;
          setResults([]);
          setSearchError(
            describeApiError(searchFailure, "Could not search places."),
          );
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  function choose(place: Place) {
    onSelect(place);
    setQuery(place.name);
    setOpen(false);
  }

  function handleChange(value: string) {
    setQuery(value);
    if (selected && value !== selected.name) onSelect(null);
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open) {
      if (event.key === "ArrowDown") setOpen(true);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      const place = results[activeIndex];
      if (place) {
        event.preventDefault();
        choose(place);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className={`relative ${className ?? ""}`.trim()} ref={containerRef}>
      <Field
        label={label}
        error={error}
        hint={selected ? selected.address : hint}
      >
        <TextInput
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          aria-activedescendant={
            open && results[activeIndex]
              ? `${listId}-${results[activeIndex].id}`
              : undefined
          }
          autoComplete="off"
          placeholder={placeholder}
          role="combobox"
          value={query}
          onChange={(event) => handleChange(event.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
        />
      </Field>

      {open ? (
        <div
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 max-h-[260px] overflow-y-auto rounded-xl border border-[#ece3d7] bg-[#fffefa] p-1 shadow-[0_18px_40px_rgba(72,48,20,0.16)] animate-slide-down"
          id={listId}
          role="listbox"
        >
          {loading && results.length === 0 ? (
            <div className="flex justify-center px-3 py-2">
              <Spinner size={14} className="mx-auto my-2" />
            </div>
          ) : null}

          {searchError ? (
            <p className="m-0 px-3 py-2 text-[11px] font-semibold text-[#a53b2e]">
              {searchError}
            </p>
          ) : null}

          {!loading && !searchError && results.length === 0 ? (
            <p className="m-0 px-3 py-2 text-[11px] text-[#918373]">
              No places match “{query}”. Try a nearby landmark.
            </p>
          ) : null}

          {results.map((place, index) => (
            <button
              aria-selected={index === activeIndex}
              className={`block w-full cursor-pointer rounded-lg border-0 px-3 py-2 text-left transition-colors ${index === activeIndex ? "bg-[#fff4dc]" : "bg-transparent"
                }`}
              id={`${listId}-${place.id}`}
              key={place.id}
              role="option"
              type="button"
              onClick={() => choose(place)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <span className="block text-[11px] font-bold text-[#3b2a1c]">
                {place.name}
              </span>
              <span className="block text-[10px] leading-[1.5] text-[#918373]">
                {place.address}
                {place.landmark ? ` · ${place.landmark}` : ""}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
