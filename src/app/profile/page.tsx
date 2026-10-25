import type { Metadata } from 'next';
import { ProfilePanel } from '@/components/profile/profile-panel';

export const metadata: Metadata = {
  title: 'My profile — WayPadi',
  description: 'Manage your WayPadi profile and account settings.',
};

export default function Page() {
  return <ProfilePanel />;
}
