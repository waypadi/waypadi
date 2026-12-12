import type { ReactNode } from 'react';

export const authInputClass =
  'block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-[#a3988a] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]';

export function AuthAlert({
  children,
  tone = 'error',
}: {
  children: ReactNode;
  tone?: 'error' | 'success' | 'info';
}) {
  const toneClass =
    tone === 'success'
      ? 'border-[#cfe3d7] bg-[#eef7f1] text-[#1f5b3e]'
      : tone === 'info'
        ? 'border-[#efdcbf] bg-[#fff7e9] text-[#8a5a1c]'
        : 'border-[#efd3c9] bg-[#fff4ef] text-[#a53b2e]';

  return (
    <p
      className={`m-0 rounded-xl border px-3 py-2 text-[11px] font-semibold leading-[1.6] ${toneClass}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </p>
  );
}

export function AuthSubmit({
  children,
  pending,
  pendingLabel = 'Working…',
  disabled = false,
  className = '',
}: {
  children: ReactNode;
  pending: boolean;
  pendingLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      className={`mt-1 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border-0 bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60 ${className}`.trim()}
      type="submit"
      disabled={pending || disabled}
      aria-disabled={pending || disabled}
    >
      {pending ? (
        <>
          <span
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#322112]/30 border-t-[#322112]"
            aria-hidden="true"
          />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function DevCodeHint({ code }: { code?: string }) {
  if (!code) return null;

  return (
    <p className="m-0 rounded-xl border border-dashed border-[#e7d3ae] bg-[#fff9ee] px-3 py-2 text-[11px] leading-[1.6] text-[#8a5a1c]">
      <span className="font-bold">Development code:</span>{' '}
      <span className="font-mono text-[12px] font-bold tracking-[0.18em]">{code}</span>
      <span className="block text-[10px] text-[#a3814f]">
        OTP_DEV_MODE is on. This code is also printed in the API server log.
      </span>
    </p>
  );
}
