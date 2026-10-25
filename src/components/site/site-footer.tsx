import Link from 'next/link';
import { Brand } from '@/components/ui/brand';

const socialLinks = [
  {
    name: 'X (Twitter)',
    href: 'https://x.com/waypadi',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://instagram.com/waypadi',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm4.75-2.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://linkedin.com/company/waypadi',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    ),
  },
  {
    name: 'Facebook',
    href: 'https://facebook.com/waypadi',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com/@waypadi',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M10 15l5.19-3L10 9v6m11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25.9-.83 1.48-1.73 1.73-.47.13-1.33.22-2.65.28-1.3.07-2.49.1-3.59.1L12 19c-4.19 0-6.8-.16-7.83-.44-.9-.25-1.48-.83-1.73-1.73-.13-.47-.22-1.1-.28-1.9-.07-.8-.1-1.49-.1-2.09L2 12c0-2.19.16-3.8.44-4.83.25-.9.83-1.48 1.73-1.73.47-.13 1.33-.22 2.65-.28 1.3-.07 2.49-.1 3.59-.1L12 5c4.19 0 6.8.16 7.83.44.9.25 1.48.83 1.73 1.73z" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    href: 'https://tiktok.com/@waypadi',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.59 1.66-2.9 3.23-2.5V9.35c-3.84-.46-7.05 2.45-7.05 6.05 0 3.35 2.72 6.05 6.07 6.05 3.35 0 6.05-2.71 6.05-6.07V9.01s1.07.58 2.45.58v-3.8c-.83 0-2.44-.34-2.44-2.37v-.01Z" />
      </svg>
    ),
  },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-[1210px] px-[3px] py-6 pb-8 max-[1100px]:mx-[5%] max-[760px]:mx-[23px] max-[760px]:py-[19px] max-[760px]:pb-[27px]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#ecdfce] pt-6">
        <div className="flex flex-col gap-2">
          <Brand compact />
          <p className="m-0 text-[10px] text-[#9a8b79]">Share your route. Split your ride.</p>
        </div>
        <div className="flex items-center gap-3">
          {socialLinks.map((social) => (
            <a
              key={social.name}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.name}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e8dfd0] text-[#746452] transition-colors hover:border-[#d9c7b2] hover:text-[#4a3726]"
            >
              {social.icon}
            </a>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-[22px] text-[10px] font-semibold text-[#746452] max-[760px]:gap-[16px]">
        <Link href="/rides">Find a ride</Link>
        <Link href="/requests/new">Post a request</Link>
        <Link href="/#how">How it works</Link>
        <Link href="/login">Log in</Link>
        <Link href="/register">Sign up</Link>
        <a href="mailto:hello@waypadi.com">Contact</a>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[9px] text-[#aa9b8a]">© 2026 WayPadi</span>
      </div>
    </footer>
  );
}
