"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { POPULAR_ROUTES } from "@/lib/popular-routes";

export function RideSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<"rides" | "request">("rides");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [minimumDate, setMinimumDate] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const now = new Date();
    setMinimumDate(
      new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 10),
    );
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    setSubmitting(true);
    const formData = new FormData(form);
    const params = new URLSearchParams();
    if (origin.trim()) params.set("origin", origin.trim());
    if (destination.trim()) params.set("destination", destination.trim());

    const date = formData.get("date");
    if (typeof date === "string" && date) params.set("date", date);

    if (mode === "request") {
      const passengers = String(formData.get("passengers") ?? "1");
      const seats = passengers.match(/\d+/)?.[0];
      if (seats) params.set("seats", seats);
      router.push(`/requests/new?${params.toString()}`);
      return;
    }

    router.push(`/rides?${params.toString()}`);
  }

  function chooseRoute(routeOrigin: string, routeDestination: string) {
    setOrigin(routeOrigin);
    setDestination(routeDestination);
    document
      .querySelector("#find")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <section
      className="relative z-[4] mx-4 mb-5 rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_12px_35px_rgba(72,48,20,0.07)] sm:mx-auto sm:mb-7 sm:max-w-[1210px] sm:px-7 sm:py-6"
      id="find"
      aria-labelledby="search-title"
    >
      <div className="mb-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 text-[9px] font-bold uppercase tracking-[1.4px] text-[#a66a24]">
            Your next journey
          </div>
          <h2
            id="search-title"
            className="m-0 font-display text-[21px] font-bold leading-[1.2] tracking-[-0.7px] sm:text-[23px]"
          >
            Where are you headed?
          </h2>
        </div>
        <div
          className="flex w-full gap-1 rounded-xl border border-[#f1e9dc] bg-[#fbf7ef] p-1 sm:w-auto"
          role="tablist"
          aria-label="Choose a trip type"
        >
          <button
            className={`min-h-10 flex-1 cursor-pointer rounded-lg border-0 px-3 text-[11px] font-bold sm:min-w-[120px] ${mode === "rides" ? "bg-[#f9bd3f] text-[#392616] shadow-[0_2px_5px_rgba(99,61,12,0.1)]" : "bg-transparent text-[#807364]"}`}
            type="button"
            role="tab"
            aria-selected={mode === "rides"}
            onClick={() => {
              setMode("rides");
            }}
          >
            Find a ride
          </button>
          <button
            className={`min-h-10 flex-1 cursor-pointer rounded-lg border-0 px-3 text-[11px] font-bold sm:min-w-[120px] ${mode === "request" ? "bg-[#f9bd3f] text-[#392616] shadow-[0_2px_5px_rgba(99,61,12,0.1)]" : "bg-transparent text-[#807364]"}`}
            type="button"
            role="tab"
            aria-selected={mode === "request"}
            onClick={() => {
              setMode("request");
            }}
          >
            Request a ride
          </button>
        </div>
      </div>

      <form
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-[minmax(0,1.15fr)_36px_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] lg:items-stretch"
        onSubmit={handleSubmit}
      >
        <label className="flex min-h-[58px] min-w-0 items-center gap-2.5 rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 transition-[border-color,box-shadow] focus-within:border-[#e6a12b] focus-within:shadow-[0_0_0_3px_rgba(230,161,43,0.12)] lg:col-start-1 lg:row-start-1">
          <svg
            className="h-[15px] w-[15px] flex-none text-[#a76020]"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 14s5-4.6 5-8A5 5 0 0 0 3 6c0 3.4 5 8 5 8Z"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <circle cx="8" cy="6" r="1.5" fill="currentColor" />
          </svg>
          <span className="block w-full min-w-0">
            <span className="mb-1 block text-[9px] text-[#958777]">
              Leaving from
            </span>
            <input
              className="block w-full min-w-0 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#3b2a1c] outline-none placeholder:font-normal placeholder:text-[#a3988a]"
              required
              name="origin"
              placeholder="Enter a pickup area"
              autoComplete="off"
              value={origin}
              onChange={(event) => setOrigin(event.target.value)}
            />
          </span>
        </label>

        <button
          className="min-h-10 min-w-10 cursor-pointer justify-self-center rounded-full border border-[#eee4d6] bg-[#fffefa] text-[17px] text-[#a76c25] lg:col-start-2 lg:row-start-1 lg:self-center"
          type="button"
          aria-label="Swap origin and destination"
          onClick={() => {
            setOrigin(destination);
            setDestination(origin);
          }}
        >
          ↕
        </button>

        <label className="flex min-h-[58px] min-w-0 items-center gap-2.5 rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 transition-[border-color,box-shadow] focus-within:border-[#e6a12b] focus-within:shadow-[0_0_0_3px_rgba(230,161,43,0.12)] lg:col-start-3 lg:row-start-1">
          <svg
            className="h-[15px] w-[15px] flex-none text-[#df9b27]"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 14s5-4.6 5-8A5 5 0 0 0 3 6c0 3.4 5 8 5 8Z"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <circle cx="8" cy="6" r="1.5" fill="currentColor" />
          </svg>
          <span className="block w-full min-w-0">
            <span className="mb-1 block text-[9px] text-[#958777]">
              Going to
            </span>
            <input
              className="block w-full min-w-0 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#3b2a1c] outline-none placeholder:font-normal placeholder:text-[#a3988a]"
              required
              name="destination"
              placeholder="Enter a destination"
              autoComplete="off"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            />
          </span>
        </label>

        <label className="flex min-h-[58px] min-w-0 items-center gap-2.5 rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 transition-[border-color,box-shadow] focus-within:border-[#e6a12b] focus-within:shadow-[0_0_0_3px_rgba(230,161,43,0.12)] lg:col-start-4 lg:row-start-1">
          <span
            className="w-[15px] flex-none text-center text-base leading-[15px] text-[#97621f]"
            aria-hidden="true"
          >
            ▦
          </span>
          <span className="block w-full min-w-0">
            <span className="mb-1 block text-[9px] text-[#958777]">
              Travel date
            </span>
            <input
              className="block w-full min-w-0 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#3b2a1c] outline-none [color-scheme:light] [font-family:inherit]"
              required
              name="date"
              type="date"
              min={minimumDate}
            />
          </span>
        </label>

        <label className="flex min-h-[58px] min-w-0 items-center gap-2.5 rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 transition-[border-color,box-shadow] focus-within:border-[#e6a12b] focus-within:shadow-[0_0_0_3px_rgba(230,161,43,0.12)] lg:col-start-5 lg:row-start-1">
          <span
            className="w-[15px] flex-none text-center text-base leading-[15px] text-[#97621f]"
            aria-hidden="true"
          >
            ♙
          </span>
          <span className="block w-full min-w-0">
            <span className="mb-1 block text-[9px] text-[#958777]">
              Passengers
            </span>
            <select
              className="block w-full min-w-0 cursor-pointer appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold text-[#3b2a1c] outline-none"
              name="passengers"
              aria-label="Number of passengers"
            >
              <option value="1">1 passenger</option>
              <option value="2">2 passengers</option>
              <option value="3">3 passengers</option>
              <option value="4">4 passengers</option>
            </select>
          </span>
        </label>

        <Button
          className={`min-h-12 w-full gap-2 whitespace-nowrap rounded-xl px-4 text-[12px] sm:col-span-2 lg:col-span-1 lg:col-start-6 lg:row-start-1 lg:self-stretch${submitting ? ' animate-pulse opacity-80' : ''}`}
          type="submit"
        >
          {mode === "rides" ? "Search rides" : "Post a request"}{" "}
          <span aria-hidden="true">→</span>
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] leading-relaxed text-[#9b8c7b]">
        <span className="font-semibold">Popular:</span>
        {POPULAR_ROUTES.map((route) => (
          <a
            className="text-[#6f5740] underline decoration-[#d9c1a0] underline-offset-[3px] transition-colors hover:text-[#d87819]"
            key={route.label}
            href="#find"
            onClick={(event) => {
              event.preventDefault();
              chooseRoute(route.origin, route.destination);
            }}
          >
            {route.label}
          </a>
        ))}
      </div>
    </section>
  );
}
