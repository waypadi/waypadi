"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import {
  ErrorText,
  TableWrap,
  tableClass,
  tdClass,
  thClass,
} from "@/components/admin/admin-ui";
import { searchAudit } from "@/lib/api/admin";
import { describeApiError } from "@/lib/api/errors";
import type { AuditLog } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";

type Draft = {
  action: string;
  entityType: string;
  entityId: string;
  entityKey: string;
  actorId: string;
  from: string;
  to: string;
  limit: string;
};

const EMPTY: Draft = {
  action: "",
  entityType: "",
  entityId: "",
  entityKey: "",
  actorId: "",
  from: "",
  to: "",
  limit: "50",
};

function toIso(value: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function JsonBlock({ value }: { value: unknown }) {
  if (value === null || value === undefined) {
    return <span className="text-[#b19b7c]">—</span>;
  }
  return (
    <pre className="m-0 max-h-[220px] overflow-auto rounded-lg border border-[#f0e7da] bg-[#fbf7ef] p-2 text-[10px] leading-[1.5] text-[#4b3b2c]">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export default function AdminAuditPage() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [filters, setFilters] = useState<Draft>(EMPTY);
  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const page = await searchAudit({
        action: filters.action || undefined,
        entityType: filters.entityType || undefined,
        entityId: filters.entityId || undefined,
        entityKey: filters.entityKey || undefined,
        actorId: filters.actorId || undefined,
        from: toIso(filters.from),
        to: toIso(filters.to),
        limit: Number(filters.limit) || 50,
      });
      setItems(page.items);
      setError(null);
    } catch (cause) {
      setError(describeApiError(cause, "Could not load the audit log."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="mb-5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
          Audit log
        </p>
        <h1 className="mb-1 font-display text-3xl font-extrabold tracking-[-1.4px]">
          Every privileged action
        </h1>
        <p className="m-0 text-[12px] text-[#857767]">
          Immutable record of admin decisions, commission changes and account
          updates.
        </p>
      </div>

      <form
        className="mb-4 grid gap-2 rounded-2xl border border-[#efe5d7] bg-paper p-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...draft });
        }}
      >
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Action contains
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.action}
            onChange={(event) =>
              setDraft((value) => ({ ...value, action: event.target.value }))
            }
            placeholder="commission"
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Entity type
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.entityType}
            onChange={(event) =>
              setDraft((value) => ({
                ...value,
                entityType: event.target.value,
              }))
            }
            placeholder="platform_setting"
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Entity ID
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.entityId}
            onChange={(event) =>
              setDraft((value) => ({ ...value, entityId: event.target.value }))
            }
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Entity key
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.entityKey}
            onChange={(event) =>
              setDraft((value) => ({ ...value, entityKey: event.target.value }))
            }
            placeholder="commission"
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Actor ID
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.actorId}
            onChange={(event) =>
              setDraft((value) => ({ ...value, actorId: event.target.value }))
            }
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            From
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b] [color-scheme:light]"
            type="datetime-local"
            value={draft.from}
            onChange={(event) =>
              setDraft((value) => ({ ...value, from: event.target.value }))
            }
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            To
          </span>
          <input
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b] [color-scheme:light]"
            type="datetime-local"
            value={draft.to}
            onChange={(event) =>
              setDraft((value) => ({ ...value, to: event.target.value }))
            }
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[1.2px] text-[#958777]">
            Limit
          </span>
          <select
            className="w-full rounded-lg border border-[#ece3d7] bg-white px-3 py-2 text-[12px] font-semibold outline-none focus:border-[#e6a12b]"
            value={draft.limit}
            onChange={(event) =>
              setDraft((value) => ({ ...value, limit: event.target.value }))
            }
          >
            {["25", "50", "100"].map((option) => (
              <option key={option} value={option}>
                {option} entries
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button
            className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg bg-amber px-4 text-[11px] font-bold text-[#322112]"
            type="submit"
          >
            Search
          </button>
          <button
            className="inline-flex min-h-10 items-center rounded-lg border border-[#e8ddcd] px-3 text-[11px] font-semibold text-[#594a3a]"
            type="button"
            onClick={() => {
              setDraft(EMPTY);
              setFilters(EMPTY);
            }}
          >
            Reset
          </button>
        </div>
      </form>

      <ErrorText>{error}</ErrorText>

      <TableWrap>
        <table className={tableClass}>
          <thead>
            <tr>
              <th className={thClass}>When</th>
              <th className={thClass}>Action</th>
              <th className={thClass}>Entity</th>
              <th className={thClass}>Actor</th>
              <th className={thClass} />
            </tr>
          </thead>
          <tbody>
            {items.map((log) => {
              const open = expanded === log.id;
              return (
                <Fragment key={log.id}>
                  <tr className="hover:bg-[#fffaf2]">
                    <td className={tdClass}>
                      <span className="whitespace-nowrap text-[11px]">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <span className="font-semibold text-[#3b2a1c]">
                        {log.action}
                      </span>
                    </td>
                    <td className={tdClass}>
                      <span className="block text-[11px] font-semibold">
                        {log.entityType}
                      </span>
                      {(log.entityId ?? log.entityKey) ? (
                        <span className="block font-mono text-[10px] text-[#958777]">
                          {log.entityId ?? log.entityKey}
                        </span>
                      ) : null}
                    </td>
                    <td className={tdClass}>
                      {log.actorId ? (
                        <span className="font-mono text-[10px] text-[#4b3b2c]">
                          {log.actorId}
                        </span>
                      ) : (
                        <span className="text-[#b19b7c]">system</span>
                      )}
                      {log.actorRole ? (
                        <span className="block text-[10px] text-[#958777]">
                          {log.actorRole}
                        </span>
                      ) : null}
                    </td>
                    <td className={tdClass}>
                      <button
                        className="rounded-lg border border-[#e8ddcd] px-2.5 py-1 text-[10px] font-semibold text-[#594a3a] hover:bg-[#f8f3eb]"
                        type="button"
                        onClick={() => setExpanded(open ? null : log.id)}
                      >
                        {open ? "Hide" : "Details"}
                      </button>
                    </td>
                  </tr>
                  {open ? (
                    <tr>
                      <td className={tdClass} colSpan={5}>
                        <div className="grid gap-3 py-1 md:grid-cols-2">
                          <div>
                            <p className="mb-1 text-[9px] font-bold uppercase tracking-[1px] text-[#958777]">
                              Before
                            </p>
                            <JsonBlock value={log.before} />
                          </div>
                          <div>
                            <p className="mb-1 text-[9px] font-bold uppercase tracking-[1px] text-[#958777]">
                              After
                            </p>
                            <JsonBlock value={log.after} />
                          </div>
                        </div>
                        <p className="mb-1 mt-2 text-[10px] text-[#958777]">
                          {log.requestId
                            ? `Request ${log.requestId}`
                            : "No request ID"}
                          {log.ip ? ` · ${log.ip}` : ""}
                        </p>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
            {!items.length && !loading ? (
              <tr>
                <td className={tdClass} colSpan={5}>
                  <span className="text-[12px] text-[#958777]">
                    No audit entries match these filters.
                  </span>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </TableWrap>

      <p className="mt-3 text-[11px] text-[#958777]">
        {loading
          ? "Loading…"
          : `${items.length} entr${items.length === 1 ? "y" : "ies"} shown`}
      </p>
    </div>
  );
}
