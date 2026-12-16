'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { PageShell } from '@/components/ui/surface';
import { Skeleton } from '@/components/ui/skeleton';

const navItems = [
  { href: '/admin', label: 'Overview', exact: true },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/drivers', label: 'Drivers' },
  { href: '/admin/vehicles', label: 'Vehicles' },
  { href: '/admin/settings', label: 'Platform settings' },
  { href: '/admin/audit', label: 'Audit log' },
];

function Gate({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <PageShell>
      <div className="mx-auto mt-10 max-w-[520px] rounded-[20px] border border-[#eee4d5] bg-paper p-8 text-center shadow-[0_18px_50px_rgba(72,48,20,0.09)]">
        <h1 className="mb-2 font-display text-2xl font-extrabold tracking-[-1px]">
          {title}
        </h1>
        <p className="mb-5 text-[13px] leading-[1.7] text-[#857767]">{description}</p>
        {children}
      </div>
    </PageShell>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Gate
        title="Checking access"
        description=""
      >
        <Skeleton className="mb-2 h-4 w-64 mx-auto" />
        <Skeleton className="h-3 w-48 mx-auto" />
      </Gate>
    );
  }

  if (!user) {
    return (
      <Gate
        title="Sign in required"
        description="The operator console is only available to signed-in administrators."
      >
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-[11px] bg-amber px-5 text-[12px] font-bold text-[#322112]"
          href="/login"
        >
          Go to sign in
        </Link>
      </Gate>
    );
  }

  if (!user.roles.includes('admin')) {
    return (
      <Gate
        title="Admins only"
        description="Your account does not have administrator access. Contact another administrator if you believe this is a mistake."
      >
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-[11px] border border-[#e8ddcd] px-5 text-[12px] font-bold text-[#594a3a]"
          href="/"
        >
          Back to WayPadi
        </Link>
      </Gate>
    );
  }

  return (
    <PageShell>
      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#eee4d5] bg-[#fff8ec] px-4 py-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#3c291a] text-[15px] text-[#ffd27a]">
          ⚙
        </span>
        <div>
          <p className="m-0 text-[10px] font-bold uppercase tracking-[1.4px] text-[#a66a24]">
            WayPadi operator console
          </p>
          <p className="m-0 text-[12px] font-semibold text-[#594a3a]">
            Signed in as {user.email || user.phone}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-6 max-[900px]:flex-col">
        <aside className="w-[210px] flex-none max-[900px]:w-full">
          <nav
            aria-label="Admin sections"
            className="grid gap-1 rounded-2xl border border-[#efe5d7] bg-paper p-2 shadow-[0_10px_30px_rgba(72,48,20,0.06)] max-[900px]:grid-cols-2 max-[560px]:grid-cols-1"
          >
            {navItems.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-xl px-3 py-2.5 text-[12px] font-bold transition-[background-color,color] duration-200 ${active
                    ? 'bg-[#fbf1df] text-orange shadow-sm'
                    : 'text-[#594a3a] hover:bg-[#f8f3eb] hover:text-orange'
                    }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </PageShell>
  );
}
