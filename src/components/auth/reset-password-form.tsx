'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { AuthAlert, AuthSubmit, DevCodeHint } from '@/components/auth/auth-ui';
import { OtpInput } from '@/components/auth/otp-input';
import { PasswordInput } from '@/components/ui/password-input';
import { resetPassword, verifyOtp } from '@/lib/api/auth';
import { resetPasswordSchema } from '@/lib/api/schemas/auth';

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const challengeId = searchParams.get('challengeId') || '';
  const destination = searchParams.get('destination') || '';
  const channel = searchParams.get('channel') || '';

  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!challengeId) return;

    try {
      const stored = sessionStorage.getItem(`waypadi:otp:${challengeId}`) || undefined;
      if (stored) {
        setDevCode(stored);
        setCode(stored);
      }
    } catch {
      // sessionStorage can be unavailable in private mode; ignore.
    }
  }, [challengeId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!challengeId) {
      setError('This reset link is missing its verification challenge. Request a new code.');
      return;
    }

    const formData = new FormData(event.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      code,
      newPassword: String(formData.get('newPassword') || ''),
      confirmPassword: String(formData.get('confirmPassword') || ''),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your password details');
      return;
    }

    setPending(true);
    try {
      const verification = await verifyOtp({
        challengeId,
        code: parsed.data.code,
      });

      await resetPassword({
        verificationToken: verification.verificationToken,
        newPassword: parsed.data.newPassword,
      });

      try {
        sessionStorage.removeItem(`waypadi:otp:${challengeId}`);
      } catch {
        // ignore
      }

      setSuccess(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not reset your password',
      );
      setPending(false);
    }
  }

  if (!challengeId) {
    return (
      <AuthShell
        eyebrow="New password"
        title="Reset link is incomplete"
        description="This page needs the verification challenge that is created when you request a reset code."
      >
        <div className="grid gap-4">
          <AuthAlert tone="info">
            Request a fresh code and we&apos;ll take you back here.
          </AuthAlert>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112]"
            href="/forgot-password"
          >
            Request a new code
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell
        eyebrow="Password updated"
        title="You're all set"
        description="Your password has been changed and every other session has been signed out."
      >
        <div className="grid gap-4">
          <AuthAlert tone="success">
            Your new password is active. Log in to continue to WayPadi.
          </AuthAlert>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)]"
            href="/login"
          >
            Go to log in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="New password"
      title="Set a new password"
      description={
        destination
          ? `Enter the code sent to ${destination} and choose a new password.`
          : 'Enter the verification code from your message and choose a new password.'
      }
      footer={
        <p className="m-0 text-center text-[11px] text-[#918373]">
          Need another code?{' '}
          <Link className="font-bold text-[#8a7358] hover:text-orange" href="/forgot-password">
            Start again
          </Link>
        </p>
      }
    >
      <form className="grid gap-3.5" noValidate onSubmit={handleSubmit}>
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]">
            Verification code
          </p>
          <OtpInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
            autoFocus={!devCode}
            invalid={Boolean(error)}
            disabled={pending}
          />
        </div>

        {devCode ? <DevCodeHint code={devCode} /> : null}

        <div>
          <label
            className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
            htmlFor="newPassword"
          >
            New password
          </label>
          <PasswordInput
            id="newPassword"
            name="newPassword"
            autoComplete="new-password"
            required
            placeholder="At least 8 characters"
          />
          <p className="m-0 mt-1 text-[10px] leading-[1.5] text-[#9a8b79]">
            Use at least 8 characters with a letter and a number.
          </p>
        </div>

        <div>
          <label
            className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
            htmlFor="confirmPassword"
          >
            Confirm new password
          </label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            required
            placeholder="Re-enter your new password"
          />
        </div>

        {channel ? (
          <p className="m-0 text-[10px] leading-[1.6] text-[#9a8b79]">
            Resetting your password signs you out of every device.
          </p>
        ) : null}

        {error ? <AuthAlert>{error}</AuthAlert> : null}

        <AuthSubmit pending={pending} pendingLabel="Resetting password…" disabled={code.length !== 6}>
          Reset password
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}
