import type { Metadata } from 'next';
import { PaymentHistoryPanel } from '@/components/payments/payment-history-panel';

export const metadata: Metadata = {
  title: 'Payment history — WayPadi',
  description: 'View payment state for your bookings.',
};

export default function Page() {
  return <PaymentHistoryPanel />;
}
