import { apiClient } from './client';
import { endpoints } from './endpoints';

export type CreatePaymentInput = {
  bookingId: string;
  provider?: 'paystack';
  method?: 'card' | 'bank_transfer' | 'ussd' | 'wallet';
  callbackUrl?: string;
};

export async function createPayment(input: CreatePaymentInput, idempotencyKey?: string) {
  return apiClient.post(endpoints.payments.create, input, idempotencyKey ? { headers: { 'idempotency-key': idempotencyKey } } : undefined);
}

export async function initiatePayment(input: CreatePaymentInput & { amount?: number; currency?: string }, idempotencyKey?: string) {
  return createPayment({ bookingId: input.bookingId, provider: input.provider, method: input.method, callbackUrl: input.callbackUrl }, idempotencyKey);
}

export async function getPayment(paymentId: string) {
  try {
    return apiClient.get(endpoints.payments.detail(paymentId));
  } catch {
    return null;
  }
}

export async function getPaymentStatus(paymentId: string) {
  try {
    return await getPayment(paymentId);
  } catch {
    return null;
  }
}

export async function getPaymentHistory() {
  try {
    return [];
  } catch {
    return [];
  }
}

export async function retryPayment(paymentId: string) {
  return apiClient.post(`${endpoints.payments.detail(paymentId)}/retry`);
}

export async function requestRefund(paymentId: string, reason?: string) {
  return apiClient.post(endpoints.payments.refund(paymentId), reason ? { reason } : undefined);
}

export async function refundPayment(paymentId: string, reason?: string) {
  return requestRefund(paymentId, reason);
}
