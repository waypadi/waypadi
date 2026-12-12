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
import { useAuth } from '@/components/auth/auth-provider';
import {
  getAdminUser,
  listAdminUsers,
  updateUserRoles,
  updateUserStatus,
  updateUserVerification,
} from '@/lib/api/admin';
import { describeApiError } from '@/lib/api/errors';
import type {
  AdminAccountStatus,
  AdminUserDetail,
  AdminUserRole,
  AdminUserSummary,
} from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

const ROLE_OPTIONS: AdminUserRole[] = [
  'passenger',
  'driver',
  'support',
  'admin',
];

const STATUS_OPTIONS: AdminAccountStatus[] = [
  'active',
  'suspended',
  'deactivated',
];

function userName(user: AdminUserSummary) {
  const name = [user.profile?.firstName, user.profile?.lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ');
  return name || user.phone;
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [draft, setDraft] = useState({ status: '', role: '', search: '' });
  const [filters, setFilters] = useState({ status: '', role: '', search: '' });
  const [items, setItems] = useState<AdminUserSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminUserDetail | null>(null);
  const [roles, setRoles] = useState<AdminUserRole[]>([]);
  const [status, setStatus] = useState<AdminAccountStatus>('active');

  const load = useCallback(
    async (cursor?: string) => {
      setLoading(true);
      try {
        const page = await listAdminUsers({
          status: (filters.status || undefined) as
            | AdminAccountStatus
            | undefined,
          role: (filters.role || undefined) as AdminUserRole | undefined,
          search: filters.search || undefined,
          cursor,
          limit: 20,
        });
        setItems((previous) =>
          cursor ? [...previous, ...page.items] : page.items,
        );
        setNextCursor(page.nextCursor);
        setError(null);
      } catch (cause) {
        setError(describeApiError(cause, 'Could not load users.'));
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function openUser(userId: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const detail = await getAdminUser(userId);
      setSelected(detail);
      setRoles(detail.roles);
      setStatus(
        detail.status === 'deleted' ? 'deactivated' : detail.status,
      );
    } catch (cause) {
      setError(describeApiError(cause, 'Could not load that user.'));
    } finally {
      setBusy(false);
    }
  }

  async function refreshUser(userId: string) {
    const detail = await getAdminUser(userId);
    setSelected(detail);
    setRoles(detail.roles);
    setItems((previous) =>
      previous.map((item) =>
        item.id === detail.id
          ? {
              ...item,
              roles: detail.roles,
              status: detail.status,
              phoneVerifiedAt: detail.phoneVerifiedAt,
              emailVerifiedAt: detail.emailVerifiedAt,
            }
          : item,
      ),
    );
  }

  async function saveRoles() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateUserRoles(selected.id, roles);
      setSelected(updated);
      setRoles(updated.roles);
      setItems((previous) =>
        previous.map((item) =>
          item.id === updated.id ? { ...item, roles: updated.roles } : item,
        ),
      );
      setNotice('Roles saved. The user was signed out of active sessions.');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not update roles.'));
    } finally {
      setBusy(false);
    }
  }

  async function saveStatus() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updateUserStatus(selected.id, status);
      await refreshUser(selected.id);
      setNotice('Account status updated.');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not update account status.'));
    } finally {
      setBusy(false);
    }
  }

  async function setVerification(phone?: boolean, email?: boolean) {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await updateUserVerification(selected.id, { phone, email });
      await refreshUser(selected.id);
      setNotice('Verification updated.');
    } catch (cause) {
      setError(describeApiError(cause, 'Could not update verification.'));
    } finally {
      setBusy(false);
    }
  }

  function toggleRole(role: AdminUserRole) {
    setRoles((previous) =>
      previous.includes(role)
        ? previous.filter((value) => value !== role)
        : [...previous, role],
    );
  }

  const isSelf = selected?.id === currentUser?.id;

  return (
    <div>
      <div className="mb-5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
          Users
        </p>
        <h1 className="mb-1 font-display text-3xl font-extrabold tracking-[-1.4px]">
          People &amp; roles
        </h1>
        <p className="m-0 text-[12px] text-[#857767]">
          Search accounts, review verification, adjust roles and suspend access.
        </p>
      </div>

      <form
        className="mb-4 flex flex-wrap items-end gap-2 rounded-2xl border border-[#efe5d7] bg-paper p-3"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...draft });
        }}
      >
        <label className="min-w-[180px] flex-1">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Search
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.search}
            onChange={(event) =>
              setDraft((value) => ({ ...value, search: event.target.value }))
            }
            placeholder="Phone, email or name"
          />
        </label>
        <label>
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Status
          </span>
          <select
            className="rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.status}
            onChange={(event) =>
              setDraft((value) => ({ ...value, status: event.target.value }))
            }
          >
            <option value="">Any</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Role
          </span>
          <select
            className="rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.role}
            onChange={(event) =>
              setDraft((value) => ({ ...value, role: event.target.value }))
            }
          >
            <option value="">Any</option>
            {ROLE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <button
          className="inline-flex min-h-10 items-center rounded-lg bg-amber px-4 text-[11px] font-bold text-[#322112]"
          type="submit"
        >
          Apply
        </button>
        <button
          className="inline-flex min-h-10 items-center rounded-lg border border-[#e8ddcd] px-3 text-[11px] font-semibold text-[#594a3a]"
          type="button"
          onClick={() => {
            const empty = { status: '', role: '', search: '' };
            setDraft(empty);
            setFilters(empty);
          }}
        >
          Reset
        </button>
      </form>

      <ErrorText>{error}</ErrorText>
      <SuccessText>{notice}</SuccessText>

      {selected ? (
        <div className="mb-5 rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_12px_30px_rgba(72,48,20,0.06)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4ecdf] px-4 py-3">
            <div>
              <p className="m-0 font-display text-lg font-bold tracking-[-0.6px]">
                {userName(selected)}
              </p>
              <p className="m-0 text-[11px] text-[#958777]">
                {selected.phone}
                {selected.email ? ` · ${selected.email}` : ''}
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
              <DetailRow label="User ID">
                <span className="font-mono text-[10px]">{selected.id}</span>
              </DetailRow>
              <DetailRow label="Phone">
                {selected.phone}{' '}
                <StatusPill
                  status={selected.phoneVerifiedAt ? 'active' : 'pending'}
                />
                <span className="ml-2 inline-flex gap-1">
                  <button
                    className="rounded border border-[#e8ddcd] px-2 py-0.5 text-[10px] font-semibold"
                    type="button"
                    disabled={busy}
                    onClick={() => void setVerification(true, undefined)}
                  >
                    Verify
                  </button>
                  <button
                    className="rounded border border-[#e8ddcd] px-2 py-0.5 text-[10px] font-semibold"
                    type="button"
                    disabled={busy || !selected.phoneVerifiedAt}
                    onClick={() => void setVerification(false, undefined)}
                  >
                    Clear
                  </button>
                </span>
              </DetailRow>
              <DetailRow label="Email">
                {selected.email || '—'}{' '}
                {selected.email ? (
                  <StatusPill
                    status={selected.emailVerifiedAt ? 'active' : 'pending'}
                  />
                ) : null}
                {selected.email ? (
                  <span className="ml-2 inline-flex gap-1">
                    <button
                      className="rounded border border-[#e8ddcd] px-2 py-0.5 text-[10px] font-semibold"
                      type="button"
                      disabled={busy}
                      onClick={() => void setVerification(undefined, true)}
                    >
                      Verify
                    </button>
                    <button
                      className="rounded border border-[#e8ddcd] px-2 py-0.5 text-[10px] font-semibold"
                      type="button"
                      disabled={busy || !selected.emailVerifiedAt}
                      onClick={() => void setVerification(undefined, false)}
                    >
                      Clear
                    </button>
                  </span>
                ) : null}
              </DetailRow>
              <DetailRow label="Joined">
                {formatDateTime(selected.createdAt)}
              </DetailRow>
              <DetailRow label="Last login">
                {formatDateTime(selected.lastLoginAt)}
              </DetailRow>
              <DetailRow label="Activity">
                {selected.counts.bookings} bookings ·{' '}
                {selected.counts.rideOffers} trips · {selected.counts.vehicles}{' '}
                vehicles
              </DetailRow>
            </div>

            <div className="border-t border-[#f4ecdf] md:border-l md:border-t-0">
              <div className="px-4 py-3">
                <p className="mb-2 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                  Roles
                </p>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map((role) => {
                    const locked = role === 'passenger';
                    return (
                      <label
                        key={role}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#ece3d7] bg-white px-2.5 py-1.5 text-[11px] font-semibold capitalize"
                      >
                        <input
                          type="checkbox"
                          checked={roles.includes(role) || locked}
                          disabled={
                            busy || locked || (isSelf && role === 'admin')
                          }
                          onChange={() => toggleRole(role)}
                        />
                        {role}
                      </label>
                    );
                  })}
                </div>
                {isSelf ? (
                  <p className="mb-0 mt-2 text-[10px] text-[#a53b2e]">
                    You cannot change your own roles.
                  </p>
                ) : null}
                <button
                  className="mt-3 inline-flex min-h-9 items-center rounded-lg bg-amber px-3 text-[11px] font-bold text-[#322112] disabled:opacity-60"
                  type="button"
                  disabled={busy || isSelf}
                  onClick={() => void saveRoles()}
                >
                  Save roles
                </button>
              </div>

              <div className="border-t border-[#f4ecdf] px-4 py-3">
                <p className="mb-2 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                  Account status
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as AdminAccountStatus)
                    }
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <button
                    className="inline-flex min-h-9 items-center rounded-lg border border-[#e8ddcd] px-3 text-[11px] font-bold text-[#594a3a] disabled:opacity-60"
                    type="button"
                    disabled={busy || isSelf}
                    onClick={() => void saveStatus()}
                  >
                    Apply status
                  </button>
                </div>
              </div>

              {selected.driverProfile ? (
                <div className="border-t border-[#f4ecdf] px-4 py-3 text-[11px] text-[#594a3a]">
                  <p className="mb-1 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
                    Driver
                  </p>
                  <p className="m-0">
                    Status: <StatusPill status={selected.driverProfile.status} />
                  </p>
                  <p className="m-0 mt-1">
                    Licence expiry:{' '}
                    {formatDateTime(selected.driverProfile.licenseExpiry)}
                  </p>
                  <p className="m-0 mt-1 text-[10px] text-[#958777]">
                    {selected.vehicles.length} vehicle
                    {selected.vehicles.length === 1 ? '' : 's'} on file
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <TableWrap>
        <table className={tableClass}>
          <thead>
            <tr>
              <th className={thClass}>Person</th>
              <th className={thClass}>Roles</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Driver</th>
              <th className={thClass}>Activity</th>
              <th className={thClass} />
            </tr>
          </thead>
          <tbody>
            {items.map((user) => (
              <tr key={user.id} className="hover:bg-[#fffaf2]">
                <td className={tdClass}>
                  <span className="block font-bold text-[#3b2a1c]">
                    {userName(user)}
                  </span>
                  <span className="block text-[10px] text-[#958777]">
                    {user.phone}
                    {user.email ? ` · ${user.email}` : ''}
                  </span>
                </td>
                <td className={tdClass}>
                  <span className="flex flex-wrap gap-1">
                    {user.roles.map((role) => (
                      <span
                        key={role}
                        className="rounded-full border border-[#e8e0d5] bg-[#f6f1e9] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.6px] text-[#877867]"
                      >
                        {role}
                      </span>
                    ))}
                  </span>
                </td>
                <td className={tdClass}>
                  <StatusPill status={user.status} />
                </td>
                <td className={tdClass}>
                  {user.driverStatus ? (
                    <StatusPill status={user.driverStatus} />
                  ) : (
                    <span className="text-[#b19b7c]">—</span>
                  )}
                </td>
                <td className={tdClass}>
                  <span className="block text-[10px] text-[#958777]">
                    {user.counts.bookings} bookings · {user.counts.rideOffers}{' '}
                    trips
                  </span>
                  <span className="block text-[10px] text-[#958777]">
                    {user.counts.vehicles} vehicles
                  </span>
                </td>
                <td className={tdClass}>
                  <button
                    className="rounded-lg border border-[#e8ddcd] px-3 py-1.5 text-[11px] font-semibold text-[#594a3a] hover:bg-[#f8f3eb]"
                    type="button"
                    disabled={busy}
                    onClick={() => void openUser(user.id)}
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
            {!items.length && !loading ? (
              <tr>
                <td className={tdClass} colSpan={6}>
                  <span className="text-[12px] text-[#958777]">
                    No users match these filters.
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
            : `${items.length} user${items.length === 1 ? '' : 's'} loaded`}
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
