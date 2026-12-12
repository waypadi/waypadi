import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { BlockedUser, Paginated, SafetyReport } from './types';

export type CreateSafetyReportInput = {
  bookingId?: string;
  reportedUserId?: string;
  category?: string;
  description: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
};

export type UpdateSafetyReportInput = {
  status?: string;
  assignedToId?: string;
  resolution?: string;
};

export function createSafetyReport(input: CreateSafetyReportInput) {
  return apiClient.post<SafetyReport>(endpoints.safety.reports, input);
}

/** Admin/support only. */
export function listSafetyReports() {
  return apiClient.get<Paginated<SafetyReport>>(endpoints.safety.reports);
}

/** Admin/support only. */
export function updateSafetyReport(
  reportId: string,
  input: UpdateSafetyReportInput,
) {
  return apiClient.put<SafetyReport>(
    endpoints.safety.report(reportId),
    input,
  );
}

export function blockUser(blockedId: string) {
  return apiClient.post<{ success: boolean }>(endpoints.safety.block, {
    blockedId,
  });
}

export function listBlockedUsers() {
  return apiClient.get<Paginated<BlockedUser>>(endpoints.safety.blocked);
}

export function unblockUser(blockedId: string) {
  return apiClient.delete<{ success: boolean }>(
    endpoints.safety.unblock(blockedId),
  );
}
