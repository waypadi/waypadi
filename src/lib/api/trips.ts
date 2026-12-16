/**
 * Ride offers: a driver publishing spare seats on a specific journey.
 *
 * The API calls this resource a "ride offer" (`/ride-offers`); the UI still
 * talks about rides and trips. Every wrapper throws `ApiError` so callers can
 * decide how to present failures.
 */
import { apiClient } from "./client";
import { endpoints } from "./endpoints";
import type {
  Booking,
  DetourEvaluation,
  GeoLineString,
  GeoPoint,
  Paginated,
  RideOffer,
  RideOfferSearchResult,
  RideOfferStatus,
  RideLiveLocation,
} from "./types";

export type AddressInput = {
  label: string;
  address: string;
  point: GeoPoint;
};

export type CreateRideOfferInput = {
  vehicleId: string;
  serviceAreaId?: string;
  origin: AddressInput;
  destination: AddressInput;
  route?: GeoLineString;
  routeDistanceM?: number;
  routeDurationS?: number;
  departureAt: string;
  seatsTotal: number;
  farePerSeatKobo: number;
  bookingPolicy?: "APPROVAL" | "INSTANT";
  notes?: string;
};

export type UpdateRideOfferInput = Partial<CreateRideOfferInput>;

export type RideOfferSearchParams = {
  origin?: string;
  destination?: string;
  date?: string;
  seats?: number;
  originLat?: number;
  originLng?: number;
  destinationLat?: number;
  destinationLng?: number;
  departureAfter?: string;
  departureBefore?: string;
  serviceAreaId?: string;
  radiusM?: number;
  limit?: number;
  cursor?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  corridorRadiusM?: number;
};

export type ListMyRideOffersParams = {
  status?: RideOfferStatus;
  limit?: number;
  cursor?: string;
};

function queryString(
  params: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    query.set(key, String(value));
  }
  const result = query.toString();
  return result ? `?${result}` : "";
}

export function searchRideOffers(
  params: RideOfferSearchParams = {},
): Promise<Paginated<RideOfferSearchResult>> {
  return apiClient.get<Paginated<RideOfferSearchResult>>(
    `${endpoints.rideOffers.search}${queryString(params)}`,
  );
}

export function listMyRideOffers(
  params: ListMyRideOffersParams = {},
): Promise<Paginated<RideOffer>> {
  return apiClient.get<Paginated<RideOffer>>(
    `${endpoints.rideOffers.mine}${queryString(params)}`,
  );
}

export function getRideOffer(id: string): Promise<RideOffer> {
  return apiClient.get<RideOffer>(endpoints.rideOffers.detail(id));
}

export function evaluateRideDetour(
  id: string,
  input: {
    pickupLat: number;
    pickupLng: number;
    dropoffLat: number;
    dropoffLng: number;
    corridorRadiusM?: number;
    maxDetourSeconds?: number;
  },
): Promise<DetourEvaluation> {
  return apiClient.post<DetourEvaluation>(
    endpoints.rideOffers.detour(id),
    input,
  );
}

export function createRideOffer(
  input: CreateRideOfferInput,
): Promise<RideOffer> {
  return apiClient.post<RideOffer>(endpoints.rideOffers.create, input);
}

export function updateRideOffer(
  id: string,
  input: UpdateRideOfferInput,
): Promise<RideOffer> {
  return apiClient.patch<RideOffer>(endpoints.rideOffers.update(id), input);
}

export function publishRideOffer(id: string): Promise<RideOffer> {
  return apiClient.post<RideOffer>(endpoints.rideOffers.publish(id));
}

export function cancelRideOffer(id: string): Promise<RideOffer> {
  return apiClient.post<RideOffer>(endpoints.rideOffers.cancel(id));
}

export function startRideOffer(id: string): Promise<RideOffer> {
  return apiClient.post<RideOffer>(endpoints.rideOffers.start(id));
}

export function completeRideOffer(id: string): Promise<RideOffer> {
  return apiClient.post<RideOffer>(endpoints.rideOffers.complete(id));
}

export function startRideLocationSharing(
  id: string,
): Promise<{ enabled: true; expiresInSeconds: number }> {
  return apiClient.post(endpoints.rideOffers.locationSharing(id));
}

export function stopRideLocationSharing(
  id: string,
): Promise<{ enabled: false }> {
  return apiClient.delete(endpoints.rideOffers.locationSharing(id));
}

export function updateRideOfferLocation(
  id: string,
  latitude: number,
  longitude: number,
): Promise<RideLiveLocation> {
  return apiClient.put<RideLiveLocation>(endpoints.rideOffers.location(id), {
    latitude,
    longitude,
  });
}

export function getRideOfferLocation(
  id: string,
): Promise<RideLiveLocation | null> {
  return apiClient.get<RideLiveLocation | null>(
    endpoints.rideOffers.location(id),
  );
}

export function setRideOfferWaitingPoint(
  id: string,
  input: {
    label: string;
    address: string;
    latitude: number;
    longitude: number;
    note?: string;
  },
): Promise<RideOffer> {
  return apiClient.put<RideOffer>(endpoints.rideOffers.waitingPoint(id), input);
}

export function clearRideOfferWaitingPoint(id: string): Promise<RideOffer> {
  return apiClient.delete<RideOffer>(endpoints.rideOffers.waitingPoint(id));
}

export function listRideOfferBookings(id: string): Promise<Paginated<Booking>> {
  return apiClient.get<Paginated<Booking>>(endpoints.rideOffers.bookings(id));
}
