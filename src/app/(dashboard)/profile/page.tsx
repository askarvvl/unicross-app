'use client';

import { useState, useEffect } from 'react';
import type { Student } from '@/types';
import {
  loadDemoProfile,
  saveDemoProfile,
  subscribeToProfileUpdates,
} from '@/lib/utils/demoProfile';
import { US_STATES } from '@/lib/data/usStates';

const COUNTRIES = [
  'Kyrgyzstan', 'Kazakhstan', 'Uzbekistan', 'Tajikistan', 'Turkmenistan',
  'Russia', 'China', 'India', 'Turkey', 'South Korea', 'Japan', 'Vietnam',
  'Nigeria', 'Ghana', 'Kenya', 'Brazil', 'Mexico', 'Colombia', 'Other',
];

// UniCross only supports US universities today, so `preferred_countries`
// is always `['USA']` behind the scenes. Student-facing preference is
// narrowed to the US state they want to study in — drives geographic
// proximity scoring in the matcher.
const DEFAULT_PREFERRED_COUNTRIES = ['USA'] as const;

const GPA_SCALES = [
  { value: '4.0', label: '4.0 Scale' },
  { value: '5.0', label: '5.0 Scale' },
  { value: '100', label: 'Percentage (0-100)' },
];

const DEGREES = [
  { value: 'bachelor', label: "Bachelor's Degree" },
  { value: 'master', label: "Master's Degree" },
  { value: 'phd', label: 'PhD' },
];

function isDemoMode(): boolean {
  return (
    typeof window !== 'undefined' &&
    localStorage.getItem('unicross_demo') === 'true'
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Partial<Student>>({
    full_name: '',
    email: '',
    country_of_origin: '',
    gpa_original: undefined,
    gpa_scale: '4.0',
    toefl_score: undefined,
    ielts_score: undefined,
    sat_score: undefined,
    interests: [],
    preferred_countries: [...DEFAULT_PREFERRED_COUNTRIES],
    preferred_us_state: null,
    preferred_majors: [],
    budget_min: undefined,
    budget_max: undefined,
    intended_degree: 'bachelor',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [majorInput, setMajorInput] = useState('');

  const completeness = calculateCompleteness(profile);

  function calculateCompleteness(p: Partial<Student>): number {
    // Countries are auto-set to ['USA'] so they don't contribute to the
    // completeness score. `preferred_us_state` is the real preference
    // input and takes its slot in the checklist.
    const fields = [
      p.full_name, p.country_of_origin, p.gpa_original,
      p.preferred_us_state, p.preferred_majors?.length,
      p.budget_max, p.intended_degree,
    ];
    const filled = fields.filter((v) => v !== undefined && v !== null && v !== '' && v !== 0);
    return Math.round((filled.length / fields.length) * 100);
  }

  function updateField<K extends keyof Student>(key: K, value: Student[K]) {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  function addMajor() {
    if (!majorInput.trim()) return;
    const current = (profile.preferred_majors ?? []) as string[];
    if (!current.includes(majorInput.trim())) {
      updateField('preferred_majors', [...current, majorInput.trim()]);
    }
    setMajorInput('');
  }

  function removeMajor(major: string) {
    updateField('preferred_majors', (profile.preferred_majors ?? []).filter((m) => m !== major));
  }

  async function handleSave() {
    setSaving(true);
    try {
      // Always force preferred_countries to ['USA'] on save — the UI no
      // longer exposes the multi-country toggle since UniCross only covers
      // US schools. The matcher still reads this field, so we keep it
      // populated behind the scenes.
      const payload: Partial<Student> = {
        ...profile,
        preferred_countries: [...DEFAULT_PREFERRED_COUNTRIES],
      };

      if (isDemoMode()) {
        // Demo mode never hits the backend. Persist edits to localStorage
        // so the onboarding gate and match page see them on next render.
        saveDemoProfile(payload);
        setSaved(true);
        // Visually reset the "Saved!" state after a beat.
        setTimeout(() => setSaved(false), 1500);
        return;
      }

      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to save');
      setSaved(true);
    } catch {
      // TODO: show error toast
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (isDemoMode()) {
      // Initial load: demo profile merged with any onboarding override
      setProfile(loadDemoProfile());

      // Live updates: re-merge whenever onboarding or another tab writes
      // new data. subscribeToProfileUpdates wires up storage / custom
      // event / focus listeners and returns an unsubscribe fn.
      const unsubscribe = subscribeToProfileUpdates(() => {
        setProfile(loadDemoProfile());
      });

      return unsubscribe;
    }

    fetch('/api/profile')
      .then((res) => res.json())
      .then((data) => {
        if (data.data) setProfile(data.data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Student Profile</h1>
          <p className="mt-1 text-sm text-muted">Complete your profile to get personalized university matches</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25 disabled:opacity-50"
        >
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Profile'}
          {!saving && !saved && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7" />
              <path d="M7 7h10v10" />
            </svg>
          )}
        </button>
      </div>

      {/* Progress bar */}
      <div className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-muted">Profile Completeness</span>
          <span className="font-bold text-primary">{completeness}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-dark-lighter">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${completeness}%` }}
          />
        </div>
      </div>

      {/* Personal Info */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Personal Information</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">Full Name</label>
            <input
              type="text"
              value={profile.full_name ?? ''}
              onChange={(e) => updateField('full_name', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">Email</label>
            <input
              type="email"
              value={profile.email ?? ''}
              onChange={(e) => updateField('email', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">Country of Origin</label>
            <select
              value={profile.country_of_origin ?? ''}
              onChange={(e) => updateField('country_of_origin', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select country</option>
              {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">Intended Degree</label>
            <select
              value={profile.intended_degree ?? 'bachelor'}
              onChange={(e) => updateField('intended_degree', e.target.value as 'bachelor' | 'master' | 'phd')}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {DEGREES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
          </div>
        </div>
      </section>

      {/* Academic Info */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Academic Information</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">GPA</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="number"
                step="0.01"
                value={profile.gpa_original ?? ''}
                onChange={(e) => updateField('gpa_original', e.target.value ? parseFloat(e.target.value) : null)}
                className="w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="3.75"
              />
              <select
                value={profile.gpa_scale ?? '4.0'}
                onChange={(e) => updateField('gpa_scale', e.target.value as Student['gpa_scale'])}
                className="rounded-xl border border-border-dark bg-dark-lighter px-3 py-3 text-sm text-white focus:border-primary focus:outline-none"
              >
                {GPA_SCALES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">SAT Score</label>
            <input
              type="number"
              value={profile.sat_score ?? ''}
              onChange={(e) => updateField('sat_score', e.target.value ? parseInt(e.target.value) : null)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="400-1600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">TOEFL Score</label>
            <input
              type="number"
              value={profile.toefl_score ?? ''}
              onChange={(e) => updateField('toefl_score', e.target.value ? parseInt(e.target.value) : null)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="0-120"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">IELTS Score</label>
            <input
              type="number"
              step="0.5"
              value={profile.ielts_score ?? ''}
              onChange={(e) => updateField('ielts_score', e.target.value ? parseFloat(e.target.value) : null)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="0.0-9.0"
            />
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Preferences</h2>

        {/* Preferred US state — replaces the old country multi-select.
            Since UniCross only covers US universities, the meaningful
            location preference is WHICH state. This drives the matcher's
            geographic proximity factor (same state = 100, coast-to-coast
            ≈ 10) so US schools aren't all rated identically. */}
        <div className="mt-4">
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">
            Preferred US State
          </label>
          <p className="mt-1 text-xs text-muted/70">
            Schools closer to this state will rank higher on location fit.
          </p>
          <select
            value={profile.preferred_us_state ?? ''}
            onChange={(e) =>
              updateField('preferred_us_state', e.target.value || null)
            }
            className="mt-2 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 md:max-w-sm"
          >
            <option value="">No preference — anywhere in the US</option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium uppercase tracking-wider text-muted">Preferred Majors</label>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={majorInput}
              onChange={(e) => setMajorInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMajor())}
              className="flex-1 rounded-xl border border-border-dark bg-dark-lighter px-4 py-2.5 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Type a major and press Enter"
            />
            <button onClick={addMajor} className="rounded-xl bg-slate-light px-4 py-2.5 text-sm font-medium text-white hover:bg-slate">
              Add
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(profile.preferred_majors ?? []).map((major) => (
              <span key={major} className="flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1.5 text-sm font-medium text-primary">
                {major}
                <button onClick={() => removeMajor(major)} className="text-primary/60 hover:text-primary">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">Budget Min (USD/year)</label>
            <input
              type="number"
              value={profile.budget_min ?? ''}
              onChange={(e) => updateField('budget_min', e.target.value ? parseInt(e.target.value) : null)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="10000"
            />
          </div>
          <div>
            <label className="block text-sm font-medium uppercase tracking-wider text-muted">Budget Max (USD/year)</label>
            <input
              type="number"
              value={profile.budget_max ?? ''}
              onChange={(e) => updateField('budget_max', e.target.value ? parseInt(e.target.value) : null)}
              className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="50000"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
