import Link from "next/link";
import { Pill, seatTone } from "@/components/ui/pill";
import { cardClass } from "@/components/ui/surface";
import type { RideOfferSearchResult } from "@/lib/api/types";
import { formatInstantDeparture, formatKobo, seatsLabel } from "@/lib/format";

function driverName(ride: RideOfferSearchResult): string {
  const profile = ride.driver?.profile;
  const name = [profile?.firstName, profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(" ");
  return name || "Verified driver";
}

function vehicleLabel(ride: RideOfferSearchResult): string {
  const vehicle = ride.vehicle;
  if (!vehicle) return "";
  const name = [vehicle.make, vehicle.model].filter(Boolean).join(" ");
  return vehicle.color ? `${name} · ${vehicle.color}` : name;
}

export function RideCard({ ride }: { ride: RideOfferSearchResult }) {
  const isFull = ride.seatsAvailable === 0;
  const vehicle = vehicleLabel(ride);

  return (
    <article className={`${cardClass} flex h-full flex-col p-4 sm:p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_28px_60px_rgba(72,48,20,0.14)] active:scale-[0.98] animate-fade-in`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.2px] text-[#a66a24]">
            {formatInstantDeparture(ride.departureAt)}
          </p>
          <h2 className="m-0 font-display text-[18px] font-bold leading-[1.3] tracking-[-0.5px] sm:text-[19px]">
            {ride.originLabel} <span className="text-orange">→</span>{" "}
            {ride.destinationLabel}
          </h2>
        </div>
        <Pill tone={seatTone(ride.seatsAvailable)}>
          {isFull ? "Full" : `${seatsLabel(ride.seatsAvailable)} left`}
        </Pill>
      </div>

      <dl className="mt-4 space-y-2 text-[11px] leading-[1.5]">
        <div className="flex gap-2">
          <dt className="w-[52px] flex-none font-semibold text-[#a0907c]">
            Driver
          </dt>
          <dd className="m-0 text-[#6f604f]">
            {driverName(ride)}
            {vehicle ? ` · ${vehicle}` : ""}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#f1e8db] pt-4">
        <p className="m-0">
          <strong className="font-display text-[17px] font-bold">
            {formatKobo(ride.farePerSeatKobo)}
          </strong>
          <span className="ml-1 text-[10px] text-[#9a8b79]">per seat</span>
        </p>
        <Link
          className="inline-flex min-h-9 items-center gap-2 rounded-[10px] bg-[#f9bd3f] px-[14px] text-[10px] font-bold text-[#392616] transition-colors hover:bg-[#ffc447]"
          href={`/rides/${ride.id}`}
        >
          {isFull ? "See ride" : "View seats"} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
