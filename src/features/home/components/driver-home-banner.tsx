import { ButtonLink } from '@/components/ui/button';
import Link from 'next/link';

export function DriverHomeBanner() {
  return (
    <section
      className="relative isolate mx-auto mb-[54px] flex min-h-[168px] max-w-[1210px] items-center gap-[19px] overflow-hidden rounded-[20px] border border-[#efe3d1] bg-[#f7ecd9] px-[42px] py-[30px] max-[1100px]:mx-[5%] max-[760px]:mx-[14px] max-[760px]:mb-[37px] max-[760px]:grid max-[760px]:min-h-0 max-[760px]:grid-cols-[42px_1fr] max-[760px]:gap-3 max-[760px]:rounded-[17px] max-[760px]:px-[19px] max-[760px]:py-[22px]"
      id="driver-banner"
    >
      <div
        className="grid h-[49px] w-[49px] flex-none place-items-center rounded-2xl border border-[#e8c99a] bg-[#fff7e9] text-[25px] text-[#aa6823] max-[760px]:h-10 max-[760px]:w-10 max-[760px]:rounded-[13px]"
        aria-hidden="true"
      >
        🚗
      </div>
      <div>
        <div className="mb-[6px] text-[9px] font-bold uppercase tracking-[1.6px] text-[#a66a24]">
          You&apos;re a driver
        </div>
        <h2 className="mb-[7px] font-display text-xl font-bold leading-[1.2] tracking-[-0.8px] max-[760px]:text-[17px]">
          Ready to earn? Post your next route.
        </h2>
        <p className="m-0 text-[11px] text-[#817361] max-[760px]:text-[10px] max-[760px]:leading-[1.55]">
          Share your route, fill your seats, and earn on every trip.
        </p>
      </div>
      <div className="flex items-center gap-3 max-[760px]:col-span-full max-[760px]:mt-[6px] max-[760px]:flex-col max-[760px]:items-stretch">
        <ButtonLink
          className="max-[760px]:min-h-[45px] max-[760px]:w-full"
          href="/rides/new"
          variant="dark"
        >
          Post a ride <span aria-hidden="true">→</span>
        </ButtonLink>
        <Link
          className="inline-flex items-center justify-center gap-1 text-[12px] font-semibold text-[#594a3a] underline-offset-2 hover:text-[#352417] hover:underline max-[760px]:justify-center"
          href="/driver/trips"
        >
          My trips <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div
        className="absolute -right-[54px] -top-[121px] -z-10 h-80 w-80 rounded-full bg-[rgba(235,186,92,0.15)]"
        aria-hidden="true"
      />
    </section>
  );
}
