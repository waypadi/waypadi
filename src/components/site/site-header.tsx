'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Brand } from '@/components/ui/brand';
import { ButtonLink } from '@/components/ui/button';

const links = [
  { href: '/rides', label: 'Find a ride' },
  { href: '/requests', label: 'Requests' },
  { href: '/#how', label: 'How it works' },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <header className="relative mx-auto flex h-[82px] max-w-[1440px] items-center gap-16 border-b border-[rgba(91,63,33,0.07)] px-[7.1%] max-[1100px]:gap-[35px] max-[1100px]:px-[5%] max-[760px]:h-[68px] max-[760px]:justify-between max-[760px]:gap-0 max-[760px]:px-[22px]">
        <Brand />
        <button
          className="hidden border-0 bg-transparent p-[10px] max-[760px]:flex max-[760px]:flex-col max-[760px]:gap-[5px]"
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="h-0.5 w-[19px] rounded-[2px] bg-[#473321]" />
          <span className="h-0.5 w-[19px] rounded-[2px] bg-[#473321]" />
        </button>
        <nav
          className="mx-auto flex items-center gap-[34px] text-xs font-semibold text-[#594a3a] max-[1100px]:gap-[21px] max-[760px]:hidden"
          aria-label="Main navigation"
        >
          {links.map(({ href, label }) => {
            const isActive = !href.startsWith('/#') && pathname === href;

            return (
              <Link
                className={`transition-colors hover:text-orange ${isActive ? 'text-orange' : ''}`}
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3 text-xs font-bold max-[760px]:gap-[10px] max-[760px]:text-[11px]">
          <Link
            className="hidden sm:inline-flex items-center justify-center rounded-[11px] px-3 py-1.5 text-[#594a3a] transition-colors hover:text-orange"
            href="/login"
          >
            Log in
          </Link>
          <Link
            className="hidden sm:inline-flex items-center justify-center rounded-[11px] px-3 py-1.5 text-[#594a3a] transition-colors hover:text-orange"
            href="/register"
          >
            Sign up
          </Link>
          <ButtonLink
            className="max-[760px]:min-h-9 max-[760px]:gap-[7px] max-[760px]:rounded-[11px] max-[760px]:px-3"
            href="/rides/new"
            variant="small"
          >
            Offer a seat <span aria-hidden="true">→</span>
          </ButtonLink>
        </div>
      </header>

      {/* Mobile side navigation */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${menuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!menuOpen}
      >
        <div
          className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMenuOpen(false)}
        />
        <aside
          className={`absolute right-0 top-0 h-full w-[280px] max-w-[85vw] bg-[#fffaf3] shadow-[-20px_0_60px_rgba(72,48,20,0.15)] transition-transform duration-300 ${menuOpen ? 'translate-x-0' : 'translate-x-full'}`}
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between border-b border-[rgba(91,63,33,0.08)] px-5 py-4">
            <span className="text-sm font-bold text-[#2d1f12]">Menu</span>
            <button
              className="border-0 bg-transparent p-2 text-[#594a3a]"
              type="button"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M13.5 4.5L4.5 13.5M4.5 4.5L13.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <nav className="flex flex-col px-3 py-2" aria-label="Mobile navigation">
            {links.map(({ href, label }) => {
              const isActive = !href.startsWith('/#') && pathname === href;
              return (
                <Link
                  className={`rounded-[10px] px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-[#fbf1df] hover:text-orange ${isActive ? 'bg-[#fbf1df] text-orange' : 'text-[#594a3a]'}`}
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-2 border-t border-[rgba(91,63,33,0.08)] px-3 py-2">
            <Link
              className="block rounded-[10px] px-3 py-2.5 text-sm font-semibold text-[#594a3a] transition-colors hover:bg-[#fbf1df] hover:text-orange"
              href="/login"
              onClick={() => setMenuOpen(false)}
            >
              Log in
            </Link>
            <Link
              className="block rounded-[10px] px-3 py-2.5 text-sm font-semibold text-[#594a3a] transition-colors hover:bg-[#fbf1df] hover:text-orange"
              href="/register"
              onClick={() => setMenuOpen(false)}
            >
              Sign up
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
