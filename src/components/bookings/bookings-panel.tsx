"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { EmptyState } from "@/components/ui/empty-state";
import { LiveTripLocation } from "@/components/bookings/live-trip-location";
import { BookingWaitingPoint } from "@/components/bookings/booking-waiting-point";

import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { PageShell, cardClass } from "@/components/ui/surface";
import {
  approveBooking,
  cancelBooking,
  declineBooking,
  getDriverBookings,
  getMyBookings,
} from "@/lib/api/bookings";
import { createOrGetConversation } from "@/lib/api/conversations";
import { createPayment } from "@/lib/api/payments";
import { createReview } from "@/lib/api/reviews";
import type {
  Booking,
  BookingPaymentStatus,
  BookingStatus,
} from "@/lib/api/types";
import { isDriver } from "@/lib/api/schemas/auth";
import { formatDateTime, formatKobo } from "@/lib/format";

type View = "passenger" | "driver";

const statusLabels: Record<BookingStatus, string> = {
  PENDING_DRIVER_APPROVAL: "Awaiting driver",
  PENDING_PAYMENT: "Awaiting payment",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  DECLINED: "Declined",
  NO_SHOW: "No show",
};

const statusTones: Record<BookingStatus, "amber" | "green" | "muted" | "red"> =
  {
    PENDING_DRIVER_APPROVAL: "amber",
    PENDING_PAYMENT: "amber",
    CONFIRMED: "green",
    IN_PROGRESS: "green",
    COMPLETED: "muted",
    CANCELLED: "red",
    EXPIRED: "muted",
    DECLINED: "red",
    NO_SHOW: "red",
  };

const paymentLabels: Record<BookingPaymentStatus, string> = {
  NOT_REQUIRED: "No payment needed",
  UNPAID: "Unpaid",
  PENDING: "Payment pending",
  PAID: "Paid",
  FAILED: "Payment failed",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partly refunded",
};

function routeLabel(booking: Booking) {
  const offer = booking.rideOffer;
  return {
    from: offer?.originLabel || booking.pickupLabel,
    to: offer?.destinationLabel || booking.dropoffLabel,
    departure: offer?.departureAt || null,
  };
}

export function BookingsPanel() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [view, setView] = useState<View>("passenger");
  const [mine, setMine] = useState<Booking[]>([]);
  const [asDriver, setAsDriver] = useState<Booking[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/bookings");
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);

    const [passengerResult, driverResult] = await Promise.allSettled([
      getMyBookings(),
      getDriverBookings(),
    ]);

    if (passengerResult.status === "fulfilled") {
      setMine(passengerResult.value.items);
    } else {
      setMine([]);
      setError(
        passengerResult.reason instanceof Error
          ? passengerResult.reason.message
          : "Could not load your bookings",
      );
    }

    if (driverResult.status === "fulfilled") {
      setAsDriver(driverResult.value.items);
    } else {
      setAsDriver([]);
    }

    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const bookings = view === "passenger" ? mine : asDriver;

  function requireReason(message: string): string | null {
    const value = window.prompt(message);
    if (value === null) return null;
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setError("Please give a reason of at least 3 characters.");
      return null;
    }
    return trimmed;
  }

  async function handleApprove(bookingId: string) {
    setBusyId(bookingId);
    setError(null);
    try {
      await approveBooking(bookingId);
      await load();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Could not approve that booking",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDecline(bookingId: string) {
    const reason = requireReason("Why are you declining this booking?");
    if (!reason) return;
    setBusyId(bookingId);
    setError(null);
    try {
      await declineBooking(bookingId, reason);
      await load();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Could not decline that booking",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(bookingId: string) {
    const reason = window.prompt("Reason for cancelling (optional)");
    if (reason === null) return;
    setBusyId(bookingId);
    setError(null);
    try {
      await cancelBooking(bookingId, reason.trim() || undefined);
      await load();
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : "Could not cancel that booking",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handlePay(bookingId: string) {
    setBusyId(bookingId);
    setError(null);
    try {
      const payment = await createPayment({
        bookingId,
        callbackUrl: `${window.location.origin}/payments/${bookingId}`,
      });
      router.push(`/payments/${payment.id}`);
    } catch (paymentError) {
      setError(
        paymentError instanceof Error
          ? paymentError.message
          : "Could not start that payment",
      );
      setBusyId(null);
    }
  }

  async function handleMessage(bookingId: string) {
    setBusyId(bookingId);
    setError(null);
    try {
      const conversation = await createOrGetConversation({ bookingId });
      router.push(`/messages/${conversation.id}`);
    } catch (messageError) {
      setError(
        messageError instanceof Error
          ? messageError.message
          : "Could not open a conversation",
      );
      setBusyId(null);
    }
  }

  async function handleReview(bookingId: string) {
    setBusyId(bookingId);
    setError(null);
    try {
      await createReview({
        bookingId,
        rating,
        comment: comment.trim() || undefined,
      });
      setReviewed((current) => new Set(current).add(bookingId));
      setReviewing(null);
      setComment("");
      setRating(5);
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not submit that review",
      );
    } finally {
      setBusyId(null);
    }
  }

  const driverCount = asDriver.length;
  const showDriverTab = driverCount > 0 || isDriver(user);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Your journeys"
        title="My bookings"
        description="Track passenger bookings and the requests waiting for your approval as a driver."
        actions={
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447]"
            href="/rides"
          >
            Find a ride
          </Link>
        }
      />

      <div className="mb-5 flex w-fit gap-1 rounded-xl border border-[#f1e9dc] bg-[#fbf7ef] p-1 max-[760px]:w-full">
        <button
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[10px] font-bold transition-colors ${
            view === "passenger"
              ? "bg-[#f9bd3f] text-[#392616] shadow-[0_2px_5px_rgba(99,61,12,0.1)]"
              : "text-[#807364] hover:text-[#392616]"
          }`}
          type="button"
          onClick={() => setView("passenger")}
        >
          As passenger
          <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[9px]">
            {mine.length}
          </span>
        </button>
        {showDriverTab ? (
          <button
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[10px] font-bold transition-colors ${
              view === "driver"
                ? "bg-[#f9bd3f] text-[#392616] shadow-[0_2px_5px_rgba(99,61,12,0.1)]"
                : "text-[#807364] hover:text-[#392616]"
            }`}
            type="button"
            onClick={() => setView("driver")}
          >
            As driver
            <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[9px]">
              {driverCount}
            </span>
          </button>
        ) : null}
      </div>

      {error ? (
        <p
          className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {fetching ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading your bookings…
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          title={
            view === "passenger" ? "No bookings yet" : "No driver requests yet"
          }
          description={
            view === "passenger"
              ? "Reserve a seat on a ride and it will appear here with its approval and payment state."
              : "When a passenger books one of your published rides, the request will land here for approval."
          }
          action={{
            href: view === "passenger" ? "/rides" : "/driver",
            label: view === "passenger" ? "Find a ride" : "Driver hub",
          }}
        />
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {bookings.map((booking) => {
            const route = routeLabel(booking);
            const busy = busyId === booking.id;
            const isPassenger = view === "passenger";
            const canApprove =
              !isPassenger && booking.status === "PENDING_DRIVER_APPROVAL";
            const canCancel = isPassenger
              ? [
                  "PENDING_DRIVER_APPROVAL",
                  "PENDING_PAYMENT",
                  "CONFIRMED",
                  "IN_PROGRESS",
                ].includes(booking.status)
              : ["PENDING_PAYMENT", "CONFIRMED", "IN_PROGRESS"].includes(
                  booking.status,
                );
            const canPay = isPassenger && booking.status === "PENDING_PAYMENT";
            const canReview =
              booking.status === "COMPLETED" && !reviewed.has(booking.id);

            return (
              <li className={`${cardClass} p-5`} key={booking.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="m-0 font-display text-[17px] font-bold tracking-[-0.5px] text-[#33251a]">
                      {route.from} <span className="text-[#b8a78f]">→</span>{" "}
                      {route.to}
                    </h2>
                    <p className="mb-0 mt-1 text-[10px] font-semibold uppercase tracking-[0.8px] text-[#b3a593]">
                      {booking.reference}
                      {route.departure
                        ? ` · ${formatDateTime(route.departure)}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={statusTones[booking.status]}>
                      {statusLabels[booking.status]}
                    </Pill>
                    <Pill
                      tone={
                        booking.paymentStatus === "PAID" ? "green" : "muted"
                      }
                    >
                      {paymentLabels[booking.paymentStatus]}
                    </Pill>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2 text-[11px] max-[520px]:grid-cols-1">
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Pickup
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {booking.pickupLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Drop-off
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {booking.dropoffLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      Seats · total
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {booking.seats} · {formatKobo(booking.totalKobo)}
                    </dd>
                  </div>
                  <div>
                    <dt className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
                      {isPassenger ? "Driver" : "Passenger"}
                    </dt>
                    <dd className="m-0 font-semibold text-[#594a3a]">
                      {isPassenger
                        ? booking.rideOffer?.driverId
                          ? "Your driver"
                          : "—"
                        : booking.passenger
                          ? [
                              booking.passenger.profile?.firstName,
                              booking.passenger.profile?.lastName,
                            ]
                              .filter(Boolean)
                              .join(" ") ||
                            booking.passenger.phone ||
                            "Passenger"
                          : "—"}
                    </dd>
                  </div>
                </dl>

                {isPassenger &&
                booking.status === "IN_PROGRESS" &&
                booking.rideOfferId ? (
                  <LiveTripLocation rideOfferId={booking.rideOfferId} />
                ) : null}

                {isPassenger &&
                booking.rideOfferId &&
                ["CONFIRMED", "PENDING_PAYMENT", "IN_PROGRESS"].includes(
                  booking.status,
                ) ? (
                  <BookingWaitingPoint rideOfferId={booking.rideOfferId} />
                ) : null}

                {booking.cancellationReason ? (
                  <p className="mb-0 mt-3 rounded-lg bg-[#fbf7ef] px-3 py-2 text-[10px] text-[#8a7a67]">
                    {booking.cancellationReason}
                  </p>
                ) : null}

                {reviewing === booking.id ? (
                  <form
                    className="mt-4 rounded-xl border border-[#f0e7da] bg-[#fffdf8] p-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleReview(booking.id);
                    }}
                  >
                    <p className="m-0 mb-2 text-[11px] font-bold text-[#3b2a1c]">
                      How was this journey?
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-[10px] font-bold uppercase tracking-[0.8px] text-[#958777]">
                        Rating
                        <select
                          className="ml-2 rounded-lg border border-[#ece3d7] bg-[#fffefa] px-2 py-1 text-[11px] font-semibold text-[#3b2a1c]"
                          value={rating}
                          onChange={(event) =>
                            setRating(Number(event.target.value))
                          }
                        >
                          {[5, 4, 3, 2, 1].map((value) => (
                            <option key={value} value={value}>
                              {value} / 5
                            </option>
                          ))}
                        </select>
                      </label>
                      <input
                        className="min-w-[180px] flex-1 rounded-lg border border-[#ece3d7] bg-[#fffefa] px-3 py-1.5 text-[11px] font-semibold text-[#3b2a1c] outline-none focus:border-[#e6a12b]"
                        placeholder="Add a comment (optional)"
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        maxLength={500}
                      />
                      <button
                        className="inline-flex min-h-8 items-center justify-center rounded-lg bg-amber px-3 text-[10px] font-bold text-[#322112] disabled:opacity-60"
                        type="submit"
                        disabled={busy}
                      >
                        {busy ? "Sending…" : "Submit review"}
                      </button>
                      <button
                        className="inline-flex min-h-8 items-center justify-center rounded-lg border border-[#e8e0d5] px-3 text-[10px] font-bold text-[#6f604f]"
                        type="button"
                        onClick={() => setReviewing(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {canApprove ? (
                    <>
                      <button
                        className="inline-flex min-h-9 items-center justify-center rounded-[10px] bg-amber px-3.5 text-[10px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
                        type="button"
                        onClick={() => handleApprove(booking.id)}
                        disabled={busy}
                      >
                        {busy ? "Working…" : "Approve booking"}
                      </button>
                      <button
                        className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#efd3c9] bg-transparent px-3.5 text-[10px] font-bold text-[#a53b2e] transition-colors hover:bg-[#fff4ef] disabled:opacity-60"
                        type="button"
                        onClick={() => handleDecline(booking.id)}
                        disabled={busy}
                      >
                        Decline
                      </button>
                    </>
                  ) : null}

                  {canPay ? (
                    <button
                      className="inline-flex min-h-9 items-center justify-center rounded-[10px] bg-amber px-3.5 text-[10px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
                      type="button"
                      onClick={() => handlePay(booking.id)}
                      disabled={busy}
                    >
                      {busy ? "Opening…" : "Pay now"}
                    </button>
                  ) : null}

                  {canCancel ? (
                    <button
                      className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] bg-transparent px-3.5 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726] disabled:opacity-60"
                      type="button"
                      onClick={() => handleCancel(booking.id)}
                      disabled={busy}
                    >
                      Cancel
                    </button>
                  ) : null}

                  <button
                    className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] bg-transparent px-3.5 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726] disabled:opacity-60"
                    type="button"
                    onClick={() => handleMessage(booking.id)}
                    disabled={busy}
                  >
                    Message
                  </button>

                  {canReview ? (
                    <button
                      className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] bg-transparent px-3.5 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
                      type="button"
                      onClick={() => {
                        setReviewing(booking.id);
                        setComment("");
                        setRating(5);
                      }}
                    >
                      Leave a review
                    </button>
                  ) : null}

                  {reviewed.has(booking.id) ? (
                    <span className="text-[10px] font-semibold text-[#256b4b]">
                      Review submitted — thank you.
                    </span>
                  ) : null}

                  {!isPassenger && booking.passenger ? (
                    <Link
                      className="ml-auto text-[10px] font-bold text-[#8a5a1c] hover:text-orange"
                      href={`/reviews/${booking.passenger.id}`}
                    >
                      View passenger reviews
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
