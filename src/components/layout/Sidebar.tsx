'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    href: '/profile',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: 'Universities',
    href: '/universities',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M12 3L2 9l10 6 10-6-10-6z" />
        <path d="M2 17l10 6 10-6" />
        <path d="M2 13l10 6 10-6" />
      </svg>
    ),
  },
  {
    label: 'AI Match',
    href: '/match',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z" />
        <path d="M12 16v-4M12 8h.01" />
        <path d="M8 12l4-4 4 4" />
      </svg>
    ),
  },
  {
    label: 'Applications',
    href: '/applications',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="M9 14l2 2 4-4" />
      </svg>
    ),
  },
  {
    label: 'Essay Coach',
    href: '/essay-coach',
    icon: (
      <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-full w-64 flex-col border-r border-border-dark bg-dark lg:flex">
      <div className="flex h-16 items-center border-b border-border-dark/50 px-6">
        <Link href="/">
          <Image
            src="/images/unicross-logo.png"
            alt="UniCross"
            width={140}
            height={26}
            className="h-6 w-auto"
            priority
          />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted hover:bg-dark-lighter hover:text-white'
              }`}
            >
              <span className={isActive ? 'text-primary' : 'text-muted'}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border-dark/50 p-4">
        <div className="rounded-xl border border-border-dark bg-dark-card p-4">
          <p className="text-xs font-semibold text-white">Upgrade to Pro</p>
          <p className="mt-1 text-xs text-muted">Unlock AI matching & essay coach</p>
          <button className="mt-3 w-full rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-hover">
            Upgrade — $9.99/mo
          </button>
        </div>
      </div>
    </aside>
  );
}
