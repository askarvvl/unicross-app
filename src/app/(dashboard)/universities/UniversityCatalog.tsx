'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { UniversityDisplay } from '@/lib/utils/universities';

const TYPE_FILTERS = ['All', 'Private', 'Public'] as const;
const RATE_FILTERS = [
  { label: 'All', min: 0, max: 100 },
  { label: '<10%', min: 0, max: 10 },
  { label: '10-30%', min: 10, max: 30 },
  { label: '30-50%', min: 30, max: 50 },
  { label: '50%+', min: 50, max: 100 },
];

function formatCurrency(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

export default function UniversityCatalog({ universities }: { universities: UniversityDisplay[] }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [rateFilter, setRateFilter] = useState(0);
  const [showCount, setShowCount] = useState(24);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const rate = RATE_FILTERS[rateFilter];

    return universities.filter((u) => {
      if (typeFilter !== 'All' && u.type !== typeFilter) return false;
      if (u.acceptance_rate < rate.min || u.acceptance_rate > rate.max) return false;
      if (q) {
        const match =
          u.name.toLowerCase().includes(q) ||
          u.location.toLowerCase().includes(q) ||
          u.popular_majors.some((m) => m.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [universities, search, typeFilter, rateFilter]);

  const visible = filtered.slice(0, showCount);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">University Catalog</h1>
        <p className="mt-1 text-sm text-muted">
          Browse and compare {universities.length} universities
        </p>
      </div>

      {/* Search + Filters */}
      <div className="rounded-2xl border border-border-dark bg-dark-card p-4">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-border-dark bg-dark-lighter py-3 pl-10 pr-4 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Search by name, location, or major..."
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {TYPE_FILTERS.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                typeFilter === t ? 'bg-primary text-white' : 'bg-dark-lighter text-muted hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
          <span className="mx-1 border-l border-border-dark" />
          {RATE_FILTERS.map((r, i) => (
            <button
              key={r.label}
              onClick={() => setRateFilter(i)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                rateFilter === i ? 'bg-slate-light text-white' : 'bg-dark-lighter text-muted hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted">{filtered.length} universities found</p>

      {/* Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((u) => (
          <Link
            key={u.slug}
            href={`/universities/${u.slug}`}
            className="group flex flex-col rounded-2xl border border-border-dark bg-dark-card p-5 transition-colors hover:border-primary/40"
          >
            <div className="flex items-start gap-3">
              <Image
                src={u.logo_url}
                alt={u.name}
                width={44}
                height={44}
                sizes="44px"
                loading="lazy"
                className="h-11 w-11 rounded-xl object-contain"
              />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-white group-hover:text-primary">{u.name}</h3>
                <p className="text-xs text-muted">{u.location}</p>
              </div>
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">
                #{u.rank}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-dark-lighter p-2 text-center">
                <p className="text-xs text-muted">Tuition</p>
                <p className="text-xs font-semibold text-white">{formatCurrency(u.tuition_international)}</p>
              </div>
              <div className="rounded-lg bg-dark-lighter p-2 text-center">
                <p className="text-xs text-muted">Accept</p>
                <p className="text-xs font-semibold text-white">{u.acceptance_rate}%</p>
              </div>
              <div className="rounded-lg bg-dark-lighter p-2 text-center">
                <p className="text-xs text-muted">Type</p>
                <p className="text-xs font-semibold text-white">{u.type}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {u.popular_majors.slice(0, 3).map((m) => (
                <span key={m} className="rounded-full bg-dark-lighter px-2 py-0.5 text-[11px] text-muted">
                  {m}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>

      {showCount < filtered.length && (
        <div className="text-center">
          <button
            onClick={() => setShowCount((c) => c + 24)}
            className="rounded-xl border border-border-dark px-8 py-2.5 text-sm font-medium text-muted transition-colors hover:border-slate-light hover:bg-dark-lighter hover:text-white"
          >
            Load More ({filtered.length - showCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
