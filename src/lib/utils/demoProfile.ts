/**
 * Demo profile shared helper.
 *
 * The demo mode does not persist to Supabase. Instead, we merge a baseline
 * demo profile with any overrides the user has saved via the onboarding
 * wizard or the profile form, storing them in localStorage.
 *
 * Both the profile page and the match page read through `loadDemoProfile()`
 * so edits in one place are reflected everywhere.
 */

import type { Student } from '@/types';

export const PROFILE_OVERRIDE_KEY = 'unicross_profile_override';
export const PROFILE_EVENT = 'unicross:profile-updated';

export const DEMO_PROFILE_DEFAULT: Partial<Student> = {
  full_name: 'Askar Israilov',
  email: 'askar@unicross.demo',
  country_of_origin: 'Kyrgyzstan',
  gpa_original: 3.75,
  gpa_scale: '4.0',
  gpa_converted: 3.75,
  toefl_score: 105,
  ielts_score: 7.5,
  sat_score: 1420,
  interests: ['Technology', 'AI', 'Entrepreneurship'],
  // UniCross only supports US schools for now, so we lock `preferred_countries`
  // to USA. The real location signal lives in `preferred_us_state`.
  preferred_countries: ['USA'],
  preferred_us_state: 'CA',
  preferred_majors: ['Computer Science', 'Data Science', 'Business'],
  budget_min: 20000,
  budget_max: 55000,
  intended_degree: 'bachelor',
};

/** Read the merged demo profile (defaults + any localStorage override). */
export function loadDemoProfile(): Partial<Student> {
  if (typeof window === 'undefined') return DEMO_PROFILE_DEFAULT;
  try {
    const raw = localStorage.getItem(PROFILE_OVERRIDE_KEY);
    if (!raw) return DEMO_PROFILE_DEFAULT;
    const override = JSON.parse(raw) as Partial<Student>;
    return { ...DEMO_PROFILE_DEFAULT, ...override };
  } catch {
    return DEMO_PROFILE_DEFAULT;
  }
}

/**
 * Merge the given updates into the demo profile override and dispatch
 * `unicross:profile-updated` so other open pages can re-sync.
 */
export function saveDemoProfile(updates: Partial<Student>): void {
  if (typeof window === 'undefined') return;
  try {
    const existingRaw = localStorage.getItem(PROFILE_OVERRIDE_KEY);
    const existing = existingRaw
      ? (JSON.parse(existingRaw) as Record<string, unknown>)
      : {};
    const merged: Record<string, unknown> = { ...existing, ...updates };

    // Strip blank values so the override doesn't nuke demo defaults when a
    // field is cleared to empty string.
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(merged)) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v) && v.length === 0) continue;
      clean[k] = v;
    }

    localStorage.setItem(PROFILE_OVERRIDE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail: clean }));
  } catch {
    // ignore storage errors
  }
}

/**
 * Subscribe a callback to profile update events. Handles both same-tab
 * (CustomEvent) and cross-tab (storage event) updates.
 *
 * Returns an unsubscribe function suitable for a useEffect cleanup.
 */
export function subscribeToProfileUpdates(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key === PROFILE_OVERRIDE_KEY || e.key === null) cb();
  };

  window.addEventListener('storage', handleStorage);
  window.addEventListener(PROFILE_EVENT, cb);
  window.addEventListener('focus', cb);

  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(PROFILE_EVENT, cb);
    window.removeEventListener('focus', cb);
  };
}
