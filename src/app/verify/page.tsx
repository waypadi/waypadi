import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyForm } from '@/components/auth/verify-form';
import { PageShell } from '@/components/ui/surface';

export const metadata: Metadata = {
  title: 'Verify your phone — WayPadi',
  description: 'Enter the verification code sent to your phone to finish creating your WayPadi account.',
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <PageShell className="max-w-[1080px] py-8">
          <div className="mx-auto h-[420px] max-w-[560px] animate-pulse rounded-[26px] border border-[#eee1d1] bg-paper" />
        </PageShell>
      }
    >
      <VerifyForm />
    </Suspense>
  );
}
