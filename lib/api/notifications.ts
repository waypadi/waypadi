import { apiClient } from './client';
import { endpoints } from './endpoints';

export async function listNotifications() {
  try {
    return apiClient.get(endpoints.notifications.list);
  } catch {
    return [];
  }
}

export async function markNotificationRead(id: string) {
  return apiClient.post(endpoints.notifications.markRead(id));
}

export async function markAllNotificationsRead() {
  return apiClient.post(endpoints.notifications.markAllRead);
}
