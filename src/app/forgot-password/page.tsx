import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export const metadata: Metadata = {
  title: 'Forgot password — WayPadi',
  description: 'Reset your WayPadi account password.',
};

export default function Page() {
  return <ForgotPasswordForm />;
}
