'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ErrorText,
  MetricCard,
  StatusPill,
} from '@/components/admin/admin-ui';
import { getMetrics } from '@/lib/api/admin';
import { describeApiError } from '@/lib/api/errors';
import type { AdminMetrics } from '@/lib/api/types';
import { formatKobo } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';

const quickLinks = [
  { href: '/admin/users', label: 'Users', hint: 'Roles, status and contact verification' },
  { href: '/admin/drivers', label: 'Drivers', hint: 'Approve, suspend or reinstate drivers' },
  { href: '/admin/vehicles', label: 'Vehicles', hint: 'Review vehicle documents and status' },
  { href: '/admin/settings', label: 'Commission', hint: 'Platform share and cash settings' },
  { href: '/admin/audit', label: 'Audit', hint: 'Every privileged action, recorded' },
];

export default function AdminOverviewPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setMetrics(await getMetrics());
      setError(null);
    } catch (cause) {
      setError(describeApiError(cause, 'Could not load platform metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
            Overview
          </p>
          <h1 className="mb-1 font-display text-3xl font-extrabold tracking-[-1.4px]">
            Platform health
          </h1>
          <p className="m-0 text-[12px] text-[#857767]">
            Live counts from the operations database.
          </p>
        </div>
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8ddcd] bg-white px-4 text-[11px] font-bold text-[#594a3a] transition-colors hover:bg-[#f8f3eb]"
          type="button"
          onClick={() => void load()}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <ErrorText>{error}</ErrorText>

      {metrics ? (
        <>
          <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
            <MetricCard label="Users" value={metrics.users} />
            <MetricCard label="Drivers" value={metrics.drivers} />
            <MetricCard label="Bookings" value={metrics.bookings} />
            <MetricCard
              label="Successful payments"
              value={metrics.paidPayments}
            />
            <MetricCard
              label="Gross collected"
              value={formatKobo(metrics.grossCollectedKobo)}
            />
            <MetricCard
              label="Commission earned"
              value={formatKobo(metrics.commissionEarnedKobo)}
            />
            <MetricCard
              label="Cash commission owed"
              value={formatKobo(metrics.cashCommissionOutstandingKobo)}
            />
            <MetricCard label="Open payouts" value={metrics.pendingPayouts} />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Link
              className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_8px_24px_rgba(72,48,20,0.05)] transition-colors hover:border-[#e6d3b6]"
              href="/admin/drivers"
            >
              <p className="m-0 text-[10px] font-bold uppercase tracking-[1.1px] text-[#958777]">
                Driver reviews
              </p>
              <p className="m-0 mt-2 font-display text-2xl font-extrabold">
                {metrics.pendingDriverReviews}
              </p>
              <p className="m-0 mt-1 text-[11px] text-[#857767]">
                applications waiting
              </p>
            </Link>
            <Link
              className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_8px_24px_rgba(72,48,20,0.05)] transition-colors hover:border-[#e6d3b6]"
              href="/admin/vehicles"
            >
              <p className="m-0 text-[10px] font-bold uppercase tracking-[1.1px] text-[#958777]">
                Vehicle reviews
              </p>
              <p className="m-0 mt-2 font-display text-2xl font-extrabold">
                {metrics.pendingVehicleReviews}
              </p>
              <p className="m-0 mt-1 text-[11px] text-[#857767]">
                vehicles waiting
              </p>
            </Link>
            <Link
              className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_8px_24px_rgba(72,48,20,0.05)] transition-colors hover:border-[#e6d3b6]"
              href="/admin/drivers"
            >
              <p className="m-0 text-[10px] font-bold uppercase tracking-[1.1px] text-[#958777]">
                Documents
              </p>
              <p className="m-0 mt-2 font-display text-2xl font-extrabold">
                {metrics.pendingDocuments}
              </p>
              <p className="m-0 mt-1 text-[11px] text-[#857767]">
                documents waiting
              </p>
            </Link>
          </div>
        </>
      ) : !error ? (
        <div className="mb-5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-[#efe5d7] bg-paper p-4">
              <Skeleton className="h-3 w-20 mb-2" />
              <Skeleton className="h-7 w-16" />
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-8">
        <h2 className="mb-3 font-display text-lg font-bold tracking-[-0.6px]">
          Jump to
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center justify-between rounded-xl border border-[#efe5d7] bg-[#fffdf8] px-4 py-3 text-[12px] transition-colors hover:border-[#e6d3b6] hover:bg-white"
            >
              <span>
                <span className="block font-bold text-[#3b2a1c]">
                  {link.label}
                </span>
                <span className="block text-[10px] text-[#958777]">
                  {link.hint}
                </span>
              </span>
              <span aria-hidden="true" className="text-[#b19b7c]">
                →
              </span>
            </Link>
          ))}
        </div>
      </div>

      {metrics && metrics.pendingDriverReviews + metrics.pendingVehicleReviews > 0 ? (
        <p className="mt-6 flex items-center gap-2 text-[11px] text-[#857767]">
          <StatusPill status="pending" />
          Reviews are waiting for an operator.
        </p>
      ) : null}
    </div>
  );
}
