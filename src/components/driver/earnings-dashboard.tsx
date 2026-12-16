'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { useCallback, useEffect, useState } from 'react';
import { Pill } from '@/components/ui/pill';
import { PageShell, cardClass } from '@/components/ui/surface';
import { PageHeader } from '@/components/ui/page-header';
import { Field, TextInput } from '@/components/ui/field';
import {
  getDriverBalance,
  getSettlementAccount,
  listBanks,
  listPayouts,
  requestWithdrawal,
  upsertSettlementAccount,
} from '@/lib/api/payouts';
import { getDriverBookings } from '@/lib/api/bookings';
import type { Bank, Booking, DriverBalance, Paginated, Payout, SettlementAccount } from '@/lib/api/types';
import { formatDate, formatDateTime, formatKobo } from '@/lib/format';

type Tab = 'overview' | 'trips' | 'payouts' | 'bank';

type Tone = 'amber' | 'green' | 'muted' | 'red';

function payoutStatusTone(status: string): Tone {
  if (status === 'pending') return 'amber';
  if (status === 'paid') return 'green';
  if (status === 'failed' || status === 'reversed') return 'red';
  return 'muted';
}

function bookingStatusTone(status: string): Tone {
  if (status === 'COMPLETED') return 'green';
  if (status === 'CANCELLED') return 'red';
  if (status === 'PENDING_DRIVER_APPROVAL' || status === 'PENDING_PAYMENT') return 'amber';
  return 'muted';
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-9 items-center justify-center rounded-[10px] px-4 text-[11px] font-bold transition-colors ${active
          ? 'bg-[#fff4dc] text-[#a9631a] border border-[#efdcbf]'
          : 'border border-transparent text-[#786b5d] hover:bg-[#f6f1e9] hover:text-[#4a3726]'
        }`}
    >
      {children}
    </button>
  );
}

function StatCard({
  label,
  value,
  highlight,
  danger,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  danger?: boolean;
}) {
  return (
    <div
      className={`rounded-[16px] border p-4 ${danger
          ? 'border-[#efd3c9] bg-[#fff4ef]'
          : highlight
            ? 'border-[#efdcbf] bg-[#fff7e9]'
            : 'border-[#efe5d7] bg-paper'
        }`}
    >
      <p className="m-0 text-[9px] font-bold uppercase tracking-[1px] text-[#b3a593]">
        {label}
      </p>
      <p className={`m-0 mt-1 font-display text-[22px] font-extrabold tracking-[-0.6px] ${danger ? 'text-[#a53b2e]' : 'text-[#33251a]'}`}>
        {value}
      </p>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="animate-pulse rounded-xl bg-[#f0e7da] h-14 w-full" />
  );
}

// ─── Overview tab ────────────────────────────────────────────────────────────

function OverviewTab({ onViewPayouts, onAddBank }: { onViewPayouts: () => void; onAddBank: () => void }) {
  const [balance, setBalance] = useState<DriverBalance | null>(null);
  const [recentPayouts, setRecentPayouts] = useState<Payout[]>([]);
  const [settlementAccount, setSettlementAccount] = useState<SettlementAccount | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawalSuccess, setWithdrawalSuccess] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [balanceData, payoutsData, accountData] = await Promise.all([
        getDriverBalance(),
        listPayouts(),
        getSettlementAccount(),
      ]);
      setBalance(balanceData);
      setRecentPayouts(payoutsData.items.slice(0, 5));
      setSettlementAccount(accountData);
    } catch {
      // keep nulls
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function handleWithdrawal() {
    setWithdrawing(true);
    setWithdrawalError(null);
    setWithdrawalSuccess(false);
    try {
      await requestWithdrawal();
      setWithdrawalSuccess(true);
      void load();
    } catch (err) {
      setWithdrawalError(err instanceof Error ? err.message : 'Could not request withdrawal');
    } finally {
      setWithdrawing(false);
    }
  }

  const canWithdraw =
    balance !== null &&
    balance.payableKobo > 0 &&
    !balance.cashCommissionBlocked &&
    !!settlementAccount;

  if (loading) {
    return (
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse rounded-[16px] border border-[#efe5d7] bg-[#f0e7da] h-20" />
          ))}
        </div>
        <SkeletonRow />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-4">
        <StatCard
          label="Payable balance"
          value={formatKobo(balance?.payableKobo)}
          highlight
        />
        <StatCard
          label="Lifetime earned"
          value={formatKobo(balance?.lifetimeEarnedKobo)}
        />
        <StatCard
          label="Paid out"
          value={formatKobo(balance?.lifetimePaidOutKobo)}
        />
        <StatCard
          label="Commission owed"
          value={formatKobo(balance?.outstandingCommissionKobo)}
          danger={balance?.cashCommissionBlocked}
        />
      </div>

      {balance?.cashCommissionBlocked ? (
        <div className="rounded-xl border border-[#efdcbf] bg-[#fff7e9] px-4 py-3">
          <p className="m-0 text-[11px] font-semibold text-[#8a5a1c]">
            Cash commission outstanding — settle before withdrawing.
          </p>
        </div>
      ) : null}

      {settlementAccount === null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#efdcbf] bg-[#fff7e9] px-4 py-3">
          <p className="m-0 text-[11px] font-semibold text-[#8a5a1c]">
            Add a bank account to enable withdrawals.
          </p>
          <button
            type="button"
            onClick={onAddBank}
            className="inline-flex min-h-8 items-center justify-center rounded-[9px] border border-[#efdcbf] bg-transparent px-3 text-[10px] font-bold text-[#a9631a] transition-colors hover:bg-[#fff4dc]"
          >
            Add bank account
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={handleWithdrawal}
          disabled={!canWithdraw || withdrawing}
          className="inline-flex w-full min-h-11 items-center justify-center rounded-[11px] bg-amber px-4 text-[12px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60 min-[480px]:w-auto min-[480px]:self-start"
        >
          {withdrawing ? 'Requesting…' : 'Request withdrawal'}
        </button>

        {withdrawalSuccess ? (
          <p className="m-0 text-[11px] font-semibold text-[#256b4b]" role="status">
            Withdrawal requested — we&apos;ll process it shortly.
          </p>
        ) : null}

        {withdrawalError ? (
          <p className="m-0 text-[11px] font-semibold text-[#a53b2e]" role="alert">
            {withdrawalError}
          </p>
        ) : null}
      </div>

      <div className={`${cardClass} p-5`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="m-0 font-display text-[15px] font-bold tracking-[-0.4px] text-[#33251a]">
            Recent payouts
          </h2>
          <button
            type="button"
            onClick={onViewPayouts}
            className="text-[10px] font-bold text-[#a9631a] hover:underline"
          >
            View all
          </button>
        </div>

        {recentPayouts.length === 0 ? (
          <p className="m-0 text-[11px] text-[#918373]">No payouts yet.</p>
        ) : (
          <ul className="m-0 grid list-none gap-2 p-0">
            {recentPayouts.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f0e7da] bg-[#fffdf8] px-3 py-2.5"
              >
                <span className="text-[12px] font-bold text-[#33251a]">
                  {formatKobo(p.netKobo)}
                </span>
                <div className="flex items-center gap-2">
                  <Pill tone={payoutStatusTone(p.status)}>{p.status}</Pill>
                  <span className="text-[10px] text-[#918373]">{formatDate(p.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ─── Trip history tab ─────────────────────────────────────────────────────────

function TripsTab() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getDriverBookings()
      .then((data: Paginated<Booking>) => setBookings(data.items))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-3">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <p className="text-[12px] text-[#918373]">No completed trips yet.</p>
    );
  }

  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {bookings.map((booking) => (
        <li
          key={booking.id}
          className={`${cardClass} flex flex-wrap items-start justify-between gap-3 p-4`}
        >
          <div className="min-w-0">
            <p className="m-0 text-[12px] font-bold text-[#33251a]">
              {booking.pickupLabel} → {booking.dropoffLabel}
            </p>
            <p className="m-0 mt-0.5 text-[10px] text-[#918373]">
              {formatDateTime(booking.createdAt)} · {booking.seats} {booking.seats === 1 ? 'seat' : 'seats'} · {formatKobo(booking.farePerSeatKobo)}/seat
            </p>
          </div>
          <Pill tone={bookingStatusTone(booking.status)}>
            {booking.status.replaceAll('_', ' ').toLowerCase()}
          </Pill>
        </li>
      ))}
    </ul>
  );
}

// ─── Payouts tab ──────────────────────────────────────────────────────────────

function PayoutsTab() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listPayouts()
      .then((data) => setPayouts(data.items))
      .catch(() => setPayouts([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-3">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (payouts.length === 0) {
    return (
      <p className="text-[12px] text-[#918373]">
        No payouts yet. Request a withdrawal from the Overview tab.
      </p>
    );
  }

  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {payouts.map((p) => (
        <li key={p.id} className={`${cardClass} p-4`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="m-0 font-display text-[20px] font-extrabold tracking-[-0.5px] text-[#33251a]">
                {formatKobo(p.netKobo)}
              </p>
              <p className="m-0 mt-0.5 text-[10px] text-[#918373]">
                Gross {formatKobo(p.grossKobo)} · Commission {formatKobo(p.commissionKobo)}
              </p>
            </div>
            <Pill tone={payoutStatusTone(p.status)}>{p.status}</Pill>
          </div>
          <p className="m-0 mt-2 text-[10px] text-[#918373]">
            {formatDate(p.periodStart)} – {formatDate(p.periodEnd)}
          </p>
        </li>
      ))}
    </ul>
  );
}

// ─── Bank account tab ─────────────────────────────────────────────────────────

function BankAccountTab() {
  const [account, setAccount] = useState<SettlementAccount | null | undefined>(undefined);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBankCode, setSelectedBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadAccount = useCallback(async () => {
    try {
      const data = await getSettlementAccount();
      setAccount(data);
    } catch {
      setAccount(null);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
    listBanks()
      .then(setBanks)
      .catch(() => setBanks([]));
  }, [loadAccount]);

  const filteredBanks = bankSearch.trim()
    ? banks.filter((b) =>
      b.name.toLowerCase().includes(bankSearch.trim().toLowerCase()),
    )
    : banks;

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBankCode || !accountNumber) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      await upsertSettlementAccount({ bankCode: selectedBankCode, accountNumber });
      setSaveSuccess(true);
      setShowForm(false);
      await loadAccount();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save account');
    } finally {
      setSaving(false);
    }
  }

  const form = (
    <form className="mt-4 grid gap-3" onSubmit={handleSave}>
      <Field label="Search bank">
        <TextInput
          value={bankSearch}
          onChange={(e) => setBankSearch(e.target.value)}
          placeholder="Type to filter…"
        />
      </Field>
      <Field label="Bank">
        <select
          value={selectedBankCode}
          onChange={(e) => setSelectedBankCode(e.target.value)}
          required
          className="w-full rounded-[10px] border border-[#e8e0d5] bg-paper px-3 py-2 text-[12px] text-[#33251a] outline-none focus:border-[#e18b21] focus:ring-1 focus:ring-[#e18b21]"
        >
          <option value="">Select a bank</option>
          {filteredBanks.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Account number" hint="10 digits">
        <TextInput
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          pattern="[0-9]{10}"
          placeholder="10-digit account number"
          required
        />
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save account'}
        </button>
        {saveSuccess ? (
          <span className="text-[11px] font-semibold text-[#256b4b]" role="status">
            Account saved.
          </span>
        ) : null}
      </div>

      {saveError ? (
        <p className="m-0 text-[11px] font-semibold text-[#a53b2e]" role="alert">
          {saveError}
        </p>
      ) : null}

      <p className="m-0 text-[10px] leading-[1.6] text-[#918373]">
        Account details are verified with your payment provider before saving.
      </p>
    </form>
  );

  if (account === undefined) {
    return <SkeletonRow />;
  }

  if (account) {
    return (
      <div className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="m-0 text-[13px] font-bold text-[#33251a]">{account.accountName}</p>
            <p className="m-0 mt-0.5 text-[11px] text-[#918373]">
              •••• {account.accountNumberLast4} · {account.bankName ?? account.bankCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] bg-transparent px-3 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
          >
            {showForm ? 'Cancel' : 'Update account'}
          </button>
        </div>
        {showForm ? form : null}
      </div>
    );
  }

  return (
    <div className={`${cardClass} p-5`}>
      <p className="m-0 text-[12px] font-semibold text-[#33251a]">No bank account linked yet.</p>
      {form}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function EarningsDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login?next=/driver/earnings');
    }
  }, [authLoading, user, router]);

  if (authLoading || !user) {
    return (
      <PageShell>
        <div className="rounded-2xl border border-[#efe5d7] bg-paper p-6 text-[12px] text-[#918373]">
          Checking your session…
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Driver"
        title="Earnings"
        description="Track your earnings, request withdrawals, and manage your payout account."
        actions={
          <div className="flex gap-2">
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] bg-transparent px-4 text-[11px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726]"
              href="/driver"
            >
              Driver hub
            </Link>
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap gap-1.5">
        <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>
          Overview
        </TabButton>
        <TabButton active={activeTab === 'trips'} onClick={() => setActiveTab('trips')}>
          Trip history
        </TabButton>
        <TabButton active={activeTab === 'payouts'} onClick={() => setActiveTab('payouts')}>
          Payouts
        </TabButton>
        <TabButton active={activeTab === 'bank'} onClick={() => setActiveTab('bank')}>
          Bank account
        </TabButton>
      </div>

      {activeTab === 'overview' && (
        <OverviewTab
          onViewPayouts={() => setActiveTab('payouts')}
          onAddBank={() => setActiveTab('bank')}
        />
      )}
      {activeTab === 'trips' && <TripsTab />}
      {activeTab === 'payouts' && <PayoutsTab />}
      {activeTab === 'bank' && <BankAccountTab />}
    </PageShell>
  );
}
