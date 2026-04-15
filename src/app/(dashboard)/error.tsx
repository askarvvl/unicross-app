'use client';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-error/10">
          <svg width="32" height="32" fill="none" stroke="#E74C3C" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
        </div>
        <h2 className="mt-4 text-lg font-bold text-white">Something went wrong</h2>
        <p className="mt-1 text-sm text-muted">{error.message || 'An unexpected error occurred'}</p>
        <button
          onClick={reset}
          className="mt-4 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
