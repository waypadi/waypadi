import { apiClient } from './client';
import { endpoints } from './endpoints';

export async function listAdminDrivers(principal?: any) {
  try {
    return apiClient.get(endpoints.admin.drivers);
  } catch {
    return [];
  }
}

export async function approveDriver(userId: string, body?: any) {
  return apiClient.post(endpoints.admin.driverApprove(userId), body);
}

export async function rejectDriver(userId: string, body: any) {
  return apiClient.post(endpoints.admin.driverReject(userId), body);
}

export async function suspendDriver(userId: string, body: any) {
  return apiClient.post(endpoints.admin.driverSuspend(userId), body);
}

export async function listAdminBookings() {
  try {
    return apiClient.get(endpoints.admin.bookings);
  } catch {
    return [];
  }
}

export async function listAdminTrips() {
  try {
    return apiClient.get(endpoints.admin.trips);
  } catch {
    return [];
  }
}

export async function listAdminPayments() {
  try {
    return apiClient.get(endpoints.admin.payments);
  } catch {
    return [];
  }
}

export async function listAdminRefunds() {
  try {
    return apiClient.get(endpoints.admin.refunds);
  } catch {
    return [];
  }
}

export async function approveRefund(id: string, body?: any) {
  return apiClient.post(endpoints.admin.approveRefund(id), body);
}

export async function searchAudit(query: any) {
  try {
    return apiClient.get(endpoints.admin.audit, { method: 'GET' } as any);
  } catch {
    return [];
  }
}

export async function getMetrics() {
  try {
    return apiClient.get(endpoints.admin.metrics);
  } catch {
    return null;
  }
}

export async function manualOverride(body: any) {
  return apiClient.post(endpoints.admin.overrides, body);
}

export async function updateUserStatus(userId: string, body: { status: 'active' | 'suspended' | 'deactivated' }) {
  return apiClient.patch(endpoints.admin.updateUserStatus(userId), body);
}
