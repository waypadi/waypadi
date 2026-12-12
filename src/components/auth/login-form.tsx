'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import {
  AuthAlert,
  AuthSubmit,
  authInputClass,
} from '@/components/auth/auth-ui';
import { useAuth } from '@/components/auth/auth-provider';
import { PasswordInput } from '@/components/ui/password-input';
import { hasSessionHint, isRegistrationPending, login } from '@/lib/api/auth';
import { loginSchema } from '@/lib/api/schemas/auth';
import { postAuthPath } from '@/lib/redirect';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, setUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const nextParam = searchParams.get('next');
  const next = postAuthPath(user, nextParam);
  const notice = searchParams.get('notice');

  useEffect(() => {
    // The cookie check avoids bouncing straight back after a logout or a
    // password change: those clear the cookies before this page mounts, while
    // the cached auth context may still briefly hold the old user.
    if (!loading && user && hasSessionHint()) router.replace(next);
  }, [loading, user, next, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      identifier: String(formData.get('identifier') || ''),
      password: String(formData.get('password') || ''),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your login details');
      return;
    }

    setPending(true);
    try {
      const response = await login(parsed.data);

      // Registration was started but a required verification step was never
      // completed. Continue the flow at the verification step instead of
      // showing an error here.
      if (isRegistrationPending(response)) {
        const params = new URLSearchParams({
          channel: response.channel,
          phone: response.phone,
        });
        if (response.email) params.set('email', response.email);
        router.push(`/verify?${params.toString()}`);
        return;
      }

      setUser(response.user);
      router.replace(postAuthPath(response.user, nextParam));
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Login failed',
      );
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in to WayPadi"
      description="Pick up where you left off — manage your rides, requests and bookings."
      footer={
        <p className="m-0 text-center text-[11px] text-[#918373]">
          New to WayPadi?{' '}
          <Link
            className="font-bold text-[#8a7358] hover:text-orange"
            href="/register"
          >
            Create an account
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

        <div>
          <div className="mb-1 flex items-center justify-between gap-3">
            <label
              className="block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]"
              htmlFor="password"
            >
              Password
            </label>
            <Link
              className="text-[10px] font-bold text-[#8a7358] hover:text-orange"
              href="/forgot-password"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            placeholder="Enter your password"
          />
        </div>

        {notice === 'password-changed' && !error ? (
          <AuthAlert tone="success">
            Your password was changed. Log in again with your new password.
          </AuthAlert>
        ) : null}

        {error ? <AuthAlert>{error}</AuthAlert> : null}

        <AuthSubmit pending={pending} pendingLabel="Logging in…">
          Log in
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}
