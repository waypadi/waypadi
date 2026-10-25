import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';

export const metadata: Metadata = {
  title: 'Payment history — WayPadi',
  description: 'View your payment history and transactions.',
};

export default function Page() {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Transaction history fetched from GET /users/me/payments."
      />
      <div className={`${cardClass} p-5`}>
        <p className="mb-0 text-[12px] text-[#918373]">
          No backend connected yet. Connect <code>getPaymentHistory()</code> from <code>lib/api/payments.ts</code>.
        </p>
      </div>
    </PageShell>
  );
}
