'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import { getCurrentUser, logout, updateProfile } from '@/lib/api/auth';
import { profileSchema, type ProfileInput } from '@/lib/api/schemas/auth';

const inputClass =
  'block w-full rounded-xl border border-[#ece3d7] bg-[#fffefa] px-3 py-2.5 text-[12px] font-semibold text-[#3b2a1c] outline-none transition-[border-color,box-shadow] focus:border-[#e6a12b] focus:shadow-[0_0_0_3px_rgba(230,161,43,0.12)]';

export function ProfilePanel() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileInput | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active && user) {
          setProfile({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone || '',
          });
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load your profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const formData = new FormData(event.currentTarget);
    const parsed = profileSchema.safeParse({
      firstName: String(formData.get('firstName') || '').trim(),
      lastName: String(formData.get('lastName') || '').trim(),
      email: String(formData.get('email') || '').trim().toLowerCase(),
      phone: String(formData.get('phone') || '').trim(),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your profile details');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile(parsed.data);
      setProfile({
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
        phone: updated.phone || '',
      });
      setMessage('Your profile has been updated.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not update your profile');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setError(null);
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/login');
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'Could not log out');
      setLoggingOut(false);
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Profile"
        title="Your account"
        description="Manage your WayPadi profile and account settings."
      />

      {loading ? (
        <p className="text-[12px] text-[#918373]" role="status">Loading your profile…</p>
      ) : profile ? (
        <div className="grid gap-4 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className={`${cardClass} p-5`}>
            <h2 className="mb-4 font-display text-lg font-bold tracking-[-0.6px]">Personal details</h2>
            <form className="grid gap-3" noValidate onSubmit={handleSubmit}>
              <div className="grid gap-3 min-[400px]:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="firstName">
                    First name
                  </label>
                  <input id="firstName" name="firstName" defaultValue={profile.firstName} required className={inputClass} />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="lastName">
                    Last name
                  </label>
                  <input id="lastName" name="lastName" defaultValue={profile.lastName} required className={inputClass} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="email">
                  Email
                </label>
                <input id="email" name="email" type="email" defaultValue={profile.email} required className={inputClass} />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]" htmlFor="phone">
                  Phone
                </label>
                <input id="phone" name="phone" type="tel" defaultValue={profile.phone || ''} className={inputClass} />
              </div>

              {error && <p className="m-0 text-[11px] font-semibold text-red-600" role="alert">{error}</p>}
              {message && <p className="m-0 text-[11px] font-semibold text-green-700" role="status">{message}</p>}

              <button
                className="mt-1 inline-flex min-h-10 w-fit items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] disabled:opacity-60"
                type="submit"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          </section>

          <aside className={`${cardClass} p-5`}>
            <h2 className="mb-2 font-display text-lg font-bold tracking-[-0.6px]">Session</h2>
            <p className="mb-4 text-[12px] leading-[1.7] text-[#918373]">
              Your session is managed securely by the WayPadi API.
            </p>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-[11px] border border-[#e8e0d5] px-4 text-[11px] font-bold text-[#6f604f] disabled:opacity-60"
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Logging out…' : 'Log out'}
            </button>
          </aside>
        </div>
      ) : error ? (
        <div className={`${cardClass} mx-auto max-w-[520px] p-5`}>
          <p className="mb-4 text-[12px] font-semibold text-red-600" role="alert">{error}</p>
          <Link className="font-bold text-[#8a7358]" href="/login">Go to log in</Link>
        </div>
      ) : (
        <div className={`${cardClass} mx-auto max-w-[520px] p-5 text-center`}>
          <p className="mb-4 text-[12px] text-[#918373]">Log in to view and manage your profile.</p>
          <div className="flex justify-center gap-4 text-[12px]">
            <Link className="font-bold text-[#8a7358]" href="/login">Log in</Link>
            <Link className="font-bold text-[#8a7358]" href="/register">Create an account</Link>
          </div>
        </div>
      )}
    </PageShell>
  );
}
