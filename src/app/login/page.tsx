'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell, cardClass } from '@/components/ui/surface';
import { login } from '@/lib/api/auth';
import { loginSchema } from '@/lib/api/schemas/auth';

export default function Page() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const parsed = loginSchema.safeParse({ email: email.trim().toLowerCase(), password });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your login details');
      setLoading(false);
      return;
    }

    try {
      await login({ ...parsed.data, clientType: 'web' });
      router.replace('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <div className={`${cardClass} mx-auto max-w-[440px] p-6 max-[760px]:p-5`}>
        <div className="mb-6 text-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">Welcome back</p>
          <h1 className="mb-2 font-display text-[26px] font-extrabold tracking-[-1.2px]">Log in to WayPadi</h1>
          <p className="m-0 text-[12px] text-[#918373]">Manage your rides, requests, and bookings.</p>
        </div>

        <form className="grid gap-3" noValidate onSubmit={handleSubmit}>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-[#a3988a] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="password">
                Password
              </label>
              <Link className="text-[10px] font-bold text-[#8a7358]" href="/forgot-password">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 pr-10 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-[#a3988a] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={(e) => {
                  const input = e.currentTarget.previousElementSibling as HTMLInputElement | null;
                  if (input) input.type = input.type === 'password' ? 'text' : 'password';
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#958777] transition-colors hover:bg-[#f7efe6] hover:text-[#6b5843]"
                aria-label="Show or hide password"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          {error && (
            <p className="m-0 text-[11px] font-semibold text-red-600">{error}</p>
          )}

          <button
            className="mt-1 inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mb-0 mt-5 text-center text-[11px] text-[#918373]">
          Don&apos;t have an account?{' '}
          <Link className="font-bold text-[#8a7358]" href="/register">
            Sign up
          </Link>
        </p>
      </div>
    </PageShell>
  );
}
