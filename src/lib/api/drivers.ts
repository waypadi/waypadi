import { apiClient } from './client';
import { endpoints } from './endpoints';

export type DriverApplicationInput = {
  licenseNumber: string;
  licenseExpiry: string;
  yearsExperience?: number;
};

export type VehicleInput = {
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  seatCapacity: number;
};

export async function applyAsDriver(input: DriverApplicationInput) {
  return apiClient.post(endpoints.drivers.apply, input);
}

export async function getDriverProfile() {
  try {
    return apiClient.get(endpoints.drivers.me);
  } catch {
    return null;
  }
}

export async function updateDriverProfile(input: Partial<DriverApplicationInput>) {
  return apiClient.patch(endpoints.drivers.updateMe, input);
}

export async function getDriverEligibility() {
  try {
    return apiClient.get(endpoints.drivers.eligibility);
  } catch {
    return null;
  }
}

export async function getDriverVerificationHistory() {
  try {
    return apiClient.get(endpoints.drivers.verificationHistory);
  } catch {
    return [];
  }
}

export async function createDocumentUploadUrl(input: { type: string; mimeType: string; sizeBytes: number }) {
  return apiClient.post(endpoints.drivers.documentsUploadUrl, input);
}

export async function attachDocument(input: { type: string; fileKey: string; mimeType: string; sizeBytes: number; expiresAt?: string }) {
  return apiClient.post(endpoints.drivers.documents, input);
}

export async function listDocuments() {
  try {
    return apiClient.get(endpoints.drivers.documents);
  } catch {
    return [];
  }
}

export async function deleteDocument(documentId: string) {
  return apiClient.delete(endpoints.drivers.document(documentId));
}

export async function createDocumentDownloadUrl(documentId: string) {
  return apiClient.get(endpoints.drivers.documentDownloadUrl(documentId));
}

export async function addVehicle(input: VehicleInput) {
  return apiClient.post(endpoints.drivers.vehicles, input);
}

export async function getMyVehicles() {
  try {
    return apiClient.get(endpoints.drivers.vehicles);
  } catch {
    return [];
  }
}

export async function updateVehicle(vehicleId: string, input: Partial<VehicleInput>) {
  return apiClient.patch(endpoints.drivers.vehicle(vehicleId), input);
}

export async function createVehicleDocumentUploadUrl(vehicleId: string, input: { type: string; mimeType: string; sizeBytes: number }) {
  return apiClient.post(endpoints.drivers.vehicleDocumentsUploadUrl(vehicleId), input);
}

export async function attachVehicleDocument(vehicleId: string, input: { type: string; fileKey: string; mimeType: string; sizeBytes: number; expiresAt?: string }) {
  return apiClient.post(endpoints.drivers.vehicleDocuments(vehicleId), input);
}
