import type { Metadata } from 'next';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Create an account — WayPadi',
  description: 'Join WayPadi to find rides, offer seats and travel with people heading your way.',
};

export default function Page() {
  return <RegisterForm />;
}
