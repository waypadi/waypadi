import type { Metadata } from 'next';
import { NotificationsPage } from '@/components/notifications/notifications-page';

export const metadata: Metadata = {
  title: 'Notifications — WayPadi',
  description: 'Booking updates, payment reminders, and safety notices.',
};

export default function Page() {
  return <NotificationsPage />;
}
