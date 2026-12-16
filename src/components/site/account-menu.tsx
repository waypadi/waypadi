'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import { primaryRole, userDisplayName, userInitials } from '@/lib/api/schemas/auth';

export function AccountMenu() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const name = userDisplayName(user);
  const firstName = user.profile?.firstName?.trim() || name.split(' ')[0];

  async function handleSignOut() {
    setError(null);
    setSigningOut(true);
    try {
      await signOut();
      setOpen(false);
      router.replace('/login');
      router.refresh();
    } catch (signOutError) {
      setError(
        signOutError instanceof Error ? signOutError.message : 'Could not log out',
      );
      setSigningOut(false);
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#eadfce] bg-[#fffdf8] py-1 pl-1 pr-2.5 text-left transition-colors hover:border-[#dcceb9] hover:bg-[#fffaf2]"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span
          className="grid h-7 w-7 place-items-center rounded-full bg-[#f6c453] text-[10px] font-extrabold text-[#3a2716]"
          aria-hidden="true"
        >
          {userInitials(user)}
        </span>
        <span className="hidden max-w-[110px] truncate text-[11px] font-bold text-[#4a3726] min-[1000px]:block">
          {firstName}
        </span>
        <svg
          className={`text-[#8a7358] transition-transform ${open ? 'rotate-180' : ''}`}
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[228px] overflow-hidden rounded-2xl border border-[#eee1d1] bg-paper shadow-[0_18px_44px_rgba(72,48,20,0.16)] animate-scale-in"
          role="menu"
        >
          <div className="border-b border-[#f0e7da] px-3.5 py-3">
            <p className="m-0 truncate text-[12px] font-bold text-[#3b2a1c]">{name}</p>
            <p className="m-0 mt-0.5 truncate text-[10px] text-[#9a8b79]">
              {user.email || user.phone}
            </p>
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#eef7f1] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.8px] text-[#256b4b]">
              {user.roles[0] || 'passenger'}
            </span>
          </div>

          <nav className="grid p-1.5" aria-label="Account">
            {(() => {
              const role = primaryRole(user);
              const linkClass = "rounded-lg px-2.5 py-2 text-[11px] font-semibold text-[#594a3a] transition-colors hover:bg-[#fbf1df] hover:text-orange";
              const prominentClass = "rounded-lg px-2.5 py-2 text-[11px] font-bold text-[#8a5a1c] transition-colors hover:bg-[#fff7e9] hover:text-orange";

              if (role === 'admin') {
                return (
                  <>
                    <Link className={prominentClass} href="/admin" role="menuitem" onClick={() => setOpen(false)}>Operator console</Link>
                    <Link className={linkClass} href="/profile" role="menuitem" onClick={() => setOpen(false)}>Profile &amp; settings</Link>
                    <Link className={linkClass} href="/messages" role="menuitem" onClick={() => setOpen(false)}>Messages</Link>
                    <Link className={linkClass} href="/notifications" role="menuitem" onClick={() => setOpen(false)}>Notifications</Link>
                    <Link className={linkClass} href="/safety" role="menuitem" onClick={() => setOpen(false)}>Safety centre</Link>
                  </>
                );
              }

              if (role === 'support') {
                return (
                  <>
                    <Link className={linkClass} href="/profile" role="menuitem" onClick={() => setOpen(false)}>Profile &amp; settings</Link>
                    <Link className={linkClass} href="/messages" role="menuitem" onClick={() => setOpen(false)}>Messages</Link>
                    <Link className={linkClass} href="/notifications" role="menuitem" onClick={() => setOpen(false)}>Notifications</Link>
                    <Link className={linkClass} href="/safety" role="menuitem" onClick={() => setOpen(false)}>Safety centre</Link>
                    <Link className={prominentClass} href="/admin" role="menuitem" onClick={() => setOpen(false)}>Operator console</Link>
                  </>
                );
              }

              if (role === 'driver') {
                return (
                  <>
                    <Link className={linkClass} href="/driver/trips" role="menuitem" onClick={() => setOpen(false)}>My trips</Link>
                    <Link className={linkClass} href="/driver/earnings" role="menuitem" onClick={() => setOpen(false)}>Earnings</Link>
                    <Link className={linkClass} href="/bookings" role="menuitem" onClick={() => setOpen(false)}>My bookings</Link>
                    <Link className={linkClass} href="/messages" role="menuitem" onClick={() => setOpen(false)}>Messages</Link>
                    <Link className={linkClass} href="/notifications" role="menuitem" onClick={() => setOpen(false)}>Notifications</Link>
                    <Link className={linkClass} href="/safety" role="menuitem" onClick={() => setOpen(false)}>Safety centre</Link>
                    <Link className={linkClass} href="/profile" role="menuitem" onClick={() => setOpen(false)}>Profile &amp; settings</Link>
                  </>
                );
              }

              // passenger (default)
              return (
                <>
                  <Link className={linkClass} href="/bookings" role="menuitem" onClick={() => setOpen(false)}>My bookings</Link>
                  <Link className={linkClass} href="/requests?view=mine" role="menuitem" onClick={() => setOpen(false)}>My requests</Link>
                  <Link className={linkClass} href="/messages" role="menuitem" onClick={() => setOpen(false)}>Messages</Link>
                  <Link className={linkClass} href="/notifications" role="menuitem" onClick={() => setOpen(false)}>Notifications</Link>
                  <Link className={linkClass} href="/payments/history" role="menuitem" onClick={() => setOpen(false)}>Payments</Link>
                  <Link className={linkClass} href="/safety" role="menuitem" onClick={() => setOpen(false)}>Safety centre</Link>
                  <Link className={linkClass} href="/profile" role="menuitem" onClick={() => setOpen(false)}>Profile &amp; settings</Link>
                </>
              );
            })()}
          </nav>

          {error ? (
            <p className="m-0 px-3.5 pb-2 text-[10px] font-semibold text-[#a53b2e]" role="alert">
              {error}
            </p>
          ) : null}

          <button
            className="w-full border-0 border-t border-[#f0e7da] bg-transparent px-3.5 py-2.5 text-left text-[11px] font-bold text-[#8a5a1c] transition-colors hover:bg-[#fff7e9] disabled:opacity-60"
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
