import type { Metadata } from 'next';
import { SafetyCenter } from '@/components/safety/safety-center';

export const metadata: Metadata = {
  title: 'Safety — WayPadi',
  description:
    'Report a safety concern, block an account, and read practical safety guidance for shared rides.',
};

export default function Page() {
  return <SafetyCenter />;
}
