'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { AuthAlert, DevCodeHint, authInputClass } from '@/components/auth/auth-ui';
import { OtpInput } from '@/components/auth/otp-input';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell, cardClass } from '@/components/ui/surface';
import {
  changePassword,
  confirmEmailVerification,
  getRegistrationPolicy,
  getSessions,
  logoutAll,
  requestEmailVerification,
  revokeSession,
  updateProfile,
  type AuthSession,
  type OtpChallenge,
} from '@/lib/api/auth';
import {
  changePasswordSchema,
  otpCodeSchema,
  profileSchema,
  userDisplayName,
  userInitials,
  type ProfileInput,
} from '@/lib/api/schemas/auth';

const labelClass =
  'mb-1 block text-[10px] font-bold uppercase tracking-[1.2px] text-[#958777]';
const secondaryButtonClass =
  'inline-flex min-h-9 items-center justify-center rounded-[10px] border border-[#e8e0d5] bg-transparent px-3 text-[10px] font-bold text-[#6f604f] transition-colors hover:border-[#d9c9b3] hover:text-[#4a3726] disabled:cursor-not-allowed disabled:opacity-60';
const primaryButtonClass =
  'inline-flex min-h-10 items-center justify-center rounded-[11px] bg-amber px-4 text-[11px] font-bold text-[#322112] transition-colors hover:bg-[#ffc447] disabled:cursor-not-allowed disabled:opacity-60';

function formatWhen(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(date);
}

function deviceLabel(session: AuthSession): string {
  if (session.deviceName) return session.deviceName;
  const agent = session.userAgent || '';
  if (/iphone|ipad|ios/i.test(agent)) return 'iOS device';
  if (/android/i.test(agent)) return 'Android device';
  if (/chrome/i.test(agent)) return 'Chrome browser';
  if (/safari/i.test(agent)) return 'Safari browser';
  if (/firefox/i.test(agent)) return 'Firefox browser';
  return session.clientType === 'web' ? 'Web browser' : 'Mobile app';
}

export function ProfilePanel() {
  const router = useRouter();
  const { user, loading, setUser, refresh, signOut } = useAuth();

  const [profile, setProfile] = useState<ProfileInput>({
    firstName: '',
    lastName: '',
    email: '',
  });
  const [saving, setSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [verification, setVerification] = useState<OtpChallenge | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
  const [emailVerificationRequired, setEmailVerificationRequired] = useState(false);

  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [signingOutEverywhere, setSigningOutEverywhere] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/profile');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    setProfile({
      firstName: user.profile?.firstName ?? '',
      lastName: user.profile?.lastName ?? '',
      email: user.email ?? '',
    });
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionError(null);
    try {
      setSessions(await getSessions());
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Could not load your sessions',
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) void loadSessions();
  }, [userId, loadSessions]);

  // The email-verification affordance only appears when the platform toggle
  // asks for verified emails; with the toggle off the section stays hidden.
  useEffect(() => {
    let active = true;
    getRegistrationPolicy()
      .then((policy) => {
        if (active) setEmailVerificationRequired(policy.requireEmailVerification);
      })
      .catch(() => {
        // Keep the section hidden when the policy cannot be read.
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileMessage(null);

    const parsed = profileSchema.safeParse(profile);
    if (!parsed.success) {
      setProfileError(parsed.error.issues[0]?.message || 'Check your details');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile(parsed.data);
      setUser(updated);
      setProfile({
        firstName: updated.profile?.firstName ?? '',
        lastName: updated.profile?.lastName ?? '',
        email: updated.email ?? '',
      });
      setProfileMessage('Your profile has been updated.');
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : 'Could not update your profile',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestEmailVerification() {
    setVerificationError(null);
    setVerificationMessage(null);
    setVerifying(true);
    try {
      const challenge = await requestEmailVerification();
      setVerification(challenge);
      setVerificationCode(challenge.devCode ?? '');
    } catch (error) {
      setVerificationError(
        error instanceof Error
          ? error.message
          : 'Could not send a verification code',
      );
      setVerification(null);
    } finally {
      setVerifying(false);
    }
  }

  async function handleConfirmEmailVerification(rawCode = verificationCode) {
    if (!verification) return;
    setVerificationError(null);

    const parsed = otpCodeSchema.safeParse(rawCode);
    if (!parsed.success) {
      setVerificationError(parsed.error.issues[0]?.message || 'Enter the 6-digit code');
      return;
    }

    setVerifying(true);
    try {
      const updated = await confirmEmailVerification({
        challengeId: verification.challengeId,
        code: parsed.data,
      });
      setUser(updated);
      setVerification(null);
      setVerificationCode('');
      setVerificationMessage('Your email address is now verified.');
    } catch (error) {
      setVerificationError(
        error instanceof Error ? error.message : 'Could not verify your email',
      );
    } finally {
      setVerifying(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = changePasswordSchema.safeParse({
      currentPassword: String(formData.get('currentPassword') || ''),
      newPassword: String(formData.get('newPassword') || ''),
      confirmPassword: String(formData.get('confirmPassword') || ''),
    });

    if (!parsed.success) {
      setPasswordError(parsed.error.issues[0]?.message || 'Check your password details');
      return;
    }

    setChangingPassword(true);
    try {
      await changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      // The API revokes every session, including this one, when the password changes.
      setUser(null);
      router.replace('/login?notice=password-changed');
      router.refresh();
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : 'Could not change your password',
      );
      setChangingPassword(false);
    }
  }

  async function handleRevoke(sessionId: string) {
    setSessionError(null);
    setSessionMessage(null);
    setRevokingId(sessionId);
    try {
      await revokeSession(sessionId);
      setSessionMessage('That session has been signed out.');
      await loadSessions();
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Could not revoke that session',
      );
    } finally {
      setRevokingId(null);
    }
  }

  async function handleLogoutEverywhere() {
    setSessionError(null);
    setSessionMessage(null);
    setSigningOutEverywhere(true);
    try {
      await logoutAll();
      setUser(null);
      router.replace('/login');
      router.refresh();
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Could not log out everywhere',
      );
      setSigningOutEverywhere(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
      router.replace('/login');
      router.refresh();
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Could not log out',
      );
    }
  }

  if (loading) {
    return (
      <PageShell>
        <PageHeader
          eyebrow="Profile"
          title="Your account"
          description="Loading your WayPadi account…"
        />
        <div className={`${cardClass} h-56 animate-pulse`} aria-hidden="true" />
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <div className={`${cardClass} mx-auto max-w-[520px] p-6 text-center`}>
          <p className="mb-4 text-[12px] text-[#918373]">
            You need to log in to view your profile.
          </p>
          <div className="flex justify-center gap-4 text-[12px]">
            <Link className="font-bold text-[#8a7358]" href="/login?next=/profile">
              Log in
            </Link>
            <Link className="font-bold text-[#8a7358]" href="/register">
              Create an account
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  const emailVerified = Boolean(user.emailVerifiedAt);
  const phoneVerified = Boolean(user.phoneVerifiedAt);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Profile"
        title={userDisplayName(user)}
        description="Manage your personal details, email verification and account security."
        actions={
          <button
            className={secondaryButtonClass}
            type="button"
            onClick={handleSignOut}
          >
            Log out
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#eadfce] bg-[#fffdf8] px-3 py-1.5">
          <span
            className="grid h-6 w-6 place-items-center rounded-full bg-[#f6c453] text-[9px] font-extrabold text-[#3a2716]"
            aria-hidden="true"
          >
            {userInitials(user)}
          </span>
          <span className="text-[11px] font-bold text-[#4a3726]">{user.phone}</span>
          <span
            className={`text-[9px] font-bold uppercase tracking-[0.8px] ${phoneVerified ? 'text-[#256b4b]' : 'text-[#a66a24]'
              }`}
          >
            {phoneVerified ? 'Verified' : 'Unverified'}
          </span>
        </span>
        {user.roles.map((role) => (
          <span
            key={role}
            className="rounded-full border border-[#eadfce] bg-[#fffdf8] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.8px] text-[#7a6a58]"
          >
            {role}
          </span>
        ))}
        {user.status !== 'active' ? (
          <span className="rounded-full border border-[#efd3c9] bg-[#fff4ef] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.8px] text-[#a53b2e]">
            {user.status}
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 min-[980px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="grid gap-4">
          <section className={`${cardClass} p-5`}>
            <h2 className="mb-1 font-display text-lg font-bold tracking-[-0.6px]">
              Personal details
            </h2>
            <p className="mb-4 text-[11px] text-[#918373]">
              Your phone number is your WayPadi identity and cannot be changed here.
            </p>

            <form className="grid gap-3" noValidate onSubmit={handleProfileSubmit}>
              <div className="grid gap-3 min-[420px]:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="firstName">
                    First name
                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    autoComplete="given-name"
                    value={profile.firstName}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, firstName: event.target.value }))
                    }
                    className={authInputClass}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="lastName">
                    Last name
                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    autoComplete="family-name"
                    value={profile.lastName}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, lastName: event.target.value }))
                    }
                    className={authInputClass}
                    required
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="email">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={profile.email ?? ''}
                  onChange={(event) =>
                    setProfile((current) => ({ ...current, email: event.target.value }))
                  }
                  className={authInputClass}
                  placeholder="you@example.com"
                />
                <p className="m-0 mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#9a8b79]">
                  {user.email ? (
                    <span
                      className={`font-bold ${emailVerified ? 'text-[#256b4b]' : 'text-[#a66a24]'}`}
                    >
                      {emailVerified ? 'Verified' : 'Not verified'}
                    </span>
                  ) : (
                    <span>Add an email to get receipts and security alerts.</span>
                  )}
                </p>
              </div>

              <div>
                <label className={labelClass} htmlFor="phone">
                  Phone number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={user.phone}
                  readOnly
                  className={`${authInputClass} cursor-not-allowed bg-[#faf6ef] text-[#7a6a58]`}
                />
              </div>

              {profileError ? <AuthAlert>{profileError}</AuthAlert> : null}
              {profileMessage ? (
                <AuthAlert tone="success">{profileMessage}</AuthAlert>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  className={primaryButtonClass}
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
                <button
                  className={secondaryButtonClass}
                  type="button"
                  onClick={async () => {
                    const latest = await refresh();
                    if (latest) {
                      setProfile({
                        firstName: latest.profile?.firstName ?? '',
                        lastName: latest.profile?.lastName ?? '',
                        email: latest.email ?? '',
                      });
                    }
                  }}
                >
                  Refresh account
                </button>
              </div>
            </form>
          </section>

          {emailVerified || emailVerificationRequired ? (
            <section className={`${cardClass} p-5`}>
              <h2 className="mb-1 font-display text-lg font-bold tracking-[-0.6px]">
                Email verification
              </h2>
              <p className="mb-4 text-[11px] leading-[1.7] text-[#918373]">
                Verified email addresses can be used to log in and recover your account.
              </p>

              {emailVerified ? (
                <AuthAlert tone="success">
                  {user.email} is verified on this account.
                </AuthAlert>
              ) : !user.email ? (
                <p className="m-0 text-[12px] text-[#918373]">
                  Add an email address above and save your details to enable verification.
                </p>
              ) : verification ? (
                <div className="grid gap-3">
                  <p className="m-0 text-[11px] text-[#918373]">
                    Enter the code sent to {verification.destination}.
                  </p>
                  <OtpInput
                    value={verificationCode}
                    onChange={(value) => {
                      setVerificationCode(value);
                      setVerificationError(null);
                      // A full 6-digit entry (typed or pasted) submits itself.
                      if (
                        !verifying &&
                        verification &&
                        value.replace(/\D/g, '').length === 6
                      ) {
                        void handleConfirmEmailVerification(value);
                      }
                    }}
                    autoFocus
                    invalid={Boolean(verificationError)}
                    disabled={verifying}
                    label="Email verification code"
                  />
                  <DevCodeHint code={verification.devCode} />
                  {verificationError ? <AuthAlert>{verificationError}</AuthAlert> : null}
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={primaryButtonClass}
                      type="button"
                      onClick={() => void handleConfirmEmailVerification()}
                      disabled={
                        verifying ||
                        verificationCode.replace(/\D/g, '').length !== 6
                      }
                    >
                      {verifying ? 'Verifying…' : 'Verify email'}
                    </button>
                    <button
                      className={secondaryButtonClass}
                      type="button"
                      onClick={() => {
                        setVerification(null);
                        setVerificationCode('');
                      }}
                      disabled={verifying}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3">
                  {verificationError ? <AuthAlert>{verificationError}</AuthAlert> : null}
                  {verificationMessage ? (
                    <AuthAlert tone="success">{verificationMessage}</AuthAlert>
                  ) : null}
                  <button
                    className={`${primaryButtonClass} w-fit`}
                    type="button"
                    onClick={handleRequestEmailVerification}
                    disabled={verifying || !user.email}
                  >
                    {verifying ? 'Sending code…' : 'Verify this email'}
                  </button>
                </div>
              )}
            </section>
          ) : null}
        </div>

        <div className="grid gap-4">
          <section className={`${cardClass} p-5`}>
            <h2 className="mb-1 font-display text-lg font-bold tracking-[-0.6px]">
              Change password
            </h2>
            <p className="mb-4 text-[11px] leading-[1.7] text-[#918373]">
              Changing your password signs you out of every device, including this one.
            </p>

            <form className="grid gap-3" noValidate onSubmit={handlePasswordSubmit}>
              <div>
                <label className={labelClass} htmlFor="currentPassword">
                  Current password
                </label>
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  className={authInputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="newPassword">
                  New password
                </label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  className={authInputClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="confirmPassword">
                  Confirm new password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  className={authInputClass}
                  required
                />
              </div>

              {passwordError ? <AuthAlert>{passwordError}</AuthAlert> : null}

              <button
                className={`${primaryButtonClass} w-fit`}
                type="submit"
                disabled={changingPassword}
              >
                {changingPassword ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </section>

          <section className={`${cardClass} p-5`}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="m-0 font-display text-lg font-bold tracking-[-0.6px]">
                Active sessions
              </h2>
              <button
                className={secondaryButtonClass}
                type="button"
                onClick={() => void loadSessions()}
                disabled={sessionsLoading}
              >
                {sessionsLoading ? 'Loading…' : 'Refresh'}
              </button>
            </div>

            <p className="mb-4 text-[11px] leading-[1.7] text-[#918373]">
              These are the devices currently signed in to your account.
            </p>

            {sessionError ? <AuthAlert>{sessionError}</AuthAlert> : null}
            {sessionMessage ? <AuthAlert tone="success">{sessionMessage}</AuthAlert> : null}

            {sessions.length === 0 && !sessionsLoading ? (
              <p className="m-0 text-[11px] text-[#9a8b79]">No active sessions found.</p>
            ) : (
              <ul className="m-0 grid list-none gap-2 p-0">
                {sessions.map((session) => (
                  <li
                    key={session.id}
                    className="rounded-xl border border-[#f0e7da] bg-[#fffdf8] px-3 py-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="m-0 flex items-center gap-2 text-[11px] font-bold text-[#3b2a1c]">
                          <span className="truncate">{deviceLabel(session)}</span>
                          {session.current ? (
                            <span className="flex-none rounded-full bg-[#eef7f1] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.6px] text-[#256b4b]">
                              This device
                            </span>
                          ) : null}
                        </p>
                        <p className="m-0 mt-0.5 text-[10px] text-[#9a8b79]">
                          {session.ip || 'Unknown IP'} · Last used {formatWhen(session.lastUsedAt)}
                        </p>
                      </div>
                      {!session.current ? (
                        <button
                          className="flex-none border-0 bg-transparent p-0 text-[10px] font-bold text-[#a53b2e] hover:underline disabled:opacity-50"
                          type="button"
                          onClick={() => void handleRevoke(session.id)}
                          disabled={revokingId === session.id}
                        >
                          {revokingId === session.id ? 'Revoking…' : 'Revoke'}
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#f0e7da] pt-4">
              <button
                className={secondaryButtonClass}
                type="button"
                onClick={handleLogoutEverywhere}
                disabled={signingOutEverywhere}
              >
                {signingOutEverywhere ? 'Signing out…' : 'Log out everywhere'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}
