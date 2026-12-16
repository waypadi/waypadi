import type { Metadata } from 'next';
import { EarningsDashboard } from '@/components/driver/earnings-dashboard';

export const metadata: Metadata = {
  title: 'Earnings — WayPadi',
  description: 'View your earnings, request withdrawals, and manage your bank account.',
};

export default function Page() {
  return <EarningsDashboard />;
}
