'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { AuthAlert, AuthSubmit, authInputClass } from '@/components/auth/auth-ui';
import { requestPasswordReset } from '@/lib/api/auth';
import { requestCodeSchema } from '@/lib/api/schemas/auth';

export function ForgotPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = requestCodeSchema.safeParse({
      identifier: String(formData.get('identifier') || ''),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter your email or phone number');
      return;
    }

    setPending(true);
    try {
      const challenge = await requestPasswordReset(parsed.data.identifier);

      if (challenge.devCode) {
        try {
          sessionStorage.setItem(`waypadi:otp:${challenge.challengeId}`, challenge.devCode);
        } catch {
          // sessionStorage can be unavailable in private mode; ignore.
        }
      }

      const params = new URLSearchParams({
        challengeId: challenge.challengeId,
        destination: challenge.destination,
        channel: challenge.channel,
      });
      router.push(`/reset-password?${params.toString()}`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not start password reset',
      );
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Reset password"
      title="Forgot your password?"
      description="Enter the email or phone number on your account and we'll send a 6-digit code to reset it."
      footer={
        <p className="m-0 text-center text-[11px] text-[#918373]">
          Remembered it?{' '}
          <Link className="font-bold text-[#8a7358] hover:text-orange" href="/login">
            Back to log in
          </Link>
        </p>
      }
    >
      <form className="grid gap-3.5" noValidate onSubmit={handleSubmit}>
        <div>
          <label
            className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
            htmlFor="identifier"
          >
            Email or phone number
          </label>
          <input
            id="identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            autoFocus
            required
            className={authInputClass}
            placeholder="you@example.com or 0801 234 5678"
          />
        </div>

        {error ? <AuthAlert>{error}</AuthAlert> : null}

        <AuthSubmit pending={pending} pendingLabel="Sending code…">
          Send reset code
        </AuthSubmit>

        <p className="m-0 text-[10px] leading-[1.6] text-[#9a8b79]">
          For your security we send the same confirmation whether or not an account
          exists. Codes expire after 5 minutes.
        </p>
      </form>
    </AuthShell>
  );
}
