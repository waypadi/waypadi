import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { Payment, Refund } from './types';

export type CreatePaymentInput = {
  bookingId: string;
  provider?: 'paystack';
  method?: 'card' | 'bank_transfer' | 'ussd' | 'wallet';
  callbackUrl?: string;
};

export function createPayment(input: CreatePaymentInput, idempotencyKey?: string) {
  return apiClient.post<Payment>(
    endpoints.payments.create,
    input,
    idempotencyKey
      ? { headers: { 'idempotency-key': idempotencyKey } }
      : undefined,
  );
}

export function getPayment(paymentId: string) {
  return apiClient.get<Payment>(endpoints.payments.detail(paymentId));
}

/**
 * Refunds are admin-only on the backend. The wrapper exists for admin screens;
 * a passenger-facing "request refund" UI must not call it directly.
 */
export function requestRefund(paymentId: string, reason?: string) {
  return apiClient.post<Refund>(
    endpoints.payments.refund(paymentId),
    reason ? { reason } : undefined,
  );
}

/** @deprecated Use `requestRefund`. */
export const refundPayment = requestRefund;
