'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  DetailRow,
  ErrorText,
  StatusPill,
  SuccessText,
  TableWrap,
  tableClass,
  tdClass,
  thClass,
} from '@/components/admin/admin-ui';
import {
  approveDriver,
  getAdminDocumentDownloadUrl,
  getAdminDriver,
  listAdminDrivers,
  reinstateDriver,
  rejectDriver,
  reviewDriverDocument,
  suspendDriver,
  type AdminDriverDetail,
} from '@/lib/api/admin';
import { describeApiError } from '@/lib/api/errors';
import type { DriverSummary } from '@/lib/api/types';
import { formatDate, formatDateTime } from '@/lib/format';

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
] as const;

export default function AdminDriversPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [items, setItems] = useState<DriverSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminDriverDetail | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(
    async (cursor?: string) => {
      setLoading(true);
      try {
        const page = await listAdminDrivers({
          status: (statusFilter || undefined) as
            | 'not_started'
            | 'pending'
            | 'approved'
            | 'rejected'
            | 'suspended'
            | undefined,
          cursor,
          limit: 20,
        });
        setItems((previous) =>
          cursor ? [...previous, ...page.items] : page.items,
        );
        setNextCursor(page.nextCursor);
        setError(null);
      } catch (cause) {
        setError(describeApiError(cause, 'Could not load drivers.'));
      } finally {
        setLoading(false);
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function openDriver(driverId: string) {
    setBusy('detail');
    setError(null);
    setNotice(null);
    try {
      setSelected(await getAdminDriver(driverId));
      setReason('');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not load that driver.'));
    } finally {
      setBusy(null);
    }
  }

  async function refresh(driverId: string) {
    setSelected(await getAdminDriver(driverId));
    await load();
  }

  async function run(
    label: string,
    action: (driverId: string, reason: string) => Promise<unknown>,
    needsReason = false,
  ) {
    if (!selected) return;
    if (needsReason && reason.trim().length < 3) {
      setError('Enter a reason of at least 3 characters.');
      return;
    }
    setBusy(label);
    setError(null);
    setNotice(null);
    try {
      await action(selected.userId, reason.trim());
      await refresh(selected.userId);
      setNotice('Driver updated.');
      setReason('');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not update the driver.'));
    } finally {
      setBusy(null);
    }
  }

  async function reviewDocument(
    documentId: string,
    status: 'approved' | 'rejected',
    documentReason?: string,
  ) {
    if (!selected) return;
    if (status === 'rejected' && reason.trim().length < 3) {
      setError('Enter a reason of at least 3 characters to reject a document.');
      return;
    }
    setBusy(`document:${documentId}`);
    setError(null);
    setNotice(null);
    try {
      await reviewDriverDocument(selected.userId, documentId, {
        status,
        reason: status === 'rejected' ? documentReason?.trim() : undefined,
      });
      await refresh(selected.userId);
      setNotice(`Document ${status}.`);
    } catch (cause) {
      setError(describeApiError(cause, 'Could not review that document.'));
    } finally {
      setBusy(null);
    }
  }

  async function viewDocument(documentId: string) {
    if (!selected) return;
    setBusy(`view:${documentId}`);
    setError(null);
    try {
      const { url } = await getAdminDocumentDownloadUrl(
        selected.userId,
        documentId,
      );
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not open that document.'));
    } finally {
      setBusy(null);
    }
  }

  const canApprove = selected?.status === 'pending' || selected?.status === 'rejected';
  const canSuspend = selected?.status === 'approved';
  const canReinstate = selected?.status === 'suspended';

  return (
    <div>
      <div className="mb-5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
          Drivers
        </p>
        <h1 className="mb-1 font-display text-3xl font-extrabold tracking-[-1.4px]">
          Verification desk
        </h1>
        <p className="m-0 text-[12px] text-[#857767]">
          Approve applications, review documents and manage suspensions.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-1 rounded-xl border border-[#f1e9dc] bg-[#fbf7ef] p-1">
        {STATUSES.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
              statusFilter === item.value
                ? 'bg-[#f9bd3f] text-[#392616]'
                : 'text-[#807364] hover:text-[#392616]'
            }`}
            onClick={() => setStatusFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>
      <SuccessText>{notice}</SuccessText>

      {selected ? (
        <div className="mb-5 rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_12px_30px_rgba(72,48,20,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4ecdf] px-4 py-3">
            <div>
              <p className="m-0 font-display text-lg font-bold tracking-[-0.6px]">
                {selected.name
                  ? [selected.name.firstName, selected.name.lastName]
                      .filter(Boolean)
                      .join(' ') || selected.phone
                  : selected.phone}
              </p>
              <p className="m-0 text-[11px] text-[#958777]">
                {selected.phone}
                {selected.email ? ` · ${selected.email}` : ''} · account{' '}
                {selected.accountStatus}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill status={selected.status} />
              <button
                className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-semibold text-[#594a3a]"
                type="button"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid gap-0 md:grid-cols-2">
            <div>
              <DetailRow label="Licence">
                {selected.licenseNumber}
              </DetailRow>
              <DetailRow label="Expiry">
                {formatDate(selected.licenseExpiry)}
              </DetailRow>
              <DetailRow label="Experience">
                {selected.yearsExperience ?? '—'} years
              </DetailRow>
              <DetailRow label="Submitted">
                {formatDateTime(selected.submittedAt)}
              </DetailRow>
              <DetailRow label="Approved">
                {formatDateTime(selected.approvedAt)}
              </DetailRow>
              <DetailRow label="Vehicles">
                {selected.vehicles.length}
              </DetailRow>
              {selected.suspensionReason ? (
                <DetailRow label="Suspension">
                  {selected.suspensionReason}
                </DetailRow>
              ) : null}
              {selected.rejectionReason ? (
                <DetailRow label="Rejection">
                  {selected.rejectionReason}
                </DetailRow>
              ) : null}
            </div>

            <div className="border-t border-[#f4ecdf] p-4 md:border-l md:border-t-0">
              <p className="mb-2 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                Decision
              </p>
              <textarea
                className="mb-2 w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#e6a12b]"
                rows={2}
                placeholder="Reason (required for reject or suspend)"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-lg bg-[#256b4b] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                  type="button"
                  disabled={!canApprove || busy !== null}
                  onClick={() => void run('approve', (id) => approveDriver(id))}
                >
                  Approve driver
                </button>
                <button
                  className="rounded-lg bg-[#a53b2e] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                  type="button"
                  disabled={selected.status !== 'pending' || busy !== null}
                  onClick={() => void run('reject', rejectDriver, true)}
                >
                  Reject
                </button>
                <button
                  className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-bold text-[#594a3a] disabled:opacity-50"
                  type="button"
                  disabled={!canSuspend || busy !== null}
                  onClick={() => void run('suspend', suspendDriver, true)}
                >
                  Suspend
                </button>
                <button
                  className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-bold text-[#256b4b] disabled:opacity-50"
                  type="button"
                  disabled={!canReinstate || busy !== null}
                  onClick={() =>
                    void run('reinstate', (id) => reinstateDriver(id))
                  }
                >
                  Reinstate
                </button>
              </div>
              <p className="mb-0 mt-2 text-[10px] text-[#958777]">
                {busy ? 'Working…' : 'All decisions are written to the audit log.'}
              </p>
            </div>
          </div>

          <div className="border-t border-[#f4ecdf] px-4 py-3">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
              Documents
            </p>
            {selected.documents.length ? (
              <div className="grid gap-2">
                {selected.documents.map((document) => (
                  <div
                    key={document.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f0e7da] bg-[#fffdf8] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="m-0 text-[11px] font-bold capitalize text-[#3b2a1c]">
                        {document.type.replace(/_/g, ' ')}
                      </p>
                      <p className="m-0 text-[10px] text-[#958777]">
                        Expires {formatDate(document.expiresAt)} ·{' '}
                        <StatusPill status={document.status} />
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        className="rounded border border-[#e8ddcd] px-2 py-1 text-[10px] font-semibold"
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void viewDocument(document.id)}
                      >
                        View
                      </button>
                      <button
                        className="rounded border border-[#cfe3d7] px-2 py-1 text-[10px] font-semibold text-[#256b4b] disabled:opacity-50"
                        type="button"
                        disabled={busy !== null || document.status === 'approved'}
                        onClick={() =>
                          void reviewDocument(document.id, 'approved')
                        }
                      >
                        Approve
                      </button>
                      <button
                        className="rounded border border-[#efd3c9] px-2 py-1 text-[10px] font-semibold text-[#a53b2e] disabled:opacity-50"
                        type="button"
                        disabled={busy !== null || document.status === 'rejected'}
                        onClick={() =>
                          void reviewDocument(document.id, 'rejected', reason)
                        }
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="m-0 text-[11px] text-[#958777]">
                No identity documents uploaded yet.
              </p>
            )}
          </div>

          <div className="border-t border-[#f4ecdf] px-4 py-3">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
              Verification history
            </p>
            {selected.verificationHistory.length ? (
              <ol className="m-0 grid list-none gap-1.5 p-0">
                {selected.verificationHistory.map((event) => (
                  <li
                    key={event.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-semibold text-[#4b3b2c]">
                      {event.action.replace(/_/g, ' ').toLowerCase()}
                    </span>
                    <span className="text-[10px] text-[#958777]">
                      {formatDateTime(event.createdAt)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="m-0 text-[11px] text-[#958777]">
                No verification events recorded.
              </p>
            )}
          </div>
        </div>
      ) : null}

      <TableWrap>
        <table className={tableClass}>
          <thead>
            <tr>
              <th className={thClass}>Driver</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Vehicles</th>
              <th className={thClass}>Pending docs</th>
              <th className={thClass}>Submitted</th>
              <th className={thClass} />
            </tr>
          </thead>
          <tbody>
            {items.map((driver) => (
              <tr key={driver.userId} className="hover:bg-[#fffaf2]">
                <td className={tdClass}>
                  <span className="block font-bold text-[#3b2a1c]">
                    {driver.name
                      ? [driver.name.firstName, driver.name.lastName]
                          .filter(Boolean)
                          .join(' ') || driver.phone
                      : driver.phone}
                  </span>
                  <span className="block text-[10px] text-[#958777]">
                    {driver.phone}
                    {driver.email ? ` · ${driver.email}` : ''}
                  </span>
                </td>
                <td className={tdClass}>
                  <StatusPill status={driver.status} />
                </td>
                <td className={tdClass}>{driver.vehicleCount}</td>
                <td className={tdClass}>
                  {driver.pendingDocumentCount > 0 ? (
                    <StatusPill status="pending">
                      {driver.pendingDocumentCount} waiting
                    </StatusPill>
                  ) : (
                    <span className="text-[#b19b7c]">—</span>
                  )}
                </td>
                <td className={tdClass}>{formatDate(driver.submittedAt)}</td>
                <td className={tdClass}>
                  <button
                    className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-semibold text-[#594a3a] hover:bg-[#f8f3eb]"
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void openDriver(driver.userId)}
                  >
                    Review
                  </button>
                </td>
              </tr>
            ))}
            {!items.length && !loading ? (
              <tr>
                <td className={tdClass} colSpan={6}>
                  <span className="text-[12px] text-[#958777]">
                    No drivers match this filter.
                  </span>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </TableWrap>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#958777]">
        <span>
          {loading ? 'Loading…' : `${items.length} driver${items.length === 1 ? '' : 's'} loaded`}
        </span>
        {nextCursor ? (
          <button
            className="rounded-lg border border-[#e8ddcd] bg-white px-3 py-1.5 font-semibold text-[#594a3a]"
            type="button"
            disabled={loading}
            onClick={() => void load(nextCursor)}
          >
            Load more
          </button>
        ) : null}
      </div>
    </div>
  );
}
