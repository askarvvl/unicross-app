'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { US_STATES } from '@/lib/data/usStates';

// ─── Types ──────────────────────────────────────────────────────────

type UserType = 'student' | 'parent';
type EnglishTest = 'toefl' | 'ielts' | 'duolingo' | 'none';

interface OnboardingData {
  // Step 1
  userType: UserType | null;
  // Step 2
  fullName: string;
  dateOfBirth: string;
  gender: string;
  citizenship: string;
  // Step 3
  gpa: string;
  gpaScale: string;
  satScore: string;
  englishTest: EnglishTest | null;
  testScore: string;
  // Step 4
  intendedMajors: string[];
  intendedDegree: string;
  startSemester: string;
  /**
   * Two-letter US state code for the student's preferred location, or empty
   * string for "no preference". Drives the geographic proximity factor in
   * the matcher — same state = 100, coast-to-coast = ~10.
   */
  preferredUsState: string;
  // Step 5
  budgetMin: string;
  budgetMax: string;
  needFinancialAid: boolean | null;
  scholarshipInterest: boolean | null;
}

const INITIAL_DATA: OnboardingData = {
  userType: null,
  fullName: '',
  dateOfBirth: '',
  gender: '',
  citizenship: '',
  gpa: '',
  gpaScale: '4.0',
  satScore: '',
  englishTest: null,
  testScore: '',
  intendedMajors: [],
  intendedDegree: '',
  startSemester: '',
  preferredUsState: '',
  budgetMin: '',
  budgetMax: '',
  needFinancialAid: null,
  scholarshipInterest: null,
};

const STORAGE_KEY = 'unicross_onboarding_progress';
const COMPLETED_KEY = 'unicross_onboarding_completed';
const PROFILE_OVERRIDE_KEY = 'unicross_profile_override';
const PROFILE_EVENT = 'unicross:profile-updated';

const TOTAL_STEPS = 5;

// ─── Profile mapping ────────────────────────────────────────────────
// Maps the onboarding wizard answers into the shape the profile page expects.
// Called on every keystroke so the profile page updates live.

export function mapOnboardingToProfile(data: OnboardingData): Record<string, unknown> {
  return {
    full_name: data.fullName || undefined,
    country_of_origin: data.citizenship || undefined,
    date_of_birth: data.dateOfBirth || undefined,
    gender: data.gender || undefined,
    gpa_original: data.gpa ? parseFloat(data.gpa) : undefined,
    gpa_scale: data.gpaScale || '4.0',
    sat_score: data.satScore ? parseInt(data.satScore) : undefined,
    toefl_score:
      data.englishTest === 'toefl' && data.testScore
        ? parseInt(data.testScore)
        : undefined,
    ielts_score:
      data.englishTest === 'ielts' && data.testScore
        ? parseFloat(data.testScore)
        : undefined,
    duolingo_score:
      data.englishTest === 'duolingo' && data.testScore
        ? parseInt(data.testScore)
        : undefined,
    preferred_countries: ['USA'],
    preferred_us_state: data.preferredUsState || undefined,
    preferred_majors: data.intendedMajors.length > 0 ? data.intendedMajors : undefined,
    intended_degree: data.intendedDegree || undefined,
    start_semester: data.startSemester || undefined,
    budget_min: data.budgetMin ? parseInt(data.budgetMin) : undefined,
    budget_max: data.budgetMax ? parseInt(data.budgetMax) : undefined,
    need_financial_aid: data.needFinancialAid ?? undefined,
    scholarship_interest: data.scholarshipInterest ?? undefined,
    user_type: data.userType ?? undefined,
  };
}

// Strip `undefined` fields so we don't overwrite existing values with empty ones.
function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') {
      if (Array.isArray(v) && v.length === 0) continue;
      out[k] = v;
    }
  }
  return out;
}

function saveProfileSnapshot(data: OnboardingData) {
  if (typeof window === 'undefined') return;
  try {
    const full = mapOnboardingToProfile(data);
    const clean = stripUndefined(full);
    localStorage.setItem(PROFILE_OVERRIDE_KEY, JSON.stringify(clean));
    // Also keep the legacy key in sync for any code still reading it.
    localStorage.setItem('unicross_onboarding_profile', JSON.stringify(clean));
    // Same-tab listeners (storage event only fires across tabs).
    window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail: clean }));
  } catch {
    // ignore storage errors
  }
}

// ─── Constants ──────────────────────────────────────────────────────

const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Argentina', 'Armenia', 'Australia',
  'Austria', 'Azerbaijan', 'Bangladesh', 'Belarus', 'Belgium', 'Bolivia',
  'Bosnia and Herzegovina', 'Brazil', 'Bulgaria', 'Cambodia', 'Cameroon',
  'Canada', 'Chile', 'China', 'Colombia', 'Costa Rica', 'Croatia', 'Cuba',
  'Czech Republic', 'Denmark', 'Dominican Republic', 'Ecuador', 'Egypt',
  'El Salvador', 'Estonia', 'Ethiopia', 'Finland', 'France', 'Georgia',
  'Germany', 'Ghana', 'Greece', 'Guatemala', 'Honduras', 'Hungary', 'India',
  'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica',
  'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kosovo', 'Kuwait', 'Kyrgyzstan',
  'Latvia', 'Lebanon', 'Libya', 'Lithuania', 'Malaysia', 'Mexico', 'Moldova',
  'Mongolia', 'Montenegro', 'Morocco', 'Myanmar', 'Nepal', 'Netherlands',
  'New Zealand', 'Nicaragua', 'Nigeria', 'North Macedonia', 'Norway', 'Oman',
  'Pakistan', 'Panama', 'Paraguay', 'Peru', 'Philippines', 'Poland',
  'Portugal', 'Qatar', 'Romania', 'Russia', 'Saudi Arabia', 'Senegal',
  'Serbia', 'Singapore', 'Slovakia', 'Slovenia', 'South Africa', 'South Korea',
  'Spain', 'Sri Lanka', 'Sweden', 'Switzerland', 'Syria', 'Taiwan',
  'Tajikistan', 'Tanzania', 'Thailand', 'Tunisia', 'Turkey', 'Turkmenistan',
  'UAE', 'Uganda', 'Ukraine', 'United Kingdom', 'Uruguay', 'USA',
  'Uzbekistan', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe',
];

const MAJORS = [
  'Computer Science', 'Data Science', 'Electrical Engineering',
  'Mechanical Engineering', 'Civil Engineering', 'Chemical Engineering',
  'Biomedical Engineering', 'Software Engineering', 'Aerospace Engineering',
  'Business Administration', 'Finance', 'Accounting', 'Marketing',
  'Economics', 'International Business', 'Entrepreneurship',
  'Biology', 'Chemistry', 'Physics', 'Mathematics', 'Statistics',
  'Psychology', 'Sociology', 'Political Science', 'International Relations',
  'Philosophy', 'History', 'English Literature', 'Communications',
  'Journalism', 'Film & Media', 'Graphic Design', 'Architecture',
  'Fine Arts', 'Music', 'Theater',
  'Pre-Med / Medicine', 'Nursing', 'Public Health', 'Pharmacy',
  'Law / Pre-Law', 'Education', 'Environmental Science',
  'Information Technology', 'Cybersecurity', 'Artificial Intelligence',
];

const SEMESTERS = [
  'Fall 2026', 'Spring 2027', 'Fall 2027', 'Spring 2028',
];

const BUDGET_RANGES = [
  { label: 'Under $20,000', min: '0', max: '20000' },
  { label: '$20,000 – $35,000', min: '20000', max: '35000' },
  { label: '$35,000 – $50,000', min: '35000', max: '50000' },
  { label: '$50,000 – $65,000', min: '50000', max: '65000' },
  { label: '$65,000 – $80,000', min: '65000', max: '80000' },
  { label: 'Over $80,000', min: '80000', max: '100000' },
];

// ─── Sub-components ─────────────────────────────────────────────────

function ProgressBar({ step }: { step: number }) {
  const pct = (step / TOTAL_STEPS) * 100;

  return (
    <div className="px-8 pt-6">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium uppercase tracking-wider text-muted">
          Step {step} of {TOTAL_STEPS}
        </span>
        <span className="font-bold text-primary">{Math.round(pct)}%</span>
      </div>
      <div className="mt-2 flex gap-1.5">
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
              i < step ? 'bg-primary' : 'bg-dark-lighter'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl font-bold text-white md:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
    </div>
  );
}

function OptionCard({
  selected,
  onClick,
  icon,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-start gap-4 rounded-2xl border p-5 text-left transition-all ${
        selected
          ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10'
          : 'border-border-dark bg-dark-lighter hover:border-slate-light'
      }`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
          selected ? 'bg-primary text-white' : 'bg-dark-card text-muted'
        }`}
      >
        {icon}
      </div>
      <div>
        <p className={`font-semibold ${selected ? 'text-white' : 'text-muted'}`}>{title}</p>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      <div className="ml-auto mt-1 shrink-0">
        <div
          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${
            selected ? 'border-primary bg-primary' : 'border-slate-light'
          }`}
        >
          {selected && (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          )}
        </div>
      </div>
    </button>
  );
}

function MajorSelector({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (majors: string[]) => void;
}) {
  const [search, setSearch] = useState('');

  const filtered = MAJORS.filter(
    (m) =>
      m.toLowerCase().includes(search.toLowerCase()) &&
      !selected.includes(m)
  );

  function addMajor(major: string) {
    if (selected.length < 5) {
      onChange([...selected, major]);
      setSearch('');
    }
  }

  function removeMajor(major: string) {
    onChange(selected.filter((m) => m !== major));
  }

  return (
    <div>
      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {selected.map((major) => (
            <span
              key={major}
              className="flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1.5 text-sm font-medium text-primary"
            >
              {major}
              <button
                onClick={() => removeMajor(major)}
                className="text-primary/60 hover:text-primary"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={selected.length >= 5 ? 'Max 5 majors selected' : 'Search majors...'}
          disabled={selected.length >= 5}
          className="w-full rounded-xl border border-border-dark bg-dark-lighter py-3 pl-10 pr-4 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
        />
      </div>

      {/* Dropdown */}
      {search.length > 0 && filtered.length > 0 && (
        <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-border-dark bg-dark-card p-1">
          {filtered.slice(0, 8).map((major) => (
            <button
              key={major}
              onClick={() => addMajor(major)}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-dark-lighter hover:text-white"
            >
              {major}
            </button>
          ))}
        </div>
      )}

      {/* Popular picks */}
      {search.length === 0 && selected.length === 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-xs text-muted/60">Popular:</span>
          {['Computer Science', 'Business Administration', 'Engineering', 'Economics', 'Biology'].map((m) => (
            <button
              key={m}
              onClick={() => {
                const match = MAJORS.find((major) => major.toLowerCase().includes(m.toLowerCase()));
                if (match) addMajor(match);
              }}
              className="rounded-full border border-border-dark px-3 py-1 text-xs text-muted transition-colors hover:border-primary hover:text-primary"
            >
              {m}
            </button>
          ))}
        </div>
      )}

      <p className="mt-2 text-xs text-muted/60">
        Select up to 5 majors ({selected.length}/5)
      </p>
    </div>
  );
}

// ─── Validation ─────────────────────────────────────────────────────

function validateStep(step: number, data: OnboardingData): string | null {
  switch (step) {
    case 1:
      if (!data.userType) return 'Please select who is filling out this form';
      return null;
    case 2:
      if (!data.fullName.trim()) return 'Full name is required';
      if (!data.dateOfBirth) return 'Date of birth is required';
      if (!data.citizenship) return 'Citizenship is required';
      return null;
    case 3:
      if (!data.gpa || isNaN(Number(data.gpa))) return 'Please enter a valid GPA';
      {
        const gpaNum = Number(data.gpa);
        const maxGpa = data.gpaScale === '4.0' ? 4.0 : data.gpaScale === '5.0' ? 5.0 : 100;
        if (gpaNum < 0 || gpaNum > maxGpa) return `GPA must be between 0 and ${maxGpa}`;
      }
      if (data.satScore && (Number(data.satScore) < 400 || Number(data.satScore) > 1600))
        return 'SAT score must be between 400 and 1600';
      if (data.englishTest && data.englishTest !== 'none' && data.testScore) {
        const score = Number(data.testScore);
        if (data.englishTest === 'toefl' && (score < 0 || score > 120))
          return 'TOEFL score must be between 0 and 120';
        if (data.englishTest === 'ielts' && (score < 0 || score > 9))
          return 'IELTS score must be between 0 and 9.0';
        if (data.englishTest === 'duolingo' && (score < 10 || score > 160))
          return 'Duolingo score must be between 10 and 160';
      }
      return null;
    case 4:
      if (data.intendedMajors.length === 0) return 'Please select at least one major';
      if (!data.intendedDegree) return 'Please select a degree level';
      if (!data.startSemester) return 'Please select your start semester';
      return null;
    case 5:
      if (!data.budgetMin && !data.budgetMax) return 'Please select a budget range';
      if (data.needFinancialAid === null) return 'Please indicate your financial aid needs';
      return null;
    default:
      return null;
  }
}

// ─── Step renderers ─────────────────────────────────────────────────

function Step1({
  data,
  onChange,
}: {
  data: OnboardingData;
  onChange: (d: Partial<OnboardingData>) => void;
}) {
  return (
    <>
      <StepHeader
        title="Welcome to UniCross"
        subtitle="Let's personalize your experience. First, tell us who is filling out this form."
      />
      <div className="space-y-3">
        <OptionCard
          selected={data.userType === 'student'}
          onClick={() => onChange({ userType: 'student' })}
          icon={
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M12 3L2 9l10 6 10-6-10-6z" />
              <path d="M2 17l10 6 10-6" />
              <path d="M2 13l10 6 10-6" />
            </svg>
          }
          title="I am the student"
          description="I'm applying to universities and want to find my best matches"
        />
        <OptionCard
          selected={data.userType === 'parent'}
          onClick={() => onChange({ userType: 'parent' })}
          icon={
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          }
          title="I am the parent / guardian"
          description="I'm helping my child explore university options and applications"
        />
      </div>
    </>
  );
}

function Step2({
  data,
  onChange,
}: {
  data: OnboardingData;
  onChange: (d: Partial<OnboardingData>) => void;
}) {
  const isParent = data.userType === 'parent';
  const whose = isParent ? "Your child's" : 'Your';

  return (
    <>
      <StepHeader
        title="Personal Information"
        subtitle={
          isParent
            ? "Tell us about your child so we can find the best university matches."
            : "Tell us about yourself so we can personalize your university search."
        }
      />
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            {isParent ? "Student's Full Name" : 'Full Name'}
          </label>
          <input
            type="text"
            value={data.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
            placeholder={isParent ? "Your child's full name" : 'Your full name'}
            className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            {whose} Date of Birth
          </label>
          <input
            type="date"
            value={data.dateOfBirth}
            onChange={(e) => onChange({ dateOfBirth: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 [color-scheme:dark]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Gender
          </label>
          <select
            value={data.gender}
            onChange={(e) => onChange({ gender: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            {whose} Citizenship
          </label>
          <select
            value={data.citizenship}
            onChange={(e) => onChange({ citizenship: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Select country</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}

function Step3({
  data,
  onChange,
}: {
  data: OnboardingData;
  onChange: (d: Partial<OnboardingData>) => void;
}) {
  const isParent = data.userType === 'parent';
  const whose = isParent ? "your child's" : 'your';

  const testPlaceholder =
    data.englishTest === 'toefl'
      ? '0–120'
      : data.englishTest === 'ielts'
        ? '0–9.0'
        : data.englishTest === 'duolingo'
          ? '10–160'
          : '';

  return (
    <>
      <StepHeader
        title="Academic Profile"
        subtitle={`Enter ${whose} academic information. This helps us estimate admission chances at top universities.`}
      />
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Current GPA
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              type="number"
              step="0.01"
              value={data.gpa}
              onChange={(e) => onChange({ gpa: e.target.value })}
              placeholder="e.g. 3.75"
              className="w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <select
              value={data.gpaScale}
              onChange={(e) => onChange({ gpaScale: e.target.value })}
              className="shrink-0 rounded-xl border border-border-dark bg-dark-lighter px-3 py-3 text-sm text-white focus:border-primary focus:outline-none"
            >
              <option value="4.0">/ 4.0</option>
              <option value="5.0">/ 5.0</option>
              <option value="100">/ 100</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            SAT Score <span className="normal-case text-muted/60">(optional)</span>
          </label>
          <input
            type="number"
            value={data.satScore}
            onChange={(e) => onChange({ satScore: e.target.value })}
            placeholder="400–1600"
            className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            English Proficiency Test
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([
              { value: 'toefl', label: 'TOEFL' },
              { value: 'ielts', label: 'IELTS' },
              { value: 'duolingo', label: 'Duolingo' },
              { value: 'none', label: 'None yet' },
            ] as const).map((opt) => (
              <button
                key={opt.value}
                onClick={() =>
                  onChange({ englishTest: opt.value, testScore: opt.value === 'none' ? '' : data.testScore })
                }
                className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                  data.englishTest === opt.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {data.englishTest && data.englishTest !== 'none' && (
          <div className="animate-fade-up">
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">
              {data.englishTest.toUpperCase()} Score <span className="normal-case text-muted/60">(optional)</span>
            </label>
            <input
              type="number"
              step={data.englishTest === 'ielts' ? '0.5' : '1'}
              value={data.testScore}
              onChange={(e) => onChange({ testScore: e.target.value })}
              placeholder={testPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        )}
      </div>
    </>
  );
}

function Step4({
  data,
  onChange,
}: {
  data: OnboardingData;
  onChange: (d: Partial<OnboardingData>) => void;
}) {
  const isParent = data.userType === 'parent';

  return (
    <>
      <StepHeader
        title="Study Preferences"
        subtitle={
          isParent
            ? "Tell us what your child is looking for in their university experience."
            : "Tell us what you're looking for in your university experience."
        }
      />
      <div className="space-y-5">
        {/* Target country — USA only */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Target Country
          </label>
          <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-border-dark bg-dark-lighter px-4 py-3">
            <span className="text-lg">🇺🇸</span>
            <span className="text-sm font-medium text-white">United States of America</span>
            <span className="ml-auto rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
              Only
            </span>
          </div>
          <p className="mt-1.5 text-xs text-muted/60">
            UniCross currently focuses exclusively on US universities. More countries coming soon.
          </p>
        </div>

        {/* Preferred US state — powers geographic proximity scoring. Not
            required; "No preference" lets the matcher fall back to a neutral
            country-level score so every US school isn't rated identically. */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Where in the US would you like to study?
          </label>
          <p className="mt-1 text-xs text-muted/70">
            We&apos;ll rank schools closer to this state higher on location fit.
          </p>
          <select
            value={data.preferredUsState}
            onChange={(e) => onChange({ preferredUsState: e.target.value })}
            className="mt-2 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">No preference — anywhere in the US</option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        {/* Intended majors */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Intended Major / Faculty
          </label>
          <div className="mt-1.5">
            <MajorSelector
              selected={data.intendedMajors}
              onChange={(majors) => onChange({ intendedMajors: majors })}
            />
          </div>
        </div>

        {/* Degree level */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Degree Level
          </label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[
              { value: 'bachelor', label: "Bachelor's" },
              { value: 'master', label: "Master's" },
              { value: 'phd', label: 'PhD' },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => onChange({ intendedDegree: opt.value })}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                  data.intendedDegree === opt.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Start semester */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Planned Start Semester
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SEMESTERS.map((sem) => (
              <button
                key={sem}
                onClick={() => onChange({ startSemester: sem })}
                className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                  data.startSemester === sem
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
                }`}
              >
                {sem}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Step5({
  data,
  onChange,
}: {
  data: OnboardingData;
  onChange: (d: Partial<OnboardingData>) => void;
}) {
  const isParent = data.userType === 'parent';

  return (
    <>
      <StepHeader
        title="Budget & Financial"
        subtitle={
          isParent
            ? "Help us understand your family's financial considerations for university."
            : "Help us understand your financial considerations so we can suggest realistic options."
        }
      />
      <div className="space-y-5">
        {/* Budget range */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Annual Tuition Budget (USD)
          </label>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {BUDGET_RANGES.map((range) => (
              <button
                key={range.label}
                onClick={() => onChange({ budgetMin: range.min, budgetMax: range.max })}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                  data.budgetMin === range.min && data.budgetMax === range.max
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>

        {/* Financial aid */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            {isParent ? 'Does your child need' : 'Do you need'} financial aid?
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              onClick={() => onChange({ needFinancialAid: true })}
              className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                data.needFinancialAid === true
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
              }`}
            >
              Yes, financial aid is important
            </button>
            <button
              onClick={() => onChange({ needFinancialAid: false })}
              className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                data.needFinancialAid === false
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
              }`}
            >
              No, I can cover full cost
            </button>
          </div>
        </div>

        {/* Scholarship */}
        <div>
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Interested in scholarships?
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              onClick={() => onChange({ scholarshipInterest: true })}
              className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                data.scholarshipInterest === true
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
              }`}
            >
              Yes, show me scholarships
            </button>
            <button
              onClick={() => onChange({ scholarshipInterest: false })}
              className={`rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                data.scholarshipInterest === false
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border-dark bg-dark-lighter text-muted hover:border-slate-light hover:text-white'
              }`}
            >
              No, not right now
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Main component ─────────────────────────────────────────────────

export default function OnboardingModal({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OnboardingData>(INITIAL_DATA);
  const [error, setError] = useState<string | null>(null);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [isExiting, setIsExiting] = useState(false);

  // Debounce the expensive localStorage write + custom event dispatch so
  // typing doesn't thrash the profile page on every keystroke.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load saved progress from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { step: number; data: OnboardingData };
        setStep(parsed.step);
        setData(parsed.data);
        // Re-sync the profile snapshot from whatever was already in progress.
        saveProfileSnapshot(parsed.data);
      }
    } catch {
      // ignore parse errors
    }
    // Cleanup any pending debounced save on unmount.
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  // Persist progress to localStorage
  const persistProgress = useCallback((newStep: number, newData: OnboardingData) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ step: newStep, data: newData })
      );
    } catch {
      // ignore storage errors
    }
  }, []);

  function handleChange(updates: Partial<OnboardingData>) {
    const newData = { ...data, ...updates };
    setData(newData);
    setError(null);
    persistProgress(step, newData);
    // Debounce profile snapshot — only commit 400ms after the last keystroke.
    // This avoids re-rendering the profile page on every character.
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveProfileSnapshot(newData), 400);
  }

  function handleNext() {
    const validationError = validateStep(step, data);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);

    if (step === TOTAL_STEPS) {
      handleFinish();
      return;
    }

    setDirection('forward');
    const next = step + 1;
    setStep(next);
    persistProgress(next, data);
  }

  function handleBack() {
    if (step <= 1) return;
    setError(null);
    setDirection('backward');
    const prev = step - 1;
    setStep(prev);
    persistProgress(prev, data);
  }

  function handleFinish() {
    // Cancel any pending debounced save and flush the final snapshot now.
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    saveProfileSnapshot(data);
    try {
      localStorage.setItem(COMPLETED_KEY, 'true');
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }

    // Animate out
    setIsExiting(true);
    setTimeout(() => onComplete(), 400);
  }

  function handleSkip() {
    try {
      localStorage.setItem(COMPLETED_KEY, 'true');
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setIsExiting(true);
    setTimeout(() => onComplete(), 400);
  }

  const stepContent = () => {
    switch (step) {
      case 1:
        return <Step1 data={data} onChange={handleChange} />;
      case 2:
        return <Step2 data={data} onChange={handleChange} />;
      case 3:
        return <Step3 data={data} onChange={handleChange} />;
      case 4:
        return <Step4 data={data} onChange={handleChange} />;
      case 5:
        return <Step5 data={data} onChange={handleChange} />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-400 ${
        isExiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-dark/95 backdrop-blur-md" />

      {/* Hero gradient behind modal */}
      <div className="hero-gradient pointer-events-none absolute inset-0" />

      {/* Modal container */}
      <div
        className={`relative z-10 mx-4 w-full max-w-xl transition-all duration-400 ${
          isExiting ? 'translate-y-8 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Skip button */}
        <div className="mb-4 flex justify-end">
          <button
            onClick={handleSkip}
            className="text-sm text-muted/60 transition-colors hover:text-muted"
          >
            Skip for now
          </button>
        </div>

        {/* Card */}
        <div className="overflow-hidden rounded-2xl border border-border-dark bg-dark-card shadow-xl">
          {/* Progress bar */}
          <ProgressBar step={step} />

          {/* Step content */}
          <div
            key={step}
            className="px-8 pb-2 pt-6"
            style={{
              animation: `${direction === 'forward' ? 'slideInRight' : 'slideInLeft'} 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards`,
            }}
          >
            {stepContent()}
          </div>

          {/* Error */}
          {error && (
            <div className="mx-8 mt-2 rounded-lg border border-error/30 bg-error/10 px-4 py-2.5 text-sm text-error">
              {error}
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between px-8 pb-8 pt-6">
            <button
              onClick={handleBack}
              disabled={step === 1}
              className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-medium transition-all ${
                step === 1
                  ? 'cursor-not-allowed text-muted/30'
                  : 'text-muted hover:bg-dark-lighter hover:text-white'
              }`}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <button
              onClick={handleNext}
              className="flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
            >
              {step === TOTAL_STEPS ? 'Finish' : 'Continue'}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                {step === TOTAL_STEPS ? (
                  <path d="M20 6L9 17l-5-5" />
                ) : (
                  <>
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
