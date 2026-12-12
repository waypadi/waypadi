import type { Metadata } from 'next';
import { DriverHub } from '@/components/driver/driver-hub';

export const metadata: Metadata = {
  title: 'Driver hub — WayPadi',
  description:
    'Apply to drive, manage verification documents, and keep your vehicles current.',
};

export default function Page() {
  return <DriverHub />;
}
