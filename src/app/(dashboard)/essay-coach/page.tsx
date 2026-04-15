'use client';

import { useState } from 'react';
import type { EssayFeedback } from '@/types';

// ─── Sub-components ─────────────────────────────────────────────────

function CircularScore({
  score,
  maxScore = 10,
  size = 120,
  strokeWidth = 8,
}: {
  score: number;
  maxScore?: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / maxScore) * circumference;

  const color =
    score >= 8
      ? 'stroke-success'
      : score >= 6
        ? 'stroke-primary'
        : score >= 4
          ? 'stroke-warning'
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
        y="45%"
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 fill-white text-2xl font-bold"
        style={{ transformOrigin: 'center' }}
      >
        {score}
      </text>
      <text
        x="50%"
        y="62%"
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 fill-muted text-xs"
        style={{ transformOrigin: 'center' }}
      >
        /{maxScore}
      </text>
    </svg>
  );
}

function ScoreBar({
  label,
  score,
  maxScore = 10,
}: {
  label: string;
  score: number;
  maxScore?: number;
}) {
  const pct = (score / maxScore) * 100;
  const color =
    score >= 8
      ? 'bg-success'
      : score >= 6
        ? 'bg-primary'
        : score >= 4
          ? 'bg-warning'
          : 'bg-error';

  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-muted">{label}</span>
        <span className="font-bold text-white">
          {score}/{maxScore}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-dark-lighter">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function SpinnerIcon() {
  return (
    <svg
      className="h-6 w-6 animate-spin text-white"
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

// ─── Constants ──────────────────────────────────────────────────────

const PROMPT_TYPES = [
  { value: 'general', label: 'General Personal Essay' },
  { value: 'common_app', label: 'Common App Essay' },
  { value: 'supplemental', label: 'Supplemental Essay' },
  { value: 'scholarship', label: 'Scholarship Essay' },
] as const;

// ─── Main page ──────────────────────────────────────────────────────

type ViewState = 'input' | 'loading' | 'results' | 'error';

export default function EssayCoachPage() {
  const [viewState, setViewState] = useState<ViewState>('input');
  const [essayText, setEssayText] = useState('');
  const [promptType, setPromptType] =
    useState<(typeof PROMPT_TYPES)[number]['value']>('general');
  const [universityName, setUniversityName] = useState('');
  const [feedback, setFeedback] = useState<EssayFeedback | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const wordCount = essayText
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  async function handleSubmit() {
    if (essayText.trim().length < 50) return;

    setViewState('loading');
    setErrorMsg('');

    try {
      const payload: Record<string, unknown> = {
        essay_text: essayText,
        prompt_type: promptType,
      };
      if (universityName.trim()) {
        payload.university_name = universityName.trim();
      }

      const res = await fetch('/api/essay-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error ?? 'Review failed');
      }

      setFeedback(data.data);
      setViewState('results');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Something went wrong'
      );
      setViewState('error');
    }
  }

  function handleReset() {
    setEssayText('');
    setPromptType('general');
    setUniversityName('');
    setFeedback(null);
    setViewState('input');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Hero */}
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          AI Essay Coach
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Get expert feedback on your admissions essays from an AI trained to
          think like a university admissions officer. Receive scores on tone,
          structure, and content, plus actionable suggestions.
        </p>
      </div>

      {/* Input form */}
      {(viewState === 'input' || viewState === 'loading') && (
        <div className="space-y-4">
          {/* Options row */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border-dark bg-dark-card p-6">
              <label className="block text-sm font-medium uppercase tracking-wider text-muted">
                Essay Type
              </label>
              <select
                value={promptType}
                onChange={(e) =>
                  setPromptType(
                    e.target.value as (typeof PROMPT_TYPES)[number]['value']
                  )
                }
                disabled={viewState === 'loading'}
                className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              >
                {PROMPT_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {pt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-2xl border border-border-dark bg-dark-card p-6">
              <label className="block text-sm font-medium uppercase tracking-wider text-muted">
                Target University{' '}
                <span className="normal-case text-muted/60">(optional)</span>
              </label>
              <input
                type="text"
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
                disabled={viewState === 'loading'}
                placeholder="e.g. Harvard University"
                className="mt-1.5 w-full rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              />
            </div>
          </div>

          {/* Essay textarea */}
          <div className="rounded-2xl border border-border-dark bg-dark-card p-6">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium uppercase tracking-wider text-muted">
                Your Essay
              </label>
              <span
                className={`text-xs font-medium ${
                  wordCount > 0 ? 'text-white' : 'text-muted'
                }`}
              >
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
            <textarea
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              disabled={viewState === 'loading'}
              rows={14}
              placeholder="Paste your essay here..."
              className="mt-2 w-full resize-y rounded-xl border border-border-dark bg-dark-lighter px-4 py-3 text-sm leading-relaxed text-white placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
            />
            <div className="mt-4 flex items-center justify-between">
              {essayText.trim().length > 0 && essayText.trim().length < 50 && (
                <p className="text-xs text-error">
                  Essay must be at least 50 characters for meaningful feedback.
                </p>
              )}
              <div className="ml-auto">
                <button
                  onClick={handleSubmit}
                  disabled={
                    viewState === 'loading' || essayText.trim().length < 50
                  }
                  className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {viewState === 'loading' ? (
                    <>
                      <SpinnerIcon />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Get AI Feedback
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M7 17L17 7" />
                        <path d="M7 7h10v10" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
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
            <p className="mt-4 text-lg font-bold text-white">Review failed</p>
            <p className="mt-1 text-sm text-muted">{errorMsg}</p>
            <button
              onClick={() => setViewState('input')}
              className="mt-4 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {viewState === 'results' && feedback && (
        <div className="space-y-4">
          {/* Overall score + breakdown */}
          <div className="grid gap-4 md:grid-cols-3">
            {/* Large circular overall score */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border-dark bg-dark-card p-6">
              <p className="mb-3 text-sm font-medium uppercase tracking-wider text-muted">
                Overall Score
              </p>
              <CircularScore score={feedback.overall_score} />
              <p className="mt-3 text-xs text-muted">
                {feedback.overall_score >= 8
                  ? 'Excellent essay'
                  : feedback.overall_score >= 6
                    ? 'Good, with room to improve'
                    : feedback.overall_score >= 4
                      ? 'Needs some work'
                      : 'Significant revision needed'}
              </p>
            </div>

            {/* Score breakdown */}
            <div className="rounded-2xl border border-border-dark bg-dark-card p-6 md:col-span-2">
              <p className="mb-4 text-sm font-medium uppercase tracking-wider text-muted">
                Score Breakdown
              </p>
              <div className="space-y-4">
                <ScoreBar label="Tone" score={feedback.tone_score} />
                <ScoreBar
                  label="Structure"
                  score={feedback.structure_score}
                />
                <ScoreBar label="Content" score={feedback.content_score} />
              </div>
            </div>
          </div>

          {/* Written feedback */}
          <div className="rounded-2xl border border-border-dark bg-dark-card p-6">
            <h2 className="text-base font-bold text-white">
              Admissions Officer Perspective
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {feedback.feedback}
            </p>
          </div>

          {/* Suggestions */}
          <div className="rounded-2xl border border-border-dark bg-dark-card p-6">
            <h2 className="text-base font-bold text-white">
              Suggestions for Improvement
            </h2>
            <ul className="mt-3 space-y-3">
              {feedback.suggestions.map((suggestion, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed text-muted">
                    {suggestion}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/25"
            >
              Review Another Essay
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 17L17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </button>
            <button
              onClick={() => setViewState('input')}
              className="rounded-xl border border-border-dark px-6 py-2.5 text-sm font-medium text-muted transition-all hover:border-slate-light hover:bg-dark-lighter hover:text-white"
            >
              Edit & Resubmit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
