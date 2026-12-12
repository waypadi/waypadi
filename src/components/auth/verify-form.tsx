'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { AuthAlert, AuthSubmit } from '@/components/auth/auth-ui';
import { OtpInput } from '@/components/auth/otp-input';
import { useAuth } from '@/components/auth/auth-provider';
import {
  isRegistrationPending,
  resendRegistration,
  resendRegistrationEmail,
  verifyRegistration,
  verifyRegistrationEmail,
} from '@/lib/api/auth';
import { otpCodeSchema } from '@/lib/api/schemas/auth';
import { ApiError } from '@/lib/api/errors';
import { homePathForUser } from '@/lib/redirect';

const RESEND_SECONDS = 45;

export function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useAuth();
  const phone = searchParams.get('phone') || '';
  const email = searchParams.get('email') || '';
  const channel = searchParams.get('channel') === 'email' ? 'email' : 'phone';
  const destination = channel === 'email' ? email : phone;

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setErrorCode(undefined);

    const parsed = otpCodeSchema.safeParse(code);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter the 6-digit code');
      return;
    }

    setPending(true);
    try {
      const response =
        channel === 'email'
          ? await verifyRegistrationEmail({ email, code: parsed.data })
          : await verifyRegistration({ phone, code: parsed.data });

      if (isRegistrationPending(response)) {
        const params = new URLSearchParams({
          channel: response.channel,
          phone: response.phone,
        });
        if (response.email) params.set('email', response.email);
        setNotice(response.message);
        setCode('');
        setCooldown(RESEND_SECONDS);
        setPending(false);
        router.replace(`/verify?${params.toString()}`);
        return;
      }

      setUser(response.user);
      router.replace(homePathForUser(response.user));
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Verification failed',
      );
      setErrorCode(submitError instanceof ApiError ? submitError.code : undefined);
      setPending(false);
    }
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      if (channel === 'email') {
        await resendRegistrationEmail(email);
        setNotice('A new 6-digit code is on its way to your email.');
      } else {
        await resendRegistration(phone);
        setNotice('A new 6-digit code is on its way.');
      }
      setCooldown(RESEND_SECONDS);
      setCode('');
    } catch (resendError) {
      setError(
        resendError instanceof Error ? resendError.message : 'Could not resend the code',
      );
    } finally {
      setResending(false);
    }
  }

  if (!destination) {
    return (
      <AuthShell
        eyebrow="Verify account"
        title="Verification link is incomplete"
        description="We need the contact you registered with before we can check your code."
      >
        <div className="grid gap-4">
          <AuthAlert tone="info">
            Start again and we&apos;ll send a fresh verification code.
          </AuthAlert>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112]"
            href="/register"
          >
            Back to sign up
          </Link>
        </div>
      </AuthShell>
    );
  }

  const isEmail = channel === 'email';

  return (
    <AuthShell
      eyebrow="Verify account"
      title="Enter your verification code"
      description={
        isEmail
          ? 'We sent a 6-digit code to your email. Enter it below to finish creating your account.'
          : 'We sent a 6-digit code to your phone. Enter it below to finish creating your account.'
      }
      footer={
        <p className="m-0 text-center text-[11px] text-[#918373]">
          Wrong {isEmail ? 'email' : 'number'}?{' '}
          <Link className="font-bold text-[#8a7358] hover:text-orange" href="/register">
            Start over
          </Link>
        </p>
      }
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#f0e6d8] bg-[#fdf8ef] px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="m-0 text-[9px] font-bold uppercase tracking-[1.2px] text-[#a0907c]">
              Code sent to
            </p>
            <p className="m-0 truncate text-[12px] font-bold text-[#46331f]">
              {destination}
            </p>
          </div>
          <Link
            className="flex-none text-[10px] font-bold text-[#8a7358] hover:text-orange"
            href="/register"
          >
            Change
          </Link>
        </div>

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
            autoFocus
            invalid={Boolean(error)}
            disabled={pending}
          />
        </div>

        {error ? (
          <AuthAlert>
            {error}
            {errorCode === 'ALREADY_VERIFIED' ? (
              <>
                {' '}
                <Link className="underline" href="/login">
                  Log in
                </Link>
              </>
            ) : null}
            {errorCode === 'PHONE_VERIFICATION_REQUIRED' ? (
              <>
                {' '}
                <Link
                  className="underline"
                  href={`/verify?${new URLSearchParams({
                    channel: 'phone',
                    phone,
                  }).toString()}`}
                >
                  Verify your phone first
                </Link>
              </>
            ) : null}
          </AuthAlert>
        ) : null}

        {notice ? <AuthAlert tone="success">{notice}</AuthAlert> : null}

        {process.env.NODE_ENV !== 'production' ? (
          <p className="m-0 text-[10px] leading-[1.6] text-[#9a8b79]">
            Local development: with <code className="font-mono">OTP_DEV_MODE=true</code>,
            the 6-digit code is printed in the API server log.
          </p>
        ) : null}

        <AuthSubmit pending={pending} pendingLabel="Verifying…" disabled={code.length !== 6}>
          Verify and continue
        </AuthSubmit>

        <button
          className="justify-self-center border-0 bg-transparent p-0 text-[11px] font-bold text-[#8a7358] transition-colors hover:text-orange disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
        >
          {resending
            ? 'Sending a new code…'
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : 'Resend code'}
        </button>
      </form>
    </AuthShell>
  );
}
