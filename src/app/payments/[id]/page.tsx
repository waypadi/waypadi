import type { Metadata } from 'next';
import { PaymentPanel } from '@/components/payments/payment-panel';

export const metadata: Metadata = {
  title: 'Payment status — WayPadi',
  description: 'Check payment status and booking confirmation.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PaymentPanel paymentId={id} />;
}
