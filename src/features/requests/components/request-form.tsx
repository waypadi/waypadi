"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { RoutePicker } from "@/components/ui/route-picker";
import { LocationInput } from "@/components/ui/location-input";
import { cardClass } from "@/components/ui/surface";
import { describeApiError } from "@/lib/api/errors";
import { createRideRequest } from "@/lib/api/route-requests";
import type { Place } from "@/lib/api/types";

type RequestFormProps = {
  minDeparture: string;
  defaults?: {
    departureAt?: string;
    seatsNeeded?: string;
    origin?: string;
    destination?: string;
  };
};

/** `datetime-local` values are Lagos wall-clock times. */
function toApiInstant(value: string): string {
  return `${value}:00+01:00`;
}

export function RequestForm({ minDeparture, defaults = {} }: RequestFormProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [earliest, setEarliest] = useState(defaults.departureAt ?? "");
  const [latest, setLatest] = useState("");
  const [seatsNeeded, setSeatsNeeded] = useState(
    Number.parseInt(defaults.seatsNeeded ?? "1", 10) || 1,
  );
  const [budgetNaira, setBudgetNaira] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginParams = new URLSearchParams();
  if (defaults.origin) loginParams.set("origin", defaults.origin);
  if (defaults.destination)
    loginParams.set("destination", defaults.destination);
  if (defaults.departureAt) {
    loginParams.set("date", defaults.departureAt.slice(0, 10));
  }
  if (defaults.seatsNeeded) loginParams.set("seats", defaults.seatsNeeded);
  const loginQuery = loginParams.toString();
  const requestPath = loginQuery
    ? `/requests/new?${loginQuery}`
    : "/requests/new";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!origin || !destination) {
      setError(
        "Choose both the pickup point and the destination from the list.",
      );
      return;
    }
    if (!earliest) {
      setError("Choose the earliest time you can leave.");
      return;
    }
    if (latest && latest < earliest) {
      setError("The latest departure cannot be before the earliest departure.");
      return;
    }

    const budget = budgetNaira.trim() === "" ? undefined : Number(budgetNaira);
    if (budget !== undefined && (!Number.isFinite(budget) || budget < 0)) {
      setError("Enter a valid budget per seat, or leave it blank.");
      return;
    }

    setBusy(true);
    try {
      await createRideRequest({
        origin: {
          label: origin.name,
          address: origin.address,
          point: origin.location,
        },
        destination: {
          label: destination.name,
          address: destination.address,
          point: destination.location,
        },
        earliestDepartureAt: toApiInstant(earliest),
        latestDepartureAt: latest ? toApiInstant(latest) : undefined,
        seatsNeeded,
        budgetPerSeatKobo:
          budget === undefined ? undefined : Math.round(budget * 100),
        notes: notes.trim() || undefined,
      });

      router.push("/requests?view=mine&posted=1");
    } catch (createError) {
      setError(describeApiError(createError, "Could not post that request."));
      setBusy(false);
    }
  }

  if (authLoading) {
    return (
      <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
        Checking your session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`${cardClass} grid gap-3 p-6`}>
        <h2 className="m-0 font-display text-[19px] font-bold tracking-[-0.6px]">
          Sign in to request a ride
        </h2>
        <p className="m-0 text-[11px] leading-[1.7] text-[#786b5d]">
          Drivers need a verified account to reach you when they can offer a
          seat on your route.
        </p>
        <Link
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
          href={`/login?next=${encodeURIComponent(requestPath)}`}
        >
          Sign in to continue
        </Link>
      </div>
    );
  }

  return (
    <form
      className={`${cardClass} p-5 max-[760px]:p-4`}
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="grid gap-3 min-[700px]:grid-cols-2">
        <LocationInput
          label="Leaving from"
          hint="Where should a driver meet you?"
          placeholder="e.g. Yaba"
          initialQuery={defaults.origin}
          selected={origin}
          onSelect={setOrigin}
        />
        <LocationInput
          label="Going to"
          placeholder="e.g. Lekki Phase 1"
          initialQuery={defaults.destination}
          selected={destination}
          onSelect={setDestination}
        />
        <div className="min-[700px]:col-span-2">
          <RoutePicker
            origin={origin}
            destination={destination}
            title="Route preview"
            onChange={(which, place) => {
              if (which === "origin") setOrigin(place);
              else setDestination(place);
            }}
          />
        </div>

        <Field label="Earliest departure">
          <TextInput
            min={minDeparture}
            required
            type="datetime-local"
            value={earliest}
            onChange={(event) => setEarliest(event.target.value)}
          />
        </Field>
        <Field
          label="Latest departure (optional)"
          hint="Defaults to two hours after the earliest time."
        >
          <TextInput
            min={earliest || minDeparture}
            type="datetime-local"
            value={latest}
            onChange={(event) => setLatest(event.target.value)}
          />
        </Field>

        <Field label="Seats needed">
          <SelectInput
            value={seatsNeeded}
            onChange={(event) =>
              setSeatsNeeded(Number.parseInt(event.target.value, 10))
            }
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((seats) => (
              <option key={seats} value={seats}>
                {seats === 1 ? "1 seat" : `${seats} seats`}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field
          label="Budget per seat (₦, optional)"
          hint="Leave blank to let drivers propose a fare."
        >
          <TextInput
            inputMode="numeric"
            min={0}
            placeholder="1200"
            step={50}
            type="number"
            value={budgetNaira}
            onChange={(event) => setBudgetNaira(event.target.value)}
          />
        </Field>

        <Field
          label="Notes for drivers (optional)"
          className="min-[700px]:col-span-2"
        >
          <TextArea
            maxLength={500}
            placeholder="Flexible timing, luggage, meeting point, anything useful."
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>
      </div>

      {error ? (
        <p
          className="mt-3 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[11px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          className="inline-flex min-h-12 items-center justify-center gap-3 rounded-[13px] border-0 bg-amber px-[22px] text-[13px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-70"
          disabled={busy}
          type="submit"
        >
          {busy ? "Posting request…" : "Post request"}
          {!busy ? <span aria-hidden="true">→</span> : null}
        </button>
        <p className="m-0 text-[10px] text-[#9a8b79]">
          Drivers going your way can offer a seat.
        </p>
      </div>
    </form>
  );
}
