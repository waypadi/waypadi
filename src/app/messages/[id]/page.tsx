import type { Metadata } from 'next';
import { ConversationPanel } from '@/components/messages/conversation-panel';

export const metadata: Metadata = {
  title: 'Conversation — WayPadi',
  description: 'Coordinate pickup details with your driver or passenger.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ConversationPanel conversationId={id} />;
}
