import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { ProfileInput, User } from './schemas/auth';

export async function getMe(): Promise<User> {
  return apiClient.get<User>(endpoints.user.me);
}

export async function updateMe(input: ProfileInput): Promise<User> {
  return apiClient.patch<User>(endpoints.user.me, input);
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete(endpoints.user.me);
}
