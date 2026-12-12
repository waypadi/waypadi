'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import { listReviewsForUser } from '@/lib/api/reviews';
import type { Review } from '@/lib/api/types';
import { describeApiError } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';

function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="text-[13px] tracking-[1px] text-[#dd8f1f]"
      aria-label={`${rating} out of 5`}
    >
      {'★'.repeat(Math.max(0, Math.min(5, rating)))}
      <span className="text-[#e6dccd]">
        {'★'.repeat(Math.max(0, 5 - rating))}
      </span>
    </span>
  );
}

export function ReviewsPanel({ userId }: { userId: string }) {
  const { user, loading } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    setError(null);
    try {
      const page = await listReviewsForUser(userId);
      setReviews(page.items);
    } catch (loadError) {
      setError(describeApiError(loadError, 'Could not load reviews.'));
    } finally {
      setFetching(false);
    }
  }, [user, userId]);

  useEffect(() => {
    if (user) void load();
    else if (!loading) setFetching(false);
  }, [user, loading, load]);

  const average =
    reviews.length === 0
      ? 0
      : reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Reputation"
        title="Reviews"
        description="Ratings left by passengers and drivers after completed journeys."
        actions={
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
            href="/bookings"
          >
            Back to bookings
          </Link>
        }
      />

      {!loading && !user ? (
        <EmptyState
          title="Sign in to view reviews"
          description="Reviews are visible to signed-in members of the community."
          action={{ href: '/login?next=/bookings', label: 'Log in' }}
        />
      ) : error ? (
        <p className="mb-4 rounded-xl border border-[#efd3c9] bg-[#fff4ef] px-4 py-3 text-[12px] font-semibold text-[#a53b2e]" role="alert">
          {error}
        </p>
      ) : fetching ? (
        <div className={`${cardClass} p-6 text-[12px] text-[#918373]`}>
          Loading reviews…
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="After a completed journey, either side can leave a rating. Reviews appear here once submitted."
          action={{ href: '/bookings', label: 'Go to bookings' }}
        />
      ) : (
        <>
          <div className={`${cardClass} mb-4 flex flex-wrap items-center gap-4 p-5`}>
            <span className="font-display text-[38px] font-extrabold leading-none tracking-[-2px] text-[#33251a]">
              {average.toFixed(1)}
            </span>
            <div>
              <Stars rating={Math.round(average)} />
              <p className="m-0 mt-1 text-[11px] text-[#918373]">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          </div>

          <ul className="m-0 grid list-none gap-3 p-0">
            {reviews.map((review) => (
              <li className={`${cardClass} p-5`} key={review.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Stars rating={review.rating} />
                    <span className="text-[10px] font-bold uppercase tracking-[0.8px] text-[#b3a593]">
                      {review.reviewerRole}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#b3a593]">
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                {review.comment ? (
                  <p className="mb-0 mt-2 text-[12px] leading-[1.7] text-[#786b5d]">
                    {review.comment}
                  </p>
                ) : (
                  <p className="mb-0 mt-2 text-[12px] italic text-[#a3988a]">
                    No comment left.
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </PageShell>
  );
}
