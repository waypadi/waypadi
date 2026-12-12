import { apiClient } from "./client";
import { endpoints } from "./endpoints";
import type { User } from "./schemas/auth";
import type {
  AdminAccountStatus,
  AdminConfigSettings,
  AdminMetrics,
  AdminSettings,
  AdminUserDetail,
  AdminUserRole,
  AdminUserSummary,
  AuditLog,
  Booking,
  CommissionSettings,
  DriverDocument,
  DriverProfile,
  DriverSummary,
  GeneralSettings,
  Paginated,
  Payment,
  Payout,
  Refund,
  RideOffer,
  UpdateAdminConfigInput,
  UpdateAdminConfigResult,
  UpdateCommissionSettingsInput,
  UpdateGeneralSettingsInput,
  Vehicle,
  VerificationEvent,
} from "./types";

type DriverListQuery = {
  status?: "not_started" | "pending" | "approved" | "rejected" | "suspended";
  cursor?: string;
  limit?: number;
};

type VehicleListQuery = {
  status?: "pending" | "approved" | "rejected" | "suspended";
  cursor?: string;
  limit?: number;
};

type AuditQuery = {
  entityType?: string;
  entityId?: string;
  entityKey?: string;
  actorId?: string;
  action?: string;
  from?: string;
  to?: string;
  limit?: number;
};

type UserListQuery = {
  status?: AdminAccountStatus;
  role?: AdminUserRole;
  search?: string;
  cursor?: string;
  limit?: number;
};

function queryString(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  const serialised = query.toString();
  return serialised ? `?${serialised}` : "";
}

export type AdminDriverDetail = DriverProfile & {
  phone: string;
  email: string | null;
  accountStatus: string;
  name: { firstName: string | null; lastName: string | null } | null;
  verificationHistory: VerificationEvent[];
};

export type AdminVehicle = Vehicle & {
  driver: {
    id: string;
    phone: string;
    name: { firstName: string | null; lastName: string | null } | null;
  };
};

export function listAdminDrivers(query: DriverListQuery = {}) {
  return apiClient.get<Paginated<DriverSummary>>(
    `${endpoints.admin.drivers}${queryString(query)}`,
  );
}

export function getAdminDriver(driverId: string) {
  return apiClient.get<AdminDriverDetail>(
    endpoints.admin.driverDetail(driverId),
  );
}

export function approveDriver(userId: string) {
  return apiClient.post<AdminDriverDetail>(
    endpoints.admin.driverApprove(userId),
  );
}

export function rejectDriver(userId: string, reason: string) {
  return apiClient.post<AdminDriverDetail>(
    endpoints.admin.driverReject(userId),
    { reason },
  );
}

export function suspendDriver(userId: string, reason: string) {
  return apiClient.post<AdminDriverDetail>(
    endpoints.admin.driverSuspend(userId),
    { reason },
  );
}

export function reinstateDriver(userId: string) {
  return apiClient.post<AdminDriverDetail>(
    endpoints.admin.driverReinstate(userId),
  );
}

export function getAdminDriverVerificationHistory(driverId: string) {
  return apiClient.get<VerificationEvent[]>(
    endpoints.admin.driverVerificationHistory(driverId),
  );
}

export function reviewDriverDocument(
  driverId: string,
  documentId: string,
  input: {
    status: "approved" | "rejected";
    expiresAt?: string;
    reason?: string;
  },
) {
  return apiClient.patch<DriverDocument>(
    endpoints.admin.reviewDocument(driverId, documentId),
    input,
  );
}

export function getAdminDocumentDownloadUrl(
  driverId: string,
  documentId: string,
) {
  return apiClient.get<{ url: string; expiresAt: string }>(
    endpoints.admin.documentDownloadUrl(driverId, documentId),
  );
}

export function listAdminVehicles(query: VehicleListQuery = {}) {
  return apiClient.get<Paginated<AdminVehicle>>(
    `${endpoints.admin.vehicles}${queryString(query)}`,
  );
}

export function getAdminVehicle(vehicleId: string) {
  return apiClient.get<AdminVehicle>(endpoints.admin.vehicleDetail(vehicleId));
}

export function approveVehicle(vehicleId: string) {
  return apiClient.post<AdminVehicle>(
    endpoints.admin.vehicleApprove(vehicleId),
  );
}

export function rejectVehicle(vehicleId: string, reason: string) {
  return apiClient.post<AdminVehicle>(
    endpoints.admin.vehicleReject(vehicleId),
    { reason },
  );
}

export function suspendVehicle(vehicleId: string, reason: string) {
  return apiClient.post<AdminVehicle>(
    endpoints.admin.vehicleSuspend(vehicleId),
    { reason },
  );
}

export function reinstateVehicle(vehicleId: string) {
  return apiClient.post<AdminVehicle>(
    endpoints.admin.vehicleReinstate(vehicleId),
  );
}

export function listAdminBookings() {
  return apiClient.get<Paginated<Booking>>(endpoints.admin.bookings);
}

export function listAdminTrips() {
  return apiClient.get<Paginated<RideOffer>>(endpoints.admin.trips);
}

export function listAdminPayments() {
  return apiClient.get<Paginated<Payment>>(endpoints.admin.payments);
}

export function listAdminRefunds() {
  return apiClient.get<Paginated<Refund>>(endpoints.admin.refunds);
}

export function approveRefund(id: string) {
  return apiClient.post<Refund>(endpoints.admin.approveRefund(id));
}

export function searchAudit(query: AuditQuery = {}) {
  return apiClient.get<Paginated<AuditLog>>(
    `${endpoints.admin.audit}${queryString(query)}`,
  );
}

export function getMetrics() {
  return apiClient.get<AdminMetrics>(endpoints.admin.metrics);
}

export type ManualOverrideInput = {
  action: string;
  entityType: string;
  entityId: string;
  reason: string;
  before?: unknown;
  after?: unknown;
};

export function manualOverride(input: ManualOverrideInput) {
  return apiClient.post<{ success: boolean }>(endpoints.admin.overrides, input);
}

export function updateUserStatus(
  userId: string,
  status: "active" | "suspended" | "deactivated",
) {
  return apiClient.patch<User>(endpoints.admin.updateUserStatus(userId), {
    status,
  });
}

export function listAdminUsers(query: UserListQuery = {}) {
  return apiClient.get<Paginated<AdminUserSummary>>(
    `${endpoints.admin.users}${queryString(query)}`,
  );
}

export function getAdminUser(userId: string) {
  return apiClient.get<AdminUserDetail>(endpoints.admin.userDetail(userId));
}

export function updateUserRoles(userId: string, roles: AdminUserRole[]) {
  return apiClient.patch<AdminUserDetail>(
    endpoints.admin.updateUserRoles(userId),
    { roles },
  );
}

export function updateUserVerification(
  userId: string,
  input: { phone?: boolean; email?: boolean },
) {
  return apiClient.patch<User>(
    endpoints.admin.updateUserVerification(userId),
    input,
  );
}

export function getAdminSettings() {
  return apiClient.get<AdminSettings>(endpoints.admin.settings);
}

export function updateAdminSettings(input: UpdateCommissionSettingsInput) {
  return apiClient.patch<CommissionSettings>(endpoints.admin.settings, input);
}

export function updateAdminGeneralSettings(input: UpdateGeneralSettingsInput) {
  return apiClient.patch<GeneralSettings>(
    endpoints.admin.generalSettings,
    input,
  );
}

export function getAdminConfigSettings() {
  return apiClient.get<AdminConfigSettings>(endpoints.admin.config);
}

export function updateAdminConfigSettings(input: UpdateAdminConfigInput) {
  return apiClient.patch<UpdateAdminConfigResult>(
    endpoints.admin.config,
    input,
  );
}

/** Admin payouts are listed through the shared payouts endpoint. */
export function listAdminPayouts() {
  return apiClient.get<Paginated<Payout>>(endpoints.payouts.list);
}
