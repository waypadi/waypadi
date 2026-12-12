import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageShell } from '@/components/ui/surface';

const highlights = [
  'One account for rides, requests and bookings',
  'Phone-verified passengers and drivers',
  'Secure cookie sessions with instant sign-out',
];

function Lockup() {
  return (
    <Link className="inline-flex items-center gap-2.5" href="/" aria-label="WayPadi home">
      <span className="grid h-9 w-9 place-items-center text-amber" aria-hidden="true">
        <svg className="h-full w-full" viewBox="0 0 40 40">
          <path d="M20 2.5a13 13 0 0 0-13 13c0 9.1 13 22 13 22s13-12.9 13-22a13 13 0 0 0-13-13Z" fill="currentColor" />
          <circle cx="20" cy="15.5" r="7.4" fill="#352417" />
          <circle cx="20" cy="15.5" r="3.1" fill="#fff7e8" />
        </svg>
      </span>
      <span className="font-display text-[21px] font-extrabold tracking-[-1.1px] text-[#fff7e8]">
        Way<span className="text-amber">Padi</span>
      </span>
    </Link>
  );
}

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <PageShell className="max-w-[1080px] pb-16 pt-8 max-[760px]:pb-12 max-[760px]:pt-4">
      <div className="grid overflow-hidden rounded-[26px] border border-[#eee1d1] bg-paper shadow-[0_30px_80px_rgba(72,48,20,0.13)] min-[900px]:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#352417] p-8 text-[#fff7e8] min-[900px]:flex">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#f5b52e]/15 blur-[2px]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full border border-[#fff7e8]/10"
            aria-hidden="true"
          />
          <div className="relative">
            <Lockup />
          </div>

          <div className="relative my-10">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[2px] text-[#f5b52e]">
              Welcome to WayPadi
            </p>
            <h2 className="mb-3 font-display text-[30px] font-extrabold leading-[1.12] tracking-[-1.4px]">
              Share your route.
              <br />
              Split your ride.
            </h2>
            <p className="mb-6 max-w-[300px] text-[12px] leading-[1.75] text-[#e3d5c2]">
              Join neighbours heading the same way, reserve a seat, or offer the
              empty ones in your car.
            </p>
            <ul className="grid gap-3">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[11px] font-medium text-[#f4eadb]">
                  <span className="mt-[1px] grid h-4 w-4 flex-none place-items-center rounded-full bg-[#f5b52e]/20 text-[#f5b52e]" aria-hidden="true">
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                      <path d="M2.5 6.2 5 8.7l4.5-5.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative m-0 text-[10px] leading-[1.7] text-[#b7a58f]">
            Lagos-first. Built for everyday travel across Nigeria.
          </p>
        </aside>

        <section className="min-w-0 px-6 py-7 sm:px-8 sm:py-9">
          <div className="mb-6 min-[900px]:hidden">
            <LockupDark />
          </div>

          <div className="mb-6">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
              {eyebrow}
            </p>
            <h1 className="mb-2 font-display text-[26px] font-extrabold tracking-[-1.2px] text-ink max-[480px]:text-[23px]">
              {title}
            </h1>
            <p className="m-0 max-w-[440px] text-[12px] leading-[1.7] text-[#918373]">
              {description}
            </p>
          </div>

          {children}

          {footer ? (
            <div className="mt-6 border-t border-[#f0e7da] pt-5">{footer}</div>
          ) : null}
        </section>
      </div>
    </PageShell>
  );
}

function LockupDark() {
  return (
    <Link className="inline-flex items-center gap-2.5" href="/" aria-label="WayPadi home">
      <span className="grid h-8 w-8 place-items-center text-[#e6a12b]" aria-hidden="true">
        <svg className="h-full w-full" viewBox="0 0 40 40">
          <path d="M20 2.5a13 13 0 0 0-13 13c0 9.1 13 22 13 22s13-12.9 13-22a13 13 0 0 0-13-13Z" fill="currentColor" />
          <circle cx="20" cy="15.5" r="7.4" fill="#fff8ec" />
          <circle cx="20" cy="15.5" r="3.1" fill="#352011" />
        </svg>
      </span>
      <span className="font-display text-[19px] font-extrabold tracking-[-1px] text-ink">
        Way<span className="text-orange">Padi</span>
      </span>
    </Link>
  );
}
