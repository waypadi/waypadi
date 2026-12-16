'use client';

import { useAuth } from '@/components/auth/auth-provider';
import { primaryRole } from '@/lib/api/schemas/auth';
import { OfferBanner } from '@/features/home/components/offer-banner';
import { DriverHomeBanner } from '@/features/home/components/driver-home-banner';
import { FeaturedRides } from '@/features/home/components/featured-rides';
import { RideSearch } from '@/features/home/components/ride-search';
import { ValueProps } from '@/features/home/components/value-props';

export function HomePage() {
  const { user } = useAuth();
  const role = primaryRole(user);

  return (
    <main id="top">
      <section className="mx-auto w-full max-w-[1210px] px-4 pb-4 pt-6 sm:px-6 sm:pb-5 sm:pt-10">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.4px] text-[#a66a24]">
          Shared rides in Lagos
        </p>
        <h1 className="mb-2 max-w-[760px] font-display text-[clamp(28px,6vw,48px)] font-extrabold leading-[1.08] tracking-[-1.3px] sm:tracking-[-2px]">
          Find a ride going your way.
        </h1>
        <p className="m-0 max-w-[580px] text-[13px] leading-5 text-[#786b5d] sm:text-[14px]">
          Browse driver-published routes, compare seats and fares, or post your
          own route request.
        </p>
      </section>
      <FeaturedRides />
      <RideSearch />
      <ValueProps />
      {role === 'driver' ? (
        <DriverHomeBanner />
      ) : role === 'support' || role === 'admin' ? null : (
        <OfferBanner />
      )}
    </main>
  );
}
