import type { Metadata } from 'next';
import { BookingsPanel } from '@/components/bookings/bookings-panel';

export const metadata: Metadata = {
  title: 'My bookings — WayPadi',
  description: 'Track passenger bookings and driver approval requests.',
};

export default function Page() {
  return <BookingsPanel />;
}
