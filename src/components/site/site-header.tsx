"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { AccountMenu } from "@/components/site/account-menu";
import { Brand } from "@/components/ui/brand";
import {
  isAdmin,
  isSupport,
  isDriver,
  primaryRole,
  userDisplayName,
  userInitials,
  type User,
} from "@/lib/api/schemas/auth";

function navLinks(user: User | null | undefined) {
  if (!user) {
    return [
      { href: '/rides', label: 'Find a ride' },
      { href: '/requests', label: 'Requests' },
      { href: '/#how', label: 'How it works' },
    ];
  }
  const role = primaryRole(user);
  if (role === 'admin') {
    return [
      { href: '/rides', label: 'Find a ride' },
      { href: '/requests', label: 'Requests' },
      { href: '/admin', label: 'Operator console' },
    ];
  }
  if (role === 'support') {
    return [
      { href: '/rides', label: 'Find a ride' },
      { href: '/requests', label: 'Requests' },
    ];
  }
  if (role === 'driver') {
    return [
      { href: '/rides', label: 'Find a ride' },
      { href: '/driver/trips', label: 'My trips' },
      { href: '/requests', label: 'Requests' },
    ];
  }
  // passenger (default)
  return [
    { href: '/rides', label: 'Find a ride' },
    { href: '/requests', label: 'Requests' },
  ];
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, signOut } = useAuth();

  const links = navLinks(user);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  async function handleMobileSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      setMenuOpen(false);
      router.replace("/login");
      router.refresh();
    } catch {
      // The account menu shows detailed errors; keep the drawer open on failure.
    } finally {
      setSigningOut(false);
    }
  }

  // Mobile account links based on role
  function mobileAccountLinks() {
    if (!user) return null;
    const role = primaryRole(user);
    const cls = "block rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-[#594a3a] transition-colors hover:bg-[#f8f3eb] hover:text-orange";
    const prominentCls = "block rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-[#8a5a1c] transition-colors hover:bg-[#fff7e9] hover:text-orange";

    if (role === 'admin') {
      return (
        <>
          <Link className={prominentCls} href="/admin" onClick={() => setMenuOpen(false)}>Operator console</Link>
          <Link className={cls} href="/profile" onClick={() => setMenuOpen(false)}>Profile &amp; settings</Link>
          <Link className={cls} href="/messages" onClick={() => setMenuOpen(false)}>Messages</Link>
          <Link className={cls} href="/notifications" onClick={() => setMenuOpen(false)}>Notifications</Link>
          <Link className={cls} href="/safety" onClick={() => setMenuOpen(false)}>Safety centre</Link>
        </>
      );
    }
    if (role === 'support') {
      return (
        <>
          <Link className={cls} href="/profile" onClick={() => setMenuOpen(false)}>Profile &amp; settings</Link>
          <Link className={cls} href="/messages" onClick={() => setMenuOpen(false)}>Messages</Link>
          <Link className={cls} href="/notifications" onClick={() => setMenuOpen(false)}>Notifications</Link>
          <Link className={cls} href="/safety" onClick={() => setMenuOpen(false)}>Safety centre</Link>
          <Link className={prominentCls} href="/admin" onClick={() => setMenuOpen(false)}>Operator console</Link>
        </>
      );
    }
    if (role === 'driver') {
      return (
        <>
          <Link className={cls} href="/driver/trips" onClick={() => setMenuOpen(false)}>My trips</Link>
          <Link className={cls} href="/driver/earnings" onClick={() => setMenuOpen(false)}>Earnings</Link>
          <Link className={cls} href="/bookings" onClick={() => setMenuOpen(false)}>My bookings</Link>
          <Link className={cls} href="/messages" onClick={() => setMenuOpen(false)}>Messages</Link>
          <Link className={cls} href="/notifications" onClick={() => setMenuOpen(false)}>Notifications</Link>
          <Link className={cls} href="/safety" onClick={() => setMenuOpen(false)}>Safety centre</Link>
          <Link className={cls} href="/profile" onClick={() => setMenuOpen(false)}>Profile &amp; settings</Link>
        </>
      );
    }
    // passenger
    return (
      <>
        <Link className={cls} href="/bookings" onClick={() => setMenuOpen(false)}>My bookings</Link>
        <Link className={cls} href="/requests?view=mine" onClick={() => setMenuOpen(false)}>My requests</Link>
        <Link className={cls} href="/messages" onClick={() => setMenuOpen(false)}>Messages</Link>
        <Link className={cls} href="/notifications" onClick={() => setMenuOpen(false)}>Notifications</Link>
        <Link className={cls} href="/payments/history" onClick={() => setMenuOpen(false)}>Payments</Link>
        <Link className={cls} href="/safety" onClick={() => setMenuOpen(false)}>Safety centre</Link>
        <Link className={cls} href="/profile" onClick={() => setMenuOpen(false)}>Profile &amp; settings</Link>
      </>
    );
  }

  // Mobile drawer CTA block
  function mobileCta() {
    if (!user) {
      return (
        <Link
          className="flex min-h-11 items-center justify-between rounded-xl bg-[#352417] px-3.5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(53,36,23,0.15)] transition-colors hover:bg-[#4b3422]"
          href="/rides/new"
          onClick={() => setMenuOpen(false)}
        >
          Offer a seat <span aria-hidden="true">→</span>
        </Link>
      );
    }
    const role = primaryRole(user);
    if (role === 'driver') {
      return (
        <>
          <Link
            className="flex min-h-11 items-center justify-between rounded-xl bg-[#f5b52e] px-3.5 text-[13px] font-bold text-[#352417] shadow-[0_8px_18px_rgba(219,144,18,0.18)] transition-colors hover:bg-[#ffc447]"
            href="/rides/new"
            onClick={() => setMenuOpen(false)}
          >
            Post a ride <span aria-hidden="true">→</span>
          </Link>
          <Link
            className="mt-2 flex min-h-11 items-center justify-between rounded-xl border border-[#e8ddcd] bg-white/70 px-3.5 text-[13px] font-semibold text-[#594a3a] transition-colors hover:bg-white"
            href="/driver/trips"
            onClick={() => setMenuOpen(false)}
          >
            My trips <span aria-hidden="true">→</span>
          </Link>
        </>
      );
    }
    if (role === 'support' || role === 'admin') {
      return (
        <Link
          className="flex min-h-11 items-center justify-between rounded-xl bg-[#f5b52e] px-3.5 text-[13px] font-bold text-[#352417] shadow-[0_8px_18px_rgba(219,144,18,0.18)] transition-colors hover:bg-[#ffc447]"
          href="/admin"
          onClick={() => setMenuOpen(false)}
        >
          Operator console <span aria-hidden="true">→</span>
        </Link>
      );
    }
    // passenger
    return (
      <Link
        className="flex min-h-11 items-center justify-between rounded-xl bg-[#352417] px-3.5 text-[13px] font-bold text-white shadow-[0_8px_18px_rgba(53,36,23,0.15)] transition-colors hover:bg-[#4b3422]"
        href="/requests/new"
        onClick={() => setMenuOpen(false)}
      >
        Request a ride <span aria-hidden="true">→</span>
      </Link>
    );
  }

  return (
    <>
      <header className={`sticky top-0 z-40 w-full border-b border-[#e9dfd0]/80 bg-[#fffdf8]/90 backdrop-blur-xl transition-shadow duration-300 ${scrolled ? 'shadow-[0_6px_24px_rgba(74,49,22,0.12)]' : 'shadow-[0_6px_24px_rgba(74,49,22,0.035)]'}`}>
        <div className="mx-auto flex h-[76px] max-w-[1360px] items-center gap-6 px-8 max-[1100px]:gap-4 max-[1100px]:px-6 max-[760px]:h-[66px] max-[760px]:gap-0 max-[760px]:px-4">
          <Brand />
          <nav
            className="mx-auto flex items-center gap-1 rounded-full border border-[#eee5d8] bg-[#f8f3eb] p-1 text-[12px] font-semibold max-[760px]:hidden"
            aria-label="Main navigation"
          >
            {links.map(({ href, label }) => {
              const isActive =
                href === "/rides"
                  ? pathname.startsWith("/rides")
                  : href === "/requests"
                    ? pathname.startsWith("/requests")
                    : href === "/admin"
                      ? pathname.startsWith("/admin")
                      : href === "/driver/trips"
                        ? pathname.startsWith("/driver/trips")
                        : false;

              return (
                <Link
                  className={`rounded-full px-4 py-2 transition-colors max-[1100px]:px-3 ${isActive ? "bg-white text-orange shadow-sm" : "text-[#685744] hover:bg-white/75 hover:text-[#352417]"}`}
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="flex flex-none items-center gap-2.5 text-xs font-bold max-[1100px]:gap-2 max-[760px]:ml-auto max-[760px]:gap-2">
            {loading ? (
              <span
                className="hidden h-9 w-9 animate-pulse rounded-full bg-[#f0e6d8] min-[761px]:block"
                aria-hidden="true"
              />
            ) : user ? (
              <>
                <div className="hidden min-[761px]:block">
                  <NotificationBell />
                </div>
                {(isAdmin(user) || isSupport(user)) ? (
                  <Link
                    className="hidden min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f5b52e] px-4 text-[12px] font-bold text-[#352417] shadow-[0_5px_14px_rgba(219,144,18,0.16)] transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-[#ffc447] hover:shadow-[0_8px_18px_rgba(219,144,18,0.22)] min-[761px]:inline-flex"
                    href="/admin"
                  >
                    Operator console
                  </Link>
                ) : isDriver(user) ? (
                  <>
                    <Link
                      className="hidden min-h-10 items-center justify-center whitespace-nowrap rounded-full border border-[#e8ddcd] bg-white/70 px-4 text-[12px] font-semibold text-[#594a3a] transition-colors hover:border-[#d8c6ad] hover:bg-white min-[761px]:inline-flex"
                      href="/driver/trips"
                    >
                      My trips
                    </Link>
                    <Link
                      className="hidden min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f5b52e] px-4 text-[12px] font-bold text-[#352417] shadow-[0_5px_14px_rgba(219,144,18,0.16)] transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-[#ffc447] hover:shadow-[0_8px_18px_rgba(219,144,18,0.22)] min-[761px]:inline-flex"
                      href="/rides/new"
                    >
                      Post a ride <span aria-hidden="true">→</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      className="hidden min-h-10 items-center justify-center whitespace-nowrap rounded-full border border-[#e8ddcd] bg-white/70 px-4 text-[12px] font-semibold text-[#594a3a] transition-colors hover:border-[#d8c6ad] hover:bg-white min-[761px]:inline-flex"
                      href="/requests/new"
                    >
                      Request a ride
                    </Link>
                    <Link
                      className="hidden min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f5b52e] px-4 text-[12px] font-bold text-[#352417] shadow-[0_5px_14px_rgba(219,144,18,0.16)] transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-[#ffc447] hover:shadow-[0_8px_18px_rgba(219,144,18,0.22)] min-[761px]:inline-flex"
                      href="/rides"
                    >
                      Find a ride <span aria-hidden="true">→</span>
                    </Link>
                  </>
                )}
                <div className="hidden min-[761px]:block">
                  <AccountMenu />
                </div>
              </>
            ) : (
              <>
                <Link
                  className="hidden rounded-full px-3 py-2 text-[12px] font-semibold text-[#685744] transition-colors hover:bg-[#f8f3eb] hover:text-[#352417] min-[761px]:inline-flex"
                  href="/login"
                >
                  Log in
                </Link>
                <Link
                  className="hidden rounded-full border border-[#e8ddcd] bg-white/70 px-3.5 py-2 text-[12px] font-semibold text-[#594a3a] transition-colors hover:border-[#d8c6ad] hover:bg-white min-[761px]:inline-flex"
                  href="/register"
                >
                  Sign up
                </Link>
                <Link
                  className="hidden min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f5b52e] px-4 text-[12px] font-bold text-[#352417] shadow-[0_5px_14px_rgba(219,144,18,0.16)] transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-[#ffc447] hover:shadow-[0_8px_18px_rgba(219,144,18,0.22)] min-[761px]:inline-flex"
                  href="/rides/new"
                >
                  Offer a seat <span aria-hidden="true">→</span>
                </Link>
                <Link
                  className="hidden min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#f5b52e] px-3 text-[11px] font-bold text-[#352417] shadow-[0_5px_14px_rgba(219,144,18,0.16)] transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-[#ffc447] hover:shadow-[0_8px_18px_rgba(219,144,18,0.22)] max-[760px]:inline-flex"
                  href="/requests/new"
                >
                  <span className="max-[380px]:hidden">Request a ride</span>
                  <span className="hidden max-[380px]:inline">Request</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </>
            )}
          </div>
          <button
            className="ml-2 hidden h-10 w-10 flex-none place-items-center rounded-full border border-[#e8ddcd] bg-white/80 text-[#473321] shadow-sm transition-colors hover:bg-white max-[760px]:grid"
            type="button"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                className={`origin-center transition-transform ${menuOpen ? "translate-y-[6px] rotate-45" : ""}`}
                d="M4 6h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                className={`transition-opacity ${menuOpen ? "opacity-0" : ""}`}
                d="M4 12h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                className={`origin-center transition-transform ${menuOpen ? "-translate-y-[6px] -rotate-45" : ""}`}
                d="M4 18h16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile side navigation */}
      <div
        className={`fixed inset-0 z-50 hidden max-[760px]:block ${menuOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <button
          className={`absolute inset-0 border-0 bg-[#21180f]/35 backdrop-blur-[2px] transition-opacity duration-300 ${menuOpen ? "opacity-100" : "opacity-0"}`}
          type="button"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
        <aside
          id="mobile-navigation"
          className={`absolute right-0 top-0 h-full w-[320px] max-w-[88vw] overflow-y-auto rounded-l-[28px] border-l border-white/60 bg-[#fffdf8] shadow-[-24px_0_70px_rgba(48,33,17,0.18)] transition-transform duration-300 ${menuOpen ? "translate-x-0" : "translate-x-full"}`}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="flex items-center justify-between border-b border-[#eee5d8] px-5 py-4">
            <Brand compact />
            <button
              className="grid h-9 w-9 place-items-center rounded-full border border-[#e8ddcd] bg-white text-[#594a3a] transition-colors hover:bg-[#f8f3eb]"
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M13.5 4.5L4.5 13.5M4.5 4.5L13.5 13.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
          <nav
            className="flex flex-col gap-1 px-4 py-4"
            aria-label="Mobile navigation"
          >
            {links.map(({ href, label }) => {
              const isActive = !href.startsWith("/#") && pathname === href;
              return (
                <Link
                  className={`flex min-h-11 items-center justify-between rounded-xl px-3.5 text-[13px] font-semibold transition-colors hover:bg-[#f8f3eb] hover:text-orange ${isActive ? "bg-[#fbf1df] text-orange" : "text-[#594a3a]"}`}
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                >
                  {label}
                  <span className="text-[#b19b7c]" aria-hidden="true">
                    →
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="mx-4 border-t border-[#eee5d8] pt-4">
            {mobileCta()}
          </div>
          <div className="mt-4 border-t border-[#eee5d8] px-4 py-3">
            {user ? (
              <>
                <div className="flex items-center gap-2.5 rounded-2xl bg-[#f8f3eb] px-3 py-3">
                  <span
                    className="grid h-10 w-10 flex-none place-items-center rounded-full bg-[#f6c453] text-[11px] font-extrabold text-[#3a2716]"
                    aria-hidden="true"
                  >
                    {userInitials(user)}
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[12px] font-bold text-[#3b2a1c]">
                      {userDisplayName(user)}
                    </p>
                    <p className="m-0 truncate text-[10px] text-[#9a8b79]">
                      {user.email || user.phone}
                    </p>
                  </div>
                </div>
                {mobileAccountLinks()}
                <button
                  className="w-full rounded-xl border-0 bg-transparent px-3.5 py-2.5 text-left text-[13px] font-bold text-[#8a5a1c] transition-colors hover:bg-[#fff7e9] disabled:opacity-60"
                  type="button"
                  onClick={handleMobileSignOut}
                  disabled={signingOut}
                >
                  {signingOut ? "Logging out…" : "Log out"}
                </button>
              </>
            ) : (
              <>
                <Link
                  className="block rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-[#594a3a] transition-colors hover:bg-[#f8f3eb] hover:text-orange"
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  className="block rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-[#594a3a] transition-colors hover:bg-[#f8f3eb] hover:text-orange"
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
