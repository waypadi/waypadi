import type { Metadata } from 'next';
import { MessagesPanel } from '@/components/messages/messages-panel';

export const metadata: Metadata = {
  title: 'Messages — WayPadi',
  description: 'Coordinate pickup details with your driver or passenger.',
};

export default function Page() {
  return <MessagesPanel />;
}
