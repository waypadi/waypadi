'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell, cardClass } from '@/components/ui/surface';
import { forgotPassword } from '@/lib/api/auth';
import { forgotPasswordSchema } from '@/lib/api/schemas/auth';

export function ForgotPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = forgotPasswordSchema.safeParse({
      email: String(formData.get('email') || '').trim().toLowerCase(),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const { challengeId } = await forgotPassword(parsed.data);
      router.push(`/reset-password?challengeId=${encodeURIComponent(challengeId)}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not start password reset');
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <div className={`${cardClass} mx-auto max-w-[440px] p-6 max-[760px]:p-5`}>
        <div className="mb-6 text-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">Reset password</p>
          <h1 className="mb-2 font-display text-[26px] font-extrabold tracking-[-1.2px]">Forgot your password?</h1>
          <p className="m-0 text-[12px] text-[#918373]">We&apos;ll send a verification code if your email is registered.</p>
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

          {error && <p className="m-0 text-[11px] font-semibold text-red-600" role="alert">{error}</p>}

          <button
            className="mt-1 inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Sending code…' : 'Send verification code'}
          </button>
        </form>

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
