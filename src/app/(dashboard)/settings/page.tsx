'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { PROFILE_OVERRIDE_KEY } from '@/lib/utils/demoProfile';

export default function SettingsPage() {
  const router = useRouter();
  const [isDemo, setIsDemo] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const demo = localStorage.getItem('unicross_demo') === 'true';
    setIsDemo(demo);

    if (demo) {
      setEmail('askar@unicross.demo');
      return;
    }

    // Real auth: pull the signed-in user's email
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setEmail(data.user.email);
    });
  }, []);

  function flash(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage(null), 2000);
  }

  function handleResetOnboarding() {
    localStorage.removeItem('unicross_onboarding_completed');
    localStorage.removeItem('unicross_onboarding_progress');
    flash('Onboarding will restart on next page load.');
  }

  function handleClearLocalData() {
    localStorage.removeItem(PROFILE_OVERRIDE_KEY);
    localStorage.removeItem('unicross_onboarding_progress');
    flash('Local profile data cleared.');
    router.refresh();
  }

  async function handleLogout() {
    try {
      localStorage.removeItem('unicross_demo');
      localStorage.removeItem('unicross_onboarding_completed');
      localStorage.removeItem('unicross_onboarding_progress');
      localStorage.removeItem(PROFILE_OVERRIDE_KEY);

      if (!isDemo) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
    } catch {
      // Non-fatal — still redirect to login.
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage your account, session, and local data.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
          {message}
        </div>
      )}

      {/* Account Info */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Account</h2>
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted">
              Email
            </label>
            <p className="mt-1 text-sm text-white">
              {email ?? '—'}
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted">
              Session Type
            </label>
            <p className="mt-1 flex items-center gap-2 text-sm text-white">
              {isDemo ? (
                <>
                  <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                    Demo
                  </span>
                  Exploring with a sample profile
                </>
              ) : (
                <>
                  <span className="inline-flex rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">
                    Signed In
                  </span>
                  Authenticated session
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Data & Privacy */}
      <section className="rounded-2xl border border-border-dark bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Data &amp; Privacy</h2>
        <p className="mt-1 text-sm text-muted">
          Your profile edits are stored locally in this browser during the
          demo. Clearing them resets the app to a fresh state.
        </p>

        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border-dark bg-dark-lighter px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-white">
                Restart Onboarding
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Re-run the profile questionnaire from the beginning.
              </p>
            </div>
            <button
              onClick={handleResetOnboarding}
              className="rounded-lg border border-border-dark px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:border-primary hover:text-primary"
            >
              Restart
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border-dark bg-dark-lighter px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-white">
                Clear Local Profile Data
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Wipe saved profile answers and onboarding progress.
              </p>
            </div>
            <button
              onClick={handleClearLocalData}
              className="rounded-lg border border-border-dark px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted transition-colors hover:border-primary hover:text-primary"
            >
              Clear
            </button>
          </div>
        </div>
      </section>

      {/* Session */}
      <section className="rounded-2xl border border-error/30 bg-dark-card p-6">
        <h2 className="text-lg font-bold text-white">Session</h2>
        <p className="mt-1 text-sm text-muted">
          Signing out will end your session and return you to the login screen.
        </p>
        <button
          onClick={handleLogout}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-error px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-error/90"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
          </svg>
          Log out
        </button>
      </section>
    </div>
  );
}
