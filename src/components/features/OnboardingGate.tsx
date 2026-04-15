'use client';

import { useState, useEffect } from 'react';
import OnboardingModal from './OnboardingModal';

/**
 * OnboardingGate — controls when the onboarding modal is shown.
 *
 * Demo mode:   Show every login (cleared on logout).
 * Production:  Show only once (stored as `unicross_onboarding_completed`).
 */
export default function OnboardingGate() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isDemo = localStorage.getItem('unicross_demo') === 'true';
    const completed = localStorage.getItem('unicross_onboarding_completed') === 'true';

    if (isDemo) {
      // Demo mode: always show the onboarding for testing
      // Clear the completed flag so it shows every demo login
      localStorage.removeItem('unicross_onboarding_completed');
      setShow(true);
    } else if (!completed) {
      // Production: show only if not yet completed
      setShow(true);
    }
  }, []);

  function handleComplete() {
    setShow(false);

    // Merge onboarding answers into the demo profile in localStorage
    try {
      const onboardingProfile = localStorage.getItem('unicross_onboarding_profile');
      if (onboardingProfile) {
        localStorage.setItem('unicross_profile_override', onboardingProfile);
      }
    } catch {
      // ignore
    }
  }

  if (!show) return null;

  return <OnboardingModal onComplete={handleComplete} />;
}
