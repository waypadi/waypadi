import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { PageShell } from '@/components/ui/surface';

export const metadata: Metadata = {
  title: 'Reset password — WayPadi',
  description: 'Set a new password for your WayPadi account.',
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
      <ResetPasswordForm />
    </Suspense>
  );
}
