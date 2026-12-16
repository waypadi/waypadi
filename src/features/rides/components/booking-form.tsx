"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Field, SelectInput } from "@/components/ui/field";
import { cardClass } from "@/components/ui/surface";
import { createBooking } from "@/lib/api/bookings";
import { describeApiError } from "@/lib/api/errors";
import type { Booking, GeoPoint, RideOffer } from "@/lib/api/types";
import { formatKobo } from "@/lib/format";

type BookingFormProps = {
  ride: RideOffer;
  pickup?: GeoPoint;
  dropoff?: GeoPoint;
  onBooked?: (booking: Booking) => void;
};

function coordsMatch(a: GeoPoint, b: GeoPoint): boolean {
  return (
    a.coordinates[0] === b.coordinates[0] &&
    a.coordinates[1] === b.coordinates[1]
  );
}

export function BookingForm({
  ride,
  pickup,
  dropoff,
  onBooked,
}: BookingFormProps) {
  const { user, loading } = useAuth();
  const [seats, setSeats] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);

  const seatsAvailable = ride.seatsAvailable;
  const isFull = seatsAvailable === 0;
  const isOwnRide = user?.id === ride.driverId;
  const maxSeats = Math.min(seatsAvailable, 8);

  const hasCustomPickup = pickup !== undefined && !coordsMatch(pickup, ride.origin);
  const hasCustomDropoff = dropoff !== undefined && !coordsMatch(dropoff, ride.destination);

  if (booking) {
    return (
      <div className="grid gap-3 animate-scale-in">
        <div className="rounded-xl border border-[#cfe3d7] bg-[#eef7f1] px-4 py-3 text-[11px] font-semibold text-[#1f5b3e]">
          Seat reserved. Reference {booking.reference}.
          {booking.status === "PENDING_DRIVER_APPROVAL"
            ? " The driver still has to approve your request."
            : ""}
        </div>
        <Link
          className={`${cardClass} inline-flex min-h-11 items-center justify-center px-4 text-[11px] font-bold text-[#322112]`}
          href="/bookings"
        >
          Track this booking
        </Link>
      </div>
    );
  }

  if (isFull) {
    return (
      <div className="rounded-xl border border-[#e8e0d5] bg-[#f6f1e9] px-4 py-3 text-[11px] font-semibold text-[#877867]">
        This ride is full. Browse other departures to find a seat.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-[#f1e8db] bg-[#fbf7ef] px-4 py-3 text-[11px] text-[#918373]">
        Checking your session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="grid gap-3">
        <p className="m-0 text-[11px] leading-[1.7] text-[#786b5d]">
          Sign in to reserve a seat. Your name and phone number are shared with
          the driver only after you book.
        </p>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
          href={`/login?next=/rides/${ride.id}`}
        >
          Sign in to book
        </Link>
      </div>
    );
  }

  if (isOwnRide) {
    return (
      <div className="grid gap-3">
        <p className="m-0 text-[11px] leading-[1.7] text-[#786b5d]">
          You are the driver on this ride. Manage departure, seats and booking
          requests from your driver trips page.
        </p>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
          href="/driver/trips"
        >
          Manage this ride
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const created = await createBooking(
        {
          rideOfferId: ride.id,
          seats,
          pickupLabel: ride.originLabel,
          pickupAddress: ride.originAddress,
          pickupLat: (pickup ?? ride.origin).coordinates[1],
          pickupLng: (pickup ?? ride.origin).coordinates[0],
          dropoffLabel: ride.destinationLabel,
          dropoffAddress: ride.destinationAddress,
          dropoffLat: (dropoff ?? ride.destination).coordinates[1],
          dropoffLng: (dropoff ?? ride.destination).coordinates[0],
          paymentMethod: "ONLINE",
        },
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : undefined,
      );
      setBooking(created);
      onBooked?.(created);
    } catch (bookingError) {
      setError(describeApiError(bookingError, "Could not reserve that seat."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-3 animate-fade-in" noValidate onSubmit={handleSubmit}>
      <Field label="Seats">
        <SelectInput
          value={seats}
          onChange={(event) =>
            setSeats(Number.parseInt(event.target.value, 10))
          }
        >
          {Array.from({ length: maxSeats }, (_, index) => index + 1).map(
            (count) => (
              <option key={count} value={count}>
                {count === 1 ? "1 seat" : `${count} seats`}
              </option>
            ),
          )}
        </SelectInput>
      </Field>

      <div className="grid gap-1 rounded-xl border border-[#f1e8db] bg-[#fbf7ef] px-3 py-2.5 text-[10px] text-[#786b5d]">
        <span>
          <strong className="font-semibold text-[#4b3826]">Pickup</strong>{" "}
          {ride.originLabel}
          {hasCustomPickup ? (
            <span className="ml-1.5 inline-flex items-center rounded-md bg-[#eef7f1] px-1.5 py-0.5 text-[9px] font-bold text-[#1f5b3e]">
              Custom stop (your selected pin)
            </span>
          ) : null}
        </span>
        <span>
          <strong className="font-semibold text-[#4b3826]">Drop-off</strong>{" "}
          {ride.destinationLabel}
          {hasCustomDropoff ? (
            <span className="ml-1.5 inline-flex items-center rounded-md bg-[#eef7f1] px-1.5 py-0.5 text-[9px] font-bold text-[#1f5b3e]">
              Custom stop (your selected pin)
            </span>
          ) : null}
        </span>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#f1e8db] bg-[#fbf7ef] px-3 py-2.5">
        <span className="text-[10px] font-semibold uppercase tracking-[1px] text-[#958777]">
          Total
        </span>
        <strong className="font-display text-[16px] font-bold">
          {formatKobo(seats * ride.farePerSeatKobo)}
        </strong>
      </div>

      {error ? (
        <p
          className="m-0 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-3 py-2 text-[11px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <button
        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-[13px] border-0 bg-amber px-[22px] text-[13px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:cursor-wait disabled:opacity-70"
        type="submit"
        disabled={busy}
      >
        {busy ? "Reserving seat…" : "Reserve seat"}
        {!busy ? <span aria-hidden="true">→</span> : null}
      </button>
      <p className="m-0 text-[10px] leading-[1.6] text-[#9a8b79]">
        Pay online after the driver approves, or agree the fare with your
        driver.
      </p>
    </form>
  );
}
