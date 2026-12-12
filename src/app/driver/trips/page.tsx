import type { Metadata } from 'next';
import { DriverTripsPage } from '@/features/rides/driver-trips-page';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My rides — Driver — WayPadi',
  description: 'Publish drafts, start trips, and complete the rides you are driving.',
};

export default function Page() {
  return <DriverTripsPage />;
}
