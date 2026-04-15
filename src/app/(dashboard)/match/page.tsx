'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import type { MatchResult, MatchResultSet, Student } from '@/types';
import { convertGpaTo4Scale } from '@/lib/utils/gpa-converter';
import {
  loadDemoProfile,
  subscribeToProfileUpdates,
} from '@/lib/utils/demoProfile';

// ─── Sub-components ─────────────────────────────────────────────────

function CircularScore({
  score,
  size = 64,
  strokeWidth = 5,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 75
      ? 'stroke-success'
      : score >= 50
        ? 'stroke-primary'
        : 'stroke-error';

  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        className="stroke-dark-lighter"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        className={`${color} transition-all duration-700`}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 fill-white text-sm font-bold"
        style={{ transformOrigin: 'center' }}
      >
        {score}
      </text>
    </svg>
  );
}

function CategoryBadge({ category }: { category: MatchResult['category'] }) {
  const styles = {
    strong_fit: 'bg-success/10 text-success',
    target: 'bg-primary/10 text-primary',
    reach: 'bg-error/10 text-error',
  } as const;
  const labels = {
    strong_fit: 'Strong Fit',
    target: 'Target',
    reach: 'Reach',
  } as const;

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${styles[category]}`}
    >
      {labels[category]}
    </span>
  );
}

function FactorBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 75
      ? 'bg-success'
      : value >= 50
        ? 'bg-primary'
        : value >= 30
          ? 'bg-warning'
          : 'bg-error';

  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-muted">{label}</span>
        <span className="font-bold text-white">{value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-dark-lighter">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function MatchCard({ result }: { result: MatchResult }) {
  const slug = result.university_id;

  return (
    <div className="rounded-2xl border border-border-dark bg-dark-card p-6 transition-all hover:border-primary/30">
      <div className="flex items-start gap-4">
        <CircularScore score={result.match_score} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/universities/${slug}`}
              className="text-base font-bold text-white hover:text-primary"
            >
              {result.university_name}
            </Link>
            <CategoryBadge category={result.category} />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {result.explanation}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border-dark pt-4 md:grid-cols-4">
        <FactorBar label="Academic" value={result.factors.academic} />
        <FactorBar label="Financial" value={result.factors.financial} />
        <FactorBar label="Program" value={result.factors.program} />
        <FactorBar label="Location" value={result.factors.location} />
      </div>
    </div>
  );
}

// ─── Tier section ──────────────────────────────────────────────────

const TIER_DOT: Record<'top' | 'mid' | 'low', string> = {
  top: 'bg-success',
  mid: 'bg-primary',
  low: 'bg-error',
};

function TierSection({
  tier,
  count,
  title,
  description,
  emptyMessage,
  children,
}: {
  tier: 'top' | 'mid' | 'low';
  count: number;
  title: string;
  description: string;
  emptyMessage: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <div className={`h-3 w-3 rounded-full ${TIER_DOT[tier]}`} />
        <h2 className="text-lg font-bold text-white">
          {title} ({count})
        </h2>
      </div>
      {count > 0 ? (
        <>
          <p className="mb-3 text-sm text-muted">{description}</p>
          <div className="space-y-4">{children}</div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-border-dark bg-dark-card/40 p-5 text-sm leading-relaxed text-muted">
          {emptyMessage}
        </div>
      )}
    </section>
  );
}

function summaryHeadline(topN: number, midN: number, lowN: number): string {
  const total = topN + midN + lowN;
  if (total === 0) return 'No matches could be generated';

  // If one tier dominates, highlight it — this is the "strong profile =
  // mostly top matches, weak profile = mostly reaches" messaging the user
  // asked for.
  if (topN > 0 && midN === 0 && lowN === 0) {
    return `Your profile is a strong fit for ${topN} ${topN === 1 ? 'university' : 'universities'}`;
  }
  if (lowN > 0 && topN === 0 && midN === 0) {
    return `Every match we found is a reach — you may want to broaden your search`;
  }
  if (topN >= midN && topN >= lowN) {
    return `You're a strong fit for most of your matches (${total} total)`;
  }
  if (lowN > topN && lowN > midN) {
    return `Most of your matches are reaches (${total} total)`;
  }
  return `We found ${total} matches tailored to your profile`;
}

function SpinnerIcon() {
  return (
    <svg
      className="h-8 w-8 animate-spin text-primary"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

// ─── Main page ──────────────────────────────────────────────────────

type ViewState = 'idle' | 'loading' | 'results' | 'error';

export default function MatchPage() {
  const [viewState, setViewState] = useState<ViewState>('idle');
  const [top, setTop] = useState<MatchResult[]>([]);
  const [mid, setMid] = useState<MatchResult[]>([]);
  const [low, setLow] = useState<MatchResult[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [profile, setProfile] = useState<Partial<Student> | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    const isDemo =
      typeof window !== 'undefined' &&
      localStorage.getItem('unicross_demo') === 'true';

    if (isDemo) {
      // Load merged demo profile (defaults + onboarding / profile-page edits)
      setProfile(loadDemoProfile());
      setProfileLoading(false);

      // Re-sync whenever the user edits their profile or finishes onboarding.
      // Also clear stale results so they re-run the matcher with new data.
      const unsubscribe = subscribeToProfileUpdates(() => {
        setProfile(loadDemoProfile());
        setViewState('idle');
        setTop([]);
        setMid([]);
        setLow([]);
      });

      return unsubscribe;
    }

    fetch('/api/profile')
      .then((res) => res.json())
      .then((data) => {
        if (data.data) setProfile(data.data);
      })
      .catch(() => {})
      .finally(() => setProfileLoading(false));
  }, []);

  const profileReady =
    profile?.gpa_original !== undefined &&
    profile?.gpa_original !== null &&
    (profile?.preferred_countries ?? []).length > 0;

  async function handleMatch() {
    if (!profile) return;

    setViewState('loading');
    setErrorMsg('');

    try {
      // Convert GPA to 4.0 scale
      let gpaConverted = profile.gpa_converted ?? 0;
      if (
        profile.gpa_original !== undefined &&
        profile.gpa_original !== null &&
        profile.gpa_scale
      ) {
        const conversion = convertGpaTo4Scale(
          profile.gpa_original,
          profile.gpa_scale as '4.0' | '5.0' | '10.0' | '100' | 'percentage'
        );
        gpaConverted = conversion.converted;
      }

      // Zod in the API route clamps gpa_converted to [0, 4]. Belt-and-braces.
      gpaConverted = Math.max(0, Math.min(4, gpaConverted));

      const payload = {
        gpa_converted: gpaConverted,
        toefl_score: profile.toefl_score ?? undefined,
        ielts_score: profile.ielts_score ?? undefined,
        sat_score: profile.sat_score ?? undefined,
        preferred_countries:
          (profile.preferred_countries ?? []).length > 0
            ? profile.preferred_countries
            : ['USA'],
        // Drives the matcher's location factor. When present, US schools are
        // scored by great-circle distance from this state; when absent, every
        // US school gets a neutral 70 so location isn't secretly 100 for all.
        preferred_us_state: profile.preferred_us_state ?? undefined,
        preferred_majors: profile.preferred_majors ?? [],
        budget_min: profile.budget_min ?? undefined,
        budget_max: profile.budget_max ?? undefined,
        intended_degree: profile.intended_degree ?? 'bachelor',
      };

      const res = await fetch('/api/match-universities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await res.json();

      if (!res.ok || body.error) {
        throw new Error(body.error ?? 'Matching failed');
      }

      const resultSet = body.data as MatchResultSet;
      setTop(resultSet.top ?? []);
      setMid(resultSet.mid ?? []);
      setLow(resultSet.low ?? []);
      setViewState('results');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Something went wrong'
      );
      setViewState('error');
    }
  }

  const totalResults = top.length + mid.length + low.length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Hero */}
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          AI University Matcher
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Our matching algorithm analyzes your academic profile, test scores,
          budget, and preferences against 100+ universities and sorts them
          into{' '}
          <strong className="text-success">strong fits</strong>,{' '}
          <strong className="text-primary">targets</strong>, and{' '}
          <strong className="text-error">reaches</strong> based on how well
          your profile aligns — not on a forced 3-3-3 split.
        </p>
      </div>

      {/* Idle state */}
      {viewState === 'idle' && (
        <div className="rounded-2xl border border-border-dark bg-dark-card p-8">
          <div className="mx-auto max-w-lg text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15">
              <svg
                width="32"
                height="32"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 24 24"
                className="text-primary"
              >
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z" />
                <path d="M8 12l4-4 4 4" />
                <path d="M12 16V8" />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-bold text-white">
              How It Works
            </h2>
            <div className="mt-4 space-y-3 text-left text-sm text-muted">
              <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  1
                </span>
                <span>
                  We score each university on <strong className="text-white">four factors</strong>:
                  academic fit, financial fit, program match, and location
                  preference.
                </span>
              </div>
              <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  2
                </span>
                <span>
                  Each school is placed into{' '}
                  <strong className="text-success">Strong Fit</strong>,{' '}
                  <strong className="text-primary">Target</strong>, or{' '}
                  <strong className="text-error">Reach</strong> based on your
                  real match score — hyper-selective schools are always
                  honest reaches, even if the rest of your profile is perfect.
                </span>
              </div>
              <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  3
                </span>
                <span>
                  AI generates a personalized explanation for each match,
                  referencing your specific profile.
                </span>
              </div>
            </div>

            {profileLoading ? (
              <div className="mt-6 flex justify-center">
                <SpinnerIcon />
              </div>
            ) : !profileReady ? (
              <div className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-white">
                <p className="font-semibold">Complete your profile first</p>
                <p className="mt-1 text-muted">
                  We need at least your GPA and preferred countries to run the
                  matcher.
                </p>
                <Link
                  href="/profile"
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
                >
                  Go to Profile
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </Link>
              </div>
            ) : (
              <button
                onClick={handleMatch}
                className="mt-6 flex items-center gap-2 mx-auto rounded-full bg-primary px-8 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
              >
                Find My Matches
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading state */}
      {viewState === 'loading' && (
        <div className="rounded-2xl border border-border-dark bg-dark-card p-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <SpinnerIcon />
            <div>
              <p className="text-lg font-bold text-white">
                Analyzing your profile...
              </p>
              <p className="mt-1 text-sm text-muted">
                Scoring your fit against 100+ universities and generating
                personalized insights. This may take 15-30 seconds.
              </p>
            </div>
            <div className="mt-2 h-1.5 w-64 overflow-hidden rounded-full bg-dark-lighter">
              <div className="h-full animate-pulse rounded-full bg-primary/60" style={{ width: '60%' }} />
            </div>
          </div>
        </div>
      )}

      {/* Error state */}
      {viewState === 'error' && (
        <div className="rounded-2xl border border-border-dark bg-dark-card p-8">
          <div className="mx-auto max-w-md text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-error/10">
              <svg
                width="28"
                height="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
                className="text-error"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </div>
            <p className="mt-4 text-lg font-bold text-white">
              Matching failed
            </p>
            <p className="mt-1 text-sm text-muted">{errorMsg}</p>
            <button
              onClick={() => setViewState('idle')}
              className="mt-4 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {viewState === 'results' && (
        <>
          {/* Summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-dark bg-dark-card p-6">
            <div>
              <p className="text-lg font-bold text-white">
                {summaryHeadline(top.length, mid.length, low.length)}
              </p>
              <p className="mt-1 text-sm text-muted">
                {top.length} strong fit{top.length === 1 ? '' : 's'},{' '}
                {mid.length} target{mid.length === 1 ? '' : 's'},{' '}
                {low.length} reach{low.length === 1 ? '' : 'es'}
              </p>
            </div>
            <button
              onClick={handleMatch}
              className="rounded-xl border border-border-dark px-5 py-2 text-sm font-medium text-muted transition-colors hover:border-slate-light hover:bg-dark-lighter hover:text-white"
            >
              Re-run Matching
            </button>
          </div>

          {/* Top Match — strongest realistic fits */}
          <TierSection
            tier="top"
            count={top.length}
            title="Top Match — Strong Fits"
            description="Universities where your profile aligns well with typical admits."
            emptyMessage="No strong fits yet. Your top options are landing in Target or Reach — strengthening your GPA or test scores would unlock more."
          >
            {top.map((r) => (
              <MatchCard key={r.university_id} result={r} />
            ))}
          </TierSection>

          {/* Mid Match — solid realistic backups */}
          <TierSection
            tier="mid"
            count={mid.length}
            title="Mid Match — Targets"
            description="Reasonable fits where your profile is in the ballpark of typical admits."
            emptyMessage={
              top.length > 0
                ? 'No targets — your profile is either a strong fit or a reach for the schools we scored.'
                : 'No targets yet. Try broadening your preferred countries or majors to surface more options.'
            }
          >
            {mid.map((r) => (
              <MatchCard key={r.university_id} result={r} />
            ))}
          </TierSection>

          {/* Low Match — reach / stretch options */}
          <TierSection
            tier="low"
            count={low.length}
            title="Low Match — Reaches"
            description="Ambitious picks. Possible with a very strong application, but not a bet you can count on."
            emptyMessage="No reaches — every school we scored is a Strong Fit or Target for your profile. Nice."
          >
            {low.map((r) => (
              <MatchCard key={r.university_id} result={r} />
            ))}
          </TierSection>

          {totalResults === 0 && (
            <div className="rounded-2xl border border-border-dark bg-dark-card p-8 text-center">
              <p className="text-lg font-bold text-white">
                No matches could be generated
              </p>
              <p className="mt-1 text-sm text-muted">
                Try updating your profile with more details (test scores,
                preferred majors, or countries) and re-run the matcher.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
