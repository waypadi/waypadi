import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/login-form';
import { PageShell } from '@/components/ui/surface';

export const metadata: Metadata = {
  title: 'Log in — WayPadi',
  description: 'Log in to manage your WayPadi rides, requests and bookings.',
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
      <LoginForm />
    </Suspense>
  );
}
