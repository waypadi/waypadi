/**
 * Address autocomplete backed by the service-area `places` table.
 *
 * Marketplace forms must submit coordinates, not free text, so every place
 * carries a GeoJSON point ready to send as `AddressDto.point`.
 */
import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { Place, ServiceArea } from './types';

export type PlaceSearchParams = {
  serviceAreaId?: string;
  limit?: number;
};

export async function searchPlaces(
  query: string,
  params: PlaceSearchParams = {},
): Promise<Place[]> {
  const search = new URLSearchParams();
  if (query.trim()) search.set('q', query.trim());
  if (params.serviceAreaId) search.set('serviceAreaId', params.serviceAreaId);
  if (params.limit) search.set('limit', String(params.limit));

  const suffix = search.toString();
  const response = await apiClient.get<{ items: Place[] }>(
    `${endpoints.locations.search}${suffix ? `?${suffix}` : ''}`,
  );
  return response.items;
}

export async function listServiceAreas(): Promise<ServiceArea[]> {
  const response = await apiClient.get<{ items: ServiceArea[] }>(
    endpoints.locations.serviceAreas,
  );
  return response.items;
}
