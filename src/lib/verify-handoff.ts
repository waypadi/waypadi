import { ApiError } from '@/lib/api/errors';
import type { RegistrationPending } from '@/lib/api/auth';

export type VerifyChannel = 'phone' | 'email';

/**
 * Everything the verify screen needs to finish registration. The identifiers
 * stay in client-side session state — they are only used for the verify and
 * resend API calls — so the raw phone/email never lands in a URL or in the
 * page copy (which renders a masked destination instead).
 */
export type VerifyHandoff = {
  channel: VerifyChannel;
  phone: string;
  email?: string;
  message?: string;
  resendCooldownSeconds?: number;
  devCode?: string;
};

const HANDOFF_KEY = 'waypadi:verify-handoff';

/** Mirrors the backend cooldown default (`otpResendCooldownSeconds`). */
export const DEFAULT_RESEND_SECONDS = 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveInt(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.ceil(value)
    : undefined;
}

/**
 * The backend publishes the machine-readable routing hint (`next`) alongside
 * the pending payload; prefer it and fall back to the payload channel.
 */
export function channelFromNext(
  next: string | undefined,
  channel: VerifyChannel | undefined,
): VerifyChannel {
  if (next === 'verify-email') return 'email';
  if (next === 'verify-phone') return 'phone';
  return channel === 'email' ? 'email' : 'phone';
}

export function handoffFromPending(
  pending: RegistrationPending,
): VerifyHandoff {
  return {
    channel: channelFromNext(pending.next, pending.channel),
    phone: pending.phone,
    ...(pending.email ? { email: pending.email } : {}),
    message: pending.message,
    ...(pending.resendCooldownSeconds
      ? { resendCooldownSeconds: pending.resendCooldownSeconds }
      : {}),
    ...(pending.devCode ? { devCode: pending.devCode } : {}),
  };
}

export function saveVerifyHandoff(handoff: VerifyHandoff): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(handoff));
  } catch {
    // sessionStorage can be unavailable in private mode; the verify screen
    // falls back to its "incomplete link" state.
  }
}

export function readVerifyHandoff(): VerifyHandoff | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(HANDOFF_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const phone = typeof parsed.phone === 'string' ? parsed.phone : '';
    if (!phone) return null;
    return {
      channel: parsed.channel === 'email' ? 'email' : 'phone',
      phone,
      ...(typeof parsed.email === 'string' && parsed.email
        ? { email: parsed.email }
        : {}),
      ...(typeof parsed.message === 'string' ? { message: parsed.message } : {}),
      ...(positiveInt(parsed.resendCooldownSeconds)
        ? { resendCooldownSeconds: positiveInt(parsed.resendCooldownSeconds) }
        : {}),
      ...(typeof parsed.devCode === 'string' && parsed.devCode
        ? { devCode: parsed.devCode }
        : {}),
    };
  } catch {
    return null;
  }
}

export function clearVerifyHandoff(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(HANDOFF_KEY);
  } catch {
    // Ignore unavailable session storage.
  }
}

/** Display-only rendering: never show the full phone number or email. */
export function maskDestination(channel: VerifyChannel, value: string): string {
  if (!value) return '';
  if (channel === 'email') {
    const [local, domain] = value.split('@');
    if (!local || !domain) return '•••';
    return `${local.slice(0, 1)}•••@${domain}`;
  }
  const digits = value.replace(/\D/g, '');
  return digits.length >= 4 ? `•••${digits.slice(-4)}` : '•••';
}

/**
 * The API reports throttled OTP sends as `429 OTP_RATE_LIMITED` with a
 * `details.retryAfterSeconds` hint (nested under the problem-details body),
 * which callers turn into a live countdown instead of a raw error message.
 */
export function retryAfterSeconds(error: unknown): number | undefined {
  if (!(error instanceof ApiError) || !isRecord(error.details)) return undefined;

  const nested = isRecord(error.details.details) ? error.details.details : null;
  return (
    positiveInt(nested?.retryAfterSeconds) ??
    positiveInt(error.details.retryAfterSeconds)
  );
}
