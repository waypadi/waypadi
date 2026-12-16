"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/field";
import { RoutePicker } from "@/components/ui/route-picker";
import { LocationInput } from "@/components/ui/location-input";
import { Notice } from "@/components/ui/notice";
import { cardClass } from "@/components/ui/surface";
import { getDriverEligibility, getMyVehicles } from "@/lib/api/drivers";
import { describeApiError } from "@/lib/api/errors";
import { submitRequestOffer } from "@/lib/api/route-requests";
import {
  createRideOffer,
  publishRideOffer,
  type CreateRideOfferInput,
} from "@/lib/api/trips";
import type {
  DriverEligibility,
  Place,
  RideOffer,
  RideRequest,
  Vehicle,
} from "@/lib/api/types";
import { lagosDateAt, lagosInputFromInstant } from "@/lib/format";

type OfferFormProps = {
  minDeparture: string;
  request?: RideRequest;
};

type PublishResult = {
  ride: RideOffer;
  warning?: string;
};

const reasonLabels: Record<string, string> = {
  DRIVER_PROFILE_NOT_FOUND: "Complete your driver application",
  DRIVER_NOT_APPROVED: "Your driver application is still under review",
  ACCOUNT_INACTIVE: "Your account is not active",
  DRIVER_LICENSE_EXPIRED: "Your driver licence has expired",
  DRIVER_DOCUMENTS_INCOMPLETE: "Upload every required driver document",
  NO_APPROVED_VEHICLE: "Add a vehicle and wait for approval",
  VEHICLE_NOT_ELIGIBLE: "That vehicle is not approved",
};

function requestPlace(
  request: RideRequest,
  endpoint: "origin" | "destination",
): Place {
  return {
    id: `${endpoint}-${request.id}`,
    serviceAreaId: request.serviceAreaId,
    name:
      endpoint === "origin" ? request.originLabel : request.destinationLabel,
    address:
      endpoint === "origin"
        ? request.originAddress
        : request.destinationAddress,
    landmark: null,
    location: endpoint === "origin" ? request.origin : request.destination,
    source: "ride_request",
    distanceM: 0,
  };
}

/** `datetime-local` values are Lagos wall-clock times. */
function toApiInstant(value: string): string {
  return `${value}:00+01:00`;
}

export function OfferForm({ minDeparture, request }: OfferFormProps) {
  const { user, loading: authLoading } = useAuth();

  const [eligibility, setEligibility] = useState<DriverEligibility | null>(
    null,
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [origin, setOrigin] = useState<Place | null>(
    request ? requestPlace(request, "origin") : null,
  );
  const [destination, setDestination] = useState<Place | null>(
    request ? requestPlace(request, "destination") : null,
  );
  const [departureAt, setDepartureAt] = useState(
    request
      ? lagosInputFromInstant(request.earliestDepartureAt)
      : lagosDateAt(1, 8, 0),
  );
  const [fareNaira, setFareNaira] = useState(
    request?.budgetPerSeatKobo
      ? String(Math.round(request.budgetPerSeatKobo / 100))
      : "",
  );
  const [seatsTotal, setSeatsTotal] = useState(
    request ? Math.min(request.seatsNeeded, 8) : 3,
  );
  const [bookingPolicy, setBookingPolicy] = useState<"APPROVAL" | "INSTANT">(
    "APPROVAL",
  );
  const [notes, setNotes] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [result, setResult] = useState<PublishResult | null>(null);

  useEffect(() => {
    if (!user) {
      setEligibility(null);
      setVehicles([]);
      setSetupLoading(false);
      return;
    }

    let cancelled = false;
    setSetupLoading(true);
    setSetupError(null);

    Promise.allSettled([getDriverEligibility(), getMyVehicles()])
      .then(([eligibilityResult, vehiclesResult]) => {
        if (cancelled) return;

        if (eligibilityResult.status === "fulfilled") {
          setEligibility(eligibilityResult.value);
        } else {
          setEligibility(null);
          setSetupError(
            describeApiError(
              eligibilityResult.reason,
              "Could not check your driver account.",
            ),
          );
        }

        if (vehiclesResult.status === "fulfilled") {
          const approved = vehiclesResult.value.filter(
            (vehicle) => vehicle.status === "approved",
          );
          setVehicles(approved);
          setVehicleId((current) => current || approved[0]?.id || "");
        } else {
          setVehicles([]);
          if (eligibilityResult.status === "fulfilled") {
            setSetupError(
              describeApiError(
                vehiclesResult.reason,
                "Could not load your vehicles.",
              ),
            );
          }
        }
      })
      .finally(() => {
        if (!cancelled) setSetupLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === vehicleId) ?? null,
    [vehicleId, vehicles],
  );
  const maxSeats = Math.min(8, selectedVehicle?.seatCapacity ?? 8);

  useEffect(() => {
    setSeatsTotal((current) => Math.min(Math.max(current, 1), maxSeats));
  }, [maxSeats]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setDraftId(null);

    if (!origin || !destination) {
      setError(
        "Choose both the pickup point and the destination from the list.",
      );
      return;
    }
    if (!vehicleId) {
      setError("Choose the vehicle you will drive.");
      return;
    }
    if (!departureAt) {
      setError("Choose a departure time.");
      return;
    }

    const fare = Number(fareNaira);
    if (!Number.isFinite(fare) || fare < 0) {
      setError("Enter a valid fare per seat.");
      return;
    }

    const input: CreateRideOfferInput = {
      vehicleId,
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
      departureAt: toApiInstant(departureAt),
      seatsTotal,
      farePerSeatKobo: Math.round(fare * 100),
      bookingPolicy,
      notes: notes.trim() || undefined,
    };

    setBusy(true);
    try {
      const created = await createRideOffer(input);

      let published: RideOffer;
      try {
        published = await publishRideOffer(created.id);
      } catch (publishError) {
        setDraftId(created.id);
        setError(
          `Your ride was saved as a draft but could not be published: ${describeApiError(
            publishError,
            "please try again from your driver trips page.",
          )}`,
        );
        return;
      }

      let warning: string | undefined;
      if (request) {
        try {
          await submitRequestOffer(request.id, {
            rideOfferId: published.id,
            seatsOffered: Math.min(seatsTotal, request.seatsNeeded),
            proposedFarePerSeatKobo: Math.round(fare * 100),
            pickup: {
              label: request.originLabel,
              address: request.originAddress,
              point: request.origin,
            },
            pickupAt: toApiInstant(departureAt),
          });
        } catch (offerError) {
          warning = `Your ride is live, but the offer to the rider did not go through: ${describeApiError(
            offerError,
            "please try again from the requests page.",
          )}`;
        }
      }

      setResult({ ride: published, warning });
    } catch (createError) {
      setError(describeApiError(createError, "Could not create that ride."));
    } finally {
      setBusy(false);
    }
  }

  if (authLoading || setupLoading) {
    return (
      <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
        Checking your driver account…
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`${cardClass} grid gap-3 p-6`}>
        <h2 className="m-0 font-display text-[19px] font-bold tracking-[-0.6px]">
          Sign in to offer a seat
        </h2>
        <p className="m-0 text-[11px] leading-[1.7] text-[#786b5d]">
          Only verified WayPadi drivers can publish a ride. Sign in and we will
          check your driver status before you post.
        </p>
        <Link
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
          href="/login?next=/rides/new"
        >
          Sign in to continue
        </Link>
      </div>
    );
  }

  if (setupError && !eligibility) {
    return (
      <div className={`${cardClass} grid gap-3 p-6`}>
        <p
          className="m-0 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {setupError}
        </p>
        <Link
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
          href="/driver"
        >
          Go to driver hub
        </Link>
      </div>
    );
  }

  const reasons = eligibility?.reasons ?? [];
  const needsDriverSetup =
    !eligibility?.canPublishTrips || vehicles.length === 0;

  if (needsDriverSetup) {
    return (
      <div className={`${cardClass} grid gap-3 p-6`}>
        <h2 className="m-0 font-display text-[19px] font-bold tracking-[-0.6px]">
          Finish your driver setup first
        </h2>
        <p className="m-0 text-[11px] leading-[1.7] text-[#786b5d]">
          Only approved drivers with an approved vehicle can publish seats.
        </p>
        <ul className="m-0 grid list-none gap-1.5 p-0 text-[11px] text-[#786b5d]">
          {(reasons.length > 0 ? reasons : ["NO_APPROVED_VEHICLE"]).map(
            (reason) => (
              <li
                className="rounded-lg border border-[#f1e8db] bg-[#fbf7ef] px-3 py-2"
                key={reason}
              >
                {reasonLabels[reason] ??
                  reason.replaceAll("_", " ").toLowerCase()}
              </li>
            ),
          )}
        </ul>
        <Link
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
          href="/driver"
        >
          Open driver hub
        </Link>
      </div>
    );
  }

  if (result) {
    return (
      <div className={`${cardClass} grid gap-3 p-6`}>
        <h2 className="m-0 font-display text-[21px] font-bold tracking-[-0.8px]">
          Ride published
        </h2>
        <p className="m-0 text-[11px] leading-[1.7] text-[#786b5d]">
          {result.ride.originLabel} → {result.ride.destinationLabel} is live.
          Riders can now reserve a seat.
        </p>

        {result.warning ? <Notice tone="info">{result.warning}</Notice> : null}

        <div className="flex flex-wrap gap-2">
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
            href={`/rides/${result.ride.id}`}
          >
            View ride
          </Link>
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcc] px-4 text-[11px] font-bold text-[#5c4a37] transition-colors hover:border-[#d9c8ae]"
            href="/driver/trips"
          >
            Manage my rides
          </Link>
        </div>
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
          hint="Riders meet you here."
          placeholder="e.g. Lekki Phase 1"
          selected={origin}
          onSelect={setOrigin}
        />
        <LocationInput
          label="Going to"
          placeholder="e.g. Victoria Island"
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

        <Field label="Takeoff time">
          <TextInput
            min={minDeparture}
            required
            type="datetime-local"
            value={departureAt}
            onChange={(event) => setDepartureAt(event.target.value)}
          />
        </Field>
        <Field label="Price per seat (₦)">
          <TextInput
            inputMode="numeric"
            min={0}
            placeholder="1500"
            required
            step={50}
            type="number"
            value={fareNaira}
            onChange={(event) => setFareNaira(event.target.value)}
          />
        </Field>

        <Field label="Seats available">
          <SelectInput
            value={Math.min(seatsTotal, maxSeats)}
            onChange={(event) =>
              setSeatsTotal(Number.parseInt(event.target.value, 10))
            }
          >
            {Array.from({ length: maxSeats }, (_, index) => index + 1).map(
              (seats) => (
                <option key={seats} value={seats}>
                  {seats === 1 ? "1 seat" : `${seats} seats`}
                </option>
              ),
            )}
          </SelectInput>
        </Field>
        <Field label="Vehicle">
          <SelectInput
            value={vehicleId}
            onChange={(event) => setVehicleId(event.target.value)}
          >
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.make} {vehicle.model} · {vehicle.plateNumber}
              </option>
            ))}
          </SelectInput>
        </Field>

        <Field label="Booking policy" className="min-[700px]:col-span-2">
          <SelectInput
            value={bookingPolicy}
            onChange={(event) =>
              setBookingPolicy(event.target.value as "APPROVAL" | "INSTANT")
            }
          >
            <option value="APPROVAL">Approve every booking request</option>
            <option value="INSTANT">Confirm bookings instantly</option>
          </SelectInput>
        </Field>

        <Field
          label="Notes for riders (optional)"
          className="min-[700px]:col-span-2"
        >
          <TextArea
            maxLength={500}
            placeholder="Bags, AC, pickup flexibility, anything useful."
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

      {draftId ? (
        <p className="mt-2 text-[10px] text-[#9a8b79]">
          Find the draft on your{" "}
          <Link
            className="font-bold text-[#8a5a1c] underline"
            href="/driver/trips"
          >
            driver trips page
          </Link>
          .
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          className="inline-flex min-h-12 items-center justify-center gap-3 rounded-[13px] border-0 bg-amber px-[22px] text-[13px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-70"
          disabled={busy}
          type="submit"
        >
          {busy ? "Publishing ride…" : "Publish ride"}
          {!busy ? <span aria-hidden="true">→</span> : null}
        </button>
        <p className="m-0 text-[10px] text-[#9a8b79]">
          {request
            ? "The rider receives an offer as soon as the ride is live."
            : "You can be reached by riders who book a seat."}
        </p>
      </div>
    </form>
  );
}
