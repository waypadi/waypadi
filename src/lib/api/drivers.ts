import { apiClient } from './client';
import { endpoints } from './endpoints';
import { ApiError } from './errors';
import type {
  DriverDocument,
  DriverDocumentType,
  DriverEligibility,
  DriverProfile,
  UploadUrl,
  Vehicle,
  VerificationEvent,
} from './types';

export type DocumentMimeType =
  | 'application/pdf'
  | 'image/jpeg'
  | 'image/png';

export type DriverApplicationInput = {
  licenseNumber: string;
  /** `YYYY-MM-DD` */
  licenseExpiry: string;
  yearsExperience?: number;
};

export type UploadUrlInput = {
  type: DriverDocumentType;
  mimeType: DocumentMimeType;
  sizeBytes: number;
};

export type AttachDocumentInput = UploadUrlInput & {
  fileKey: string;
  /** `YYYY-MM-DD` */
  expiresAt?: string;
};

export type VehicleInput = {
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  seatCapacity: number;
};

export function applyAsDriver(input: DriverApplicationInput) {
  return apiClient.post<DriverProfile>(endpoints.drivers.apply, input);
}

/**
 * The backend answers 404 `DRIVER_PROFILE_NOT_FOUND` until the user applies.
 * That is a normal state, so it maps to `null`; other errors still throw.
 */
export async function getDriverProfile(): Promise<DriverProfile | null> {
  try {
    return await apiClient.get<DriverProfile>(endpoints.drivers.me);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function updateDriverProfile(input: Partial<DriverApplicationInput>) {
  return apiClient.patch<DriverProfile>(endpoints.drivers.updateMe, input);
}

export function getDriverEligibility() {
  return apiClient.get<DriverEligibility>(endpoints.drivers.eligibility);
}

export function getDriverVerificationHistory() {
  return apiClient.get<VerificationEvent[]>(
    endpoints.drivers.verificationHistory,
  );
}

export function createDocumentUploadUrl(input: UploadUrlInput) {
  return apiClient.post<UploadUrl>(endpoints.drivers.documentsUploadUrl, input);
}

export function attachDocument(input: AttachDocumentInput) {
  return apiClient.post<DriverDocument>(endpoints.drivers.documents, input);
}

export function listDocuments() {
  return apiClient.get<DriverDocument[]>(endpoints.drivers.documents);
}

export function deleteDocument(documentId: string) {
  return apiClient.delete<void>(endpoints.drivers.document(documentId));
}

export function createDocumentDownloadUrl(documentId: string) {
  return apiClient.get<{ url: string; expiresAt: string }>(
    endpoints.drivers.documentDownloadUrl(documentId),
  );
}

export function addVehicle(input: VehicleInput) {
  return apiClient.post<Vehicle>(endpoints.drivers.vehicles, input);
}

export function getMyVehicles() {
  return apiClient.get<Vehicle[]>(endpoints.drivers.vehicles);
}

export function updateVehicle(
  vehicleId: string,
  input: Partial<VehicleInput>,
) {
  return apiClient.patch<Vehicle>(endpoints.drivers.vehicle(vehicleId), input);
}

export function createVehicleDocumentUploadUrl(
  vehicleId: string,
  input: UploadUrlInput,
) {
  return apiClient.post<UploadUrl>(
    endpoints.drivers.vehicleDocumentsUploadUrl(vehicleId),
    input,
  );
}

export function attachVehicleDocument(
  vehicleId: string,
  input: AttachDocumentInput,
) {
  return apiClient.post<DriverDocument>(
    endpoints.drivers.vehicleDocuments(vehicleId),
    input,
  );
}

/**
 * Upload a file straight to private object storage using the presigned URL.
 * This must not go through `apiClient`, which forces JSON headers.
 */
export async function uploadToStorage(
  upload: UploadUrl,
  file: File,
): Promise<void> {
  const response = await fetch(upload.uploadUrl, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  });

  if (!response.ok) {
    throw new ApiError(
      `Could not upload ${file.name}`,
      response.status,
      'UPLOAD_FAILED',
    );
  }
}
