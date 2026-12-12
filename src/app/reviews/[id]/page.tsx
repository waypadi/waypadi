import type { Metadata } from 'next';
import { ReviewsPanel } from '@/components/reviews/reviews-panel';

export const metadata: Metadata = {
  title: 'Reviews — WayPadi',
  description: 'Ratings left by passengers and drivers after completed journeys.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReviewsPanel userId={id} />;
}
