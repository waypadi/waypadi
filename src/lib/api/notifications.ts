import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { Notification, Paginated } from './types';

export function listNotifications() {
  return apiClient.get<Paginated<Notification>>(endpoints.notifications.list);
}

export function markNotificationRead(id: string) {
  return apiClient.post<{ updated: number }>(endpoints.notifications.markRead(id));
}

export function markAllNotificationsRead() {
  return apiClient.post<{ updated: number }>(
    endpoints.notifications.markAllRead,
  );
}
