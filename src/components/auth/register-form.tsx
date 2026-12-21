'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { AuthAlert, AuthSubmit, authInputClass } from '@/components/auth/auth-ui';
import { useAuth } from '@/components/auth/auth-provider';
import { PasswordInput } from '@/components/ui/password-input';
import {
  getRegistrationPolicy,
  isRegistrationPending,
  register,
} from '@/lib/api/auth';
import { registerSchema } from '@/lib/api/schemas/auth';
import { ApiError } from '@/lib/api/errors';
import { homePathForUser } from '@/lib/redirect';
import type { RegistrationPolicy } from '@/lib/api/types';
import {
  channelFromNext,
  handoffFromPending,
  saveVerifyHandoff,
} from '@/lib/verify-handoff';

export function RegisterForm() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [policy, setPolicy] = useState<RegistrationPolicy | null>(null);

  useEffect(() => {
    let active = true;
    getRegistrationPolicy()
      .then((next) => {
        if (active) setPolicy(next);
      })
      .catch(() => {
        // The form still works with the safe default (verification optional).
      });
    return () => {
      active = false;
    };
  }, []);

  const emailRequired = policy?.requireEmailVerification ?? false;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrorCode(undefined);

    const formData = new FormData(event.currentTarget);
    const parsed = registerSchema.safeParse({
      firstName: String(formData.get('firstName') || ''),
      lastName: String(formData.get('lastName') || ''),
      phone: String(formData.get('phone') || ''),
      email: String(formData.get('email') || ''),
      password: String(formData.get('password') || ''),
      confirmPassword: String(formData.get('confirmPassword') || ''),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your registration details');
      return;
    }

    if (emailRequired && !parsed.data.email) {
      setError('An email address is required to create an account.');
      return;
    }

    setPending(true);
    try {
      const created = await register(parsed.data);

      if (isRegistrationPending(created)) {
        // Identifiers travel in session state; the URL carries only the
        // channel so the raw phone/email never reaches browser history.
        saveVerifyHandoff(handoffFromPending(created));
        router.push(
          `/verify?channel=${channelFromNext(created.next, created.channel)}`,
        );
        return;
      }

      setUser(created.user);
      router.replace(homePathForUser(created.user));
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Could not create your account',
      );
      setErrorCode(submitError instanceof ApiError ? submitError.code : undefined);
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your account"
      description="Find rides heading your way, offer empty seats, or post a request for your route."
      footer={
        <p className="m-0 text-center text-[11px] text-[#918373]">
          Already have an account?{' '}
          <Link className="font-bold text-[#8a7358] hover:text-orange" href="/login">
            Log in
          </Link>
        </p>
      }
    >
      <form className="grid gap-3.5" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-3 min-[480px]:grid-cols-2">
          <div>
            <label
              className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
              htmlFor="firstName"
            >
              First name
            </label>
            <input
              id="firstName"
              name="firstName"
              autoComplete="given-name"
              autoFocus
              required
              className={authInputClass}
              placeholder="Ada"
            />
          </div>
          <div>
            <label
              className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
              htmlFor="lastName"
            >
              Last name
            </label>
            <input
              id="lastName"
              name="lastName"
              autoComplete="family-name"
              required
              className={authInputClass}
              placeholder="Okafor"
            />
          </div>
        </div>

        <div>
          <label
            className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
            htmlFor="phone"
          >
            Phone number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            className={authInputClass}
            placeholder="0801 234 5678"
          />
          <p className="m-0 mt-1 text-[10px] leading-[1.5] text-[#9a8b79]">
            {policy?.requirePhoneVerification
              ? 'We\u2019ll text a 6-digit code to verify this number.'
              : 'You can sign in immediately; phone verification is currently optional.'}
          </p>
        </div>

        <div>
          <label
            className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
            htmlFor="email"
          >
            Email{' '}
            <span className="font-medium normal-case tracking-normal text-[#a3988a]">
              {emailRequired ? '(required)' : '(optional)'}
            </span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required={emailRequired}
            className={authInputClass}
            placeholder="you@example.com"
          />
          {emailRequired ? (
            <p className="m-0 mt-1 text-[10px] leading-[1.5] text-[#9a8b79]">
              We&apos;ll email a 6-digit code to verify this address.
            </p>
          ) : null}
        </div>

        <div>
          <label
            className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
            htmlFor="password"
          >
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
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
            Confirm password
          </label>
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            autoComplete="new-password"
            required
            placeholder="Re-enter your password"
          />
        </div>

        {error ? (
          <AuthAlert>
            {error}
            {errorCode === 'ACCOUNT_EXISTS' || errorCode === 'EMAIL_IN_USE' ? (
              <>
                {' '}
                <Link className="underline" href="/login">
                  Log in instead
                </Link>
              </>
            ) : null}
          </AuthAlert>
        ) : null}

        <AuthSubmit pending={pending} pendingLabel="Creating account…">
          Create account
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}
