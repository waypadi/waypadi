import { apiClient } from './client';
import { endpoints } from './endpoints';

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

export async function createBooking(input: CreateBookingInput, idempotencyKey?: string) {
  return apiClient.post(endpoints.bookings.create, input, idempotencyKey ? { headers: { 'idempotency-key': idempotencyKey } } : undefined);
}

export async function getBooking(id: string) {
  try {
    return apiClient.get(endpoints.bookings.detail(id));
  } catch {
    return null;
  }
}

export async function getMyBookings() {
  try {
    return apiClient.get(endpoints.bookings.me);
  } catch {
    return [];
  }
}

export async function getDriverBookings() {
  try {
    return apiClient.get(endpoints.bookings.driver);
  } catch {
    return [];
  }
}

export async function getDriverBookingRequests() {
  try {
    return apiClient.get(endpoints.bookings.driver);
  } catch {
    return [];
  }
}

export async function approveBooking(bookingId: string) {
  return apiClient.post(endpoints.bookings.approve(bookingId));
}

export async function rejectBooking(bookingId: string, reason?: string) {
  return apiClient.post(endpoints.bookings.decline(bookingId), reason ? { reason } : undefined);
}

export async function declineBooking(bookingId: string, reason?: string) {
  return apiClient.post(endpoints.bookings.decline(bookingId), reason ? { reason } : undefined);
}

export async function cancelBooking(bookingId: string, reason?: string) {
  return apiClient.post(endpoints.bookings.cancel(bookingId), reason ? { reason } : undefined);
}
