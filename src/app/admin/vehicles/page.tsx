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
  approveVehicle,
  getAdminDocumentDownloadUrl,
  getAdminVehicle,
  listAdminVehicles,
  reinstateVehicle,
  rejectVehicle,
  reviewDriverDocument,
  suspendVehicle,
  type AdminVehicle,
} from '@/lib/api/admin';
import { describeApiError } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
] as const;

function driverName(vehicle: AdminVehicle) {
  return vehicle.driver.name
    ? [vehicle.driver.name.firstName, vehicle.driver.name.lastName]
        .filter(Boolean)
        .join(' ') || vehicle.driver.phone
    : vehicle.driver.phone;
}

export default function AdminVehiclesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [items, setItems] = useState<AdminVehicle[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminVehicle | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(
    async (cursor?: string) => {
      setLoading(true);
      try {
        const page = await listAdminVehicles({
          status: (statusFilter || undefined) as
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
        setError(describeApiError(cause, 'Could not load vehicles.'));
      } finally {
        setLoading(false);
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function openVehicle(vehicleId: string) {
    setBusy('detail');
    setError(null);
    setNotice(null);
    try {
      setSelected(await getAdminVehicle(vehicleId));
      setReason('');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not load that vehicle.'));
    } finally {
      setBusy(null);
    }
  }

  async function refresh(vehicleId: string) {
    setSelected(await getAdminVehicle(vehicleId));
    await load();
  }

  async function run(
    label: string,
    action: (vehicleId: string, reason: string) => Promise<unknown>,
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
      await action(selected.id, reason.trim());
      await refresh(selected.id);
      setNotice('Vehicle updated.');
      setReason('');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not update the vehicle.'));
    } finally {
      setBusy(null);
    }
  }

  async function reviewDocument(
    documentId: string,
    status: 'approved' | 'rejected',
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
      await reviewDriverDocument(selected.driver.id, documentId, {
        status,
        reason: status === 'rejected' ? reason.trim() : undefined,
      });
      await refresh(selected.id);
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
        selected.driver.id,
        documentId,
      );
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not open that document.'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="mb-5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
          Vehicles
        </p>
        <h1 className="mb-1 font-display text-3xl font-extrabold tracking-[-1.4px]">
          Fleet review
        </h1>
        <p className="m-0 text-[12px] text-[#857767]">
          Check registration, insurance and roadworthiness before a vehicle goes
          live.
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
                {selected.make} {selected.model} · {selected.plateNumber}
              </p>
              <p className="m-0 text-[11px] text-[#958777]">
                {driverName(selected)} · {selected.driver.phone}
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
              <DetailRow label="Vehicle">
                {selected.year} {selected.color} {selected.make}{' '}
                {selected.model}
              </DetailRow>
              <DetailRow label="Seats">{selected.seatCapacity}</DetailRow>
              <DetailRow label="Added">
                {formatDateTime(selected.createdAt)}
              </DetailRow>
              <DetailRow label="Approved">
                {formatDateTime(selected.approvedAt)}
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
                  disabled={
                    (selected.status !== 'pending' &&
                      selected.status !== 'rejected') ||
                    busy !== null
                  }
                  onClick={() =>
                    void run('approve', (id) => approveVehicle(id))
                  }
                >
                  Approve vehicle
                </button>
                <button
                  className="rounded-lg bg-[#a53b2e] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                  type="button"
                  disabled={selected.status !== 'pending' || busy !== null}
                  onClick={() => void run('reject', rejectVehicle, true)}
                >
                  Reject
                </button>
                <button
                  className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-bold text-[#594a3a] disabled:opacity-50"
                  type="button"
                  disabled={selected.status !== 'approved' || busy !== null}
                  onClick={() => void run('suspend', suspendVehicle, true)}
                >
                  Suspend
                </button>
                <button
                  className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-bold text-[#256b4b] disabled:opacity-50"
                  type="button"
                  disabled={selected.status !== 'suspended' || busy !== null}
                  onClick={() =>
                    void run('reinstate', (id) => reinstateVehicle(id))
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
            {selected.documents?.length ? (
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
                          void reviewDocument(document.id, 'rejected')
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
                No documents uploaded for this vehicle.
              </p>
            )}
          </div>
        </div>
      ) : null}

      <TableWrap>
        <table className={tableClass}>
          <thead>
            <tr>
              <th className={thClass}>Vehicle</th>
              <th className={thClass}>Driver</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Documents</th>
              <th className={thClass}>Added</th>
              <th className={thClass} />
            </tr>
          </thead>
          <tbody>
            {items.map((vehicle) => (
              <tr key={vehicle.id} className="hover:bg-[#fffaf2]">
                <td className={tdClass}>
                  <span className="block font-bold text-[#3b2a1c]">
                    {vehicle.make} {vehicle.model} · {vehicle.plateNumber}
                  </span>
                  <span className="block text-[10px] text-[#958777]">
                    {vehicle.year} · {vehicle.color} · {vehicle.seatCapacity}{' '}
                    seats
                  </span>
                </td>
                <td className={tdClass}>
                  <span className="block text-[11px] font-semibold">
                    {driverName(vehicle)}
                  </span>
                  <span className="block text-[10px] text-[#958777]">
                    {vehicle.driver.phone}
                  </span>
                </td>
                <td className={tdClass}>
                  <StatusPill status={vehicle.status} />
                </td>
                <td className={tdClass}>
                  {vehicle.documents?.length ?? 0} file
                  {(vehicle.documents?.length ?? 0) === 1 ? '' : 's'}
                </td>
                <td className={tdClass}>{formatDate(vehicle.createdAt)}</td>
                <td className={tdClass}>
                  <button
                    className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-semibold text-[#594a3a] hover:bg-[#f8f3eb]"
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void openVehicle(vehicle.id)}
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
                    No vehicles match this filter.
                  </span>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </TableWrap>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#958777]">
        <span>
          {loading
            ? 'Loading…'
            : `${items.length} vehicle${items.length === 1 ? '' : 's'} loaded`}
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
