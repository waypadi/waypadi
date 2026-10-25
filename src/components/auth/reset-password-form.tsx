'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PageShell, cardClass } from '@/components/ui/surface';
import { resetPassword, verifyOtp } from '@/lib/api/auth';
import { resetPasswordSchema } from '@/lib/api/schemas/auth';

export function ResetPasswordForm() {
  const [challengeId, setChallengeId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setChallengeId(new URLSearchParams(window.location.search).get('challengeId') || '');
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!challengeId) {
      setError('This reset link is missing its verification challenge. Request a new code.');
      return;
    }

    const formData = new FormData(event.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      token: challengeId,
      password: String(formData.get('password') || ''),
      confirmPassword: String(formData.get('confirmPassword') || ''),
    });
    const code = String(formData.get('code') || '').trim();

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your password details');
      return;
    }

    if (!code) {
      setError('Enter the verification code from your email.');
      return;
    }

    setLoading(true);
    try {
      const verification = await verifyOtp({ challengeId, code });
      if (!verification?.verificationToken) {
        throw new Error('The verification response did not include a password reset token.');
      }
      await resetPassword({
        verificationToken: verification.verificationToken,
        newPassword: parsed.data.password,
      });
      setSuccess(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not reset your password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <div className={`${cardClass} mx-auto max-w-[440px] p-6 max-[760px]:p-5`}>
        <div className="mb-6 text-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">New password</p>
          <h1 className="mb-2 font-display text-[26px] font-extrabold tracking-[-1.2px]">Set a new password</h1>
          <p className="m-0 text-[12px] text-[#918373]">Enter the verification code and choose a new password.</p>
        </div>

        {!challengeId && (
          <p className="mb-4 text-center text-[12px] text-[#918373]" role="status">
            No reset challenge was provided.{' '}
            <Link className="font-bold text-[#8a7358]" href="/forgot-password">
              Request a new code
            </Link>
            .
          </p>
        )}

        {success ? (
          <div className="grid gap-4 text-center">
            <p className="m-0 text-[12px] font-semibold text-green-700" role="status">Your password has been reset. You can now log in.</p>
            <Link className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112]" href="/login">
              Go to log in
            </Link>
          </div>
        ) : (
          <form className="grid gap-3" noValidate onSubmit={handleSubmit}>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="code">
                Verification code
              </label>
              <input
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                className="block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="password">
                New password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                className="block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]"
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="confirmPassword">
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                className="block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]"
              />
            </div>

            {error && <p className="m-0 text-[11px] font-semibold text-red-600" role="alert">{error}</p>}

            <button
              className="mt-1 inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
              type="submit"
              disabled={loading || !challengeId}
            >
              {loading ? 'Resetting password…' : 'Reset password'}
            </button>
          </form>
        )}

        <p className="mb-0 mt-5 text-center text-[11px] text-[#918373]">
          Back to{' '}
          <Link className="font-bold text-[#8a7358]" href="/login">
            Log in
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
