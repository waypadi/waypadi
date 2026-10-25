import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export const metadata: Metadata = {
  title: 'Reset password — WayPadi',
  description: 'Set a new password for your WayPadi account.',
};

export default function Page() {
  return <ResetPasswordForm />;
}
