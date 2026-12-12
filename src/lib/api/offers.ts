/**
 * Request offers live on `/request-offers/:offerId`.
 *
 * Listing, submitting and responding to an offer all happen under the parent
 * ride request, so those helpers live in `route-requests.ts`. This module only
 * covers the offer-scoped endpoints.
 */
import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { RequestOffer } from './types';

export function getRequestOffer(offerId: string): Promise<RequestOffer> {
  return apiClient.get<RequestOffer>(endpoints.requestOffers.detail(offerId));
}

export function withdrawRequestOffer(offerId: string): Promise<RequestOffer> {
  return apiClient.post<RequestOffer>(endpoints.requestOffers.withdraw(offerId));
}
