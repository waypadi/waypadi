/**
 * Ride requests and the driver offers attached to them.
 *
 * A passenger posts a travel need with `/ride-requests`; an approved driver
 * responds with an offer that references one of their published ride offers.
 */
import { apiClient } from './client';
import { endpoints } from './endpoints';
import type {
  Booking,
  GeoPoint,
  Paginated,
  RequestOffer,
  RideRequest,
  RideRequestStatus,
} from './types';
import type { AddressInput } from './trips';

export type CreateRideRequestInput = {
  serviceAreaId?: string;
  origin: AddressInput;
  destination: AddressInput;
  earliestDepartureAt: string;
  latestDepartureAt?: string;
  seatsNeeded: number;
  budgetPerSeatKobo?: number;
  notes?: string;
  expiresAt?: string;
};

export type RideRequestListParams = {
  origin?: string;
  destination?: string;
  date?: string;
  seats?: number;
  serviceAreaId?: string;
  status?: RideRequestStatus;
  limit?: number;
  cursor?: string;
};

export type SubmitRequestOfferInput = {
  rideOfferId: string;
  seatsOffered: number;
  proposedFarePerSeatKobo?: number;
  pickup?: {
    label: string;
    address: string;
    point: GeoPoint;
  };
  pickupAt?: string;
  estimatedArrivalAt?: string;
  message?: string;
  terms?: string;
  expiresAt?: string;
};

function queryString(
  params: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    query.set(key, String(value));
  }
  const result = query.toString();
  return result ? `?${result}` : '';
}

export function createRideRequest(
  input: CreateRideRequestInput,
): Promise<RideRequest> {
  return apiClient.post<RideRequest>(endpoints.rideRequests.create, input);
}

export function listMyRideRequests(
  params: RideRequestListParams = {},
): Promise<Paginated<RideRequest>> {
  return apiClient.get<Paginated<RideRequest>>(
    `${endpoints.rideRequests.mine}${queryString(params)}`,
  );
}

/** Approved drivers only. */
export function listAvailableRideRequests(
  params: RideRequestListParams = {},
): Promise<Paginated<RideRequest>> {
  return apiClient.get<Paginated<RideRequest>>(
    `${endpoints.rideRequests.available}${queryString(params)}`,
  );
}

export function getRideRequest(id: string): Promise<RideRequest> {
  return apiClient.get<RideRequest>(endpoints.rideRequests.detail(id));
}

export function cancelRideRequest(id: string): Promise<RideRequest> {
  return apiClient.post<RideRequest>(endpoints.rideRequests.cancel(id));
}

/** Request owner only. */
export function listRequestOffers(
  requestId: string,
): Promise<Paginated<RequestOffer>> {
  return apiClient.get<Paginated<RequestOffer>>(
    endpoints.rideRequests.offers(requestId),
  );
}

/** Approved drivers only. */
export function submitRequestOffer(
  requestId: string,
  input: SubmitRequestOfferInput,
): Promise<RequestOffer> {
  return apiClient.post<RequestOffer>(
    endpoints.rideRequests.submitOffer(requestId),
    input,
  );
}

/** Accepting an offer creates a booking and holds the seats. */
export function acceptRequestOffer(
  requestId: string,
  offerId: string,
): Promise<Booking> {
  return apiClient.post<Booking>(
    endpoints.rideRequests.acceptOffer(requestId, offerId),
  );
}

export function declineRequestOffer(
  requestId: string,
  offerId: string,
): Promise<RequestOffer> {
  return apiClient.post<RequestOffer>(
    endpoints.rideRequests.declineOffer(requestId, offerId),
  );
}
