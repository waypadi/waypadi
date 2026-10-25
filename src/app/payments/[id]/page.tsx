import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';

export const metadata: Metadata = {
  title: 'Payment status — WayPadi',
  description: 'Check payment status and booking confirmation.',
};

export default function Page({ params }: { params: { id: string } }) {
  return (
    <PageShell>
      <PageHeader
        eyebrow="Payments"
        title="Payment status"
        description="Status is fetched from backend and reconciled with booking state. Never trust client flags."
      />
      <div className={`${cardClass} p-5`}>
        <p className="mb-0 text-[12px] text-[#918373]">
          Payment ID: <code>{params.id}</code> — connect to <code>GET /payments/&#123;id&#125;/status</code>.
        </p>
      </div>
    </PageShell>
  );
}
