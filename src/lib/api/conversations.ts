import { apiClient } from './client';
import { endpoints } from './endpoints';
import type {
  Conversation,
  Message,
  Paginated,
} from './types';

export type CreateConversationInput = {
  bookingId?: string;
  requestOfferId?: string;
};

export type SendMessageInput = {
  body?: string;
  attachmentKey?: string;
};

export function createOrGetConversation(input: CreateConversationInput) {
  return apiClient.post<Conversation>(endpoints.conversations.createOrGet, input);
}

export function listConversations() {
  return apiClient.get<Paginated<Conversation>>(endpoints.conversations.list);
}

export function getMessages(conversationId: string) {
  return apiClient.get<Paginated<Message>>(
    endpoints.conversations.messages(conversationId),
  );
}

export function sendMessage(
  conversationId: string,
  input: SendMessageInput | string,
) {
  const body = typeof input === 'string' ? { body: input } : input;
  return apiClient.post<Message>(
    endpoints.conversations.sendMessage(conversationId),
    body,
  );
}
