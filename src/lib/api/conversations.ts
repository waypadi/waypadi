import { apiClient } from './client';
import { endpoints } from './endpoints';

export async function createOrGetConversation(body: any) {
  return apiClient.post(endpoints.conversations.createOrGet, body);
}

export async function listConversations() {
  try {
    return apiClient.get(endpoints.conversations.list);
  } catch {
    return [];
  }
}

export async function getMessages(conversationId: string) {
  try {
    return apiClient.get(endpoints.conversations.messages(conversationId));
  } catch {
    return [];
  }
}

export async function sendMessage(conversationId: string, body: any) {
  return apiClient.post(endpoints.conversations.sendMessage(conversationId), body);
}
