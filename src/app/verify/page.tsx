'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { PageShell, cardClass } from '@/components/ui/surface';
import { register, verifyOtp } from '@/lib/api/auth';

function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const challengeId = searchParams.get('challengeId') || '';
  const phone = searchParams.get('phone') || '';
  const password = searchParams.get('password') || '';
  const firstName = searchParams.get('firstName') || '';
  const lastName = searchParams.get('lastName') || '';
  const email = searchParams.get('email') || '';

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!challengeId) {
      setError('Missing verification challenge. Please register again.');
      return;
    }

    if (!code || code.length !== 6) {
      setError('Enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      const verification = await verifyOtp({ challengeId, code: code.trim() });
      const verificationToken = (verification as any)?.verificationToken;

      if (!verificationToken) {
        throw new Error('Verification did not return a token');
      }

      const payload: any = {
        phone,
        password,
        verificationToken,
        clientType: 'web',
      };
      if (firstName) payload.firstName = firstName;
      if (lastName) payload.lastName = lastName;
      if (email) payload.email = email;

      await register(payload);
      router.replace('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <div className={`${cardClass} mx-auto max-w-[440px] p-6 max-[760px]:p-5`}>
        <div className="mb-6 text-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">Verify account</p>
          <h1 className="mb-2 font-display text-[26px] font-extrabold tracking-[-1.2px]">Enter verification code</h1>
          <p className="m-0 text-[12px] text-[#918373]">
            We sent a 6-digit code to {phone ? phone : 'your phone number'}.
          </p>
        </div>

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
              pattern="[0-9]*"
              maxLength={6}
              autoComplete="one-time-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-center text-[16px] font-bold tracking-[0.4em] text-[#3b2a1c] outline-none transition-[border-color,box-shadow] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]"
            />
          </div>

          {error && <p className="m-0 text-[11px] font-semibold text-red-600">{error}</p>}

          <button
            className="mt-1 inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112] shadow-[0_6px_16px_rgba(219,144,18,0.16)] transition-colors hover:bg-[#ffc447] disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Verifying…' : 'Verify and create account'}
          </button>
        </form>

        <p className="mb-0 mt-5 text-center text-[11px] text-[#918373]">
          <Link className="font-bold text-[#8a7358]" href="/register">
            Back to registration
          </Link>
        </p>
      </div>
    </PageShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageShell><div className="mx-auto max-w-[440px] p-6">Loading...</div></PageShell>}>
      <VerifyForm />
    </Suspense>
  );
}
