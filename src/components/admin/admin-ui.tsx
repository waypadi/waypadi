import type { ReactNode } from 'react';
import { Pill } from '@/components/ui/pill';

type Tone = 'amber' | 'green' | 'muted' | 'red';

const statusTones: Record<string, Tone> = {
  active: 'green',
  approved: 'green',
  succeeded: 'green',
  paid: 'green',
  processing: 'amber',
  pending: 'amber',
  not_started: 'muted',
  partially_refunded: 'amber',
  rejected: 'red',
  suspended: 'red',
  failed: 'red',
  deactivated: 'red',
  deleted: 'red',
  refunded: 'muted',
};

export function statusTone(status: string): Tone {
  return statusTones[status.toLowerCase()] ?? 'muted';
}

export function StatusPill({
  status,
  children,
}: {
  status: string;
  children?: ReactNode;
}) {
  return (
    <Pill tone={statusTone(status)}>
      {children ?? status.replace(/_/g, ' ')}
    </Pill>
  );
}

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#efe5d7] bg-paper p-4 shadow-[0_8px_24px_rgba(72,48,20,0.05)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(72,48,20,0.1)] animate-fade-in">
      <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#958777]">
        {label}
      </p>
      <p className="mb-0 mt-2 font-display text-2xl font-extrabold tracking-[-1px] text-[#3b2a1c] animate-scale-in">
        {value}
      </p>
      {hint ? (
        <p className="mb-0 mt-1 text-[10px] text-[#9a8b79]">{hint}</p>
      ) : null}
    </div>
  );
}

export const tableClass =
  'w-full min-w-[640px] border-collapse text-left text-[12px]';
export const thClass =
  'border-b border-[#eee4d5] px-3 py-2 text-[9px] font-bold uppercase tracking-[1px] text-[#958777]';
export const tdClass =
  'border-b border-[#f4ecdf] px-3 py-2.5 align-top text-[#4b3b2c]';

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#efe5d7] bg-paper shadow-[0_10px_30px_rgba(72,48,20,0.05)]">
      {children}
    </div>
  );
}

export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-3 border-b border-[#f4ecdf] px-4 py-2.5 text-[12px] last:border-b-0 max-[560px]:grid-cols-1 max-[560px]:gap-1">
      <span className="font-semibold text-[#958777]">{label}</span>
      <span className="min-w-0 break-words text-[#4b3b2c]">{children}</span>
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mb-3 rounded-xl border border-[#efd3c9] bg-[#fff1ec] px-3 py-2 text-[11px] font-semibold text-[#a53b2e]">
      {children}
    </p>
  );
}

export function SuccessText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="mb-3 rounded-xl border border-[#cfe3d7] bg-[#eef7f1] px-3 py-2 text-[11px] font-semibold text-[#1f5b3e]">
      {children}
    </p>
  );
}
