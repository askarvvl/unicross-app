import Image from 'next/image';
import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-dark text-white">
      {/* Background effects — same as landing page */}
      <div className="hero-gradient noise-overlay absolute inset-0" />

      {/* Nav */}
      <nav className="relative z-20 border-b border-border-dark/50 bg-dark/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/">
            <Image
              src="/images/unicross-logo.png"
              alt="UniCross"
              width={160}
              height={30}
              className="h-6 w-auto md:h-7"
              priority
            />
          </Link>
          <Link
            href="/"
            className="text-sm font-medium uppercase tracking-wider text-muted transition-colors hover:text-primary"
          >
            Back to Home
          </Link>
        </div>
      </nav>

      {/* Content */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-16 md:py-24">
        <div className="w-full max-w-md">{children}</div>
      </div>

      {/* Footer */}
      <div className="relative z-10 border-t border-border-dark/50 px-6 py-6 text-center text-sm text-muted">
        &copy; {new Date().getFullYear()} UniCross. All rights reserved.
      </div>
    </div>
  );
}
