import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { Booking, Paginated } from './types';

export type CreateBookingInput = {
  rideOfferId: string;
  seats: number;
  pickupLabel: string;
  pickupAddress: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLabel: string;
  dropoffAddress: string;
  dropoffLat?: number;
  dropoffLng?: number;
  paymentMethod?: 'ONLINE';
};

function idempotencyOptions(key?: string) {
  return key ? { headers: { 'idempotency-key': key } } : undefined;
}

export function createBooking(input: CreateBookingInput, idempotencyKey?: string) {
  return apiClient.post<Booking>(
    endpoints.bookings.create,
    input,
    idempotencyOptions(idempotencyKey),
  );
}

export function getBooking(id: string) {
  return apiClient.get<Booking>(endpoints.bookings.detail(id));
}

export function getMyBookings() {
  return apiClient.get<Paginated<Booking>>(endpoints.bookings.me);
}

export function getDriverBookings() {
  return apiClient.get<Paginated<Booking>>(endpoints.bookings.driver);
}

/** @deprecated Use `getDriverBookings`; the endpoint is the same. */
export const getDriverBookingRequests = getDriverBookings;

export function approveBooking(bookingId: string) {
  return apiClient.post<Booking>(endpoints.bookings.approve(bookingId));
}

export function declineBooking(bookingId: string, reason?: string) {
  return apiClient.post<Booking>(
    endpoints.bookings.decline(bookingId),
    reason ? { reason } : undefined,
  );
}

/** @deprecated Use `declineBooking`. */
export const rejectBooking = declineBooking;

export function cancelBooking(bookingId: string, reason?: string) {
  return apiClient.post<Booking>(
    endpoints.bookings.cancel(bookingId),
    reason ? { reason } : undefined,
  );
}
